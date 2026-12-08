/**
 * Talk to KrishiMitra — voice-first conversation.
 *
 * A guided dialogue that collects a few spoken answers and feeds them into the
 * EXISTING advisory engines (rotation, fertiliser, disease). No new
 * recommendation logic lives here. Every question can also be answered by
 * typing, and the microphone is always an additional input, never a
 * replacement.
 */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Repeat, FlaskConical, Send, Sun, Volume2, VolumeX, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { StatTile, rupees } from "@/components/agri/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { latestCropId, useFarmSnapshot } from "@/hooks/useFarmSnapshot";
import { useI18n } from "@/lib/i18n";
import { normalizeCropId } from "@/lib/agri/crop-id";
import { recommendRotation, type RotationResult } from "@/lib/agri/rotation";
import { calculateFertilizer, type FertilizerResult } from "@/lib/agri/fertilizer";
import { diagnoseDisease, type DiseaseMatch, type DiseaseResult } from "@/lib/agri/disease";
import {
  detectIntent,
  matchCropId,
  matchWaterLevel,
  parseNumber,
  type VoiceIntent,
} from "@/lib/voice/intents";
import {
  areVoiceRepliesEnabled,
  isOnline,
  setVoiceRepliesEnabled,
  speak,
  stopSpeaking,
} from "@/lib/voice/speech";
import { friendlyError } from "@/lib/errors";

export const Route = createFileRoute("/_authenticated/talk")({
  head: () => ({
    meta: [
      { title: "Talk to KrishiMitra | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Speak in Telugu, Hindi or English — ask about crops, fertilizer, plant diseases or weather and get spoken advice.",
      },
    ],
  }),
  component: Page,
});

type QuestionKey = "currentCrop" | "previousCrop" | "water" | "area" | "crop" | "symptoms";
type Phase = "idle" | "listening" | "processing" | "asking" | "result";

interface Draft {
  intent: VoiceIntent | null;
  question: QuestionKey | null;
  currentCrop: string;
  previousCrop: string;
  water: string;
  soil: string;
  season: string;
  area: string;
  cropId: string;
  symptoms: string;
}

interface Bubble {
  who: "farmer" | "bot";
  text: string;
}

type TalkResult =
  | { kind: "rotation"; rotation: RotationResult }
  | { kind: "fertilizer"; fertilizer: FertilizerResult }
  | { kind: "disease"; disease: DiseaseResult }
  | { kind: "weather" };

function currentSeason(): "kharif" | "rabi" | "summer" {
  const month = new Date().getMonth() + 1;
  if (month >= 6 && month <= 10) return "kharif";
  if (month >= 11 || month <= 3) return "rabi";
  return "summer";
}

function Page() {
  const { t, m, language, speechLocale } = useI18n();
  const voice = useVoiceInput(speechLocale);
  const { farms, history } = useFarmSnapshot();

  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [question, setQuestion] = useState<QuestionKey | null>(null);
  const [result, setResult] = useState<TalkResult | null>(null);
  const [typed, setTyped] = useState("");

  const [voiceReplies, setVoiceReplies] = useState(true);
  const voiceRepliesRef = useRef(true);
  const draftRef = useRef<Draft | null>(null);
  const timerRef = useRef<number | null>(null);
  const phaseBeforeListen = useRef<Phase>("idle");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  function baseDraft(): Draft {
    const farm = farms?.[0];
    const current = latestCropId(farms ?? [], history ?? [], normalizeCropId) ?? "";
    return {
      intent: null,
      question: null,
      currentCrop: current,
      previousCrop: "",
      water: farm?.water_availability ?? "",
      soil: farm?.soil_type ?? "",
      season: currentSeason(),
      area: farm ? String(farm.area_acres) : "",
      cropId: current,
      symptoms: "",
    };
  }

  function appendBubble(who: Bubble["who"], text: string) {
    setBubbles((previous) => [...previous, { who, text }]);
  }

  /** Speak only when the farmer has spoken replies enabled. */
  function say(text: string) {
    if (!voiceRepliesRef.current) return;
    speak(text, speechLocale);
  }

  function toggleReplies() {
    const next = !voiceRepliesRef.current;
    voiceRepliesRef.current = next;
    setVoiceReplies(next);
    setVoiceRepliesEnabled(next);
    if (!next) stopSpeaking();
  }

  function reset() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    stopSpeaking();
    draftRef.current = baseDraft();
    setBubbles([{ who: "bot", text: t("talkGreeting") }]);
    setPhase("idle");
    setQuestion(null);
    setResult(null);
  }

  /* ---------------------------------------------------------- speaking */

  function nextQuestion(d: Draft): QuestionKey | "done" {
    switch (d.intent) {
      case "rotation":
        if (!d.currentCrop) return "currentCrop";
        if (!d.previousCrop) return "previousCrop";
        if (!d.water) return "water";
        if (!d.area) return "area";
        return "done";
      case "fertilizer":
        if (!d.cropId) return "crop";
        if (!d.area) return "area";
        return "done";
      case "disease":
        if (!d.cropId) return "crop";
        if (!d.symptoms) return "symptoms";
        return "done";
      default:
        return "done";
    }
  }

  function askNext(d: Draft) {
    const next = nextQuestion(d);
    if (next === "done") {
      finish(d);
      return;
    }
    d.question = next;
    setQuestion(next);
    const label = questionLabel(next);
    appendBubble("bot", label);
    setPhase("asking");
    say(label);
  }

  function repeatQuestion(key: QuestionKey) {
    const label = questionLabel(key);
    appendBubble("bot", label);
    setPhase("asking");
    say(label);
  }

  /* ----------------------------------------------------------- answers */

  function applyAnswer(d: Draft, text: string) {
    const key = d.question;
    if (!key) return;
    let value: string | null = null;

    if (key === "currentCrop" || key === "previousCrop" || key === "crop") {
      value = matchCropId(text);
    } else if (key === "water") {
      value = matchWaterLevel(text);
    } else if (key === "area") {
      const parsed = parseNumber(text);
      value = parsed !== null && parsed > 0 ? String(parsed) : null;
    } else {
      value = text.trim().length > 0 ? text.trim() : null;
    }

    if (!value) {
      const message = t("talkICantUnderstand");
      appendBubble("bot", message);
      setPhase("asking");
      say(message);
      repeatQuestion(key);
      return;
    }

    if (key === "currentCrop") d.currentCrop = value;
    else if (key === "previousCrop") d.previousCrop = value;
    else if (key === "crop") d.cropId = value;
    else if (key === "water") d.water = value;
    else if (key === "area") d.area = value;
    else if (key === "symptoms") d.symptoms = value;

    appendBubble("bot", t("gotIt"));
    askNext(d);
  }

  /* ------------------------------------------------------------ intake */

  function handleUtterance(text: string) {
    appendBubble("farmer", text);
    setPhase("processing");
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const d = draftRef.current;
      if (!d) return;
      if (!d.intent) {
        const intent = detectIntent(text);
        if (!intent) {
          const message = t("whatCanHelp");
          appendBubble("bot", message);
          setPhase("idle");
          say(message);
          return;
        }
        d.intent = intent;
        seedFromUtterance(d, intent, text);
        askNext(d);
        return;
      }
      applyAnswer(d, text);
    }, 350);
  }

  function seedFromUtterance(d: Draft, intent: VoiceIntent, text: string) {
    const spokenCrop = matchCropId(text);
    if (intent === "rotation" && spokenCrop && !d.currentCrop) d.currentCrop = spokenCrop;
    if (intent === "fertilizer" && spokenCrop && !d.cropId) d.cropId = spokenCrop;
    if (intent === "disease") {
      if (spokenCrop && !d.cropId) d.cropId = spokenCrop;
      if (text.trim().length >= 12) d.symptoms = text.trim();
    }
  }

  function chooseIntent(intent: VoiceIntent) {
    const d = draftRef.current;
    if (!d) return;
    d.intent = intent;
    askNext(d);
  }

  /* ------------------------------------------------------------ finish */

  function finish(d: Draft) {
    d.question = null;
    setQuestion(null);
    try {
      if (d.intent === "rotation") {
        const rotation = recommendRotation({
          currentCrop: d.currentCrop || "rice",
          previousCrop: d.previousCrop || d.currentCrop || "maize",
          soilType: (d.soil || "loamy") as never,
          season: (d.season || currentSeason()) as never,
          water: (d.water || "medium") as never,
          areaAcres: Number(d.area) || 1,
        });
        setResult({ kind: "rotation", rotation });
        appendBubble("bot", `${t("recommendedCrop")}: ${rotation.top.cropName}`);
        setPhase("result");
        say(rotationSpeech(rotation));
        return;
      }
      if (d.intent === "fertilizer") {
        const fertilizer = calculateFertilizer({
          cropId: d.cropId || "rice",
          areaAcres: Number(d.area) || 1,
          soilType: (d.soil || "loamy") as never,
          stage: "sowing" as never,
          previousUreaKg: 0,
          previousDapKg: 0,
          previousMopKg: 0,
          useOrganic: true,
        });
        setResult({ kind: "fertilizer", fertilizer });
        appendBubble("bot", `${t("totalCost")}: ${rupees(fertilizer.totalCost)}`);
        setPhase("result");
        say(fertilizerSpeech(fertilizer));
        return;
      }
      if (d.intent === "disease") {
        const disease = diagnoseDisease({
          transcript: d.symptoms,
          ...(d.cropId ? { cropId: d.cropId } : {}),
          followUp: { flowering: null, circularSpots: null, recentRain: null },
        });
        setResult({ kind: "disease", disease });
        if (disease.top) {
          appendBubble("bot", `${t("possibleDisease")}: ${localName(disease.top)}`);
          say(diseaseSpeech(disease));
        }
        setPhase("result");
        return;
      }
      // weather — hand off to the existing weather module.
      setResult({ kind: "weather" });
      appendBubble("bot", t("weatherHandoff"));
      setPhase("result");
      say(t("weatherHandoff"));
    } catch (error) {
      const message = friendlyError(error, m, t("errorGeneric"));
      appendBubble("bot", message);
      setPhase("result");
      say(message);
    }
  }

  /* ------------------------------------------------------- speech text */

  function rotationSpeech(rotation: RotationResult): string {
    return [
      `${t("recommendedCrop")}: ${rotation.top.cropName}`,
      `${t("estimatedProfit")}: ${rupees(rotation.top.estimatedProfit)}`,
      `${t("duration")}: ${t("daysUnit", [rotation.top.durationDays])}`,
      `${t("why")}: ${rotation.top.reasons
        .slice(0, 3)
        .map((reason) => m(reason.key, reason.args))
        .join(". ")}`,
    ].join(". ");
  }

  function fertilizerSpeech(fertilizer: FertilizerResult): string {
    return [
      `${fertilizer.cropName}`,
      `${t("totalCost")}: ${rupees(fertilizer.totalCost)}`,
      ...fertilizer.lines.map(
        (line) => `${m(line.label.key, line.label.args)}: ${line.quantityKg} kg`,
      ),
    ].join(". ");
  }

  function diseaseSpeech(disease: DiseaseResult): string {
    if (!disease.top) return t("errorGeneric");
    return [
      `${t("possibleDisease")}: ${localName(disease.top)}`,
      `${t("treatment")}: ${disease.top.treatments
        .slice(0, 2)
        .map((item) => m(item))
        .join(". ")}`,
    ].join(". ");
  }

  function localName(match: DiseaseMatch): string {
    return language === "hi" ? match.hi : language === "te" ? match.te : match.name;
  }

  function questionLabel(key: QuestionKey): string {
    if (key === "currentCrop") return t("qCurrentCrop");
    if (key === "previousCrop") return t("qPreviousCrop");
    if (key === "water") return t("water");
    if (key === "area") return t("qArea");
    if (key === "crop") return t("qCrop");
    return t("qSymptoms");
  }

  /* ------------------------------------------------------------ hooks */

  // Greeting on first render; farm data may still be loading, so build the
  // base draft lazily on first use (reset() does it via baseDraft()).
  // Restore the spoken-replies preference (localStorage, no DB field needed).
  useEffect(() => {
    const enabled = areVoiceRepliesEnabled();
    setVoiceReplies(enabled);
    voiceRepliesRef.current = enabled;
  }, []);

  const initialised = useRef(false);
  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    draftRef.current = baseDraft();
    setBubbles([{ who: "bot", text: t("talkGreeting") }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Final transcript → conversation input.
  useEffect(() => {
    if (voice.listening) {
      setPhase("listening");
      return;
    }
    if (voice.transcript) {
      const text = voice.transcript;
      voice.reset();
      handleUtterance(text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.listening, voice.transcript]);

  // Friendly error handling — never technical messages.
  useEffect(() => {
    if (!voice.error) return;
    toast.error(m(voice.error));
    setPhase(phaseBeforeListen.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.error]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [bubbles, phase]);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      stopSpeaking();
    },
    [],
  );

  function startListening() {
    if (!isOnline()) {
      toast.error(t("noInternet"));
      return;
    }
    phaseBeforeListen.current = phase === "listening" ? "idle" : phase;
    voice.start();
  }

  const micVisible = phase === "idle" || phase === "asking";

  return (
    <AppShell title={t("talkTitle")} description={t("talkSubtitle")}>
      <div className="mx-auto flex w-full max-w-2xl flex-col">
        <div className="surface-card flex min-h-[26rem] flex-col gap-3 p-5">
          <div className="flex items-center justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-11"
              aria-pressed={voiceReplies}
              onClick={toggleReplies}
            >
              {voiceReplies ? (
                <Volume2 className="size-4" aria-hidden="true" />
              ) : (
                <VolumeX className="size-4" aria-hidden="true" />
              )}
              {t("voiceReplies")}
            </Button>
          </div>
          <div className="flex-1 space-y-2" aria-live="polite">
            {bubbles.map((bubble, index) => (
              <div
                key={`${index}-${bubble.text.slice(0, 12)}`}
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  bubble.who === "farmer"
                    ? "ml-auto bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground"
                }`}
              >
                {bubble.text}
              </div>
            ))}
          </div>

          <div ref={bottomRef} />

          {phase === "listening" ? (
            <p className="animate-pulse text-center text-sm font-semibold text-primary">
              🎙️ {t("listening")}
            </p>
          ) : null}
          {phase === "processing" ? (
            <p className="animate-pulse text-center text-sm font-semibold text-primary">
              {t("processing")}
            </p>
          ) : null}

          {phase === "idle" ? (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => chooseIntent("rotation")}>
                <Repeat aria-hidden="true" /> {t("rotation")}
              </Button>
              <Button type="button" variant="outline" onClick={() => chooseIntent("fertilizer")}>
                <FlaskConical aria-hidden="true" /> {t("fertilizer")}
              </Button>
              <Button type="button" variant="outline" onClick={() => chooseIntent("disease")}>
                <Mic aria-hidden="true" /> {t("disease")}
              </Button>
              <Button type="button" variant="outline" onClick={() => chooseIntent("weather")}>
                <Sun aria-hidden="true" /> {t("weather")}
              </Button>
            </div>
          ) : null}

          {phase === "result" && result ? <ResultCard result={result} /> : null}

          {micVisible ? (
            <div className="flex flex-col items-center gap-3 pt-3">
              {voice.supported ? (
                <button
                  type="button"
                  onClick={startListening}
                  aria-label={t("speakNow")}
                  className="gradient-field relative flex size-20 items-center justify-center rounded-full text-primary-foreground shadow-soft transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className="absolute -inset-2 animate-pulse rounded-full border-2 border-primary/30"
                    aria-hidden="true"
                  />
                  <Mic className="size-9" aria-hidden="true" />
                </button>
              ) : (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MicOff className="size-4" aria-hidden="true" />
                  {t("orType")}
                </p>
              )}

              {phase === "asking" && question === "area" ? (
                <div className="flex gap-2">
                  {["1", "2", "5"].map((acres) => (
                    <Button
                      key={acres}
                      type="button"
                      variant="outline"
                      className="min-h-11 px-5"
                      onClick={() => {
                        const d = draftRef.current;
                        if (!d) return;
                        d.area = acres;
                        appendBubble("farmer", t("acresUnit", [acres]));
                        appendBubble("bot", t("gotIt"));
                        askNext(d);
                      }}
                    >
                      {t("acresUnit", [acres])}
                    </Button>
                  ))}
                </div>
              ) : null}

              <form
                className="flex w-full items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const text = typed.trim();
                  if (!text) return;
                  setTyped("");
                  handleUtterance(text);
                }}
              >
                <Input
                  value={typed}
                  onChange={(event) => setTyped(event.target.value)}
                  placeholder={t("orType")}
                  aria-label={t("orType")}
                />
                <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full">
                  <Send className="size-4" aria-hidden="true" />
                  <span className="sr-only">{t("orType")}</span>
                </Button>
              </form>

              {phase !== "idle" ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-11"
                  onClick={reset}
                >
                  <X aria-hidden="true" />
                  {t("cancel")}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </AppShell>
  );

  /* ------------------------------------------------------ result card */

  function ResultCard({ result }: { result: TalkResult }) {
    if (result.kind === "weather") {
      return (
        <div className="surface-card p-5">
          <p className="text-sm text-muted-foreground">{t("weatherHandoff")}</p>
          <Button asChild className="mt-3 min-h-11">
            <Link to="/weather">{t("weather")}</Link>
          </Button>
        </div>
      );
    }

    if (result.kind === "rotation") {
      const top = result.rotation.top;
      return (
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("recommendedCrop")}
          </p>
          <h2 className="font-display text-2xl font-bold text-foreground">{top.cropName}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <StatTile label={t("confidence")} value={`${top.match}%`} />
            <StatTile label={t("estimatedProfit")} value={rupees(top.estimatedProfit)} />
            <StatTile label={t("duration")} value={t("daysUnit", [top.durationDays])} />
          </div>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {top.reasons.slice(0, 3).map((reason) => (
              <li key={reason.key}>{m(reason.key, reason.args)}</li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <ListenButton text={rotationSpeech(result.rotation)} />
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/rotation">{t("openFullAdvice")}</Link>
            </Button>
            <Button variant="ghost" className="min-h-11" onClick={reset}>
              {t("askAnother")}
            </Button>
          </div>
        </div>
      );
    }

    if (result.kind === "fertilizer") {
      const fertilizer = result.fertilizer;
      return (
        <div className="surface-card p-5">
          <h2 className="font-display text-2xl font-bold text-foreground">{fertilizer.cropName}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-4">
            <StatTile label="N (kg)" value={String(fertilizer.demand.n)} />
            <StatTile label="P (kg)" value={String(fertilizer.demand.p)} />
            <StatTile label="K (kg)" value={String(fertilizer.demand.k)} />
            <StatTile label={t("totalCost")} value={rupees(fertilizer.totalCost)} />
          </div>
          <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
            {fertilizer.lines.map((line) => (
              <li key={line.key}>
                <span className="font-medium text-foreground">
                  {m(line.label.key, line.label.args)}
                </span>{" "}
                — {line.quantityKg} kg
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <ListenButton text={fertilizerSpeech(fertilizer)} />
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/fertilizer">{t("openFullAdvice")}</Link>
            </Button>
            <Button variant="ghost" className="min-h-11" onClick={reset}>
              {t("askAnother")}
            </Button>
          </div>
        </div>
      );
    }

    const disease = result.disease;
    if (!disease.top) {
      return (
        <div className="surface-card p-5">
          <p className="text-sm text-muted-foreground">{t("errorGeneric")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/disease">{t("openFullAdvice")}</Link>
            </Button>
            <Button variant="ghost" className="min-h-11" onClick={reset}>
              {t("askAnother")}
            </Button>
          </div>
        </div>
      );
    }
    return (
      <div className="surface-card p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("possibleDisease")}
        </p>
        <h2 className="font-display text-2xl font-bold text-foreground">
          {localName(disease.top)}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("confidence")}: {disease.top.confidence}%
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {disease.top.treatments.slice(0, 2).map((item) => (
            <li key={item}>{m(item)}</li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <ListenButton text={diseaseSpeech(disease)} />
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/disease">{t("openFullAdvice")}</Link>
          </Button>
          <Button variant="ghost" className="min-h-11" onClick={reset}>
            {t("askAnother")}
          </Button>
        </div>
      </div>
    );
  }
}
