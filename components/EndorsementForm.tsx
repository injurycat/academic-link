"use client";

import { useState } from "react";
import { UserPlus, Upload, Loader2, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface EndorsementFormProps {
  onSuccess?: () => void;
}

export default function EndorsementForm({ onSuccess }: EndorsementFormProps) {
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState("");
  const [proofType, setProofType] = useState<"photo_together" | "work_id" | "other">("photo_together");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Step 1: Create endorsement
      const res = await fetch("/api/endorsements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endorsee_email: email,
          relationship,
          proof_type: proofType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.error ?? "创建失败";
        setError(errMsg);
        toast.error(errMsg);
        return;
      }

      const endorsementId = data.endorsement.id;

      // Step 2: Upload proof if provided
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("endorsement_id", endorsementId);

        const uploadRes = await fetch("/api/endorsements/proof", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          setError(uploadData.error ?? "证明材料上传失败");
          return;
        }

        // Step 3: Activate endorsement
        await fetch(`/api/endorsements/${endorsementId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "activate" }),
        });
      }

      setSuccess(true);
      toast.success("担保邀请已创建");
      setEmail("");
      setRelationship("");
      setFile(null);
      onSuccess?.();
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 text-green-600 mb-4">
          <CheckCircle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 mb-1">邀请已发送</h3>
        <p className="text-sm text-slate-500 mb-4">
          担保记录已创建。上传证明材料后即可激活。
        </p>
        <button
          onClick={() => setSuccess(false)}
          className="text-sm text-brand hover:text-brand-hover font-medium"
        >
          继续邀请其他人
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="endorsee_email" className="block text-sm font-medium text-slate-700 mb-1.5">
          被担保人邮箱
        </label>
        <input
          id="endorsee_email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="对方的邮箱地址"
          className="w-full px-4 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          required
        />
        <p className="text-xs text-slate-400 mt-1">
          如果对方尚未注册，系统会在其注册后自动关联
        </p>
      </div>

      <div>
        <label htmlFor="relationship" className="block text-sm font-medium text-slate-700 mb-1.5">
          关系说明
        </label>
        <input
          id="relationship"
          type="text"
          value={relationship}
          onChange={(e) => setRelationship(e.target.value)}
          placeholder="例如：外卖同事、病友、社区志愿者"
          className="w-full px-4 py-2.5 text-sm text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          证明材料类型
        </label>
        <div className="flex gap-3">
          {[
            { value: "photo_together" as const, label: "合影照片" },
            { value: "work_id" as const, label: "工牌（脱敏）" },
            { value: "other" as const, label: "其他证明" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setProofType(opt.value)}
              className={`px-3 py-2 text-sm rounded-lg border transition-colors ${
                proofType === opt.value
                  ? "bg-brand-light text-brand border-brand-light"
                  : "bg-white text-slate-600 border-slate-300 hover:border-slate-400"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          上传证明图片
        </label>
        <div className="flex items-center gap-3">
          <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-brand-light transition-colors">
            <Upload className="w-4 h-4 text-slate-400" />
            <span className="text-sm text-slate-500">
              {file ? file.name : "点击上传（JPG/PNG，≤5MB）"}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-brand rounded-lg hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            提交中...
          </>
        ) : (
          <>
            <UserPlus className="w-4 h-4" />
            创建担保邀请
          </>
        )}
      </button>
    </form>
  );
}
