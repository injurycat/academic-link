"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Send, Clock, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import VerificationBadge from "@/components/VerificationBadge";
import type { ForumPost, ForumReply } from "@/lib/types";

export default function ForumPostPage() {
  const params = useParams();
  const router = useRouter();
  const postId = params.id as string;

  const [post, setPost] = useState<ForumPost | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
    });
  }, []);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await fetch(`/api/forum/${postId}`);
        const data = await res.json();
        if (res.ok) {
          setPost(data.post);
          setReplies(data.replies ?? []);
        }
      } catch {
        // silently fail
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [postId]);

  const handleReply = async () => {
    if (!userId) {
      toast.error("请先登录");
      router.push("/auth/login");
      return;
    }
    if (!replyContent.trim()) {
      toast.error("请输入回复内容");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/forum/${postId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: replyContent }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "回复失败");
        return;
      }

      setReplies((prev) => [...prev, data.reply]);
      setReplyContent("");
      toast.success("回复成功");
    } catch {
      toast.error("网络错误");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        加载中...
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <p className="text-slate-500">帖子不存在</p>
        <button
          onClick={() => router.push("/forum")}
          className="mt-4 text-sm text-brand hover:text-brand-hover"
        >
          返回论坛
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Back button */}
      <button
        onClick={() => router.push("/forum")}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-brand mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        返回论坛
      </button>

      {/* Post */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h1 className="text-2xl font-bold text-slate-900">{post.title}</h1>
          <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded-full bg-brand-light text-brand">
            {post.category}
          </span>
        </div>

        <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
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
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {new Date(post.created_at).toLocaleString("zh-CN")}
          </span>
        </div>

        <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
          {post.content}
        </div>
      </div>

      {/* Replies */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          回复（{replies.length}）
        </h2>

        {replies.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm">
            暂无回复，快来抢沙发吧！
          </div>
        ) : (
          <div className="space-y-4">
            {replies.map((reply) => (
              <div key={reply.id} className="bg-white rounded-lg border border-slate-200 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-slate-700">
                    {reply.author?.username ?? "匿名"}
                  </span>
                  {reply.author && (
                    <VerificationBadge
                      isVerifiedStudent={reply.author.is_verified_student}
                      selfVerified={reply.author.self_verified}
                    />
                  )}
                  <span className="text-xs text-slate-400">
                    {new Date(reply.created_at).toLocaleString("zh-CN")}
                  </span>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{reply.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reply Input */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <textarea
          value={replyContent}
          onChange={(e) => setReplyContent(e.target.value)}
          placeholder="写下你的回复..."
          rows={4}
          className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand resize-none mb-3"
        />
        <div className="flex justify-end">
          <button
            onClick={handleReply}
            disabled={submitting || !replyContent.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            发表回复
          </button>
        </div>
      </div>
    </div>
  );
}
