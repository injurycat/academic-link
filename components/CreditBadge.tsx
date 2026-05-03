import { Award, TrendingUp, Zap } from "lucide-react";

interface CreditBadgeProps {
  creditScore: number;
  xpBalance: number;
}

const levels = [
  { min: 0, label: "新手学者", color: "text-slate-600 bg-slate-100" },
  { min: 50, label: "活跃贡献者", color: "text-green-600 bg-green-100" },
  { min: 200, label: "资深互助者", color: "text-brand bg-brand-light" },
  { min: 500, label: "学术达人", color: "text-purple-600 bg-purple-100" },
  { min: 1000, label: "学术领袖", color: "text-amber-600 bg-amber-100" },
];

function getLevel(xp: number) {
  return [...levels].reverse().find((l) => xp >= l.min) ?? levels[0];
}

export default function CreditBadge({ creditScore, xpBalance }: CreditBadgeProps) {
  const level = getLevel(xpBalance);

  return (
    <div className="bg-gradient-to-br from-brand to-brand-hover rounded-2xl p-6 text-white">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5" />
          <span className="text-sm font-medium opacity-90">信用中心</span>
        </div>
        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${level.color}`}>
          {level.label}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-3">
        <div>
          <div className="text-xs opacity-75 mb-1">信用分</div>
          <div className="text-3xl font-bold">{creditScore}</div>
        </div>
        <div>
          <div className="text-xs opacity-75 mb-1 flex items-center gap-1">
            <Zap className="w-3 h-3" /> 经验值
          </div>
          <div className="text-3xl font-bold">{xpBalance}</div>
        </div>
      </div>
      <div className="flex items-center gap-1 text-sm opacity-75">
        <TrendingUp className="w-3.5 h-3.5" />
        经验值决定等级，信用分影响权益
      </div>
    </div>
  );
}
