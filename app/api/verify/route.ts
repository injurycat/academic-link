import { createClient } from "@/lib/supabase/server";
import { awardSelfVerificationBonus } from "@/lib/credit-engine";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check if already verified
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_verified_student, self_verified")
    .eq("id", user.id)
    .single();

  if (profile?.is_verified_student || profile?.self_verified) {
    return NextResponse.json(
      { error: "你已完成认证" },
      { status: 400 }
    );
  }

  const body = await request.json();
  const { proof_type, proof_url } = body as { proof_type: string; proof_url?: string };

  if (!proof_type) {
    return NextResponse.json(
      { error: "请选择认证类型" },
      { status: 400 }
    );
  }

  // Update profile
  const { error } = await supabase
    .from("profiles")
    .update({
      self_verified: true,
      role: "verified_external",
      verification_proof_url: proof_url ?? null,
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Award verification bonus
  try {
    await awardSelfVerificationBonus(user.id);
  } catch (e) {
    console.error("Failed to award verification bonus:", e);
  }

  return NextResponse.json({ success: true, bonus_xp: 50 });
}
