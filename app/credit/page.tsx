"use client";

import { useState, useEffect } from "react";
import { ArrowUpRight, ArrowDownRight, Gift, MessageCircle, FileCheck, Loader2, AlertTriangle, Wallet } from "lucide-react";
import { toast } from "sonner";
import CreditBadge from "@/components/CreditBadge";
import type { CreditLedgerEntry, Withdrawal } from "@/lib/types";

export default function CreditPage() {
  const [creditScore, setCreditScore] = useState(100);
  const [xpBalance, setXpBalance] = useState(0);
  const [ledger, setLedger] = useState<CreditLedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [canWithdraw, setCanWithdraw] = useState(false);
  const [monthlyRemaining, setMonthlyRemaining] = useState(50);
  const [withdrawHistory, setWithdrawHistory] = useState<Withdrawal[]>([]);
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("/api/credit");
        if (!res.ok) {
          const data = await res.json();
          setError(data.error ?? "加载失败");
          return;
        }
        const data = await res.json();
        setCreditScore(data.credit_score);
        setXpBalance(data.xp_balance);
        setLedger(data.ledger ?? []);
      } catch {
        setError("网络错误");
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Fetch withdrawal status
    fetch("/api/withdraw")
      .then((r) => r.json())
      .then((data) => {
        setCanWithdraw(data.can_withdraw ?? false);
        setMonthlyRemaining(data.monthly_remaining ?? 50);
        setWithdrawHistory(data.history ?? []);
      })
      .catch(() => {});
  }, []);

  const handleWithdraw = async () => {
    setWithdrawing(true);
    try {
      const res = await fetch("/api/withdraw", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "提现失败");
        return;
      }
      toast.success(data.message ?? "提现成功");
      setXpBalance((prev) => prev - 50);
      setCanWithdraw(false);
      setMonthlyRemaining((prev) => Math.max(0, prev - 0.5));
      setWithdrawHistory((prev) => [data.withdrawal, ...prev]);
    } catch {
      toast.error("网络错误");
    } finally {
      setWithdrawing(false);
    }
  };

  const earnMethods = [
    { icon: MessageCircle, title: "完成问卷", desc: "每题 5 XP，上限 80 XP", points: "+5/题" },
    { icon: FileCheck, title: "义务回答", desc: "完成义务回答获得双倍奖励", points: "+20 XP" },
    { icon: Gift, title: "邀请注册", desc: "邀请非学生用户加入社区", points: "+500 XP" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载中...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-slate-900 mb-8">个人信用中心</h1>

      {error && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2 text-sm text-amber-700">
          <AlertTriangle className="w-4 h-4" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="space-y-6">
          <CreditBadge creditScore={creditScore} xpBalance={xpBalance} />

          {/* Withdrawal Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-brand" />
              XP 提现
            </h2>
            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">兑换比例</span>
                <span className="font-medium text-slate-900">50 XP = 0.5 元</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">本月剩余额度</span>
                <span className="font-medium text-slate-900">{monthlyRemaining.toFixed(1)} 元</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">每月上限</span>
                <span className="font-medium text-slate-900">50 元</span>
              </div>
            </div>
            <button
              onClick={handleWithdraw}
              disabled={!canWithdraw || withdrawing}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {withdrawing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  处理中...
                </>
              ) : (
                <>
                  <Wallet className="w-4 h-4" />
                  提现 0.5 元（-50 XP）
                </>
              )}
            </button>
            {!canWithdraw && xpBalance < 50 && (
              <p className="text-xs text-slate-400 mt-2 text-center">XP 不足 50，无法提现</p>
            )}
            {!canWithdraw && xpBalance >= 50 && monthlyRemaining <= 0 && (
              <p className="text-xs text-slate-400 mt-2 text-center">本月提现额度已用完</p>
            )}
          </div>

          {/* Withdrawal History */}
          {withdrawHistory.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">提现记录</h2>
              <div className="space-y-2">
                {withdrawHistory.map((w) => (
                  <div key={w.id} className="flex items-center justify-between text-sm py-2 border-b border-slate-100 last:border-0">
                    <div>
                      <span className="text-slate-900">{w.cash_amount} 元</span>
                      <span className="text-xs text-slate-400 ml-2">(-{w.xp_amount} XP)</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      w.status === "completed" ? "bg-green-100 text-green-700" :
                      w.status === "pending" ? "bg-amber-100 text-amber-700" :
                      "bg-red-100 text-red-700"
                    }`}>
                      {w.status === "completed" ? "已到账" : w.status === "pending" ? "处理中" : "已拒绝"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">如何获得 XP</h2>
            <div className="space-y-4">
              {earnMethods.map((m) => (
                <div key={m.title} className="flex items-start gap-3">
                  <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-brand-light text-brand shrink-0">
                    <m.icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-900">{m.title}</span>
                      <span className="text-sm font-semibold text-green-600">{m.points}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{m.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">积分明细</h2>
            </div>
            {ledger.length === 0 ? (
              <div className="px-5 py-12 text-center text-slate-400 text-sm">
                暂无积分记录
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {ledger.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 flex items-center justify-center rounded-full ${
                          tx.amount >= 0 ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                        }`}
                      >
                        {tx.amount >= 0 ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownRight className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{tx.description}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {new Date(tx.created_at).toLocaleString("zh-CN")}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-semibold ${
                        tx.amount >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {tx.amount >= 0 ? "+" : ""}{tx.amount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
