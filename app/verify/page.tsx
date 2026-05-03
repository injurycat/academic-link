"use client";

import { useState, useEffect } from "react";
import { ShieldCheck, Upload, Loader2, CheckCircle, Award } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import VerificationBadge from "@/components/VerificationBadge";

export default function VerifyPage() {
  const [proofType, setProofType] = useState<"work_id" | "professional_cert" | "other">("work_id");
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [isVerifiedStudent, setIsVerifiedStudent] = useState(false);

  useEffect(() => {
    const checkStatus = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_verified_student, self_verified")
        .eq("id", user.id)
        .single();
      setIsVerifiedStudent(profile?.is_verified_student ?? false);
      setVerified(profile?.is_verified_student || profile?.self_verified || false);
    };
    checkStatus();
  }, []);

  const handleVerify = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proof_type: proofType }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "认证失败");
        return;
      }

      setVerified(true);
      toast.success("认证成功！获得 50 XP 奖励");
    } catch {
      toast.error("网络错误");
    } finally {
      setLoading(false);
    }
  };

  if (verified === null) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载中...
      </div>
    );
  }

  if (verified) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 text-green-600 mb-6">
            <CheckCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">已完成认证</h1>
          <div className="flex justify-center mb-4">
            <VerificationBadge isVerifiedStudent={isVerifiedStudent} selfVerified={!isVerifiedStudent} size="md" />
          </div>
          <p className="text-slate-500">
            {isVerifiedStudent
              ? "你已通过学信网认证，可以作为引路人邀请非学生群体加入社区。"
              : "你已完成自主认证，可以正常使用平台所有功能。"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-brand-light text-brand">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">身份认证</h1>
            <p className="text-slate-500">非学生群体可通过自主认证加入社区</p>
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 mb-8">
        <h2 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
          <Award className="w-4 h-4" />
          认证权益
        </h2>
        <ul className="text-sm text-blue-700 space-y-1.5">
          <li>• 认证后获得 <strong>50 XP</strong> 奖励</li>
          <li>• 解锁平台全部功能（问卷发布、工具箱等）</li>
          <li>• 在论坛中显示认证标识</li>
          <li>• 参与学术互助社区</li>
        </ul>
      </div>

      {/* Verification Form */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">选择认证方式</h2>

        <div className="space-y-3 mb-6">
          {[
            { value: "work_id" as const, label: "工牌/工作证明", desc: "上传脱敏的工作证件照片" },
            { value: "professional_cert" as const, label: "专业资质证书", desc: "如医师证、律师证等职业资格证书" },
            { value: "other" as const, label: "其他证明材料", desc: "其他能证明身份的材料" },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setProofType(opt.value)}
              className={`w-full text-left p-4 rounded-lg border transition-colors ${
                proofType === opt.value
                  ? "bg-brand-light border-brand text-brand"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <div className="text-sm font-medium">{opt.label}</div>
              <div className="text-xs opacity-70 mt-0.5">{opt.desc}</div>
            </button>
          ))}
        </div>

        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-6">
          <p className="text-sm text-amber-700">
            <strong>提示：</strong>认证材料仅用于身份验证，不会公开显示。请上传脱敏后的材料（如遮挡身份证号等敏感信息）。
          </p>
        </div>

        <button
          onClick={handleVerify}
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              提交中...
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              提交认证（+50 XP）
            </>
          )}
        </button>
      </div>
    </div>
  );
}
