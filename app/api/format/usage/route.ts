import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const FREE_USES_PER_DAY = 2;

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Count today's format usage from credit_ledger
  const { data: todayUsage } = await supabase
    .from("credit_ledger")
    .select("id")
    .eq("user_id", user.id)
    .eq("transaction_type", "spend")
    .like("description", "%排版工具%")
    .gte("created_at", today.toISOString());

  const usesToday = todayUsage?.length ?? 0;

  // Check if user has a valid survey response this week
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const { data: validResponses } = await supabase
    .from("responses")
    .select("id")
    .eq("respondent_id", user.id)
    .eq("is_valid", true)
    .gte("created_at", weekAgo.toISOString());

  const hasValidSurveyThisWeek = (validResponses?.length ?? 0) > 0;
  const maxUses = hasValidSurveyThisWeek ? 999 : FREE_USES_PER_DAY;
  const isLocked = usesToday >= maxUses;

  return NextResponse.json({
    uses_today: usesToday,
    max_uses: maxUses,
    is_locked: isLocked,
    has_valid_survey_this_week: hasValidSurveyThisWeek,
  });
}
