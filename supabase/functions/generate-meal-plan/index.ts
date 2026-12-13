import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const GROCERY_CATEGORY_KEYWORDS: Record<string, RegExp> = {
  "Protein & Meat": /chicken|beef|pork|lamb|fish|prawn|shrimp|salmon|tuna|egg|tofu|tempeh|seafood|crab|squid|sausage|bacon|mince/i,
  "Vegetables":     /spinach|carrot|onion|garlic|tomato|broccoli|cabbage|lettuce|cucumber|celery|capsicum|pepper|mushroom|corn|pumpkin|eggplant|bok choy|kangkung|bendi|leek|ginger|chilli|lemongrass|pandan|galangal|daun/i,
  "Grains & Carbs": /rice|bread|pasta|noodle|flour|oat|cereal|roti|tortilla|quinoa|barley|wheat|bihun|vermicelli|soba/i,
  "Dairy & Eggs":   /milk|cheese|yogurt|butter|cream|margarine|ghee|egg/i,
  "Fruits":         /apple|banana|orange|mango|grape|strawberry|watermelon|papaya|pineapple|kiwi|lemon|lime|avocado|berry|melon|raisin|cranberry/i,
};

function categoriseIngredient(name: string): string {
  for (const [cat, re] of Object.entries(GROCERY_CATEGORY_KEYWORDS)) {
    if (re.test(name)) return cat;
  }
  return "Condiments & Others";
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

function mealToMealItem(meal: any) {
  return {
    name:         meal.name,
    calories:     meal.nutrition?.calories ?? 0,
    protein:      meal.nutrition?.protein  ?? 0,
    carbs:        meal.nutrition?.carbs    ?? 0,
    fat:          meal.nutrition?.fat      ?? 0,
    ingredients:  (meal.ingredients ?? []).map(
      (i: any) => `${i.quantity}${i.unit ? " " + i.unit : ""} ${i.name}`.trim()
    ),
    prep_time:    `${meal.prep_time ?? 30} min`,
  };
}

// ── AI meal selection via Groq ─────────────────────────────────────────────────

interface AIDaySelection {
  day: string;
  breakfast_id: number;
  lunch_id: number;
  dinner_id: number;
  snack_id: number;
}

async function selectMealsWithAI(
  meals: any[],
  profile: any
): Promise<AIDaySelection[] | null> {
  const groqKey = Deno.env.get("GROQ_API_KEY");
  if (!groqKey) return null;

  const calorieGoal  = profile?.daily_calorie_goal ?? 2000;
  const dietType     = profile?.diet_type ?? "balanced";
  const fitnessGoal  = profile?.fitness_goal ?? "maintenance";

  // Send meal summary (not full data) to keep prompt small
  const mealList = meals
    .map((m: any) => `${m.id}|${m.name}|${m.category}|${m.nutrition?.calories ?? 0}kcal|${(m.dietary_tags ?? []).join(",")}`)
    .join("\n");

  const dayNames = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

  const prompt = `You are a nutrition meal planner. Select a 7-day meal plan from the available meals.

User profile:
- Daily calorie goal: ${calorieGoal} kcal
- Diet type: ${dietType}
- Fitness goal: ${fitnessGoal}

Available meals (id|name|category|calories|tags):
${mealList}

Rules:
- Select exactly 1 breakfast, 1 lunch, 1 dinner, 1 snack per day for all 7 days
- No meal ID can be repeated across the entire 7-day plan
- Aim for daily total close to ${calorieGoal} kcal
- Maximise variety: different proteins, cuisines, and cooking styles each day
- Balance macros across the week

Respond ONLY with a valid JSON array, no explanation, no markdown:
[{"day":"Monday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0},{"day":"Tuesday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0},{"day":"Wednesday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0},{"day":"Thursday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0},{"day":"Friday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0},{"day":"Saturday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0},{"day":"Sunday","breakfast_id":0,"lunch_id":0,"dinner_id":0,"snack_id":0}]`;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${groqKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model:       "llama3-8b-8192",
        messages:    [{ role: "user", content: prompt }],
        temperature: 1.0,
        max_tokens:  600,
      }),
    });

    if (!res.ok) {
      console.error("Groq error:", await res.text());
      return null;
    }

    const data    = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "";

    // Extract JSON array from response (handle any surrounding text)
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return null;

    const parsed: AIDaySelection[] = JSON.parse(jsonMatch[0]);

    // Validate: must have 7 days and all IDs must exist in the meal pool
    const mealIds = new Set(meals.map((m: any) => m.id));
    if (parsed.length !== 7) return null;
    for (const d of parsed) {
      if (!mealIds.has(d.breakfast_id) || !mealIds.has(d.lunch_id) ||
          !mealIds.has(d.dinner_id)    || !mealIds.has(d.snack_id)) {
        return null;
      }
    }

    return parsed;
  } catch (e) {
    console.error("AI selection parse error:", e);
    return null;
  }
}

// ── Random fallback selection ──────────────────────────────────────────────────

function selectMealsRandomly(
  safeMeals: any[],
  monday: Date
): any[] {
  const byCategory = {
    breakfast: shuffle(safeMeals.filter((m: any) => m.category === "breakfast")),
    lunch:     shuffle(safeMeals.filter((m: any) => m.category === "lunch")),
    dinner:    shuffle(safeMeals.filter((m: any) => m.category === "dinner")),
    snack:     shuffle(safeMeals.filter((m: any) => m.category === "snack")),
  };

  const fallback = shuffle(safeMeals);
  if (byCategory.breakfast.length === 0) byCategory.breakfast = fallback;
  if (byCategory.lunch.length     === 0) byCategory.lunch     = fallback;
  if (byCategory.dinner.length    === 0) byCategory.dinner    = fallback;
  if (byCategory.snack.length     === 0) byCategory.snack     = fallback;

  const dayNames = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const usedIds  = new Set<number>();

  function pickUnique(pool: any[]): any {
    const unused = pool.filter((m: any) => !usedIds.has(m.id));
    const src    = unused.length > 0 ? unused : pool;
    const chosen = src[Math.floor(Math.random() * src.length)];
    usedIds.add(chosen.id);
    return chosen;
  }

  return dayNames.map((name, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      day:       name,
      date:      d.toISOString().split("T")[0],
      breakfast: pickUnique(byCategory.breakfast),
      lunch:     pickUnique(byCategory.lunch),
      dinner:    pickUnique(byCategory.dinner),
      snack:     pickUnique(byCategory.snack),
    };
  });
}

// ── Main handler ──────────────────────────────────────────────────────────────

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return jsonResponse({ error: "Unauthorized" }, 401);

    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return jsonResponse({ error: "Unauthorized" }, 401);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json().catch(() => ({}));
    const { regenerate = false } = body;

    // Prefer client-supplied week_start (avoids server/client timezone mismatch)
    // Fall back to server UTC calculation
    let weekStart: string = body.week_start ?? "";
    if (!weekStart) {
      const now    = new Date();
      const day    = now.getDay();
      const monday = new Date(now);
      monday.setDate(now.getDate() - day + (day === 0 ? -6 : 1));
      monday.setHours(0, 0, 0, 0);
      weekStart = monday.toISOString().split("T")[0];
    }

    // Return cached plan if not regenerating
    if (!regenerate) {
      const { data: existing } = await admin
        .from("meal_plans")
        .select("id, plan, created_at")
        .eq("user_id", user.id)
        .eq("week_start", weekStart)
        .maybeSingle();

      if (existing) {
        const { data: grocery } = await admin
          .from("grocery_lists")
          .select("id, items")
          .eq("user_id", user.id)
          .eq("meal_plan_id", existing.id)
          .maybeSingle();
        return jsonResponse({ mealPlan: existing, groceryList: grocery });
      }
    }

    // Fetch user profile
    const { data: profile } = await admin
      .from("profiles")
      .select("daily_calorie_goal, diet_type, allergies, fitness_goal")
      .eq("id", user.id)
      .maybeSingle();

    const dietType: string   = (profile?.diet_type ?? "balanced").toLowerCase();
    const allergies: string[] = profile?.allergies ?? [];

    // Fetch meals
    let mealsQuery = admin.from("meals").select("*").eq("is_active", true);
    if (dietType === "vegan")       mealsQuery = mealsQuery.contains("dietary_tags", ["vegan"]);
    else if (dietType === "vegetarian") mealsQuery = mealsQuery.contains("dietary_tags", ["vegetarian"]);

    const { data: allMeals, error: mealsError } = await mealsQuery;
    if (mealsError || !allMeals || allMeals.length === 0) {
      return jsonResponse({ error: "No meals found in database." }, 500);
    }

    // Filter allergens
    const safeMeals = allergies.length === 0
      ? allMeals
      : allMeals.filter((meal: any) => {
          const text = (meal.ingredients ?? []).map((i: any) => i.name.toLowerCase()).join(" ");
          return !allergies.some((a: string) => text.includes(a.toLowerCase()));
        });

    // ── Try AI selection first, fall back to random ───────────────────────────
    const aiSelection = await selectMealsWithAI(safeMeals, profile);
    const mealById    = new Map(safeMeals.map((m: any) => [m.id, m]));

    // Parse weekStart back into a Date for day-offset calculations
    const mondayDate = new Date(weekStart + "T00:00:00Z");

    let days: any[];

    if (aiSelection) {
      console.log("Using AI meal selection");
      days = aiSelection.map((sel, i) => {
        const d = new Date(mondayDate);
        d.setUTCDate(mondayDate.getUTCDate() + i);
        const date      = d.toISOString().split("T")[0];
        const breakfast = mealById.get(sel.breakfast_id)!;
        const lunch     = mealById.get(sel.lunch_id)!;
        const dinner    = mealById.get(sel.dinner_id)!;
        const snack     = mealById.get(sel.snack_id)!;

        return {
          day:            sel.day,
          date,
          breakfast:      mealToMealItem(breakfast),
          lunch:          mealToMealItem(lunch),
          dinner:         mealToMealItem(dinner),
          snack:          mealToMealItem(snack),
          total_calories: (breakfast.nutrition?.calories ?? 0) + (lunch.nutrition?.calories ?? 0) +
                          (dinner.nutrition?.calories ?? 0)    + (snack.nutrition?.calories ?? 0),
          total_protein:  (breakfast.nutrition?.protein ?? 0) + (lunch.nutrition?.protein ?? 0) +
                          (dinner.nutrition?.protein ?? 0)    + (snack.nutrition?.protein ?? 0),
          total_carbs:    (breakfast.nutrition?.carbs ?? 0) + (lunch.nutrition?.carbs ?? 0) +
                          (dinner.nutrition?.carbs ?? 0)    + (snack.nutrition?.carbs ?? 0),
          total_fat:      (breakfast.nutrition?.fat ?? 0) + (lunch.nutrition?.fat ?? 0) +
                          (dinner.nutrition?.fat ?? 0)    + (snack.nutrition?.fat ?? 0),
          meal_ids: { breakfast: sel.breakfast_id, lunch: sel.lunch_id, dinner: sel.dinner_id, snack: sel.snack_id },
        };
      });
    } else {
      console.log("AI unavailable, using random selection");
      const rawDays = selectMealsRandomly(safeMeals, mondayDate);
      days = rawDays.map((d: any) => ({
        day:            d.day,
        date:           d.date,
        breakfast:      mealToMealItem(d.breakfast),
        lunch:          mealToMealItem(d.lunch),
        dinner:         mealToMealItem(d.dinner),
        snack:          mealToMealItem(d.snack),
        total_calories: (d.breakfast.nutrition?.calories ?? 0) + (d.lunch.nutrition?.calories ?? 0) +
                        (d.dinner.nutrition?.calories ?? 0)    + (d.snack.nutrition?.calories ?? 0),
        total_protein:  (d.breakfast.nutrition?.protein ?? 0) + (d.lunch.nutrition?.protein ?? 0) +
                        (d.dinner.nutrition?.protein ?? 0)    + (d.snack.nutrition?.protein ?? 0),
        total_carbs:    (d.breakfast.nutrition?.carbs ?? 0) + (d.lunch.nutrition?.carbs ?? 0) +
                        (d.dinner.nutrition?.carbs ?? 0)    + (d.snack.nutrition?.carbs ?? 0),
        total_fat:      (d.breakfast.nutrition?.fat ?? 0) + (d.lunch.nutrition?.fat ?? 0) +
                        (d.dinner.nutrition?.fat ?? 0)    + (d.snack.nutrition?.fat ?? 0),
        meal_ids: { breakfast: d.breakfast.id, lunch: d.lunch.id, dinner: d.dinner.id, snack: d.snack.id },
      }));
    }

    // ── Grocery list ──────────────────────────────────────────────────────────
    const ingredientMap = new Map<string, { quantity: string; category: string }>();
    for (const d of days) {
      const ids: number[] = Object.values(d.meal_ids);
      for (const id of ids) {
        const meal = mealById.get(id);
        if (!meal) continue;
        for (const ing of (meal.ingredients ?? [])) {
          const key = ing.name.toLowerCase().trim();
          if (!ingredientMap.has(key)) {
            ingredientMap.set(key, {
              quantity: `${ing.quantity}${ing.unit ? " " + ing.unit : ""}`,
              category: categoriseIngredient(ing.name),
            });
          }
        }
      }
    }

    const groceryItems = [...ingredientMap.entries()].map(([name, info]) => ({
      name,
      quantity: info.quantity,
      category: info.category,
      checked:  false,
    }));

    // ── Persist ───────────────────────────────────────────────────────────────
    const { data: savedPlan, error: planError } = await admin
      .from("meal_plans")
      .upsert(
        { user_id: user.id, week_start: weekStart, plan: days },
        { onConflict: "user_id,week_start" }
      )
      .select("id, plan, created_at")
      .single();

    if (planError || !savedPlan) {
      return jsonResponse({ error: "Failed to save meal plan" }, 500);
    }

    const { data: savedGrocery } = await admin
      .from("grocery_lists")
      .upsert(
        { user_id: user.id, meal_plan_id: savedPlan.id, items: groceryItems },
        { onConflict: "user_id,meal_plan_id" }
      )
      .select("id, items")
      .single();

    return jsonResponse({ mealPlan: savedPlan, groceryList: savedGrocery });

  } catch (err) {
    console.error("generate-meal-plan error:", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});

function jsonResponse(body: object, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
