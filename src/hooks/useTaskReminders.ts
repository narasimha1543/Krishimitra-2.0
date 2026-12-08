/**
 * Task reminders: toasts today's and tomorrow's pending calendar tasks once
 * per day per set of tasks. Lightweight stand-in for push notifications —
 * works offline-friendly and needs no permission prompt.
 */
import { useEffect, useRef } from "react";
import { toast } from "sonner";

export interface ReminderTask {
  id: string;
  crop: string;
  task: string;
  task_date: string;
  status: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function tomorrowIso(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** Storage key changes with the day + task list, so each day re-notifies. */
function reminderKey(tasks: ReminderTask[]): string {
  const ids = tasks
    .map((task) => task.id)
    .sort()
    .join(",");
  return `krishimitra.reminded.${todayIso()}.${hash(ids)}`;
}

function hash(value: string): string {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return String(h);
}

export function useTaskReminders(
  tasks: ReminderTask[] | undefined,
  t: (key: string) => string,
): void {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current || !tasks || tasks.length === 0) return;

    const today = todayIso();
    const tomorrow = tomorrowIso();
    const due = tasks.filter(
      (task) => task.status !== "done" && (task.task_date === today || task.task_date === tomorrow),
    );
    if (due.length === 0) return;

    let alreadyReminded = false;
    try {
      alreadyReminded = window.localStorage.getItem(reminderKey(due)) === "1";
    } catch {
      alreadyReminded = false;
    }
    if (alreadyReminded) return;

    firedRef.current = true;
    try {
      window.localStorage.setItem(reminderKey(due), "1");
    } catch {
      /* storage blocked — just don't persist the dedupe */
    }

    for (const task of due.slice(0, 4)) {
      const when = task.task_date === today ? t("today") : t("tomorrow");
      toast(when, {
        description: task.task,
        duration: 8000,
      });
    }
  }, [tasks, t]);
}
