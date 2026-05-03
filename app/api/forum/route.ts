import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const limit = parseInt(searchParams.get("limit") ?? "30", 10);

  let query = supabase
    .from("forum_posts")
    .select("*, author:profiles(id, username, avatar_url, role, is_verified_student, self_verified)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (category && category !== "all") {
    query = query.eq("category", category);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ posts: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const body = await request.json();
  const { title, content, category } = body;

  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json(
      { error: "标题和内容不能为空" },
      { status: 400 }
    );
  }

  const { data: post, error } = await supabase
    .from("forum_posts")
    .insert({
      author_id: user.id,
      title: title.trim(),
      content: content.trim(),
      category: category ?? "综合讨论",
    })
    .select("*, author:profiles(id, username, avatar_url, role, is_verified_student, self_verified)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ post }, { status: 201 });
}
