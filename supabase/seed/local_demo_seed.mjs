// LOCAL DEV ONLY — demo account + fake data for portfolio screenshots.
// Never run against the hosted project. Usage (local `supabase start` running):
//   SUPABASE_URL=http://127.0.0.1:55721 SUPABASE_SERVICE_ROLE_KEY=<local service key> node supabase/seed/local_demo_seed.mjs
import { createClient } from '@supabase/supabase-js';

// Throwaway test credentials (local dev only)
export const DEMO_USER = { email: 'taux@example.com', password: 'Taux-Demo-2026!', full_name: 'Taux' };
const FRIEND = { email: 'maya@example.com', password: 'Maya-Demo-2026!', full_name: 'Maya Tan' };

const url = process.env.SUPABASE_URL;
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url ?? '')) throw new Error('Refusing: SUPABASE_URL must be local');
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function user(u) {
  const { data, error } = await db.auth.admin.createUser({
    email: u.email, password: u.password, email_confirm: true, user_metadata: { full_name: u.full_name },
  });
  if (error) throw error;
  return data.user.id;
}

const me = await user(DEMO_USER);
const friend = await user(FRIEND);

await db.from('profiles').update({
  username: 'taux', daily_calorie_goal: 2100, daily_protein_goal: 130, daily_carbs_goal: 230, daily_fat_goal: 70,
  weight_kg: 72, height_cm: 175, target_weight_kg: 68, fitness_goal: 'lose', activity_level: 'moderate',
  diet_type: 'balanced', allergies: ['peanuts'],
}).eq('id', me);
await db.from('profiles').update({ username: 'maya' }).eq('id', friend);

// Food logs: today + the past 6 days (local time, UTC+8)
const pad = (n) => String(n).padStart(2, '0');
const day = (offset) => { const d = new Date(); d.setDate(d.getDate() - offset); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const meals = [
  ['Greek Yogurt with Berries', 'Chobani', 'breakfast', 220, 18, 28, 4, 3, '08:10'],
  ['Overnight Oats', '', 'breakfast', 340, 12, 52, 9, 7, '08:20'],
  ['Grilled Chicken Rice Bowl', '', 'lunch', 610, 42, 68, 16, 5, '12:45'],
  ['Banana', '', 'snack', 105, 1, 27, 0, 3, '10:30'],
  ['Salmon with Quinoa & Greens', '', 'dinner', 560, 38, 44, 22, 8, '19:15'],
  ['Protein Shake', 'Optimum Nutrition', 'snack', 160, 25, 6, 2, 1, '16:00'],
];
const logs = [];
for (let o = 0; o < 7; o++) {
  const todays = o === 0 ? [0, 3, 2] : [o % 2 ? 1 : 0, 2, 3, 4, ...(o % 3 ? [5] : [])];
  for (const i of todays) {
    const [food_name, brand, meal_type, calories, protein, carbs, fat, fibre, t] = meals[i];
    const k = 1 + ((o * 7 + i) % 5 - 2) / 20; // vary portions a little
    logs.push({ user_id: me, food_name, brand, meal_type, calories: Math.round(calories * k), protein: Math.round(protein * k),
      carbs: Math.round(carbs * k), fat: Math.round(fat * k), fibre, logged_at: `${day(o)}T${t}:00+08:00` });
  }
}
await db.from('food_logs').insert(logs).throwOnError();

// Meal plan for the current week (Mon..Sun)
const now = new Date(); const dow = now.getDay();
const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow + (dow === 0 ? -6 : 1));
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const M = (name, calories, protein, carbs, fat, prep_time, ingredients) => ({ name, calories, protein, carbs, fat, prep_time, ingredients });
const B = [M('Spinach & Feta Omelette', 380, 26, 6, 27, '10 min', ['3 eggs', 'spinach', 'feta']),
  M('Overnight Oats with Chia', 350, 13, 50, 10, '5 min', ['rolled oats', 'chia seeds', 'almond milk', 'blueberries']),
  M('Avocado Toast & Egg', 410, 17, 36, 22, '10 min', ['wholegrain bread', 'avocado', 'egg'])];
const L = [M('Chicken Quinoa Salad', 520, 41, 45, 17, '20 min', ['chicken breast', 'quinoa', 'cucumber', 'cherry tomatoes']),
  M('Turkey Wholewheat Wrap', 480, 34, 48, 15, '10 min', ['wholewheat tortilla', 'turkey slices', 'lettuce', 'hummus']),
  M('Tofu Brown Rice Bowl', 540, 26, 70, 16, '25 min', ['firm tofu', 'brown rice', 'broccoli', 'soy sauce'])];
const D = [M('Baked Salmon & Sweet Potato', 610, 42, 48, 24, '30 min', ['salmon fillet', 'sweet potato', 'asparagus']),
  M('Beef Stir-fry with Veg', 580, 40, 46, 22, '20 min', ['lean beef', 'bell peppers', 'broccoli', 'brown rice']),
  M('Chicken Curry with Rice', 640, 38, 72, 20, '35 min', ['chicken thigh', 'curry paste', 'coconut milk', 'basmati rice'])];
const S = [M('Apple & Peanut-free Butter', 210, 5, 25, 10, '2 min', ['apple', 'sunflower seed butter']),
  M('Greek Yogurt', 150, 15, 12, 4, '1 min', ['greek yogurt', 'honey'])];
const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const plan = names.map((name, i) => {
  const d = new Date(monday); d.setDate(monday.getDate() + i);
  const m = { breakfast: B[i % 3], lunch: L[(i + 1) % 3], dinner: D[(i + 2) % 3], snack: S[i % 2] };
  const tot = (k) => Object.values(m).reduce((a, x) => a + x[k], 0);
  return { day: name, date: iso(d), ...m, total_calories: tot('calories'), total_protein: tot('protein'), total_carbs: tot('carbs'), total_fat: tot('fat') };
});
const { data: mp } = await db.from('meal_plans').insert({ user_id: me, week_start: iso(monday), plan }).select('id').single().throwOnError();

const G = (name, quantity, category, checked = false) => ({ name, quantity, category, checked });
await db.from('grocery_lists').insert({ user_id: me, meal_plan_id: mp.id, items: [
  G('Chicken breast', '1 kg', 'Meat & Seafood', true), G('Salmon fillet', '4 pcs', 'Meat & Seafood'), G('Lean beef', '500 g', 'Meat & Seafood'),
  G('Eggs', '12', 'Dairy & Eggs', true), G('Greek yogurt', '1 kg', 'Dairy & Eggs'), G('Feta cheese', '200 g', 'Dairy & Eggs'),
  G('Spinach', '2 bags', 'Produce'), G('Sweet potato', '4', 'Produce'), G('Broccoli', '2 heads', 'Produce', true), G('Avocado', '3', 'Produce'),
  G('Blueberries', '2 punnets', 'Produce'), G('Bell peppers', '3', 'Produce'),
  G('Quinoa', '500 g', 'Grains & Bread'), G('Brown rice', '1 kg', 'Grains & Bread'), G('Rolled oats', '1 kg', 'Grains & Bread'), G('Wholegrain bread', '1 loaf', 'Grains & Bread'),
  G('Firm tofu', '2 blocks', 'Pantry'), G('Chia seeds', '250 g', 'Pantry'), G('Almond milk', '1 L', 'Pantry'),
] }).throwOnError();

// Social chat with a friend
const t = (h, m) => `${day(0)}T${pad(h)}:${pad(m)}:00+08:00`;
await db.from('chat_messages').insert([
  { sender_id: friend, receiver_id: me, content: 'Hey! How is the cut going? 💪', created_at: t(11, 2) },
  { sender_id: me, receiver_id: friend, content: 'Pretty good! Down 2kg since last month', created_at: t(11, 5) },
  { sender_id: friend, receiver_id: me, content: 'Nice!! Any good high-protein lunch ideas?', created_at: t(11, 6) },
  { sender_id: me, receiver_id: friend, content: 'The chicken quinoa salad from my meal plan is 41g protein, so good', created_at: t(11, 9) },
  { sender_id: friend, receiver_id: me, content: 'Trying it tomorrow, thanks!', created_at: t(11, 12) },
]).throwOnError();

console.log('seeded', DEMO_USER.email, { logs: logs.length, plan: mp.id });
