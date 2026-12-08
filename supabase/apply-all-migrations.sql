-- ============================================================
-- KrishiMitra AI — ALL MIGRATIONS IN ONE FILE
-- Paste this ENTIRE file into Supabase Dashboard → SQL Editor
-- and click Run ONCE. (Combines the 4 files in supabase/migrations/)
-- ============================================================


-- ############################################################
-- PART 1/4 — Tables, RLS policies, triggers, indexes
-- ############################################################

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  village TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile" ON public.profiles FOR ALL TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Farms
CREATE TABLE public.farms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL,
  area_acres NUMERIC(8,2) NOT NULL DEFAULT 1,
  soil_type TEXT NOT NULL DEFAULT 'loamy',
  current_crop TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  water_availability TEXT NOT NULL DEFAULT 'medium',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.farms TO authenticated;
GRANT ALL ON public.farms TO service_role;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own farms" ON public.farms FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Crop history
CREATE TABLE public.crop_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  farm_id UUID REFERENCES public.farms(id) ON DELETE SET NULL,
  crop TEXT NOT NULL,
  season TEXT NOT NULL DEFAULT 'kharif',
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM now()),
  yield_quintals NUMERIC(10,2),
  disease TEXT NOT NULL DEFAULT '',
  fertilizer TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crop_history TO authenticated;
GRANT ALL ON public.crop_history TO service_role;
ALTER TABLE public.crop_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own crop history" ON public.crop_history FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Calendar tasks
CREATE TABLE public.calendar_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  farm_id UUID REFERENCES public.farms(id) ON DELETE SET NULL,
  crop TEXT NOT NULL,
  task TEXT NOT NULL,
  task_date DATE NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendar_tasks TO authenticated;
GRANT ALL ON public.calendar_tasks TO service_role;
ALTER TABLE public.calendar_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own calendar tasks" ON public.calendar_tasks FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Reports
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  module TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  input JSONB NOT NULL DEFAULT '{}'::jsonb,
  output JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own reports" ON public.reports FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER farms_updated_at BEFORE UPDATE ON public.farms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, language)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    COALESCE(NEW.raw_user_meta_data->>'language', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE INDEX farms_user_idx ON public.farms(user_id);
CREATE INDEX crop_history_user_idx ON public.crop_history(user_id);
CREATE INDEX calendar_tasks_user_date_idx ON public.calendar_tasks(user_id, task_date);
CREATE INDEX reports_user_idx ON public.reports(user_id, created_at DESC);


-- ############################################################
-- PART 2/4 — Lock down trigger functions
-- ############################################################

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM anon, authenticated, PUBLIC;


-- ############################################################
-- PART 3/4 — Normalize legacy crop display names to ids
-- (no-op on a fresh database; safe to run)
-- ############################################################

UPDATE public.calendar_tasks
SET crop = CASE lower(btrim(crop))
  WHEN 'rice' THEN 'rice'
  WHEN 'paddy' THEN 'rice'
  WHEN 'dhan' THEN 'rice'
  WHEN 'धान' THEN 'rice'
  WHEN 'వరి' THEN 'rice'
  WHEN 'maize' THEN 'maize'
  WHEN 'मक्का' THEN 'maize'
  WHEN 'మొక్కజొన్న' THEN 'maize'
  WHEN 'groundnut' THEN 'groundnut'
  WHEN 'ground nut' THEN 'groundnut'
  WHEN 'मूंगफली' THEN 'groundnut'
  WHEN 'వేరుశనగ' THEN 'groundnut'
  WHEN 'red gram (tur)' THEN 'redgram'
  WHEN 'red gram' THEN 'redgram'
  WHEN 'redgram' THEN 'redgram'
  WHEN 'अरहर' THEN 'redgram'
  WHEN 'కంది' THEN 'redgram'
  WHEN 'green gram (moong)' THEN 'greengram'
  WHEN 'green gram' THEN 'greengram'
  WHEN 'greengram' THEN 'greengram'
  WHEN 'मूंग' THEN 'greengram'
  WHEN 'పెసలు' THEN 'greengram'
  WHEN 'cotton' THEN 'cotton'
  WHEN 'कपास' THEN 'cotton'
  WHEN 'పత్తి' THEN 'cotton'
  WHEN 'tomato' THEN 'tomato'
  WHEN 'टमाटर' THEN 'tomato'
  WHEN 'టమాటా' THEN 'tomato'
  WHEN 'chilli' THEN 'chilli'
  WHEN 'मिर्च' THEN 'chilli'
  WHEN 'మిరప' THEN 'chilli'
  WHEN 'wheat' THEN 'wheat'
  WHEN 'गेहूँ' THEN 'wheat'
  WHEN 'गेहूं' THEN 'wheat'
  WHEN 'గోధుమ' THEN 'wheat'
  WHEN 'onion' THEN 'onion'
  WHEN 'प्याज' THEN 'onion'
  WHEN 'ఉల్లి' THEN 'onion'
  WHEN 'sunflower' THEN 'sunflower'
  WHEN 'सूरजमुखी' THEN 'sunflower'
  WHEN 'పొద్దుతిరుగుడు' THEN 'sunflower'
  WHEN 'sugarcane' THEN 'sugarcane'
  WHEN 'sugar cane' THEN 'sugarcane'
  WHEN 'गन्ना' THEN 'sugarcane'
  WHEN 'చెరకు' THEN 'sugarcane'
  ELSE crop
END
WHERE lower(btrim(crop)) IN (
  'paddy', 'dhan', 'धान', 'వరి', 'ground nut', 'red gram (tur)', 'red gram',
  'अरहर', 'కంది', 'green gram (moong)', 'green gram', 'मूंग', 'పెసలు',
  'sugar cane', 'मक्का', 'మొక్కజొన్న', 'मूंगफली', 'వేరుశనగ', 'कपास', 'పత్తి',
  'टमाटर', 'టమాటా', 'मिर्च', 'మిరప', 'गेहूँ', 'गेहूं', 'గోధుమ', 'प्याज', 'उल्ली',
  'सूरजमुखी', 'పొద్దుతిరుగుడు', 'गन్నా', 'చెరకు'
);


-- ############################################################
-- PART 4/4 — CHECK constraints + disease photo storage bucket
-- ############################################################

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

-- Private bucket for disease photos (owner-only access)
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
