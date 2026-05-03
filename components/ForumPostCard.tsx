import { MessageCircle, Clock } from "lucide-react";
import VerificationBadge from "./VerificationBadge";
import type { ForumPost } from "@/lib/types";

interface ForumPostCardProps {
  post: ForumPost;
  onClick?: () => void;
}

export default function ForumPostCard({ post, onClick }: ForumPostCardProps) {
  return (
    <div
      onClick={onClick}
      className="p-5 bg-white rounded-xl border border-slate-200 hover:border-brand-light hover:shadow-sm transition-all cursor-pointer"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="text-base font-semibold text-slate-900 line-clamp-2 flex-1">
          {post.title}
        </h3>
        <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full bg-brand-light text-brand">
          {post.category}
        </span>
      </div>

      <p className="text-sm text-slate-500 line-clamp-2 mb-3">{post.content}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-700">
            {post.author?.username ?? "匿名"}
          </span>
          {post.author && (
            <VerificationBadge
              isVerifiedStudent={post.author.is_verified_student}
              selfVerified={post.author.self_verified}
            />
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <MessageCircle className="w-3.5 h-3.5" />
            {post.reply_count}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {new Date(post.created_at).toLocaleDateString("zh-CN")}
          </span>
        </div>
      </div>
    </div>
  );
}
