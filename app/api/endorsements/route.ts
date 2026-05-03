import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: endorsements, error } = await supabase
    .from("endorsements")
    .select(`
      *,
      endorser:profiles!endorser_id(id, username, avatar_url, role),
      endorsee:profiles!endorsee_id(id, username, avatar_url, role)
    `)
    .or(`endorser_id.eq.${user.id},endorsee_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Get invite reward totals
  const { data: inviteEntries } = await supabase
    .from("credit_ledger")
    .select("amount")
    .eq("user_id", user.id)
    .eq("transaction_type", "earn")
    .like("description", "%邀请注册奖励%");

  const totalInviteXp = (inviteEntries ?? []).reduce((s, e) => s + e.amount, 0);

  return NextResponse.json({
    endorsements: endorsements ?? [],
    invite_summary: {
      total_xp: totalInviteXp,
      count: inviteEntries?.length ?? 0,
    },
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_verified_student, role")
    .eq("id", user.id)
    .single();

  if (!profile?.is_verified_student) {
    return NextResponse.json(
      { error: "只有已认证的大学生才能成为引路人" },
      { status: 403 }
    );
  }

  const body = await request.json();
  const { endorsee_email, relationship } = body;

  if (!endorsee_email || !relationship) {
    return NextResponse.json(
      { error: "endorsee_email and relationship are required" },
      { status: 400 }
    );
  }

  const { data: existing } = await supabase
    .from("endorsements")
    .select("id")
    .eq("endorser_id", user.id)
    .eq("endorsee_email", endorsee_email)
    .not("status", "eq", "revoked")
    .single();

  if (existing) {
    return NextResponse.json(
      { error: "你已经邀请过该用户" },
      { status: 409 }
    );
  }

  // Check if endorsee already has an account
  const { data: endorseeProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", endorsee_email.split("@")[0])
    .single();

  const { data: endorsement, error } = await supabase
    .from("endorsements")
    .insert({
      endorser_id: user.id,
      endorsee_email,
      endorsee_id: endorseeProfile?.id ?? null,
      status: "pending",
      relationship,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ endorsement }, { status: 201 });
}
