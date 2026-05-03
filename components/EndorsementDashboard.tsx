"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Shield,
  TrendingUp,
  CheckCircle,
  Clock,
  XCircle,
  Loader2,
  Zap,
  Link2,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import type { Endorsement } from "@/lib/types";

interface InviteSummary {
  total_xp: number;
  count: number;
}

const statusConfig = {
  pending: { label: "待激活", icon: Clock, color: "text-amber-600 bg-amber-50" },
  active: { label: "已激活", icon: CheckCircle, color: "text-green-600 bg-green-50" },
  revoked: { label: "已撤销", icon: XCircle, color: "text-slate-500 bg-slate-50" },
};

export default function EndorsementDashboard() {
  const [endorsements, setEndorsements] = useState<Endorsement[]>([]);
  const [inviteSummary, setInviteSummary] = useState<InviteSummary>({
    total_xp: 0,
    count: 0,
  });
  const [loading, setLoading] = useState(true);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const copyInviteLink = (token: string) => {
    const url = `${window.location.origin}/invite/${token}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    toast.success("邀请链接已复制");
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/endorsements");
      const data = await res.json();
      if (res.ok) {
        setEndorsements(data.endorsements ?? []);
        setInviteSummary(data.invite_summary ?? { total_xp: 0, count: 0 });
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleActivate = async (id: string) => {
    const res = await fetch(`/api/endorsements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "activate" }),
    });
    if (res.ok) {
      toast.success("担保已激活");
      fetchData();
    } else {
      toast.error("激活失败");
    }
  };

  const handleRevoke = async (id: string) => {
    const res = await fetch(`/api/endorsements/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke" }),
    });
    if (res.ok) {
      toast.success("担保已撤销");
      fetchData();
    } else {
      toast.error("撤销失败");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载中...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Invite Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <Zap className="w-5 h-5 text-purple-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-slate-900">{inviteSummary.total_xp}</div>
          <div className="text-xs text-slate-500">邀请奖励 XP</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 text-center">
          <TrendingUp className="w-5 h-5 text-green-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-slate-900">{inviteSummary.count}</div>
          <div className="text-xs text-slate-500">邀请人数</div>
        </div>
      </div>

      {/* Endorsement List */}
      <div>
        <h3 className="text-lg font-semibold text-slate-900 mb-4">我的担保记录</h3>
        {endorsements.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <Shield className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">暂无担保记录</p>
          </div>
        ) : (
          <div className="space-y-3">
            {endorsements.map((e) => {
              const { label, icon: StatusIcon, color } = statusConfig[e.status];
              return (
                <div
                  key={e.id}
                  className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 flex items-center justify-center rounded-full ${color}`}>
                      <StatusIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {e.endorsee?.username ?? e.endorsee_email}
                      </p>
                      <p className="text-xs text-slate-400">
                        {e.relationship} · {new Date(e.created_at).toLocaleDateString("zh-CN")}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${color}`}>
                      {label}
                    </span>
                    {e.invite_token && (
                      <button
                        onClick={() => copyInviteLink(e.invite_token)}
                        className="inline-flex items-center gap-1 text-xs text-brand hover:text-brand-hover font-medium"
                        title="复制邀请链接"
                      >
                        {copiedToken === e.invite_token ? (
                          <>
                            <Copy className="w-3 h-3" /> 已复制
                          </>
                        ) : (
                          <>
                            <Link2 className="w-3 h-3" /> 邀请链接
                          </>
                        )}
                      </button>
                    )}
                    {e.status === "pending" && (
                      <button
                        onClick={() => handleActivate(e.id)}
                        className="text-xs text-green-600 hover:text-green-700 font-medium"
                      >
                        激活
                      </button>
                    )}
                    {e.status === "active" && (
                      <button
                        onClick={() => handleRevoke(e.id)}
                        className="text-xs text-red-500 hover:text-red-600 font-medium"
                      >
                        撤销
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
