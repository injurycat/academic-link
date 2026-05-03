"use client";

import { useState, useEffect } from "react";
import { LayoutDashboard, Award, Loader2 } from "lucide-react";
import CreditBadge from "@/components/CreditBadge";
import StatSummary from "@/components/dashboard/StatSummary";
import SurveyProgressCard from "@/components/dashboard/SurveyProgressCard";
import TruthfulnessRadar from "@/components/dashboard/TruthfulnessRadar";
import type { Survey, UserProfile } from "@/lib/types";

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [creditRes, surveysRes] = await Promise.all([
          fetch("/api/credit"),
          fetch("/api/surveys?limit=50"),
        ]);

        if (creditRes.ok) {
          const creditData = await creditRes.json();
          setProfile({
            id: "",
            username: "",
            avatar_url: null,
            credit_score: creditData.credit_score,
            xp_balance: creditData.xp_balance,
            role: "student",
            endorsement_id: null,
            is_verified_student: false,
            self_verified: false,
            verification_proof_url: null,
            created_at: "",
          });
        }

        if (surveysRes.ok) {
          const surveysData = await surveysRes.json();
          setSurveys(surveysData.surveys ?? []);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载中...
      </div>
    );
  }

  const surveyItems = surveys.map((s) => ({
    title: s.title,
    current: 0,
    target: s.max_responses ?? 100,
    quality: 80,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-brand-light text-brand">
          <LayoutDashboard className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-900">数据看板</h1>
          <p className="text-slate-500 text-sm">直观展示问卷填写进度与数据真实性评分</p>
        </div>
      </div>

      <div className="mb-8">
        <StatSummary
          totalSurveys={surveys.length}
          totalResponses={0}
          avgQuality={0}
          creditEarned={profile?.xp_balance ?? 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          <CreditBadge
            creditScore={profile?.credit_score ?? 100}
            xpBalance={profile?.xp_balance ?? 0}
          />

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-lg font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Award className="w-5 h-5 text-brand" />
              数据真实性评分
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              基于答题时间、逻辑校验、完成度、稳定性和重复率综合评估
            </p>
            <TruthfulnessRadar
              axes={[
                { label: "时间一致性", value: 0 },
                { label: "逻辑通过率", value: 0 },
                { label: "完成度", value: 0 },
                { label: "稳定性", value: 0 },
                { label: "低重复率", value: 0 },
              ]}
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">问卷填写进度</h3>
            {surveyItems.length > 0 ? (
              <SurveyProgressCard surveys={surveyItems} />
            ) : (
              <p className="text-slate-400 text-sm py-8 text-center">暂无问卷数据</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
