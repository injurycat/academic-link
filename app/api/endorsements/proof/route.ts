import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const endorsementId = formData.get("endorsement_id") as string | null;

  if (!file || !endorsementId) {
    return NextResponse.json(
      { error: "file and endorsement_id are required" },
      { status: 400 }
    );
  }

  // Verify endorsement belongs to user
  const { data: endorsement } = await supabase
    .from("endorsements")
    .select("id, endorser_id")
    .eq("id", endorsementId)
    .eq("endorser_id", user.id)
    .single();

  if (!endorsement) {
    return NextResponse.json({ error: "Endorsement not found" }, { status: 404 });
  }

  // Validate file type and size
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json(
      { error: "仅支持 JPG、PNG、WebP 格式图片" },
      { status: 400 }
    );
  }

  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return NextResponse.json(
      { error: "文件大小不能超过 5MB" },
      { status: 400 }
    );
  }

  // Upload to Supabase Storage
  const ext = file.name.split(".").pop() ?? "jpg";
  const filePath = `${user.id}/${endorsementId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("endorsement-proofs")
    .upload(filePath, file, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  // Get public URL
  const { data: urlData } = supabase.storage
    .from("endorsement-proofs")
    .getPublicUrl(filePath);

  // Update endorsement with proof URL
  const { data: updated, error: updateError } = await supabase
    .from("endorsements")
    .update({ proof_url: urlData.publicUrl })
    .eq("id", endorsementId)
    .select()
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({
    endorsement: updated,
    proof_url: urlData.publicUrl,
  });
}
