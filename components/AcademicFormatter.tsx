"use client";

import { useState, useEffect } from "react";
import { Wand2, FileCode, Table, Loader2, Copy, Check, Lock, FileText } from "lucide-react";
import { toast } from "sonner";

type Mode = "fix" | "to_latex" | "to_html";

const modeConfig: Record<Mode, { label: string; icon: typeof Wand2; description: string }> = {
  fix: {
    label: "修复乱码",
    icon: Wand2,
    description: "识别并修复编码错误、格式混乱的学术文本",
  },
  to_latex: {
    label: "转 LaTeX",
    icon: FileCode,
    description: "将 Markdown 表格和文本转换为 LaTeX 源码",
  },
  to_html: {
    label: "转 HTML 表格",
    icon: Table,
    description: "将 Markdown 表格转换为精美的 HTML 衴格",
  },
};

const FREE_USES_PER_DAY = 2;

export default function AcademicFormatter() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [mode, setMode] = useState<Mode>("fix");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<"markdown" | "latex" | null>(null);
  const [usesToday, setUsesToday] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  // Check credit lock status on mount
  useEffect(() => {
    const checkLock = async () => {
      try {
        const res = await fetch("/api/format/usage");
        if (res.ok) {
          const data = await res.json();
          setUsesToday(data.uses_today ?? 0);
          setIsLocked(data.is_locked ?? false);
        }
      } catch {
        // silently fail — allow usage if check fails
      }
    };
    checkLock();
  }, []);

  const handleFormat = async () => {
    if (!input.trim()) return;
    if (isLocked) {
      setError(`今日免费次数已用完（${FREE_USES_PER_DAY}次/天）。本周完成一份有效问卷可解锁更多次数。`);
      return;
    }

    setLoading(true);
    setError(null);
    setOutput("");

    try {
      const res = await fetch("/api/format", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, mode }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setIsLocked(true);
        }
        setError(data.error ?? "处理失败");
        return;
      }

      setOutput(data.result);
      setUsesToday((prev) => prev + 1);
      if (usesToday + 1 >= FREE_USES_PER_DAY) {
        setIsLocked(true);
      }
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (type: "markdown" | "latex") => {
    const text = type === "latex" ? toLatex(output) : output;
    await navigator.clipboard.writeText(text);
    setCopied(type);
    toast.success(type === "latex" ? "LaTeX 代码已复制" : "Markdown 已复制");
    setTimeout(() => setCopied(null), 2000);
  };

  const toLatex = (text: string): string => {
    // Basic Markdown table → LaTeX tabular conversion
    const lines = text.split("\n");
    const tableLines = lines.filter((l) => l.includes("|"));
    if (tableLines.length < 2) return text;

    const headerCells = tableLines[0]
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    const colCount = headerCells.length;
    const colSpec = "|".concat(Array(colCount).fill("c").join("|")).concat("|");

    const rows = tableLines
      .filter((_, i) => i !== 1) // skip separator
      .map((line) =>
        line
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean)
          .join(" & ")
          .concat(" \\\\")
      );

    return [
      `\\begin{tabular}{${colSpec}}`,
      "\\hline",
      rows[0] ? `${rows[0]} \\hline` : "",
      ...rows.slice(1),
      "\\hline",
      "\\end{tabular}",
    ]
      .filter(Boolean)
      .join("\n");
  };

  const remainingUses = Math.max(0, FREE_USES_PER_DAY - usesToday);

  return (
    <div className="space-y-6">
      {/* Credit Lock Banner */}
      <div
        className={`flex items-center justify-between p-3 rounded-lg border text-sm ${
          isLocked
            ? "bg-red-50 border-red-200 text-red-700"
            : "bg-blue-50 border-blue-200 text-blue-700"
        }`}
      >
        <div className="flex items-center gap-2">
          {isLocked ? <Lock className="w-4 h-4" /> : <Wand2 className="w-4 h-4" />}
          {isLocked ? (
            <span>今日免费次数已用完。完成一份有效问卷可解锁更多使用次数。</span>
          ) : (
            <span>
              今日剩余 <strong>{remainingUses}</strong> / {FREE_USES_PER_DAY} 次免费使用
            </span>
          )}
        </div>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap gap-3">
        {(Object.entries(modeConfig) as [Mode, (typeof modeConfig)[Mode]][]).map(
          ([key, config]) => {
            const Icon = config.icon;
            return (
              <button
                key={key}
                onClick={() => setMode(key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors ${
                  mode === key
                    ? "bg-brand text-white border-brand"
                    : "bg-white text-slate-700 border-slate-300 hover:border-brand-light"
                }`}
              >
                <Icon className="w-4 h-4" />
                {config.label}
              </button>
            );
          }
        )}
      </div>

      <p className="text-sm text-slate-500">{modeConfig[mode].description}</p>

      {/* Editor Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Input */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">输入原文</label>
          <textarea
            className="w-full h-80 p-4 border border-slate-300 rounded-lg text-sm text-slate-900 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent resize-none"
            placeholder={
              mode === "fix"
                ? "粘贴包含乱码或格式混乱的文本..."
                : "粘贴 Markdown 文本（含表格）..."
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>

        {/* Output */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-slate-700">格式化结果</label>
            {output && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy("markdown")}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand transition-colors"
                >
                  {copied === "markdown" ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> 已复制
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> 复制 Markdown
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleCopy("latex")}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand transition-colors"
                >
                  {copied === "latex" ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> 已复制
                    </>
                  ) : (
                    <>
                      <FileCode className="w-3.5 h-3.5" /> 复制 LaTeX
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
          <div className="w-full h-80 p-4 border border-slate-300 rounded-lg text-sm font-mono leading-relaxed bg-slate-50 overflow-auto whitespace-pre-wrap">
            {loading ? (
              <div className="flex items-center justify-center h-full text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                AI 处理中...
              </div>
            ) : output ? (
              output
            ) : (
              <span className="text-slate-400">结果将在此处显示...</span>
            )}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Action Button */}
      <div className="flex justify-center">
        <button
          onClick={handleFormat}
          disabled={!input.trim() || loading || isLocked}
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              处理中...
            </>
          ) : isLocked ? (
            <>
              <Lock className="w-4 h-4" />
              需完成问卷解锁
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              开始格式化
            </>
          )}
        </button>
      </div>
    </div>
  );
}
