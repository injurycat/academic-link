import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const FREE_USES_PER_DAY = 2;

const SYSTEM_PROMPTS: Record<string, string> = {
  fix: `你是一个学术文本修复专家。用户会给你一段包含乱码、编码错误或格式混乱的文本。
你的任务是：
1. 识别文本的原始编码并修复乱码字符
2. 恢复正确的段落结构和标点符号
3. 保持原始内容的学术含义不变
4. 输出修复后的干净文本，不要添加额外解释`,

  to_latex: `你是一个 LaTeX 排版专家。用户会给你一段包含 Markdown 格式的文本（可能包含表格）。
你的任务是：
1. 将 Markdown 表格转换为 LaTeX tabular 环境
2. 将 Markdown 标题转换为 LaTeX section/subsection
3. 将粗体、斜体转换为 LaTeX textbf/textit
4. 输出完整的 LaTeX 源码，不要添加额外解释`,

  to_html: `你是一个 HTML 表格专家。用户会给你一段包含 Markdown 表格的文本。
你的任务是：
1. 将 Markdown 表格转换为精美的 HTML <table> 元素
2. 使用语义化的 <thead>, <tbody>, <th>, <td> 标签
3. 添加基本的内联样式使表格美观（边框、间距、表头背景色）
4. 输出完整的 HTML 代码，不要添加额外解释`,

  cite: `你是学术引用格式专家。根据用户提供的论文信息（标题、作者、年份、期刊/会议名称、卷号、页码等），生成以下四种标准格式的引用：
1. GB/T 7714（中国国家标准）
2. APA（美国心理学会）
3. MLA（现代语言协会）
4. Chicago（芝加哥格式）
每种格式单独列出，标注格式名称。如果信息不完整，根据已有信息合理推断并标注。`,

  convert: `你是文档格式转换专家。用户会告诉你目标格式，你将输入文本转换为该格式。
支持的格式：Markdown、LaTeX、HTML、纯文本。
要求：
1. 保持原始内容的语义和信息完整
2. 只转换格式，不修改内容
3. 输出转换后的文本，不要添加额外解释`,

  plagiarism: `你是学术查重分析专家。分析用户提供的文本，从以下维度进行检测：
1. 重复表达检测：找出文本中重复出现的短语和句式
2. 高频套话识别：标出学术写作中常见的模板化表达
3. 原创性评分：对文本的原创程度给出 1-10 分评分（10 分为最高）
4. 改写建议：对标记出的问题段落提供具体的改写方案
请以结构化的方式输出分析结果，使用清晰的标题和列表。`,
};

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Check credit lock
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: todayUsage } = await supabase
    .from("credit_ledger")
    .select("id")
    .eq("user_id", user.id)
    .eq("transaction_type", "spend")
    .like("description", "%排版工具%")
    .gte("created_at", today.toISOString());

  const usesToday = todayUsage?.length ?? 0;

  // Check if user has a valid survey response this week
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const { data: validResponses } = await supabase
    .from("responses")
    .select("id")
    .eq("respondent_id", user.id)
    .eq("is_valid", true)
    .gte("created_at", weekAgo.toISOString());

  const hasValidSurveyThisWeek = (validResponses?.length ?? 0) > 0;
  const maxUses = hasValidSurveyThisWeek ? 999 : FREE_USES_PER_DAY;

  if (usesToday >= maxUses) {
    return NextResponse.json(
      { error: "今日免费次数已用完。完成一份有效问卷可解锁更多使用次数。" },
      { status: 403 }
    );
  }

  const body = await request.json();
  const { text, mode } = body as { text: string; mode: string };

  if (!text?.trim()) {
    return NextResponse.json({ error: "Text is required" }, { status: 400 });
  }

  if (!mode || !SYSTEM_PROMPTS[mode]) {
    return NextResponse.json(
      { error: "Mode must be one of: fix, to_latex, to_html" },
      { status: 400 }
    );
  }

  const apiKey = process.env.LLM_API_KEY ?? process.env.OPENAI_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL ?? "https://api.openai.com/v1";

  if (!apiKey) {
    return NextResponse.json(
      { error: "LLM API key not configured" },
      { status: 500 }
    );
  }

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.LLM_MODEL ?? "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPTS[mode] },
          { role: "user", content: text },
        ],
        temperature: 0.1,
        max_tokens: 4096,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error("LLM API error:", errBody);
      return NextResponse.json(
        { error: "LLM API request failed" },
        { status: 502 }
      );
    }

    const data = await res.json();
    const result = data.choices?.[0]?.message?.content ?? "";

    // Log usage to credit_ledger (0 XP cost, just for tracking)
    await supabase.from("credit_ledger").insert({
      user_id: user.id,
      amount: 0,
      transaction_type: "spend",
      description: `排版工具使用：${mode}`,
    });

    return NextResponse.json({ result });
  } catch (err) {
    console.error("Format API error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
