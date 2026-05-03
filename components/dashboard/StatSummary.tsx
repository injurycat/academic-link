import { FileText, Users, Star, TrendingUp } from "lucide-react";

interface StatSummaryProps {
  totalSurveys: number;
  totalResponses: number;
  avgQuality: number;
  creditEarned: number;
}

const stats = [
  { key: "totalSurveys" as const, label: "发布问卷", icon: FileText, color: "text-brand" },
  { key: "totalResponses" as const, label: "收到回答", icon: Users, color: "text-green-600" },
  { key: "avgQuality" as const, label: "平均质量", icon: Star, suffix: "%", color: "text-amber-600" },
  { key: "creditEarned" as const, label: "累计积分", icon: TrendingUp, color: "text-purple-600" },
];

export default function StatSummary(props: StatSummaryProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {stats.map((s) => {
        const value = props[s.key];
        return (
          <div
            key={s.key}
            className="bg-white rounded-xl border border-slate-200 p-4 text-center"
          >
            <s.icon className={`w-5 h-5 ${s.color} mx-auto mb-2`} />
            <div className="text-2xl font-bold text-slate-900">
              {value}
              {s.suffix ?? ""}
            </div>
            <div className="text-xs text-slate-400 mt-1">{s.label}</div>
          </div>
        );
      })}
    </div>
  );
}
