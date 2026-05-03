"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Shield, CheckCircle, Loader2, AlertTriangle, UserPlus } from "lucide-react";

interface InviteInfo {
  id: string;
  endorser: { id: string; username: string; avatar_url: string | null };
  endorsee_email: string;
  relationship: string;
  status: string;
}

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    const fetchInvite = async () => {
      try {
        const res = await fetch(`/api/invite/${token}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "邀请链接无效");
          return;
        }
        setInvite(data.endorsement);
      } catch {
        setError("网络错误，请稍后重试");
      } finally {
        setLoading(false);
      }
    };
    fetchInvite();
  }, [token]);

  const handleAccept = async () => {
    setAccepting(true);
    setError(null);

    try {
      const res = await fetch("/api/invite/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "接受邀请失败");
        return;
      }

      setAccepted(true);
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand mx-auto mb-4" />
        <p className="text-slate-500">加载邀请信息...</p>
      </div>
    );
  }

  if (error && !invite) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 flex items-center justify-center rounded-full bg-red-100 text-red-600 mx-auto mb-6">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-3">邀请无效</h1>
        <p className="text-slate-600">{error}</p>
      </div>
    );
  }

  if (accepted) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 flex items-center justify-center rounded-full bg-green-100 text-green-600 mx-auto mb-6">
          <CheckCircle className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-3">邀请已接受</h1>
        <p className="text-slate-600 mb-6">
          你已成功接受 <strong>{invite?.endorser.username}</strong> 的担保邀请。
          现在你可以参与学术互助活动了。
        </p>
        <button
          onClick={() => router.push("/questionnaire")}
          className="px-6 py-2.5 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover transition-colors"
        >
          开始探索问卷广场
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-20">
      <div className="text-center mb-8">
        <div className="w-16 h-16 flex items-center justify-center rounded-full bg-brand-light text-brand mx-auto mb-6">
          <Shield className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mb-3">担保邀请</h1>
        <p className="text-slate-600">你收到一份来自 AcademicLink 的担保邀请</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">邀请人</span>
            <span className="text-sm font-medium text-slate-900">
              {invite?.endorser.username}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">关系说明</span>
            <span className="text-sm font-medium text-slate-900">
              {invite?.relationship}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">邀请邮箱</span>
            <span className="text-sm font-medium text-slate-900">
              {invite?.endorsee_email}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <p className="text-sm text-blue-700">
          接受邀请后，你将获得社区成员身份，可以参与问卷填写等活动。
          你的行为将与邀请人的信用分关联（连带责任机制）。
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 mb-4">
          {error}
        </div>
      )}

      <button
        onClick={handleAccept}
        disabled={accepting}
        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {accepting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            处理中...
          </>
        ) : (
          <>
            <UserPlus className="w-4 h-4" />
            接受邀请
          </>
        )}
      </button>
    </div>
  );
}
