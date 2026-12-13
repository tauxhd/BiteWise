# Migration Setup — Run these commands once

## 1. Apply the schema migration
```
npx supabase db push
```
This creates the `meals` and `nutrition_cache` tables.

## 2. Seed the meal database
Open Supabase Dashboard → SQL Editor, paste and run:
  supabase/seed/meals_seed.sql

Or via CLI:
```
npx supabase db reset
```
(WARNING: db reset drops and recreates all data — only use on dev)

To seed without resetting:
```
! Get-Content .\supabase\seed\meals_seed.sql | npx supabase db execute
```
Or just copy-paste the SQL file contents into the Supabase Dashboard SQL editor.

## 3. Redeploy the Edge Function
```
npx supabase functions deploy generate-meal-plan
```

## 4. Get a free USDA API key (optional but recommended)
Visit: https://fdc.nal.usda.gov/api-guide.html
Replace DEMO_KEY in .env with your key.
DEMO_KEY works but is limited to 30 requests/hour, 50/day.

## What changed
- Spoonacular removed entirely
- Recipes now served from internal `meals` table in Supabase
- Meal plans generated from internal DB (no more AI for meal selection)
- USDA FoodData Central available for ingredient nutrition lookups
- `nutrition_cache` table caches USDA results to minimise API calls
