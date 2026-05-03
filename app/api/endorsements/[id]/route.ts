import { createClient } from "@/lib/supabase/server";
import { awardEndorsementRegistrationBonus } from "@/lib/credit-engine";
import { NextResponse } from "next/server";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { action, proof_url } = body as { action: "activate" | "revoke"; proof_url?: string };

  if (!action || !["activate", "revoke"].includes(action)) {
    return NextResponse.json(
      { error: "action must be 'activate' or 'revoke'" },
      { status: 400 }
    );
  }

  // Fetch the endorsement
  const { data: endorsement } = await supabase
    .from("endorsements")
    .select("*")
    .eq("id", id)
    .eq("endorser_id", user.id)
    .single();

  if (!endorsement) {
    return NextResponse.json({ error: "Endorsement not found" }, { status: 404 });
  }

  if (endorsement.status === "revoked") {
    return NextResponse.json(
      { error: "已撤销的担保不可恢复" },
      { status: 400 }
    );
  }

  if (action === "activate") {
    if (endorsement.status === "active") {
      return NextResponse.json({ error: "该担保已激活" }, { status: 400 });
    }

    if (!endorsement.proof_url && !proof_url) {
      return NextResponse.json(
        { error: "请先上传证明材料" },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("endorsements")
      .update({
        status: "active",
        activated_at: new Date().toISOString(),
        proof_url: proof_url ?? endorsement.proof_url,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Award registration bonus if endorsee exists
    if (endorsement.endorsee_id) {
      try {
        await awardEndorsementRegistrationBonus(user.id, id);
      } catch (e) {
        console.error("Failed to award registration bonus:", e);
      }
    }

    return NextResponse.json({ endorsement: updated });
  }

  if (action === "revoke") {
    const { data: updated, error } = await supabase
      .from("endorsements")
      .update({ status: "revoked" })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ endorsement: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
