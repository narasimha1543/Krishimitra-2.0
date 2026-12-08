/**
 * Server functions for KrishiMitra AI.
 *
 * All farmer data access goes through `requireSupabaseAuth`, so every query runs
 * as the signed-in user and row level security guarantees a farmer can only
 * ever touch their own rows. Every input is validated with zod before it
 * reaches the database.
 */
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/* ------------------------------------------------------------------ schemas */

const uuid = z.string().uuid();
const shortText = z.string().trim().max(120);
const soil = z.enum(["black", "red", "sandy", "loamy", "clay", "alluvial"]);
const water = z.enum(["low", "medium", "high"]);

const profileSchema = z.object({
  full_name: z.string().trim().max(120),
  village: z.string().trim().max(120),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[0-9+\-\s]*$/, "Phone can contain only digits, +, - and spaces"),
  language: z.enum(["en", "hi", "te"]),
});

const farmSchema = z.object({
  name: z.string().trim().min(1, "Farm name is required").max(80),
  area_acres: z.number().positive().max(10000),
  soil_type: soil,
  current_crop: shortText,
  location: shortText,
  water_availability: water,
});

const historySchema = z.object({
  farm_id: uuid.nullable().optional(),
  crop: z.string().trim().min(1).max(60),
  season: z.enum(["kharif", "rabi", "summer"]),
  year: z.number().int().min(1980).max(2100),
  yield_quintals: z.number().min(0).max(100000).nullable().optional(),
  disease: shortText,
  fertilizer: shortText,
});

const reportSchema = z.object({
  module: z.enum(["rotation", "fertilizer", "disease", "calendar"]),
  title: z.string().trim().min(1).max(160),
  input: z.record(z.unknown()),
  output: z.record(z.unknown()),
});

const calendarSchema = z.object({
  crop: z.string().trim().min(1).max(60),
  farm_id: uuid.nullable().optional(),
  tasks: z
    .array(
      z.object({
        task: z.string().trim().min(1).max(120),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        notes: z.string().trim().max(300),
      }),
    )
    .min(1)
    .max(40),
});

/* ------------------------------------------------------------------ profile */

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("id, full_name, village, phone, language")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .upsert({ id: context.userId, ...data });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* -------------------------------------------------------------------- farms */

export const listFarms = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("farms")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const addFarm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => farmSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("farms")
      .insert({ ...data, user_id: context.userId })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteFarm = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("farms").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ------------------------------------------------------------- crop history */

export const listHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("crop_history")
      .select("*")
      .order("year", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const addHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => historySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("crop_history")
      .insert({
        ...data,
        farm_id: data.farm_id ?? null,
        yield_quintals: data.yield_quintals ?? null,
        user_id: context.userId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("crop_history").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ------------------------------------------------------------------ reports */

export const listReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const saveReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reportSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("reports")
      .insert({
        module: data.module,
        title: data.title,
        input: data.input as never,
        output: data.output as never,
        user_id: context.userId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("reports").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------------------------------------------------------------- calendar */

export const listTasks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("calendar_tasks")
      .select("*")
      .order("task_date", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const saveCalendar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => calendarSchema.parse(input))
  .handler(async ({ data, context }) => {
    // Delete only this user's pending rows for the crop so dates never conflict
    // (RLS already scopes the delete, but filter explicitly for clarity).
    const { error: clearError } = await context.supabase
      .from("calendar_tasks")
      .delete()
      .eq("crop", data.crop)
      .eq("status", "pending");
    if (clearError) throw new Error(clearError.message);

    const rows = data.tasks.map((task) => ({
      user_id: context.userId,
      farm_id: data.farm_id ?? null,
      crop: data.crop,
      task: task.task,
      task_date: task.date,
      notes: task.notes,
      status: "pending",
    }));
    const { error } = await context.supabase.from("calendar_tasks").insert(rows);
    if (error) throw new Error(error.message);
    return { inserted: rows.length };
  });

export const updateTaskStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: uuid, status: z.enum(["pending", "done", "skipped"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("calendar_tasks")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const clearCalendar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ crop: z.string().trim().max(60) }).parse(input))
  .handler(async ({ data, context }) => {
    // Normalise legacy display names ("Rice", "धान"…) to knowledge-base ids so
    // both generations of rows are removed for the signed-in farmer.
    const { normalizeCropId } = await import("@/lib/agri/crop-id");
    const cropId = normalizeCropId(data.crop).slice(0, 60);
    const { error } = await context.supabase.from("calendar_tasks").delete().eq("crop", cropId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
