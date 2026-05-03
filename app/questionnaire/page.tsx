"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import QuestionnaireCard from "@/components/QuestionnaireCard";
import { createClient } from "@/lib/supabase/client";
import type { Survey } from "@/lib/types";

export default function QuestionnairePage() {
  const router = useRouter();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
    });
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/surveys?status=active&limit=50`);
      const data = await res.json();
      if (res.ok) {
        setSurveys(data.surveys ?? []);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  };

  const filtered = surveys.filter((s) => {
    if (search && !s.title.includes(search) && !s.description.includes(search)) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">问卷广场</h1>
          <p className="text-slate-500 mt-1">浏览并填写学术问卷，帮助研究者完成调研</p>
        </div>
        <button
          onClick={() => {
            if (!userId) {
              toast.error("请先登录");
              router.push("/auth/login");
              return;
            }
            setShowCreate(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover transition-colors"
        >
          <Plus className="w-4 h-4" />
          发布问卷
        </button>
      </div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索问卷标题或关键词..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          />
        </div>
      </div>

      {/* Survey Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          加载中...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-lg mb-2">暂无问卷</p>
          <p className="text-sm">成为第一个发布问卷的人吧！</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((s) => (
            <div
              key={s.id}
              onClick={() => router.push(`/questionnaire/${s.id}`)}
              className="cursor-pointer"
            >
              <QuestionnaireCard
                title={s.title}
                description={s.description}
                bounty_xp={s.bounty_xp}
                status={s.status}
                creator={s.creator?.username ?? "匿名"}
                createdAt={new Date(s.created_at).toLocaleDateString("zh-CN")}
                responseCount={0}
              />
            </div>
          ))}
        </div>
      )}

      {/* Create Survey Modal */}
      {showCreate && <CreateSurveyModal onClose={() => setShowCreate(false)} onCreated={fetchSurveys} />}
    </div>
  );
}

function CreateSurveyModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<{ text: string; type: "radio" | "text" | "scale"; options: string[] }[]>([
    { text: "", type: "radio", options: ["", ""] },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [isFirstSurvey, setIsFirstSurvey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkFirstSurvey = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { count } = await supabase
          .from("surveys")
          .select("id", { count: "exact", head: true })
          .eq("creator_id", user.id);
        setIsFirstSurvey((count ?? 0) === 0);
      } catch {
        // assume not first if check fails
        setIsFirstSurvey(false);
      }
    };
    checkFirstSurvey();
  }, []);

  const addQuestion = () => {
    setQuestions([...questions, { text: "", type: "radio", options: ["", ""] }]);
  };

  const removeQuestion = (i: number) => {
    setQuestions(questions.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("请填写问卷标题");
      return;
    }
    const validQuestions = questions.filter((q) => q.text.trim());
    if (validQuestions.length === 0) {
      toast.error("至少需要一道题目");
      return;
    }

    setSubmitting(true);
    try {
      const schema = validQuestions.map((q, i) => ({
        id: `q${i + 1}`,
        type: q.type,
        text: q.text,
        required: true,
        ...(q.type === "radio" ? { options: q.options.filter((o) => o.trim()) } : {}),
      }));

      const res = await fetch("/api/surveys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, schema }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "发布失败");
        return;
      }

      toast.success(isFirstSurvey ? "问卷发布成功！（首次免费）" : "问卷发布成功！-50 XP");
      onCreated();
      onClose();
    } catch {
      toast.error("网络错误");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900">发布问卷</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">标题 *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="问卷标题"
              className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="问卷描述"
              rows={2}
              className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand resize-none"
            />
          </div>

          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
            <span>答者可获得 <strong>{Math.min(questions.filter(q => q.text.trim()).length * 5, 80)} XP</strong>（每题 5 XP，上限 80 XP）</span>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">题目</label>
            {questions.map((q, i) => (
              <div key={i} className="border border-slate-200 rounded-lg p-3 mb-3">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-medium text-slate-400">Q{i + 1}</span>
                  <select
                    value={q.type}
                    onChange={(e) => {
                      const updated = [...questions];
                      updated[i].type = e.target.value as "radio" | "text" | "scale";
                      setQuestions(updated);
                    }}
                    className="text-xs text-slate-900 border border-slate-300 rounded px-2 py-1"
                  >
                    <option value="radio">单选</option>
                    <option value="text">文本</option>
                    <option value="scale">评分</option>
                  </select>
                  {questions.length > 1 && (
                    <button onClick={() => removeQuestion(i)} className="text-xs text-red-500 ml-auto">
                      删除
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={q.text}
                  onChange={(e) => {
                    const updated = [...questions];
                    updated[i].text = e.target.value;
                    setQuestions(updated);
                  }}
                  placeholder="题目内容"
                  className="w-full px-3 py-1.5 text-sm text-slate-900 border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-brand mb-2"
                />
                {q.type === "radio" && (
                  <div className="space-y-1">
                    {q.options.map((opt, j) => (
                      <input
                        key={j}
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const updated = [...questions];
                          updated[i].options[j] = e.target.value;
                          setQuestions(updated);
                        }}
                        placeholder={`选项 ${j + 1}`}
                        className="w-full px-2 py-1 text-xs text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-brand"
                      />
                    ))}
                    <button
                      onClick={() => {
                        const updated = [...questions];
                        updated[i].options.push("");
                        setQuestions(updated);
                      }}
                      className="text-xs text-brand hover:text-brand-hover"
                    >
                      + 添加选项
                    </button>
                  </div>
                )}
              </div>
            ))}
            <button onClick={addQuestion} className="text-sm text-brand hover:text-brand-hover font-medium">
              + 添加题目
            </button>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 transition-colors"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isFirstSurvey === null ? "发布" : isFirstSurvey ? "发布（首次免费）" : "发布（-50 XP）"}
          </button>
        </div>
      </div>
    </div>
  );
}
