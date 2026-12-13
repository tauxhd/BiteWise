-- Add image pipeline columns to meals table
ALTER TABLE meals
  ADD COLUMN IF NOT EXISTS image_search_term   TEXT,
  ADD COLUMN IF NOT EXISTS image_provider      TEXT,
  ADD COLUMN IF NOT EXISTS image_status        TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS image_last_updated  TIMESTAMPTZ;

-- Mark existing rows with empty image_url as pending
UPDATE meals
   SET image_status = 'pending'
 WHERE image_url IS NULL OR image_url = '';

-- Index for the worker to quickly find unprocessed meals
CREATE INDEX IF NOT EXISTS meals_image_status_idx ON meals (image_status);
