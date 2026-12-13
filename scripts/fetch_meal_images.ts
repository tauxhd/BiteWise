/**
 * BiteWise — Meal Image Fetch Worker
 *
 * Finds meals with no image and populates them from Pexels (primary)
 * then Unsplash (fallback). Run once after seeding the meals table.
 *
 * Usage:
 *   npx tsx scripts/fetch_meal_images.ts
 *
 * Required env vars (in .env):
 *   SUPABASE_URL          — your Supabase project URL
 *   SUPABASE_SERVICE_ROLE_KEY — service role key (bypasses RLS)
 *   PEXELS_API_KEY        — from pexels.com/api
 *   UNSPLASH_ACCESS_KEY   — from unsplash.com/developers
 *   IMAGE_BATCH_SIZE      — optional, default 20
 */

import { readFileSync } from 'fs';
import { resolve }      from 'path';
import { createClient } from '@supabase/supabase-js';
import { generateSearchTerm } from '../src/services/images/searchTerms';
import { PexelsProvider }    from '../src/services/images/PexelsProvider';
import { UnsplashProvider }  from '../src/services/images/UnsplashProvider';
import type { ImageProvider, ImageResult } from '../src/services/images/ImageProvider';

// ─── Load .env manually (no dotenv dependency needed) ─────────────────────────

function loadEnv(): void {
  try {
    const raw = readFileSync(resolve(process.cwd(), '.env'), 'utf-8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    // .env not found — rely on shell env vars
  }
}

// ─── Logging ──────────────────────────────────────────────────────────────────

function log(level: 'INFO' | 'WARNING' | 'ERROR', msg: string): void {
  const ts = new Date().toISOString().slice(11, 19);
  console.log(`[${ts}] [${level.padEnd(7)}] ${msg}`);
}

// ─── Image retrieval pipeline ─────────────────────────────────────────────────

async function fetchImage(
  query: string,
  providers: ImageProvider[]
): Promise<ImageResult | null> {
  for (const provider of providers) {
    const result = await provider.searchFood(query);
    if (result?.url) return result;
  }
  return null;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  loadEnv();

  const SUPABASE_URL      = process.env.SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
  const SERVICE_ROLE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
  const PEXELS_KEY        = process.env.PEXELS_API_KEY ?? '';
  const UNSPLASH_KEY      = process.env.UNSPLASH_ACCESS_KEY ?? '';
  const BATCH_SIZE        = parseInt(process.env.IMAGE_BATCH_SIZE ?? '20', 10);

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    log('ERROR', 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
    process.exit(1);
  }
  if (!PEXELS_KEY && !UNSPLASH_KEY) {
    log('ERROR', 'At least one of PEXELS_API_KEY or UNSPLASH_ACCESS_KEY is required.');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  const providers: ImageProvider[] = [
    ...(PEXELS_KEY   ? [new PexelsProvider(PEXELS_KEY)]     : []),
    ...(UNSPLASH_KEY ? [new UnsplashProvider(UNSPLASH_KEY)] : []),
  ];

  log('INFO', `Providers: ${providers.map(p => p.name).join(', ')}`);
  log('INFO', `Batch size: ${BATCH_SIZE}`);

  // ── Fetch pending meals ──────────────────────────────────────────────────────
  const { data: meals, error } = await supabase
    .from('meals')
    .select('id, name, category, image_url, image_status, image_search_term')
    .or('image_url.is.null,image_url.eq.,image_status.eq.pending')
    .order('id');

  if (error) {
    log('ERROR', `Failed to fetch meals: ${error.message}`);
    process.exit(1);
  }

  if (!meals || meals.length === 0) {
    log('INFO', 'All meals already have images. Nothing to do.');
    return;
  }

  log('INFO', `Found ${meals.length} meals needing images.`);

  let succeeded = 0, failed = 0;

  // ── Process in batches ───────────────────────────────────────────────────────
  for (let i = 0; i < meals.length; i += BATCH_SIZE) {
    const batch = meals.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(meals.length / BATCH_SIZE);
    log('INFO', `--- Batch ${batchNum}/${totalBatches} (${batch.length} meals) ---`);

    await Promise.all(batch.map(async (meal) => {
      // Use stored search term or generate one
      const searchTerm = meal.image_search_term?.trim() || generateSearchTerm(meal.name);

      log('INFO', `Searching image for "${meal.name}" → query: "${searchTerm}"`);

      const result = await fetchImage(searchTerm, providers);

      if (result) {
        const { error: updateError } = await supabase
          .from('meals')
          .update({
            image_url:          result.url,
            image_search_term:  searchTerm,
            image_provider:     result.provider,
            image_status:       'completed',
            image_last_updated: new Date().toISOString(),
          })
          .eq('id', meal.id);

        if (updateError) {
          log('ERROR', `Failed to save image for "${meal.name}": ${updateError.message}`);
          failed++;
        } else {
          log('INFO', `Found image from ${result.provider} → updated "${meal.name}"`);
          succeeded++;
        }
      } else {
        await supabase
          .from('meals')
          .update({
            image_search_term:  searchTerm,
            image_status:       'failed',
            image_last_updated: new Date().toISOString(),
          })
          .eq('id', meal.id);

        log('ERROR', `No image found for "${meal.name}"`);
        failed++;
      }
    }));

    // Rate-limit pause between batches (Pexels: 200/hr, Unsplash: 50/hr)
    if (i + BATCH_SIZE < meals.length) {
      const pauseMs = UNSPLASH_KEY ? 2500 : 800;
      log('INFO', `Pausing ${pauseMs}ms before next batch...`);
      await new Promise(r => setTimeout(r, pauseMs));
    }
  }

  log('INFO', `Done. Succeeded: ${succeeded}  Failed: ${failed}`);
}

main().catch(err => {
  log('ERROR', String(err));
  process.exit(1);
});
