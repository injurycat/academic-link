// ── User ──────────────────────────────────────────────

export type UserRole = "student" | "researcher" | "verified_external";

export interface UserProfile {
  id: string;
  username: string;
  avatar_url: string | null;
  credit_score: number;      // 防作弊信用分，初始 100
  xp_balance: number;        // 可消费经验积分，初始 0
  role: UserRole;
  endorsement_id: string | null;
  is_verified_student: boolean;
  self_verified: boolean;
  verification_proof_url: string | null;
  created_at: string;
}

// ── Survey ────────────────────────────────────────────

export type SurveyStatus = "active" | "completed" | "draft";

export interface Question {
  id: string;
  type: "text" | "radio" | "checkbox" | "scale" | "logic_check";
  text: string;
  options?: string[];
  required?: boolean;
  logic_rule?: {
    depends_on: string;
    expected_value: string;
  };
}

export interface Survey {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  schema: Question[];
  bounty_xp: number;
  status: SurveyStatus;
  max_responses: number | null;
  created_at: string;
  creator?: UserProfile;
}

// ── Response (答卷) ───────────────────────────────────

export interface ResponseAnswer {
  question_id: string;
  value: string | string[];
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  respondent_id: string;
  answers: ResponseAnswer[];
  time_spent: number;          // 答题耗时秒数
  tab_switch_count: number;    // 切屏次数
  is_valid: boolean;           // AI 防作弊判定结果
  created_at: string;
}

// ── Endorsement (引路人) ──────────────────────────────

export type EndorsementStatus = "pending" | "active" | "revoked";

export interface Endorsement {
  id: string;
  endorser_id: string;
  endorsee_email: string;
  endorsee_id: string | null;
  status: EndorsementStatus;
  invite_token: string;
  proof_url: string | null;
  relationship: string;
  created_at: string;
  activated_at: string | null;
  endorser?: UserProfile;
  endorsee?: UserProfile;
}

// ── Anti-Fraud Metadata ───────────────────────────────

export interface FraudMetadata {
  time_per_question_ms: number[];
  avg_time_per_question_ms: number;
  focus_loss_count: number;
  is_suspicious: boolean;
  suspicious_reasons: string[];
}

// ── Credit Ledger (积分流水) ──────────────────────────

export type TransactionType = "earn" | "spend" | "penalty";

export interface CreditLedgerEntry {
  id: string;
  user_id: string;
  amount: number;
  transaction_type: TransactionType;
  description: string;
  reference_id: string | null;
  created_at: string;
}

// ── Withdrawal (提现) ──────────────────────────────────

export interface Withdrawal {
  id: string;
  user_id: string;
  xp_amount: number;
  cash_amount: number;
  status: "pending" | "completed" | "rejected";
  created_at: string;
}

// ── Forum (论坛) ───────────────────────────────────────

export interface ForumPost {
  id: string;
  author_id: string;
  title: string;
  content: string;
  category: string;
  reply_count: number;
  created_at: string;
  author?: UserProfile;
}

export interface ForumReply {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
  author?: UserProfile;
}
