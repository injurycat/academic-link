interface SurveyProgressItem {
  title: string;
  current: number;
  target: number;
  quality: number; // 0-100
}

interface SurveyProgressCardProps {
  surveys: SurveyProgressItem[];
}

export default function SurveyProgressCard({ surveys }: SurveyProgressCardProps) {
  if (surveys.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400 text-sm">
        暂无进行中的问卷
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {surveys.map((s) => {
        const pct = Math.min(Math.round((s.current / s.target) * 100), 100);
        const qualityColor =
          s.quality >= 80
            ? "text-green-600 bg-green-50"
            : s.quality >= 60
            ? "text-amber-600 bg-amber-50"
            : "text-red-500 bg-red-50";

        return (
          <div key={s.title} className="p-4 bg-white rounded-lg border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-slate-900 truncate mr-4">
                {s.title}
              </h4>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${qualityColor}`}>
                质量 {s.quality}%
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs text-slate-500 whitespace-nowrap">
                {s.current}/{s.target}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
