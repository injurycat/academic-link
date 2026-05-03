import { Shield, UserPlus, Award, Info } from "lucide-react";
import EndorsementForm from "@/components/EndorsementForm";
import EndorsementDashboard from "@/components/EndorsementDashboard";

export default function EndorsePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-brand-light text-brand">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">引路人计划</h1>
            <p className="text-slate-500">担保非学生群体参与学术互助，共同构建多元研究社区</p>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-gradient-to-br from-brand-light to-slate-50 rounded-2xl p-6 mb-10">
        <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Info className="w-5 h-5 text-brand" />
          引路人机制说明
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white/80 rounded-xl p-4">
            <UserPlus className="w-6 h-6 text-brand mb-2" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">1. 发起担保</h3>
            <p className="text-xs text-slate-600">
              已认证大学生邀请非学生群体成员（如外卖员、特定病患等），上传合影或脱敏工牌作为证明。
            </p>
          </div>
          <div className="bg-white/80 rounded-xl p-4">
            <Shield className="w-6 h-6 text-green-600 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">2. 激活担保</h3>
            <p className="text-xs text-slate-600">
              上传证明材料后激活担保关系。被担保人注册后自动关联，获得社区成员身份。
            </p>
          </div>
          <div className="bg-white/80 rounded-xl p-4">
            <Award className="w-6 h-6 text-amber-600 mb-2" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">3. 邀请奖励</h3>
            <p className="text-xs text-slate-600">
              被担保人成功注册后，担保人一次性获得 500 XP 邀请奖励。
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Create Endorsement */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-brand" />
            发起担保邀请
          </h2>
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <EndorsementForm />
          </div>
        </div>

        {/* Right: Dashboard */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-brand" />
            担保管理
          </h2>
          <EndorsementDashboard />
        </div>
      </div>
    </div>
  );
}
