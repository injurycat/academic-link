"use client";

import { useState } from "react";
import { FileText, FileCode, Quote, FileOutput, ArrowRight, Sparkles } from "lucide-react";
import AcademicFormatter from "@/components/AcademicFormatter";
import ToolPanel from "@/components/ToolPanel";

type ToolKey = "latex" | "converter" | "citation" | "plagiarism" | "ai_fix" | null;

const tools: {
  key: ToolKey;
  icon: typeof FileCode;
  title: string;
  description: string;
  tag: string;
  tagColor: string;
}[] = [
  {
    key: "latex",
    icon: FileCode,
    title: "LaTeX 模板库",
    description: "提供论文、报告、简历等常用 LaTeX 模板，一键下载使用。",
    tag: "热门",
    tagColor: "bg-red-100 text-red-700",
  },
  {
    key: "converter",
    icon: FileOutput,
    title: "格式转换器",
    description: "支持 Word ↔ LaTeX、Markdown ↔ PDF 等常见学术文档格式互转。",
    tag: "实用",
    tagColor: "bg-brand-light text-brand",
  },
  {
    key: "citation",
    icon: Quote,
    title: "引用生成器",
    description: "自动生成 GB/T 7714、APA、MLA、Chicago 等格式的参考文献引用。",
    tag: "常用",
    tagColor: "bg-green-100 text-green-700",
  },
  {
    key: "plagiarism",
    icon: FileText,
    title: "论文查重预检",
    description: "提交论文草稿，快速检测重复率并标注重复段落。",
    tag: "新功能",
    tagColor: "bg-purple-100 text-purple-700",
  },
  {
    key: "ai_fix",
    icon: Sparkles,
    title: "AI 排版修复",
    description: "AI 驱动的乱码修复、Markdown 转 LaTeX/HTML 表格工具。",
    tag: "可用",
    tagColor: "bg-amber-100 text-amber-700",
  },
];

const latexTemplates = [
  { name: "学术论文模板", desc: "适用于期刊投稿的标准论文模板", downloads: 1240 },
  { name: "毕业论文模板", desc: "符合国内高校毕业论文格式要求", downloads: 3560 },
  { name: "Beamer 演示文稿", desc: "学术会议报告用幻灯片模板", downloads: 890 },
  { name: "学术简历 (CV)", desc: "简洁专业的学术简历模板", downloads: 2100 },
];

export default function ToolboxPage() {
  const [activeTool, setActiveTool] = useState<ToolKey>(null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-slate-900">排版工具箱</h1>
        <p className="text-slate-500 mt-1">学术写作与排版常用工具，一站式解决</p>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
        {tools.map((tool) => (
          <button
            key={tool.title}
            onClick={() => {
              if (tool.key === "latex" || tool.key === "ai_fix") return;
              setActiveTool(tool.key);
            }}
            className={`group text-left p-5 bg-white rounded-xl border border-slate-200 hover:border-brand-light hover:shadow-md transition-all duration-200 ${
              tool.key === "latex" || tool.key === "ai_fix" ? "cursor-default" : "cursor-pointer"
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-brand-light text-brand group-hover:bg-blue-100 transition-colors">
                <tool.icon className="w-5 h-5" />
              </div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${tool.tagColor}`}>
                {tool.tag}
              </span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-1.5 group-hover:text-brand transition-colors">
              {tool.title}
            </h3>
            <p className="text-sm text-slate-500">{tool.description}</p>
          </button>
        ))}
      </div>

      {/* AI Academic Formatter (inline, not modal) */}
      <div className="mb-16">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-amber-100 text-amber-600">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">AI 排版修复工具</h2>
            <p className="text-sm text-slate-500">AI 驱动的乱码修复与格式转换</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <AcademicFormatter />
        </div>
      </div>

      {/* LaTeX Templates Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">LaTeX 模板库</h2>
          <button className="text-sm text-brand hover:text-brand-hover font-medium flex items-center gap-1">
            查看全部 <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {latexTemplates.map((tpl) => (
            <div
              key={tpl.name}
              className="flex items-center justify-between p-4 bg-white rounded-lg border border-slate-200 hover:border-brand-light transition-colors"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{tpl.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{tpl.desc}</p>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">{tpl.downloads.toLocaleString()} 次下载</div>
                <button className="mt-1 text-xs text-brand hover:text-brand-hover font-medium">
                  下载
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tool Panels (modals) */}
      {activeTool === "converter" && (
        <ToolPanel
          title="格式转换器"
          mode="convert"
          onClose={() => setActiveTool(null)}
          inputLabel="输入要转换的文本"
          placeholder="粘贴 Markdown、LaTeX、HTML 或纯文本..."
          showFormatSelector
        />
      )}

      {activeTool === "citation" && (
        <ToolPanel
          title="引用生成器"
          mode="cite"
          onClose={() => setActiveTool(null)}
          fields={[
            { name: "title", label: "论文标题", placeholder: "例：Deep Learning for Natural Language Processing" },
            { name: "authors", label: "作者", placeholder: "例：Zhang S, Li M, Wang J" },
            { name: "year", label: "年份", placeholder: "例：2024" },
            { name: "journal", label: "期刊/会议名称", placeholder: "例：IEEE Transactions on PAMI" },
            { name: "volume", label: "卷号/页码（可选）", placeholder: "例：Vol. 46, No. 3, pp. 123-135" },
          ]}
        />
      )}

      {activeTool === "plagiarism" && (
        <ToolPanel
          title="论文查重预检"
          mode="plagiarism"
          onClose={() => setActiveTool(null)}
          inputLabel="输入待检测的论文文本"
          placeholder="粘贴论文段落，AI 将分析重复表达和常见套话..."
        />
      )}
    </div>
  );
}
