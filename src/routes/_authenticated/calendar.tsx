import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field, NativeSelect } from "@/components/agri/Field";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { VoicePickButton } from "@/components/accessibility/VoicePickButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { CROPS, cropLabel, cropOptionLabel, getCrop } from "@/lib/agri/crops";
import { generateCalendar } from "@/lib/agri/calendar";
import { normalizeCropId } from "@/lib/agri/crop-id";
import { clearCalendar, listTasks, saveCalendar, updateTaskStatus } from "@/lib/krishi.functions";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "Smart Crop Calendar | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Generate a season-long task calendar from your sowing date — irrigation, weeding, fertiliser and harvest.",
      },
      { property: "og:title", content: "Smart Crop Calendar | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Every farming task on the right day, from sowing to harvest.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function Page() {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const fetchTasks = useServerFn(listTasks);
  const create = useServerFn(saveCalendar);
  const setStatus = useServerFn(updateTaskStatus);
  const clear = useServerFn(clearCalendar);

  const [cropId, setCropId] = useState("rice");
  const [sowingDate, setSowingDate] = useState(today());

  const tasksQuery = useQuery({ queryKey: ["tasks"], queryFn: () => fetchTasks() });

  const generate = useMutation({
    mutationFn: async () => {
      const drafts = generateCalendar(cropId, sowingDate);
      return create({ data: { crop: cropId, tasks: drafts } });
    },
    onSuccess: () => {
      toast.success(t("saved"));
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : t("errorGeneric")),
  });

  const mark = useMutation({
    mutationFn: (id: string) => setStatus({ data: { id, status: "done" as const } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks"] }),
    onError: () => toast.error(t("errorGeneric")),
  });

  const removeCrop = useMutation({
    mutationFn: (crop: string) => clear({ data: { crop } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks"] }),
    onError: () => toast.error(t("errorGeneric")),
  });

  const tasks = tasksQuery.data ?? [];
  const crops = [...new Set(tasks.map((task) => task.crop))];

  return (
    <AppShell title={t("calendar")} description={t("calendarDesc")}>
      <div className="surface-card grid gap-4 p-5 sm:grid-cols-3">
        <Field label={t("crop")} htmlFor="cropId">
          <div className="flex items-center gap-2">
            <NativeSelect id="cropId" value={cropId} onChange={setCropId}>
              {CROPS.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {cropOptionLabel(crop, language)}
                </option>
              ))}
            </NativeSelect>
            <VoicePickButton kind="crop" onPick={setCropId} label={t("crop")} />
          </div>
        </Field>
        <Field label={t("sowingDate")} htmlFor="sowingDate">
          <Input
            id="sowingDate"
            type="date"
            value={sowingDate}
            onChange={(event) => setSowingDate(event.target.value)}
          />
        </Field>
        <div className="flex items-end">
          <Button
            size="xl"
            className="w-full sm:w-auto"
            onClick={() => generate.mutate()}
            disabled={generate.isPending}
          >
            {t("generateCalendar")}
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">{t("upcoming")}</h2>
          {tasks.length > 0 ? (
            <ListenButton
              text={tasks
                .slice(0, 10)
                .map((task) => `${task.task_date}, ${t(task.task)}`)
                .join(". ")}
            />
          ) : null}
        </div>
        {tasksQuery.isPending ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noTasks")}</p>
        ) : (
          <div className="space-y-6">
            {crops.map((crop) => (
              <div key={crop}>
                <div className="mb-2 flex items-center gap-3">
                  <h3 className="font-display font-semibold text-foreground">
                    {getCrop(crop) ? cropLabel(getCrop(crop)!, language) : crop}
                  </h3>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeCrop.mutate(crop)}
                    disabled={removeCrop.isPending}
                  >
                    {t("delete")}
                  </Button>
                </div>
                <ul className="space-y-2">
                  {tasks
                    .filter((task) => task.crop === crop)
                    .map((task) => (
                      <li
                        key={task.id}
                        className="surface-card flex flex-wrap items-center gap-3 p-3 text-sm"
                      >
                        <span className="w-24 shrink-0 font-medium text-foreground">
                          {task.task_date}
                        </span>
                        <span className="min-w-40 flex-1">
                          <span className="font-medium text-foreground">{t(task.task)}</span>
                          <span className="block text-xs text-muted-foreground">
                            {t(task.notes)}
                          </span>
                        </span>
                        {task.status === "done" ? (
                          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-secondary-foreground">
                            {t("done")}
                          </span>
                        ) : (
                          <Button
                            variant="outline"
                            className="min-h-11"
                            onClick={() => mark.mutate(task.id)}
                          >
                            {t("markDone")}
                          </Button>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
