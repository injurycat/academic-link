import { Clock, Coins, Users } from "lucide-react";

interface QuestionnaireCardProps {
  title: string;
  description: string;
  bounty_xp: number;
  status: "active" | "draft" | "completed";
  creator: string;
  createdAt: string;
  responseCount: number;
}

const statusMap = {
  active: { label: "进行中", color: "bg-green-100 text-green-700" },
  draft: { label: "草稿", color: "bg-slate-100 text-slate-500" },
  completed: { label: "已完成", color: "bg-brand-light text-brand" },
};

export default function QuestionnaireCard({
  title,
  description,
  bounty_xp,
  status,
  creator,
  createdAt,
  responseCount,
}: QuestionnaireCardProps) {
  const { label, color } = statusMap[status];

  return (
    <div className="group block p-5 bg-white rounded-xl border border-slate-200 hover:border-brand-light hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between mb-3">
        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${color}`}>
          {label}
        </span>
        <div className="flex items-center gap-1 text-sm text-amber-600 font-semibold">
          <Coins className="w-4 h-4" />
          +{bounty_xp} XP
        </div>
      </div>
      <h3 className="text-base font-semibold text-slate-900 mb-1.5 group-hover:text-brand transition-colors">
        {title}
      </h3>
      <p className="text-sm text-slate-500 mb-4 line-clamp-2">{description}</p>
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{creator}</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {responseCount}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {createdAt}
          </span>
        </div>
      </div>
    </div>
  );
}
