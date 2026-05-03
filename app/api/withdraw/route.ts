import { createClient } from "@/lib/supabase/server";
import { chargeWithdrawal } from "@/lib/credit-engine";
import { NextResponse } from "next/server";

const XP_PER_WITHDRAWAL = 50;
const CASH_PER_WITHDRAWAL = 0.5;
const MONTHLY_LIMIT_CASH = 50;

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get user XP
  const { data: profile } = await supabase
    .from("profiles")
    .select("xp_balance")
    .eq("id", user.id)
    .single();

  // Get monthly withdrawal total
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { data: monthlyWithdrawals } = await supabase
    .from("withdrawals")
    .select("cash_amount")
    .eq("user_id", user.id)
    .gte("created_at", monthStart)
    .in("status", ["pending", "completed"]);

  const monthlyTotal = (monthlyWithdrawals ?? []).reduce((s, w) => s + Number(w.cash_amount), 0);

  // Get withdrawal history
  const { data: history } = await supabase
    .from("withdrawals")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({
    xp_balance: profile?.xp_balance ?? 0,
    monthly_withdrawn: monthlyTotal,
    monthly_remaining: Math.max(0, MONTHLY_LIMIT_CASH - monthlyTotal),
    can_withdraw: (profile?.xp_balance ?? 0) >= XP_PER_WITHDRAWAL && monthlyTotal < MONTHLY_LIMIT_CASH,
    history: history ?? [],
  });
}

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check XP balance
  const { data: profile } = await supabase
    .from("profiles")
    .select("xp_balance")
    .eq("id", user.id)
    .single();

  if ((profile?.xp_balance ?? 0) < XP_PER_WITHDRAWAL) {
    return NextResponse.json(
      { error: `XP 不足，需要 ${XP_PER_WITHDRAWAL} XP` },
      { status: 400 }
    );
  }

  // Check monthly limit
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { data: monthlyWithdrawals } = await supabase
    .from("withdrawals")
    .select("cash_amount")
    .eq("user_id", user.id)
    .gte("created_at", monthStart)
    .in("status", ["pending", "completed"]);

  const monthlyTotal = (monthlyWithdrawals ?? []).reduce((s, w) => s + Number(w.cash_amount), 0);

  if (monthlyTotal >= MONTHLY_LIMIT_CASH) {
    return NextResponse.json(
      { error: `本月提现额度已用完（上限 ${MONTHLY_LIMIT_CASH} 元）` },
      { status: 400 }
    );
  }

  // Create withdrawal record
  const { data: withdrawal, error } = await supabase
    .from("withdrawals")
    .insert({
      user_id: user.id,
      xp_amount: XP_PER_WITHDRAWAL,
      cash_amount: CASH_PER_WITHDRAWAL,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Deduct XP
  try {
    await chargeWithdrawal(user.id, XP_PER_WITHDRAWAL, withdrawal.id);
  } catch (e) {
    console.error("Failed to deduct XP for withdrawal:", e);
    return NextResponse.json({ error: "扣费失败" }, { status: 500 });
  }

  return NextResponse.json({
    withdrawal,
    message: `提现成功！${CASH_PER_WITHDRAWAL} 元将在 1-3 个工作日内到账`,
  });
}
