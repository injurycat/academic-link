import { MessageCircleQuestion, FileText, Wrench, Award, ArrowRight, MessageSquare } from "lucide-react";
import FeatureCard from "@/components/FeatureCard";
import Link from "next/link";

const features = [
  {
    icon: MessageCircleQuestion,
    title: "问答互助",
    description: "提出学术问题，获得社区成员的专业解答。用信用积分激励高质量回答。",
    href: "/questionnaire",
  },
  {
    icon: FileText,
    title: "问卷广场",
    description: "发布和填写学术问卷，互助完成研究调研。完成问卷可获得积分奖励。",
    href: "/questionnaire",
  },
  {
    icon: MessageSquare,
    title: "学术论坛",
    description: "交流学术问题，分享研究经验，认证用户显示专属标识。",
    href: "/forum",
  },
  {
    icon: Wrench,
    title: "排版工具箱",
    description: "LaTeX 模板、格式转换、引用生成等学术排版常用工具一站式解决。",
    href: "/toolbox",
  },
  {
    icon: Award,
    title: "信用体系",
    description: "完善的信用积分系统，记录你的学术贡献，XP 可提现。",
    href: "/credit",
  },
];

export default function Home() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-light via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight mb-6">
              学术互助，<span className="text-brand">共同成长</span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 mb-8 leading-relaxed">
              AcademicLink 是一个面向高校学生的学术互助平台。在这里，你可以发布问卷、解答问题、使用排版工具，并通过信用积分系统建立学术声誉。
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/auth/register"
                className="inline-flex items-center gap-2 px-6 py-3 text-base font-medium text-white bg-brand rounded-lg hover:bg-brand-hover transition-colors"
              >
                立即加入
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/questionnaire"
                className="inline-flex items-center gap-2 px-6 py-3 text-base font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                浏览问卷广场
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">平台功能</h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            五大核心模块，覆盖学术互助的主要场景
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </section>

      {/* Credit System Highlight */}
      <section className="bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-light text-brand mb-6">
              <Award className="w-8 h-8" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-4">信用积分系统</h2>
            <p className="text-slate-500 mb-8 leading-relaxed">
              每位新用户注册即获赠 100 积分。回答问题、完成问卷、贡献模板均可获得积分。
              积分越高，代表你在社区中的学术贡献越大，解锁更多平台权益。
            </p>
            <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="text-2xl font-bold text-brand">100</div>
                <div className="text-xs text-slate-400 mt-1">新用户赠分</div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="text-2xl font-bold text-green-600">+10</div>
                <div className="text-xs text-slate-400 mt-1">回答被采纳</div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="text-2xl font-bold text-purple-600">+5</div>
                <div className="text-xs text-slate-400 mt-1">完成问卷</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
