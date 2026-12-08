-- KrishiMitra AI — hardening migration
-- 1. CHECK constraints on free-text status/season/soil/water/language columns
--    (defense in depth alongside the zod validation in the server functions).
-- 2. A private storage bucket for disease photos, with RLS-style storage
--    policies so farmers can only touch their own folder.

-- ---------------------------------------------------------------- constraints
ALTER TABLE public.calendar_tasks
  DROP CONSTRAINT IF EXISTS calendar_tasks_status_check;
ALTER TABLE public.calendar_tasks
  ADD CONSTRAINT calendar_tasks_status_check
  CHECK (status IN ('pending', 'done', 'skipped'));

ALTER TABLE public.crop_history
  DROP CONSTRAINT IF EXISTS crop_history_season_check;
ALTER TABLE public.crop_history
  ADD CONSTRAINT crop_history_season_check
  CHECK (season IN ('kharif', 'rabi', 'summer'));

ALTER TABLE public.farms
  DROP CONSTRAINT IF EXISTS farms_soil_type_check;
ALTER TABLE public.farms
  ADD CONSTRAINT farms_soil_type_check
  CHECK (soil_type IN ('black', 'red', 'sandy', 'loamy', 'clay', 'alluvial'));

ALTER TABLE public.farms
  DROP CONSTRAINT IF EXISTS farms_water_availability_check;
ALTER TABLE public.farms
  ADD CONSTRAINT farms_water_availability_check
  CHECK (water_availability IN ('low', 'medium', 'high'));

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_language_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_language_check
  CHECK (language IN ('en', 'hi', 'te'));

ALTER TABLE public.reports
  DROP CONSTRAINT IF EXISTS reports_module_check;
ALTER TABLE public.reports
  ADD CONSTRAINT reports_module_check
  CHECK (module IN ('rotation', 'fertilizer', 'disease', 'calendar'));

-- ------------------------------------------------------------- disease photos
-- Private bucket: farmers upload symptom photos under {user_id}/… and only
-- the owner (or the service role) can read or write them.
INSERT INTO storage.buckets (id, name, public)
VALUES ('disease-photos', 'disease-photos', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "farmer uploads own photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'disease-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "farmer reads own photos"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'disease-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "farmer deletes own photos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'disease-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
