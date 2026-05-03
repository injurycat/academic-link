"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { AlertTriangle, Clock, Eye, Send, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import type { Question, ResponseAnswer, FraudMetadata } from "@/lib/types";

// ── Anti-Fraud Constants (spec: questions * 3s, tab_switch > 3) ─

const MIN_TIME_PER_QUESTION_S = 3;
const MAX_TAB_SWITCH_COUNT = 3;

// ── Component ─────────────────────────────────────────

interface SurveyCollectorProps {
  surveyId: string;
  questions: Question[];
  onComplete?: (result: { is_valid: boolean; message: string }) => void;
}

export default function SurveyCollector({
  surveyId,
  questions,
  onComplete,
}: SurveyCollectorProps) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [currentStep, setCurrentStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ is_valid: boolean; message: string } | null>(null);

  // Anti-fraud state
  const questionTimings = useRef<number[]>([]);
  const questionStartTime = useRef<number>(Date.now());
  const focusLossCount = useRef(0);
  const [showFraudWarning, setShowFraudWarning] = useState(false);
  const [fraudReasons, setFraudReasons] = useState<string[]>([]);

  // Track focus loss
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        focusLossCount.current += 1;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  // Track question timing
  useEffect(() => {
    questionStartTime.current = Date.now();
  }, [currentStep]);

  const recordTiming = useCallback(() => {
    const elapsed = Date.now() - questionStartTime.current;
    questionTimings.current[currentStep] = elapsed;
  }, [currentStep]);

  // ── Answer Handlers ─────────────────────────────────

  const setAnswer = (questionId: string, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const toggleCheckbox = (questionId: string, option: string) => {
    setAnswers((prev) => {
      const current = (prev[questionId] as string[]) ?? [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [questionId]: next };
    });
  };

  // ── Logic Check Validation ──────────────────────────

  const validateLogicChecks = (): string[] => {
    const reasons: string[] = [];
    for (const q of questions) {
      if (q.type === "logic_check" && q.logic_rule) {
        const depAnswer = answers[q.logic_rule.depends_on];
        const expected = q.logic_rule.expected_value;
        const actual = Array.isArray(depAnswer) ? depAnswer[0] : depAnswer;
        if (actual && actual !== expected) {
          reasons.push(`逻辑检查失败：题目关联校验不一致`);
        }
      }
    }
    return reasons;
  };

  // ── Speed Check (spec: total time < questionCount * 3s) ────

  const checkSpeed = (): string[] => {
    const reasons: string[] = [];
    const realQuestions = questions.filter((q) => q.type !== "logic_check");
    const totalTimeMs = questionTimings.current.reduce((a, b) => a + (b || 0), 0);
    const totalTimeS = totalTimeMs / 1000;
    const minTimeS = realQuestions.length * MIN_TIME_PER_QUESTION_S;

    if (totalTimeS < minTimeS && realQuestions.length > 1) {
      reasons.push(
        `答题速度过快（${totalTimeS.toFixed(1)}秒，最低要求${minTimeS}秒）`
      );
    }
    return reasons;
  };

  // ── Tab Switch Check (spec: tab_switch > 3) ─────────

  const checkFocusLoss = (): string[] => {
    const reasons: string[] = [];
    if (focusLossCount.current > MAX_TAB_SWITCH_COUNT) {
      reasons.push(`频繁切换标签页（${focusLossCount.current}次）`);
    }
    return reasons;
  };

  // ── Build Fraud Metadata ────────────────────────────

  const buildFraudMetadata = (): FraudMetadata => {
    const speedReasons = checkSpeed();
    const logicReasons = validateLogicChecks();
    const focusReasons = checkFocusLoss();
    const suspiciousReasons = [...speedReasons, ...logicReasons, ...focusReasons];

    return {
      time_per_question_ms: questionTimings.current,
      avg_time_per_question_ms:
        questionTimings.current.reduce((a, b) => a + (b || 0), 0) /
        Math.max(questions.filter((q) => q.type !== "logic_check").length, 1),
      focus_loss_count: focusLossCount.current,
      is_suspicious: suspiciousReasons.length > 0,
      suspicious_reasons: suspiciousReasons,
    };
  };

  // ── Navigation ──────────────────────────────────────

  const canProceed = () => {
    const q = questions[currentStep];
    if (!q || q.type === "logic_check") return true;
    if (q.required === false) return true;
    const answer = answers[q.id];
    if (!answer) return false;
    if (Array.isArray(answer) && answer.length === 0) return false;
    return true;
  };

  const handleNext = () => {
    recordTiming();
    if (currentStep < questions.length - 1) {
      setCurrentStep((s) => s + 1);
    }
  };

  const handlePrev = () => {
    recordTiming();
    if (currentStep > 0) {
      setCurrentStep((s) => s - 1);
    }
  };

  // ── Submit ──────────────────────────────────────────

  const handleSubmit = async () => {
    recordTiming();
    const metadata = buildFraudMetadata();

    if (metadata.is_suspicious) {
      setFraudReasons(metadata.suspicious_reasons);
      setShowFraudWarning(true);
      return;
    }

    await doSubmit(metadata);
  };

  const doSubmit = async (metadata: FraudMetadata) => {
    setSubmitting(true);
    setError(null);

    const responseAnswers: ResponseAnswer[] = questions
      .filter((q) => q.type !== "logic_check")
      .map((q) => ({
        question_id: q.id,
        value: answers[q.id] ?? "",
      }));

    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          survey_id: surveyId,
          answers: responseAnswers,
          time_spent: Math.round(
            questionTimings.current.reduce((a, b) => a + (b || 0), 0) / 1000
          ),
          tab_switch_count: focusLossCount.current,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errMsg = data.error ?? "提交失败";
        setError(errMsg);
        toast.error(errMsg);
        return;
      }

      const resultMsg = data.is_valid
        ? "提交成功！积分已发放。"
        : data.warning ?? "由于答题特征异常，本次提交未计入积分，请保持诚信。";

      if (data.is_valid) {
        toast.success("问卷提交成功！+10 XP");
      } else {
        toast.warning(resultMsg);
      }

      const resultData = { is_valid: data.is_valid, message: resultMsg };
      setResult(resultData);
      setSubmitted(true);
      onComplete?.(resultData);
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Render ──────────────────────────────────────────

  if (submitted && result) {
    return (
      <div className="max-w-2xl mx-auto text-center py-16">
        <div
          className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-6 ${
            result.is_valid ? "bg-green-100 text-green-600" : "bg-amber-100 text-amber-600"
          }`}
        >
          {result.is_valid ? (
            <CheckCircle className="w-8 h-8" />
          ) : (
            <AlertTriangle className="w-8 h-8" />
          )}
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-3">
          {result.is_valid ? "感谢您的参与！" : "提交已记录"}
        </h2>
        <p className="text-slate-600">{result.message}</p>
      </div>
    );
  }

  const currentQ = questions[currentStep];
  const progress = ((currentStep + 1) / questions.length) * 100;

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm text-slate-500 mb-2">
          <span>第 {currentStep + 1} / {questions.length} 题</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Anti-fraud indicators */}
      <div className="flex items-center gap-4 mb-4 text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          切换标签: {focusLossCount.current} 次
        </span>
      </div>

      {/* Question Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        {currentQ?.type === "logic_check" ? (
          <div className="text-center py-4">
            <p className="text-sm text-slate-500">逻辑校验中...</p>
          </div>
        ) : (
          <>
            <h3 className="text-lg font-semibold text-slate-900 mb-1">
              {currentQ?.text}
              {currentQ?.required !== false && (
                <span className="text-red-500 ml-1">*</span>
              )}
            </h3>

            <div className="mt-4 space-y-3">
              {currentQ?.type === "text" && (
                <textarea
                  className="w-full p-3 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand resize-none"
                  rows={3}
                  placeholder="请输入您的回答..."
                  value={(answers[currentQ.id] as string) ?? ""}
                  onChange={(e) => setAnswer(currentQ.id, e.target.value)}
                />
              )}

              {currentQ?.type === "radio" &&
                currentQ.options?.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="radio"
                      name={currentQ.id}
                      value={opt}
                      checked={answers[currentQ.id] === opt}
                      onChange={() => setAnswer(currentQ.id, opt)}
                      className="w-4 h-4 text-brand"
                    />
                    <span className="text-sm text-slate-700">{opt}</span>
                  </label>
                ))}

              {currentQ?.type === "checkbox" &&
                currentQ.options?.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      value={opt}
                      checked={((answers[currentQ.id] as string[]) ?? []).includes(opt)}
                      onChange={() => toggleCheckbox(currentQ.id, opt)}
                      className="w-4 h-4 text-brand rounded"
                    />
                    <span className="text-sm text-slate-700">{opt}</span>
                  </label>
                ))}

              {currentQ?.type === "scale" && (
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      onClick={() => setAnswer(currentQ.id, String(n))}
                      className={`w-10 h-10 rounded-lg text-sm font-medium border transition-colors ${
                        answers[currentQ.id] === String(n)
                          ? "bg-brand text-white border-blue-600"
                          : "bg-white text-slate-700 border-slate-300 hover:border-blue-300"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <span className="text-xs text-slate-400 ml-2">1=最低, 5=最高</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Fraud Warning Modal */}
      {showFraudWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 flex items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900">检测到异常行为</h3>
            </div>
            <p className="text-sm text-slate-600 mb-3">
              系统检测到以下异常，提交后将不发放积分并扣除信用分：
            </p>
            <ul className="list-disc list-inside text-sm text-red-600 space-y-1 mb-6">
              {fraudReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button
                onClick={() => setShowFraudWarning(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                返回修改
              </button>
              <button
                onClick={() => {
                  setShowFraudWarning(false);
                  doSubmit(buildFraudMetadata());
                }}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700 transition-colors"
              >
                仍然提交
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={handlePrev}
          disabled={currentStep === 0}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          上一题
        </button>

        {currentStep < questions.length - 1 ? (
          <button
            onClick={handleNext}
            disabled={!canProceed()}
            className="px-4 py-2 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            下一题
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!canProceed() || submitting}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
            {submitting ? "提交中..." : "提交问卷"}
          </button>
        )}
      </div>
    </div>
  );
}
