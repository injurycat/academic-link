import { createClient } from "@/lib/supabase/server";
import { awardSurveyCompletionByQuestions, penalizeFraud } from "@/lib/credit-engine";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { survey_id, answers, time_spent, tab_switch_count } = body;

  if (!survey_id || !answers?.length) {
    return NextResponse.json(
      { error: "survey_id and answers are required" },
      { status: 400 }
    );
  }

  // Verify survey exists and is active
  const { data: survey } = await supabase
    .from("surveys")
    .select("id, status, creator_id, schema")
    .eq("id", survey_id)
    .single();

  if (!survey) {
    return NextResponse.json({ error: "Survey not found" }, { status: 404 });
  }

  if (survey.status !== "active") {
    return NextResponse.json({ error: "问卷未开放" }, { status: 400 });
  }

  if (survey.creator_id === user.id) {
    return NextResponse.json({ error: "不能提交自己的问卷" }, { status: 400 });
  }

  // Check duplicate
  const { data: existing } = await supabase
    .from("responses")
    .select("id")
    .eq("survey_id", survey_id)
    .eq("respondent_id", user.id)
    .single();

  if (existing) {
    return NextResponse.json({ error: "你已经提交过该问卷" }, { status: 409 });
  }

  // Anti-fraud: spec says time < questions * 3s or tab_switch > 3 → invalid
  const questionCount = (survey.schema as unknown[])?.length ?? 1;
  const minTime = questionCount * 3;
  const suspiciousReasons: string[] = [];

  if (time_spent < minTime) {
    suspiciousReasons.push(`答题速度过快（${time_spent}秒，最低要求${minTime}秒）`);
  }
  if (tab_switch_count > 3) {
    suspiciousReasons.push(`频繁切换标签页（${tab_switch_count}次）`);
  }

  const isValid = suspiciousReasons.length === 0;

  // Insert response
  const { data: response, error } = await supabase
    .from("responses")
    .insert({
      survey_id,
      respondent_id: user.id,
      answers,
      time_spent: time_spent ?? 0,
      tab_switch_count: tab_switch_count ?? 0,
      is_valid: isValid,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Award or penalize
  let creditResult;
  if (isValid) {
    try {
      creditResult = await awardSurveyCompletionByQuestions(user.id, survey_id, questionCount);
    } catch (e) {
      console.error("Failed to award XP:", e);
    }
  } else {
    try {
      creditResult = await penalizeFraud(user.id, survey_id, suspiciousReasons.join("; "));
    } catch (e) {
      console.error("Failed to penalize fraud:", e);
    }
  }

  return NextResponse.json({
    response,
    is_valid: isValid,
    warning: isValid ? null : "由于答题特征异常，本次提交未计入积分，请保持诚信。",
    credit_result: creditResult,
  });
}
