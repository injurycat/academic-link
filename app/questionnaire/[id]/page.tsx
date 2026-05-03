"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Coins, Users, Loader2 } from "lucide-react";
import Link from "next/link";
import SurveyCollector from "@/components/SurveyCollector";
import type { Survey } from "@/lib/types";

export default function SurveyDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const fetchSurvey = async () => {
      try {
        const res = await fetch(`/api/surveys?id=${id}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "加载失败");
          return;
        }
        // API returns { surveys: [...] }, find the specific one
        const found = data.surveys?.find((s: Survey) => s.id === id);
        if (found) {
          setSurvey(found);
        } else {
          setError("问卷未找到");
        }
      } catch {
        setError("网络错误");
      } finally {
        setLoading(false);
      }
    };
    fetchSurvey();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载中...
      </div>
    );
  }

  if (error || !survey) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-slate-500 text-lg">{error ?? "问卷未找到"}</p>
        <Link href="/questionnaire" className="text-brand hover:text-brand-hover text-sm mt-4 inline-block">
          返回问卷广场
        </Link>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 flex items-center justify-center rounded-full bg-green-100 text-green-600 mx-auto mb-6">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-3">感谢参与！</h2>
        <p className="text-slate-600 mb-6">你的回答已提交，积分已发放。</p>
        <Link
          href="/questionnaire"
          className="px-6 py-2.5 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover transition-colors"
        >
          继续填写其他问卷
        </Link>
      </div>
    );
  }

  const questions = (survey.schema as unknown as import("@/lib/types").Question[]) ?? [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link
        href="/questionnaire"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        返回问卷广场
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3">{survey.title}</h1>
        <p className="text-slate-600 mb-4">{survey.description}</p>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
          <span className="flex items-center gap-1">
            <Coins className="w-4 h-4 text-amber-500" />
            奖励 +{survey.bounty_xp} XP
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            约 {Math.max(1, Math.round(questions.length * 0.5))} 分钟
          </span>
        </div>
        <div className="mt-2 text-xs text-slate-400">
          发布者：{survey.creator?.username ?? "匿名"} · {questions.length} 道题
        </div>
      </div>

      <SurveyCollector
        surveyId={survey.id}
        questions={questions}
        onComplete={() => setCompleted(true)}
      />
    </div>
  );
}
