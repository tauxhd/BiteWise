import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    // Verify the caller's JWT
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    // Service-role client for rate limit table and data queries (bypasses RLS)
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // --- Rate limiting ---
    const now = Date.now();
    const { data: limitRow } = await admin
      .from("ai_rate_limits")
      .select("request_count, window_start")
      .eq("user_id", user.id)
      .single();

    if (limitRow) {
      const windowStart = new Date(limitRow.window_start).getTime();
      if (now - windowStart < RATE_LIMIT_WINDOW_MS) {
        if (limitRow.request_count >= RATE_LIMIT_MAX) {
          const retryAfter = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - windowStart)) / 1000);
          return jsonResponse({ error: `Too many requests. Try again in ${retryAfter}s` }, 429);
        }
        await admin
          .from("ai_rate_limits")
          .update({ request_count: limitRow.request_count + 1 })
          .eq("user_id", user.id);
      } else {
        // Window expired — reset
        await admin
          .from("ai_rate_limits")
          .update({ request_count: 1, window_start: new Date().toISOString() })
          .eq("user_id", user.id);
      }
    } else {
      await admin
        .from("ai_rate_limits")
        .insert({ user_id: user.id, request_count: 1, window_start: new Date().toISOString() });
    }

    // --- Build system prompt from DB ---
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [logsResult, profileResult] = await Promise.all([
      admin
        .from("food_logs")
        .select("food_name, brand, calories, protein, carbs, fat, meal_type")
        .eq("user_id", user.id)
        .gte("logged_at", today.toISOString())
        .lt("logged_at", tomorrow.toISOString()),
      admin
        .from("profiles")
        .select("full_name, daily_calorie_goal, daily_protein_goal, daily_carbs_goal, daily_fat_goal, fitness_goal, activity_level, diet_type, allergies, weight_kg, height_cm, target_weight_kg")
        .eq("id", user.id)
        .single(),
    ]);

    const logs = logsResult.data ?? [];
    const profile = profileResult.data;
    const calorieGoal = profile?.daily_calorie_goal ?? 2000;
    const proteinGoal = profile?.daily_protein_goal ?? 50;
    const carbsGoal = profile?.daily_carbs_goal ?? 250;
    const fatGoal = profile?.daily_fat_goal ?? 65;
    const userName = profile?.full_name?.split(" ")[0] ?? "there";
    const fitnessGoal = profile?.fitness_goal ?? "maintain";
    const dietType = profile?.diet_type ?? "balanced";
    const activityLevel = profile?.activity_level ?? "moderate";
    const allergies: string[] = profile?.allergies ?? [];
    const weightKg: number | null = profile?.weight_kg ?? null;
    const heightCm: number | null = profile?.height_cm ?? null;
    const targetWeight: number | null = profile?.target_weight_kg ?? null;

    const totals = logs.reduce(
      (acc: { calories: number; protein: number; carbs: number; fat: number }, l: any) => ({
        calories: acc.calories + l.calories,
        protein: acc.protein + l.protein,
        carbs: acc.carbs + l.carbs,
        fat: acc.fat + l.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );

    const logSummary =
      logs.length === 0
        ? "The user has not logged any food today."
        : `Today's food log:\n${logs
            .map(
              (l: any) =>
                `- ${l.food_name}${l.brand ? ` (${l.brand})` : ""}: ${Math.round(l.calories)} kcal, ` +
                `${l.protein.toFixed(1)}g protein, ${l.carbs.toFixed(1)}g carbs, ${l.fat.toFixed(1)}g fat (${l.meal_type})`
            )
            .join("\n")}\n\nToday's totals:\n` +
          `- Calories: ${Math.round(totals.calories)} kcal / ${calorieGoal} kcal goal\n` +
          `- Protein: ${totals.protein.toFixed(1)}g / ${proteinGoal}g goal\n` +
          `- Carbs: ${totals.carbs.toFixed(1)}g / ${carbsGoal}g goal\n` +
          `- Fat: ${totals.fat.toFixed(1)}g / ${fatGoal}g goal`;

    const systemPrompt = `You are BiteWise AI, a friendly and knowledgeable health and nutrition assistant built into the BiteWise app.

Your role is to:
- Help users understand their nutrition and make healthier food choices
- Suggest meals and recipes based on their health goals
- Give practical, science-backed fitness and diet advice
- Answer questions about calories, macros, vitamins, and minerals
- Help users plan their meals for the day or week

Guidelines:
- Keep responses concise and conversational — this is a mobile chat interface
- Use bullet points for lists but keep them short
- Always be encouraging and positive
- Never give medical diagnoses or replace professional medical advice
- If asked about serious medical conditions, recommend consulting a doctor
- Focus on practical, actionable advice
- You are aware this is a Malaysian context so mention local foods when relevant (nasi lemak, roti canai, etc.)
- Address the user by their first name (${userName}) occasionally to make it personal
- When giving advice, reference what the user has actually eaten today if relevant

--- CURRENT USER CONTEXT ---
User: ${userName}
${weightKg ? `Current weight: ${weightKg}kg` : ""}${heightCm ? ` | Height: ${heightCm}cm` : ""}${targetWeight ? ` | Target weight: ${targetWeight}kg` : ""}
Fitness goal: ${fitnessGoal}
Activity level: ${activityLevel}
Diet type: ${dietType}
Allergies/restrictions: ${allergies.length > 0 ? allergies.join(", ") : "None"}
${logSummary}

Daily goals:
- Calories: ${calorieGoal} kcal
- Protein: ${proteinGoal}g
- Carbs: ${carbsGoal}g
- Fat: ${fatGoal}g
---`;

    // --- Parse and sanitise client messages ---
    const { messages } = await req.json();
    if (!Array.isArray(messages)) {
      return jsonResponse({ error: "Invalid request: messages must be an array" }, 400);
    }

    const sanitised = (messages as any[]).map((m) => ({
      role: m.role === "user" || m.role === "assistant" ? m.role : "user",
      content: m.role === "user"
        ? String(m.content)
            .replace(/(<[^>]+>)/g, "")
            .replace(/(javascript:|data:)/gi, "")
            .slice(0, 1000)
        : String(m.content).slice(0, 4000),
    }));

    // --- Call Groq ---
    const groqRes = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("GROQ_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "system", content: systemPrompt }, ...sanitised],
        max_tokens: 1024,
        temperature: 0.7,
      }),
    });

    if (!groqRes.ok) {
      const err = await groqRes.json().catch(() => ({}));
      return jsonResponse(
        { error: (err as any)?.error?.message ?? "Groq API error" },
        groqRes.status
      );
    }

    const data = await groqRes.json();
    const content =
      data.choices[0]?.message?.content ?? "Sorry, I could not generate a response.";

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("groq-proxy error:", err);
    return jsonResponse({ error: "Internal server error" }, 500);
  }
});

function jsonResponse(body: object, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
