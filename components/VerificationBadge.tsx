import { ShieldCheck, BadgeCheck, ShieldQuestion } from "lucide-react";

interface VerificationBadgeProps {
  isVerifiedStudent?: boolean;
  selfVerified?: boolean;
  size?: "sm" | "md";
}

export default function VerificationBadge({
  isVerifiedStudent = false,
  selfVerified = false,
  size = "sm",
}: VerificationBadgeProps) {
  const iconSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const textSize = size === "sm" ? "text-xs" : "text-sm";

  if (isVerifiedStudent) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium ${textSize}`}>
        <ShieldCheck className={iconSize} />
        学信网认证
      </span>
    );
  }

  if (selfVerified) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium ${textSize}`}>
        <BadgeCheck className={iconSize} />
        已认证
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium ${textSize}`}>
      <ShieldQuestion className={iconSize} />
      未认证
    </span>
  );
}
