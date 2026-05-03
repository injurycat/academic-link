import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: post, error } = await supabase
    .from("forum_posts")
    .select("*, author:profiles(id, username, avatar_url, role, is_verified_student, self_verified)")
    .eq("id", id)
    .single();

  if (error || !post) {
    return NextResponse.json({ error: "帖子不存在" }, { status: 404 });
  }

  const { data: replies } = await supabase
    .from("forum_replies")
    .select("*, author:profiles(id, username, avatar_url, role, is_verified_student, self_verified)")
    .eq("post_id", id)
    .order("created_at", { ascending: true });

  return NextResponse.json({ post, replies: replies ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const body = await request.json();
  const { content } = body;

  if (!content?.trim()) {
    return NextResponse.json({ error: "回复内容不能为空" }, { status: 400 });
  }

  // Verify post exists
  const { data: post } = await supabase
    .from("forum_posts")
    .select("id")
    .eq("id", id)
    .single();

  if (!post) {
    return NextResponse.json({ error: "帖子不存在" }, { status: 404 });
  }

  const { data: reply, error } = await supabase
    .from("forum_replies")
    .insert({
      post_id: id,
      author_id: user.id,
      content: content.trim(),
    })
    .select("*, author:profiles(id, username, avatar_url, role, is_verified_student, self_verified)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Increment reply count
  const { data: currentPost } = await supabase
    .from("forum_posts")
    .select("reply_count")
    .eq("id", id)
    .single();

  await supabase
    .from("forum_posts")
    .update({ reply_count: (currentPost?.reply_count ?? 0) + 1 })
    .eq("id", id);

  return NextResponse.json({ reply }, { status: 201 });
}
