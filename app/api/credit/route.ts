import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("credit_score, xp_balance")
    .eq("id", user.id)
    .single();

  const { data: entries } = await supabase
    .from("credit_ledger")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({
    credit_score: profile?.credit_score ?? 100,
    xp_balance: profile?.xp_balance ?? 0,
    ledger: entries ?? [],
  });
}
