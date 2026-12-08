-- KrishiMitra AI — crop id normalisation
--
-- Calendar rows written before the id normalisation store English display
-- names ("Rice") in calendar_tasks.crop. From now on the app writes stable
-- knowledge-base ids ("rice"). This migration rewrites the legacy rows.
--
-- The mapping must stay in sync with src/lib/agri/crop-id.ts / crops.ts.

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
WHERE crop <> lower(btrim(crop))
   OR lower(btrim(crop)) IN (
     'paddy', 'dhan', 'धान', 'వరి', 'ground nut', 'red gram (tur)', 'red gram',
     'अरहर', 'కంది', 'green gram (moong)', 'green gram', 'मूंग', 'పెసలు',
     'sugar cane', 'मक्का', 'మొక్కజొన్న', 'मूंगफली', 'వేరుశనగ', 'कपास', 'పత్తి',
     'टमाटర', 'టమాటా', 'मिर्च', 'మిరప', 'गेहूँ', 'गेहूं', 'గోధుम', 'प्याज', 'उल्ली',
     'प्याज', 'ఉల్లి', 'सूरजमुखी', 'పొద్దుతిరుగుడు', 'गन्ना', 'చెరకు'
   );
