/**
 * Module 4 — Smart Crop Calendar.
 *
 * Generates the full task schedule for a crop from its sowing date, scaling the
 * standard activity offsets to the crop's actual duration.
 */
import { getCrop } from "./crops";

export interface CalendarTaskDraft {
  task: string;
  /** ISO date, yyyy-mm-dd. */
  date: string;
  notes: string;
}

/** Activity template positioned as a fraction of the crop's total duration. */
const TEMPLATE: { task: string; at: number; notes: string }[] = [
  { task: "cal.t0", at: 0, notes: "cal.n0" },
  { task: "cal.t1", at: 0.06, notes: "cal.n1" },
  { task: "cal.t2", at: 0.1, notes: "cal.n2" },
  { task: "cal.t3", at: 0.18, notes: "cal.n3" },
  { task: "cal.t4", at: 0.22, notes: "cal.n4" },
  { task: "cal.t5", at: 0.3, notes: "cal.n5" },
  { task: "cal.t6", at: 0.35, notes: "cal.n6" },
  { task: "cal.t7", at: 0.42, notes: "cal.n7" },
  { task: "cal.t8", at: 0.55, notes: "cal.n8" },
  { task: "cal.t9", at: 0.65, notes: "cal.n9" },
  { task: "cal.t10", at: 0.8, notes: "cal.n10" },
  { task: "cal.t11", at: 0.93, notes: "cal.n11" },
  { task: "cal.t12", at: 1, notes: "cal.n12" },
];

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Build the calendar for a crop.
 * @throws Error when the crop is unknown or the sowing date is not a valid ISO date.
 */
export function generateCalendar(cropId: string, sowingDate: string): CalendarTaskDraft[] {
  const crop = getCrop(cropId);
  if (!crop) throw new Error("err.unknownCrop");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sowingDate) || Number.isNaN(Date.parse(sowingDate))) {
    throw new Error("err.sowingDate");
  }

  return TEMPLATE.map((step) => ({
    task: step.task,
    date: addDays(sowingDate, Math.round(step.at * crop.durationDays)),
    notes: step.notes,
  }));
}
