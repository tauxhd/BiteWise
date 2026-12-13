-- Meals table: internal recipe/meal database
CREATE TABLE IF NOT EXISTS meals (
  id          SERIAL PRIMARY KEY,
  name        text NOT NULL,
  description text,
  category    text NOT NULL CHECK (category IN ('breakfast','lunch','dinner','snack')),
  ingredients jsonb NOT NULL DEFAULT '[]',
  instructions text[] DEFAULT '{}',
  image_url   text DEFAULT '',
  nutrition   jsonb NOT NULL DEFAULT '{"calories":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"sugar":0}',
  dietary_tags text[] DEFAULT '{}',
  difficulty  text DEFAULT 'medium' CHECK (difficulty IN ('easy','medium','hard')),
  prep_time   integer DEFAULT 30,
  servings    integer DEFAULT 2,
  cuisine     text DEFAULT 'international',
  is_active   boolean DEFAULT true,
  created_at  timestamptz DEFAULT now()
);

ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "meals_read_authenticated" ON meals FOR SELECT TO authenticated USING (true);

-- Nutrition cache: stores USDA lookups so we don't repeat API calls
CREATE TABLE IF NOT EXISTS nutrition_cache (
  id          SERIAL PRIMARY KEY,
  food_name   text UNIQUE NOT NULL,
  calories    numeric DEFAULT 0,
  protein     numeric DEFAULT 0,
  carbs       numeric DEFAULT 0,
  fat         numeric DEFAULT 0,
  fiber       numeric DEFAULT 0,
  sugar       numeric DEFAULT 0,
  usda_fdc_id text,
  per_100g    boolean DEFAULT true,
  cached_at   timestamptz DEFAULT now()
);

ALTER TABLE nutrition_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "nutrition_cache_read"   ON nutrition_cache FOR SELECT TO authenticated USING (true);
CREATE POLICY "nutrition_cache_insert" ON nutrition_cache FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "nutrition_cache_update" ON nutrition_cache FOR UPDATE TO authenticated USING (true);

-- Indexes
CREATE INDEX IF NOT EXISTS meals_category_idx  ON meals (category);
CREATE INDEX IF NOT EXISTS meals_active_idx    ON meals (is_active);
CREATE INDEX IF NOT EXISTS meals_tags_gin_idx  ON meals USING GIN (dietary_tags);
CREATE INDEX IF NOT EXISTS meals_name_idx      ON meals (name);
CREATE INDEX IF NOT EXISTS nutrition_name_idx  ON nutrition_cache (food_name);
