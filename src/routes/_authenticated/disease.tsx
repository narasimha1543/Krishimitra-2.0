import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field, NativeSelect } from "@/components/agri/Field";
import { VoiceButton } from "@/components/accessibility/VoiceButton";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { CROPS, cropOptionLabel } from "@/lib/agri/crops";
import { diagnoseDisease, type DiseaseMatch, type DiseaseResult } from "@/lib/agri/disease";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import { supabase } from "@/integrations/supabase/client";
import { saveReport } from "@/lib/krishi.functions";
import { latestCropId, useFarmSnapshot } from "@/hooks/useFarmSnapshot";
import { normalizeCropId } from "@/lib/agri/crop-id";

export const Route = createFileRoute("/_authenticated/disease")({
  head: () => ({
    meta: [
      { title: "Voice Crop Disease Assistant | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Describe crop symptoms by voice or text in English, Hindi or Telugu and get likely diseases with treatment.",
      },
      { property: "og:title", content: "Voice Crop Disease Assistant | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Speak your crop problem and get treatment and prevention steps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

type Tri = "yes" | "no" | "unknown";

function toBool(value: Tri): boolean | null {
  if (value === "yes") return true;
  if (value === "no") return false;
  return null;
}

function Choice({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Tri;
  onChange: (value: Tri) => void;
}) {
  const { t } = useI18n();
  const options: { key: Tri; label: string }[] = [
    { key: "yes", label: t("yes") },
    { key: "no", label: t("no") },
    { key: "unknown", label: t("notSure") },
  ];
  return (
    <div>
      <p className="text-sm font-semibold text-foreground">{label}</p>
      <div className="mt-2 flex gap-2">
        {options.map((option) => (
          <Button
            key={option.key}
            type="button"
            variant={value === option.key ? "default" : "outline"}
            onClick={() => onChange(option.key)}
            className="min-h-12 flex-1 sm:flex-none sm:px-6"
            aria-pressed={value === option.key}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function Page() {
  const { t, m, language, speechLocale } = useI18n();
  const voice = useVoiceInput(speechLocale);
  const save = useServerFn(saveReport);

  const [text, setText] = useState("");
  const [cropId, setCropId] = useState("");
  const [flowering, setFlowering] = useState<Tri>("unknown");
  const [circular, setCircular] = useState<Tri>("unknown");
  const [rained, setRained] = useState<Tri>("unknown");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<DiseaseResult | null>(null);
  const [saving, setSaving] = useState(false);

  // Prefill the crop selector from the farmer's latest record so the
  // diagnosis starts sharper without extra taps.
  const { farms, history } = useFarmSnapshot();
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (prefilled || !farms || !history) return;
    setPrefilled(true);
    const crop = latestCropId(farms, history, normalizeCropId);
    if (crop) setCropId(crop);
  }, [prefilled, farms, history]);

  // Mirror the speech transcript into the editable text box.
  useEffect(() => {
    if (voice.transcript) setText(voice.transcript);
  }, [voice.transcript]);

  useEffect(() => {
    if (voice.error) toast.error(m(voice.error));
  }, [voice.error, m]);

  // Upload the selected photo to the farmer's own folder in the private
  // `disease-photos` bucket. Failure is non-fatal — diagnosis continues.
  // Release preview object URLs when they are replaced or the page unmounts.
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  async function handlePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.error(t("photoTooLarge"));
      return;
    }
    setPhotoPreview(URL.createObjectURL(file));
    setPhotoUploading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("unauthorized");
      const ext = file.name.includes(".") ? file.name.split(".").pop()! : "jpg";
      const path = `${user.id}/${Date.now()}.${ext.replace(/[^a-z0-9]/gi, "")}`;
      const { error } = await supabase.storage.from("disease-photos").upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (error) throw error;
      setPhotoPath(path);
    } catch {
      toast.error(t("photoUploadFailed"));
      setPhotoPath(null);
      event.target.value = "";
    } finally {
      setPhotoUploading(false);
    }
  }

  async function removePhoto() {
    if (!photoPath) return;
    setPhotoUploading(true);
    await supabase.storage.from("disease-photos").remove([photoPath]);
    setPhotoPath(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setPhotoUploading(false);
  }

  function handleDiagnose() {
    if (
      text.trim().length < 3 &&
      flowering === "unknown" &&
      circular === "unknown" &&
      rained === "unknown"
    ) {
      toast.error(t("required"));
      return;
    }
    setResult(
      diagnoseDisease({
        transcript: text,
        ...(cropId ? { cropId } : {}),
        followUp: {
          flowering: toBool(flowering),
          circularSpots: toBool(circular),
          recentRain: toBool(rained),
        },
        ...(photoPath ? { hasImage: true } : {}),
      }),
    );
  }

  async function handleSave() {
    if (!result?.top) return;
    setSaving(true);
    try {
      await save({
        data: {
          module: "disease",
          title: `${t("possibleDisease")}: ${result.top.name}`,
          input: {
            text,
            cropId,
            flowering,
            circular,
            rained,
            ...(photoPath ? { photo: photoPath } : {}),
          },
          output: result as unknown as Record<string, unknown>,
        },
      });
      toast.success(t("saved"));
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  }

  const localName = (match: DiseaseMatch) =>
    language === "hi" ? match.hi : language === "te" ? match.te : match.name;

  return (
    <AppShell title={t("disease")} description={t("diseaseDesc")}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card space-y-4 p-5">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-14 w-full"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoUploading}
            >
              <Camera aria-hidden="true" />
              {t("takePhoto")}
            </Button>
            <VoiceButton
              supported={voice.supported}
              listening={voice.listening}
              onStart={voice.start}
              onStop={voice.stop}
              label={t("describeProblem")}
              className="min-h-14 w-full"
            />
          </div>
          {voice.listening ? (
            <p className="animate-pulse text-sm font-medium text-muted-foreground">
              {t("listening")}
            </p>
          ) : null}

          <Field label={t("orType")} htmlFor="symptoms">
            <Textarea
              id="symptoms"
              rows={4}
              value={text}
              placeholder={t("symptomsPlaceholder")}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>

          <Field label={t("selectCrop")} htmlFor="cropId">
            <NativeSelect id="cropId" value={cropId} onChange={setCropId}>
              <option value="">{t("selectCrop")}</option>
              {CROPS.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {cropOptionLabel(crop, language)}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <input
            ref={fileInputRef}
            id="photo"
            type="file"
            accept="image/*"
            capture="environment"
            disabled={photoUploading}
            onChange={(event) => void handlePhoto(event)}
            className="sr-only"
          />
          {photoPreview ? (
            <div className="relative w-fit">
              <img
                src={photoPreview}
                alt={t("photoAttached")}
                className="h-28 w-28 rounded-xl border border-border object-cover"
              />
              <button
                type="button"
                aria-label={t("delete")}
                onClick={() => void removePhoto()}
                disabled={photoUploading}
                className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
              <p className="mt-1 text-xs text-muted-foreground">
                {photoUploading ? t("loading") : t("photoAttached")}
              </p>
            </div>
          ) : null}
        </div>

        <div className="surface-card space-y-4 p-5">
          <h2 className="font-display text-lg font-semibold">{t("followUp")}</h2>
          <Choice label={t("flowering")} value={flowering} onChange={setFlowering} />
          <Choice label={t("circular")} value={circular} onChange={setCircular} />
          <Choice label={t("rained")} value={rained} onChange={setRained} />
          <Button type="button" size="xl" className="w-full sm:w-auto" onClick={handleDiagnose}>
            {t("diagnose")}
          </Button>
        </div>
      </div>

      {result ? (
        <div className="mt-6 space-y-4">
          {result.top ? (
            <div className="surface-card p-5">
              <div className="flex items-start gap-4">
                <span
                  className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-3xl"
                  aria-hidden="true"
                >
                  🦠
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("possibleDisease")}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-foreground">
                    {localName(result.top)}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("confidence")}: {result.top.confidence}%
                  </p>
                </div>
              </div>
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt={t("photoAttached")}
                  className="mt-3 h-24 w-24 rounded-xl border border-border object-cover"
                />
              ) : null}
              {text.trim() ? (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-foreground">⚠️ {t("symptoms")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{text.trim()}</p>
                </div>
              ) : null}
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">💊 {t("treatment")}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {result.top.treatments.map((item) => (
                      <li key={item}>{m(item)}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">🛡️ {t("prevention")}</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {result.top.prevention.map((item) => (
                      <li key={item}>{m(item)}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">{t("diagnosisDisclaimer")}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={handleSave} disabled={saving}>
                  {t("saveReport")}
                </Button>
                <ListenButton
                  text={[
                    `${t("possibleDisease")}: ${localName(result.top)}`,
                    `${t("treatment")}: ${result.top.treatments
                      .slice(0, 2)
                      .map((item) => m(item))
                      .join(". ")}`,
                    `${t("prevention")}: ${result.top.prevention
                      .slice(0, 2)
                      .map((item) => m(item))
                      .join(". ")}`,
                  ].join(". ")}
                />
              </div>
            </div>
          ) : null}

          {result.others.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {result.others.map((match) => (
                <div key={match.diseaseId} className="surface-card p-4">
                  <p className="font-semibold text-foreground">{localName(match)}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("confidence")}: {match.confidence}%
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {result.notes.map((note) => (
              <li key={note}>{m(note)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </AppShell>
  );
}
