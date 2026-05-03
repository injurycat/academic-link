"use client";

import { useState } from "react";
import { Loader2, Copy, Check, Lock, X } from "lucide-react";
import { toast } from "sonner";

interface ToolPanelProps {
  title: string;
  mode: string;
  onClose: () => void;
  inputLabel?: string;
  placeholder?: string;
  /** For structured input (e.g. citation generator) */
  fields?: { name: string; label: string; placeholder: string; type?: "text" | "textarea" }[];
  /** For format converter: show target format selector */
  showFormatSelector?: boolean;
}

const FREE_USES_PER_DAY = 2;

export default function ToolPanel({
  title,
  mode,
  onClose,
  inputLabel = "输入内容",
  placeholder = "在此输入...",
  fields,
  showFormatSelector,
}: ToolPanelProps) {
  const [text, setText] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [targetFormat, setTargetFormat] = useState("Markdown");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleProcess = async () => {
    let inputText = "";

    if (fields) {
      // Structured input: combine fields into a single prompt
      const parts = fields
        .map((f) => `${f.label}: ${fieldValues[f.name] || ""}`)
        .filter((p) => !p.endsWith(": "));
      if (parts.length === 0) {
        toast.error("请至少填写一项");
        return;
      }
      inputText = parts.join("\n");
    } else {
      if (!text.trim()) {
        toast.error("请输入内容");
        return;
      }
      inputText = text;
    }

    if (showFormatSelector) {
      inputText = `请将以下文本转换为 ${targetFormat} 格式：\n\n${inputText}`;
    }

    setLoading(true);
    setError(null);
    setOutput("");

    try {
      const res = await fetch("/api/format", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText, mode }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setError(data.error ?? "今日免费次数已用完");
        } else {
          setError(data.error ?? "处理失败");
        }
        return;
      }

      setOutput(data.result);
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    toast.success("已复制到剪贴板");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Usage info */}
          <div className="flex items-center gap-2 p-3 rounded-lg border bg-blue-50 border-blue-200 text-blue-700 text-sm">
            <span>每日可免费使用 {FREE_USES_PER_DAY} 次，完成问卷可解锁更多</span>
          </div>

          {/* Input area */}
          {fields ? (
            <div className="space-y-3">
              {fields.map((f) => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-slate-700 mb-1">{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea
                      className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand resize-none"
                      rows={3}
                      placeholder={f.placeholder}
                      value={fieldValues[f.name] || ""}
                      onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                    />
                  ) : (
                    <input
                      type="text"
                      className="w-full px-3 py-2 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand"
                      placeholder={f.placeholder}
                      value={fieldValues[f.name] || ""}
                      onChange={(e) => setFieldValues({ ...fieldValues, [f.name]: e.target.value })}
                    />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">{inputLabel}</label>
              <textarea
                className="w-full h-48 p-4 border border-slate-300 rounded-lg text-sm text-slate-900 font-mono leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent resize-none"
                placeholder={placeholder}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          )}

          {/* Format selector for converter */}
          {showFormatSelector && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">目标格式</label>
              <div className="flex flex-wrap gap-2">
                {["Markdown", "LaTeX", "HTML", "纯文本"].map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setTargetFormat(fmt)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      targetFormat === fmt
                        ? "bg-brand text-white border-brand"
                        : "bg-white text-slate-700 border-slate-300 hover:border-brand-light"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
              {error.includes("次数已用完") && <Lock className="w-4 h-4" />}
              {error}
            </div>
          )}

          {/* Output */}
          {output && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700">处理结果</label>
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-brand transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> 已复制
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> 复制结果
                    </>
                  )}
                </button>
              </div>
              <div className="w-full max-h-80 p-4 border border-slate-300 rounded-lg text-sm font-mono leading-relaxed bg-slate-50 overflow-auto whitespace-pre-wrap">
                {output}
              </div>
            </div>
          )}

          {/* Action button */}
          <div className="flex justify-center pt-2">
            <button
              onClick={handleProcess}
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  AI 处理中...
                </>
              ) : (
                "开始处理"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
