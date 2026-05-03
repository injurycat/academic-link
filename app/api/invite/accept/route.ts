import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { token } = body;

  if (!token) {
    return NextResponse.json({ error: "token is required" }, { status: 400 });
  }

  // Find the endorsement
  const { data: endorsement } = await supabase
    .from("endorsements")
    .select("*")
    .eq("invite_token", token)
    .single();

  if (!endorsement) {
    return NextResponse.json(
      { error: "邀请链接无效" },
      { status: 404 }
    );
  }

  if (endorsement.status === "revoked") {
    return NextResponse.json(
      { error: "该邀请已被撤销" },
      { status: 400 }
    );
  }

  if (endorsement.endorsee_id && endorsement.endorsee_id !== user.id) {
    return NextResponse.json(
      { error: "该邀请链接已被其他用户使用" },
      { status: 400 }
    );
  }

  // Link the user to the endorsement
  const { data: updated, error } = await supabase
    .from("endorsements")
    .update({
      endorsee_id: user.id,
      status: "active",
      activated_at: new Date().toISOString(),
    })
    .eq("id", endorsement.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Update user's endorsement_id in profiles
  await supabase
    .from("profiles")
    .update({ endorsement_id: endorsement.id })
    .eq("id", user.id);

  return NextResponse.json({ endorsement: updated });
}
