-- Backfill outings.pitcher_id with real pitchers.id UUIDs.
-- Legacy rows stored a slugified pitcher name (e.g. 'owen-parkinson');
-- new writes store the pitchers.id UUID. pitcher_name is kept for display.

UPDATE public.outings o
SET pitcher_id = p.id::text
FROM public.pitchers p
WHERE o.pitcher_id <> p.id::text
  AND lower(regexp_replace(p.name, '\s+', '-', 'g')) = o.pitcher_id;

-- Index for the new pitcher_id-based lookups
CREATE INDEX IF NOT EXISTS outings_pitcher_id_idx ON public.outings (pitcher_id);
