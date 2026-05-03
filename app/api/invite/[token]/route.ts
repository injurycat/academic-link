import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const supabase = await createClient();

  const { data: endorsement, error } = await supabase
    .from("endorsements")
    .select(`
      *,
      endorser:profiles!endorser_id(id, username, avatar_url)
    `)
    .eq("invite_token", token)
    .single();

  if (error || !endorsement) {
    return NextResponse.json(
      { error: "邀请链接无效或已过期" },
      { status: 404 }
    );
  }

  if (endorsement.status === "revoked") {
    return NextResponse.json(
      { error: "该邀请已被撤销" },
      { status: 400 }
    );
  }

  return NextResponse.json({
    endorsement: {
      id: endorsement.id,
      endorser: endorsement.endorser,
      endorsee_email: endorsement.endorsee_email,
      relationship: endorsement.relationship,
      status: endorsement.status,
    },
  });
}
