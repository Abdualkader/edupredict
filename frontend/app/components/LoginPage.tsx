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
  CheckCircle2,
  LogIn,
  Sparkles,
  Eye,
  EyeOff,
  Building2,
  BookOpen,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

export default function LoginPage() {
  const { login, loginAsDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoadingRole("custom");

    const result = await login(email, password);
    setLoadingRole(null);

    if (result.success) {
      setSuccessMessage("تم التحقق من الهوية وتسجيل الدخول بنجاح! جاري تحميل لوحة التحكم...");
    } else {
      setErrorMessage(result.error || "بيانات الدخول غير صحيحة. يرجى التأكد من البريد وكلمة المرور.");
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
      setSuccessMessage(`مرحباً بك! تم الدخول كـ ${roleArabic}، جاري التوجيه...`);
    } catch {
      setErrorMessage("تعذر تسجيل الدخول بالحساب التجريبي. يرجى المحاولة مرة أخرى.");
      setLoadingRole(null);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 font-sans selection:bg-emerald-500 selection:text-white"
    >
      {/* Top University Branding Bar */}
      <header className="max-w-6xl mx-auto w-full pt-2 pb-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="p-3 bg-gradient-to-br from-emerald-500 to-teal-700 text-white rounded-2xl shadow-lg shadow-emerald-900/30 ring-1 ring-white/20">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-400 tracking-wider">جامعة حائل</span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-300">كلية علوم وهندسة الحاسب</span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white">
                منظومة EduPredict للتنبؤ الأكاديمي والإنذار المبكر
              </h1>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-300 backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>مشروع التخرج الثاني (GP2) — ١٤٤٧هـ / ٢٠٢٦م</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto w-full my-auto py-6">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="inline-block px-3 py-1 mb-2 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
            بوابة الدخول الموحدة (Single Sign-On)
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight mb-2">
            تسجيل الدخول إلى النظام الأكاديمي
          </h2>
          <p className="text-sm text-slate-400">
            يرجى تسجيل الدخول للوصول إلى لوحات التنبؤ بالذكاء الاصطناعي، مركز متابعة المتعثرين، والتواصل الأكاديمي المباشر.
          </p>
        </div>

        {/* Status Alerts */}
        {errorMessage && (
          <div className="max-w-3xl mx-auto mb-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3 backdrop-blur-md animate-in fade-in duration-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-400" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="max-w-3xl mx-auto mb-6 p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-3 backdrop-blur-md animate-in fade-in duration-200">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400 animate-bounce" />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-5xl mx-auto items-stretch">
          
          {/* Column 1: Quick Demo Roles (Ideal for presentation & testing) - 7 cols */}
          <div className="lg:col-span-7 bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 backdrop-blur-md flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                  <h3 className="font-bold text-sm text-white">الدخول السريع بالحسابات المعتمدة</h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400 bg-white/5 px-2 py-0.5 rounded-lg border border-white/5">
                  عرض تحكيم المشروع
                </span>
              </div>
              <p className="text-xs text-slate-300 mb-5 leading-relaxed">
                اضغط على أي من الحسابات الأكاديمية التالية للدخول فوراً واستكشاف صلاحيات وواجهات هذا الدور:
              </p>

              <div className="space-y-3">
                {/* Admin Persona */}
                <button
                  type="button"
                  onClick={() => handleQuickDemo("ADMIN")}
                  disabled={!!loadingRole}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-purple-500/30 bg-purple-950/30 hover:bg-purple-900/40 text-right transition-all group hover:scale-[1.01] hover:border-purple-400 disabled:opacity-50"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="p-2.5 bg-purple-600 text-white rounded-xl shadow-md group-hover:bg-purple-500 transition-colors">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>د. سارة العتيبي</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/30 text-purple-200 border border-purple-400/20 font-bold">
                          ADMIN
                        </span>
                      </div>
                      <div className="text-xs text-purple-300 mt-0.5">
                        مسؤول النظام • إدارة الصلاحيات وتدريب ومراقبة نماذج الـ ML
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-purple-400 group-hover:translate-x-[-4px] transition-transform flex items-center gap-1">
                    {loadingRole === "ADMIN" ? "جاري الدخول..." : <ArrowRight className="w-4 h-4 rotate-180" />}
                  </span>
                </button>

                {/* Instructor Persona */}
                <button
                  type="button"
                  onClick={() => handleQuickDemo("INSTRUCTOR")}
                  disabled={!!loadingRole}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-blue-500/30 bg-blue-950/30 hover:bg-blue-900/40 text-right transition-all group hover:scale-[1.01] hover:border-blue-400 disabled:opacity-50"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md group-hover:bg-blue-500 transition-colors">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>أ.د. خالد منصور</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/30 text-blue-200 border border-blue-400/20 font-bold">
                          INSTRUCTOR
                        </span>
                      </div>
                      <div className="text-xs text-blue-300 mt-0.5">
                        أستاذ المقرر • التنبؤ الفردي، الرفع الجماعي للطلاب، وإرسال التوجيهات
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-blue-400 group-hover:translate-x-[-4px] transition-transform flex items-center gap-1">
                    {loadingRole === "INSTRUCTOR" ? "جاري الدخول..." : <ArrowRight className="w-4 h-4 rotate-180" />}
                  </span>
                </button>

                {/* Advisor Persona */}
                <button
                  type="button"
                  onClick={() => handleQuickDemo("ADVISOR")}
                  disabled={!!loadingRole}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-amber-500/30 bg-amber-950/30 hover:bg-amber-900/40 text-right transition-all group hover:scale-[1.01] hover:border-amber-400 disabled:opacity-50"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="p-2.5 bg-amber-600 text-white rounded-xl shadow-md group-hover:bg-amber-500 transition-colors">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>نورة الغامدي</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/30 text-amber-200 border border-amber-400/20 font-bold">
                          ADVISOR
                        </span>
                      </div>
                      <div className="text-xs text-amber-300 mt-0.5">
                        مرشدة أكاديمية • متابعة مركز المتعثرين، التدخل المبكر والدعم
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-amber-400 group-hover:translate-x-[-4px] transition-transform flex items-center gap-1">
                    {loadingRole === "ADVISOR" ? "جاري الدخول..." : <ArrowRight className="w-4 h-4 rotate-180" />}
                  </span>
                </button>

                {/* Student Persona */}
                <button
                  type="button"
                  onClick={() => handleQuickDemo("STUDENT")}
                  disabled={!!loadingRole}
                  className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 hover:bg-emerald-900/40 text-right transition-all group hover:scale-[1.01] hover:border-emerald-400 disabled:opacity-50"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md group-hover:bg-emerald-500 transition-colors">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>فهد خالد الدوسري</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-400/20 font-bold">
                          STUDENT
                        </span>
                      </div>
                      <div className="text-xs text-emerald-300 mt-0.5">
                        طالب متعثر • البوابة الأكاديمية للطالب، استلام توجيهات الأستاذ والتواصل
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 group-hover:translate-x-[-4px] transition-transform flex items-center gap-1">
                    {loadingRole === "STUDENT" ? "جاري الدخول..." : <ArrowRight className="w-4 h-4 rotate-180" />}
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
              <span>جميع الأدوار تدعم التبديل السلس من داخل لوحة التحكم</span>
              <span className="font-mono text-emerald-400">v2.0 Production</span>
            </div>
          </div>

          {/* Column 2: Standard Login Form - 5 cols */}
          <div className="lg:col-span-5 bg-white/10 border border-white/15 rounded-3xl p-6 sm:p-7 backdrop-blur-md flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center gap-2.5 mb-2 text-white">
                <LogIn className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base">تسجيل الدخول اليدوي</h3>
              </div>
              <p className="text-xs text-slate-300 mb-6">
                أدخل بيانات حسابك الجامعي (البريد الإلكتروني وكلمة المرور):
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    البريد الإلكتروني الجامعي:
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute right-3.5 top-3.5 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="user@edupredict.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-3.5 pr-10 py-3 text-sm bg-black/30 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:bg-black/50 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    كلمة المرور:
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute right-3.5 top-3.5 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-3 text-sm bg-black/30 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:bg-black/50 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-all"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3.5 top-3.5 text-slate-400 hover:text-white transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loadingRole === "custom"}
                  className="w-full py-3.5 mt-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-900/30 hover:shadow-emerald-700/40 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loadingRole === "custom" ? "جاري التحقق من الاعتماد..." : "دخول إلى النظام"}</span>
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <Shield className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>جلسة مشفرة باستخدام JWT ومحمية بنظام أذونات RBAC</span>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto w-full pt-6 pb-2 text-center text-xs text-slate-400 border-t border-white/10">
        <p>
          مشروع تخرج طالبات قسم علوم الحاسب — كلية علوم وهندسة الحاسب بجامعة حائل • إشراف: د. منال طويلة
        </p>
        <p className="text-[11px] text-slate-500 mt-1">
          رنيم الرشيدي • أمل فايز • رويدة السويد • فاطمة الأحمد • جواهر الحربي • منار مخلف
        </p>
      </footer>
    </div>
  );
}
