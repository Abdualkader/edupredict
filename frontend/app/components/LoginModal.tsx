"use client";

import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  Lock,
  Mail,
  Shield,
  GraduationCap,
  Users,
  AlertCircle,
  X,
  CheckCircle2,
  LogIn,
} from "lucide-react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { login, loginAsDemo, user, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoadingRole("custom");

    const result = await login(email, password);
    setLoadingRole(null);

    if (result.success) {
      setSuccessMessage("تم تسجيل الدخول بنجاح!");
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 1000);
    } else {
      setErrorMessage(result.error || "فشل تسجيل الدخول");
    }
  };

  const handleQuickDemo = async (role: "ADMIN" | "INSTRUCTOR" | "ADVISOR" | "STUDENT") => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoadingRole(role);

    try {
      await loginAsDemo(role);
      const roleArabic =
        role === "ADMIN"
          ? "مسؤول النظام"
          : role === "INSTRUCTOR"
          ? "أستاذ المقرر"
          : role === "ADVISOR"
          ? "مرشد أكاديمي"
          : "طالب";
      setSuccessMessage(`تم الدخول بنجاح كـ ${roleArabic}`);
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 900);
    } catch {
      setErrorMessage("تعذر تسجيل الدخول بالحساب التجريبي");
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-right"
        dir="rtl"
      >
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
              <Shield className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-xl font-bold">بوابة الدخول الموحدة</h3>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                منظومة EduPredict للتحليل الأكاديمي والإنذار المبكر
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[85vh] overflow-y-auto">
          {/* Active User Card if already signed in */}
          {user && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-emerald-700 font-medium">أنت مسجل الدخول حالياً كـ:</p>
                  <p className="text-sm font-bold text-slate-800">{user.full_name}</p>
                  <span className="inline-block px-2 py-0.5 mt-1 text-xs font-semibold rounded bg-emerald-100 text-emerald-800">
                    {user.role}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
              >
                تسجيل الخروج
              </button>
            </div>
          )}

          {/* Alert Messages */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
          {successMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Quick Demo Personas Selection */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-700">
              الدخول السريع بالحسابات الأكاديمية التجريبية (معتمدة مسبقاً):
            </label>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => handleQuickDemo("ADMIN")}
                disabled={!!loadingRole}
                className="flex items-center justify-between p-3 border border-purple-200 bg-purple-50/60 hover:bg-purple-100/70 text-purple-950 rounded-xl transition-all text-right group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-600 text-white rounded-lg group-hover:scale-105 transition-transform">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">د. سارة العتيبي (مسؤول النظام)</div>
                    <div className="text-xs text-purple-700">صلاحيات كاملة • إدارة الإعدادات وتدريب النماذج</div>
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 bg-purple-200/80 text-purple-900 rounded-md font-mono font-bold">
                  {loadingRole === "ADMIN" ? "جاري الدخول..." : "ADMIN"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo("INSTRUCTOR")}
                disabled={!!loadingRole}
                className="flex items-center justify-between p-3 border border-blue-200 bg-blue-50/60 hover:bg-blue-100/70 text-blue-950 rounded-xl transition-all text-right group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-600 text-white rounded-lg group-hover:scale-105 transition-transform">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">أ.د. خالد منصور (أستاذ المقرر)</div>
                    <div className="text-xs text-blue-700">رفع دفعات الطلاب • التنبؤ الفردي • تصدير التقارير</div>
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 bg-blue-200/80 text-blue-900 rounded-md font-mono font-bold">
                  {loadingRole === "INSTRUCTOR" ? "جاري الدخول..." : "INSTRUCTOR"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo("ADVISOR")}
                disabled={!!loadingRole}
                className="flex items-center justify-between p-3 border border-amber-200 bg-amber-50/60 hover:bg-amber-100/70 text-amber-950 rounded-xl transition-all text-right group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-600 text-white rounded-lg group-hover:scale-105 transition-transform">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">نورة الغامدي (مرشدة أكاديمية)</div>
                    <div className="text-xs text-amber-700">متابعة المعرضين للتعثر • تشخيص الأسباب والتدخل</div>
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 bg-amber-200/80 text-amber-900 rounded-md font-mono font-bold">
                  {loadingRole === "ADVISOR" ? "جاري الدخول..." : "ADVISOR"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo("STUDENT")}
                disabled={!!loadingRole}
                className="flex items-center justify-between p-3 border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/80 text-emerald-950 rounded-xl transition-all text-right group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-600 text-white rounded-lg group-hover:scale-105 transition-transform">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">فهد خالد الدوسري (طالب متعثر)</div>
                    <div className="text-xs text-emerald-800">بوابة الطالب الأكاديمية • استلام توجيهات الأستاذ والتواصل المباشر</div>
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 bg-emerald-200 text-emerald-900 rounded-md font-mono font-bold">
                  {loadingRole === "STUDENT" ? "جاري الدخول..." : "STUDENT"}
                </span>
              </button>
            </div>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-4 text-xs font-medium text-slate-400">أو تسجيل الدخول اليدوي</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          {/* Standard Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                البريد الإلكتروني الجامعي:
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="admin@edupredict.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-3 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                كلمة المرور:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
                  dir="ltr"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingRole === "custom"}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              <span>{loadingRole === "custom" ? "جاري التحقق..." : "تسجيل الدخول"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
