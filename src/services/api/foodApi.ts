import axios from 'axios';
import { sanitiseSearchQuery, sanitiseBarcodeInput } from '../security/sanitise';
import { checkRateLimit } from '../security/rateLimit';

const BASE_URL = 'https://world.openfoodfacts.org';

export interface FoodProduct {
  id: string;
  name: string;
  brand: string;
  imageUrl: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  sugar: number;
  sodium: number;
  vitamins: Record<string, number>;
}

function parseProduct(product: any): FoodProduct {
  const nutriments = product.nutriments || {};
  return {
    id: product.id || product._id || '',
    name: product.product_name || product.product_name_en || 'Unknown Product',
    brand: product.brands || '',
    imageUrl: product.image_front_url || product.image_url || '',
    calories: nutriments['energy-kcal_100g'] ?? nutriments['energy-kcal'] ?? 0,
    protein: nutriments.proteins_100g ?? 0,
    carbs: nutriments.carbohydrates_100g ?? 0,
    fat: nutriments.fat_100g ?? 0,
    fibre: nutriments.fiber_100g ?? 0,
    sugar: nutriments.sugars_100g ?? 0,
    sodium: nutriments.sodium_100g ?? 0,
    vitamins: {
      'Vitamin A': nutriments['vitamin-a_100g'] ?? 0,
      'Vitamin C': nutriments['vitamin-c_100g'] ?? 0,
      'Vitamin D': nutriments['vitamin-d_100g'] ?? 0,
      'Vitamin E': nutriments['vitamin-e_100g'] ?? 0,
      'Vitamin K': nutriments['vitamin-k_100g'] ?? 0,
    },
  };
}

export async function searchFood(
  query: string,
  userId: string = 'anonymous'
): Promise<FoodProduct[]> {
  const rateCheck = checkRateLimit(userId, 'search');
  if (!rateCheck.allowed) {
    throw new Error(`Too many requests. Try again in ${Math.ceil((rateCheck.retryAfterMs ?? 0) / 1000)}s`);
  }

  const clean = sanitiseSearchQuery(query);
  if (!clean) return [];

  const { data } = await axios.get(`${BASE_URL}/cgi/search.pl`, {
    params: {
      search_terms: clean,
      search_simple: 1,
      action: 'process',
      json: 1,
      page_size: 20,
      fields: 'id,product_name,product_name_en,brands,image_front_url,image_url,nutriments',
    },
    timeout: 10000,
  });

  return (data.products || [])
    .filter((p: any) => p.product_name || p.product_name_en)
    .map(parseProduct);
}

export async function getFoodByBarcode(
  barcode: string,
  userId: string = 'anonymous'
): Promise<FoodProduct | null> {
  const rateCheck = checkRateLimit(userId, 'barcode');
  if (!rateCheck.allowed) {
    throw new Error(`Too many requests. Try again in ${Math.ceil((rateCheck.retryAfterMs ?? 0) / 1000)}s`);
  }

  const clean = sanitiseBarcodeInput(barcode);
  if (!clean) return null;

  const { data } = await axios.get(
    `${BASE_URL}/api/v0/product/${clean}.json`,
    { timeout: 10000 }
  );

  if (data.status !== 1 || !data.product) return null;
  return parseProduct(data.product);
}