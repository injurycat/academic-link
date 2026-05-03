import { createClient } from "@/lib/supabase/server";
import type { TransactionType } from "@/lib/types";

// ── Reward / Cost Constants ───────────────────────────

const REWARDS = {
  SURVEY_PUBLISH: { xp: -50, credit: 0 },
  FRAUD_PENALTY: { xp: 0, credit: -5 },
  ENDORSEMENT_REGISTRATION: { xp: 500, credit: 0 },
  SELF_VERIFICATION_BONUS: { xp: 50, credit: 0 },
} as const;

const XP_PER_QUESTION = 5;
const MAX_SURVEY_XP = 80;

// ── Core Engine ───────────────────────────────────────

async function applyTransaction(
  userId: string,
  xpDelta: number,
  creditDelta: number,
  transactionType: TransactionType,
  description: string,
  referenceId?: string
) {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("update_xp_and_credits", {
    p_user_id: userId,
    p_xp_delta: xpDelta,
    p_credit_delta: creditDelta,
    p_transaction_type: transactionType,
    p_description: description,
    p_reference_id: referenceId ?? null,
  });

  if (error) {
    throw new Error(`Credit engine error: ${error.message}`);
  }

  return data;
}

// ── Public API ────────────────────────────────────────

export async function awardSurveyCompletion(userId: string, surveyId: string) {
  return applyTransaction(
    userId,
    REWARDS.SURVEY_PUBLISH.xp === -50 ? 10 : 10,
    0,
    "earn",
    "完成问卷奖励",
    surveyId
  );
}

export async function awardSurveyCompletionByQuestions(
  userId: string,
  surveyId: string,
  questionCount: number
) {
  const xp = Math.min(questionCount * XP_PER_QUESTION, MAX_SURVEY_XP);
  return applyTransaction(
    userId,
    xp,
    0,
    "earn",
    `完成问卷奖励（${questionCount}题 × ${XP_PER_QUESTION}XP）`,
    surveyId
  );
}

export async function awardVoluntaryAnswer(userId: string, surveyId: string) {
  return applyTransaction(
    userId,
    20,
    0,
    "earn",
    "义务回答奖励（双倍 XP）",
    surveyId
  );
}

export async function chargeSurveyPublish(userId: string, surveyId: string) {
  return applyTransaction(
    userId,
    REWARDS.SURVEY_PUBLISH.xp,
    REWARDS.SURVEY_PUBLISH.credit,
    "spend",
    "发布问卷扣费",
    surveyId
  );
}

export async function penalizeFraud(userId: string, surveyId: string, reason: string) {
  const supabase = await createClient();

  const result = await applyTransaction(
    userId,
    REWARDS.FRAUD_PENALTY.xp,
    REWARDS.FRAUD_PENALTY.credit,
    "penalty",
    `防作弊惩罚：${reason}`,
    surveyId
  );

  const { error } = await supabase.rpc("joint_liability_penalty", {
    p_endorsee_id: userId,
    p_penalty: 1,
  });

  if (error) {
    console.error("Joint liability penalty failed:", error);
  }

  return result;
}

export async function awardEndorsementRegistrationBonus(
  endorserId: string,
  endorsementId: string
) {
  return applyTransaction(
    endorserId,
    REWARDS.ENDORSEMENT_REGISTRATION.xp,
    REWARDS.ENDORSEMENT_REGISTRATION.credit,
    "earn",
    "邀请注册奖励（500 XP）",
    endorsementId
  );
}

export async function awardSelfVerificationBonus(userId: string) {
  return applyTransaction(
    userId,
    REWARDS.SELF_VERIFICATION_BONUS.xp,
    REWARDS.SELF_VERIFICATION_BONUS.credit,
    "earn",
    "自主认证奖励"
  );
}

export async function chargeWithdrawal(userId: string, xpAmount: number, withdrawalId: string) {
  return applyTransaction(
    userId,
    -xpAmount,
    0,
    "spend",
    `提现扣费（${xpAmount} XP）`,
    withdrawalId
  );
}
