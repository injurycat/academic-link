import type { LucideIcon } from "lucide-react";

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
}

export default function FeatureCard({ icon: Icon, title, description, href }: FeatureCardProps) {
  return (
    <a
      href={href}
      className="group block p-6 bg-white rounded-xl border border-slate-200 hover:border-brand-light hover:shadow-lg transition-all duration-200"
    >
      <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-brand-light text-brand group-hover:bg-blue-100 transition-colors mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-semibold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed">{description}</p>
    </a>
  );
}
