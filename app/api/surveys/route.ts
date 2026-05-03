import { createClient } from "@/lib/supabase/server";
import { chargeSurveyPublish } from "@/lib/credit-engine";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const id = searchParams.get("id");
  const limit = parseInt(searchParams.get("limit") ?? "20", 10);

  // Single survey by ID
  if (id) {
    const { data, error } = await supabase
      .from("surveys")
      .select("*, creator:profiles(id, username, avatar_url)")
      .eq("id", id)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ surveys: [data] });
  }

  let query = supabase
    .from("surveys")
    .select("*, creator:profiles(id, username, avatar_url)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ surveys: data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { title, description, schema, max_responses } = body;

  if (!title || !schema?.length) {
    return NextResponse.json(
      { error: "Title and at least one question are required" },
      { status: 400 }
    );
  }

  // Auto-calculate bounty: 5 XP per question, max 80
  const questionCount = schema.length;
  const bounty_xp = Math.min(questionCount * 5, 80);

  // Check if this is the user's first survey (free publish)
  const { count } = await supabase
    .from("surveys")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", user.id);

  const isFirstSurvey = (count ?? 0) === 0;

  // Only check XP balance and charge if not first survey
  if (!isFirstSurvey) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("xp_balance")
      .eq("id", user.id)
      .single();

    if ((profile?.xp_balance ?? 0) < 50) {
      return NextResponse.json(
        { error: "XP 不足，发布问卷需要 50 XP（首次发布免费）" },
        { status: 400 }
      );
    }
  }

  // Create survey
  const { data: survey, error } = await supabase
    .from("surveys")
    .insert({
      creator_id: user.id,
      title,
      description: description ?? "",
      schema,
      bounty_xp: bounty_xp ?? 10,
      status: "active",
      max_responses: max_responses ?? null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Deduct publishing fee (skip for first survey)
  if (!isFirstSurvey) {
    try {
      await chargeSurveyPublish(user.id, survey.id);
    } catch {
      console.error("Failed to charge survey publish fee for survey:", survey.id);
    }
  }

  return NextResponse.json({ survey, first_survey_free: isFirstSurvey }, { status: 201 });
}
