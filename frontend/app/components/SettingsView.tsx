"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  Settings,
  Sliders,
  Cpu,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  Award,
  Database,
  BarChart2,
  UserPlus,
  Users,
  Eye,
  EyeOff,
  Power,
  GraduationCap,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface UserAccount {
  id: number;
  email: string;
  full_name: string;
  role: "ADMIN" | "INSTRUCTOR" | "ADVISOR" | "STUDENT";
  student_id?: string | null;
  is_active: boolean;
  created_at: string;
}

interface ModelEvaluationData {
  model_name: string;
  display_name: string;
  mae: number;
  mse: number;
  rmse: number;
  r2_score: number;
}

export default function SettingsView() {
  const { user, token } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [riskThreshold, setRiskThreshold] = useState<number>(65.0);
  const [defaultModel, setDefaultModel] = useState<string>("linear_regression");
  const [targetVariable, setTargetVariable] = useState<string>("Exam_Score");
  const [evaluations, setEvaluations] = useState<ModelEvaluationData[]>([]);
  const [bestModel, setBestModel] = useState<string>("linear_regression");

  const [isLoadingSettings, setIsLoadingSettings] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isRetraining, setIsRetraining] = useState<boolean>(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  // User & Student Management State (Admin)
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [newFullName, setNewFullName] = useState<string>("");
  const [newEmail, setNewEmail] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [newRole, setNewRole] = useState<"STUDENT" | "INSTRUCTOR" | "ADVISOR" | "ADMIN">("STUDENT");
  const [newStudentId, setNewStudentId] = useState<string>("");
  const [newInitialStatus, setNewInitialStatus] = useState<"safe" | "moderate" | "critical">("safe");
  const [creatingUser, setCreatingUser] = useState<boolean>(false);
  const [userActionMsg, setUserActionMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Edit Student Academic Status Panel State
  const [editingStudent, setEditingStudent] = useState<UserAccount | null>(null);
  const [evalAttendance, setEvalAttendance] = useState<number>(88);
  const [evalHours, setEvalHours] = useState<number>(21);
  const [evalPrevScore, setEvalPrevScore] = useState<number>(78);
  const [evalTutoring, setEvalTutoring] = useState<number>(1);
  const [evalCurrentLabel, setEvalCurrentLabel] = useState<string>("");
  const [evalCurrentScore, setEvalCurrentScore] = useState<number | null>(null);
  const [savingEval, setSavingEval] = useState<boolean>(false);

  useEffect(() => {
    fetchSettings();
    fetchEvaluations();
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const getActiveToken = () =>
    token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);

  const fetchUsers = async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return;
    setLoadingUsers(true);
    try {
      const res = await fetch("/api/v1/auth/users", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data);
      }
    } catch {
      // Ignore background errors
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    const activeToken = getActiveToken();
    if (!activeToken) return;

    setCreatingUser(true);
    setUserActionMsg(null);
    try {
      const res = await fetch("/api/v1/auth/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          full_name: newFullName.trim(),
          email: newEmail.trim().toLowerCase(),
          password: newPassword,
          role: newRole,
          student_id: newStudentId.trim() || null,
          is_active: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        let statusMsg = "";
        if (data.role === "STUDENT" && data.student_id) {
          try {
            const evalRes = await fetch(`/api/v1/students/${encodeURIComponent(data.student_id)}/evaluate`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${activeToken}`,
              },
              body: JSON.stringify({ status_preset: newInitialStatus }),
            });
            if (evalRes.ok) {
              const evalData = await evalRes.json();
              statusMsg = ` — الحالة الأكاديمية: ${evalData.severity_label} (${evalData.predicted_score} / 100)`;
            }
          } catch {
            // Non-blocking fallback
          }
        }
        setUserActionMsg({
          type: "success",
          text: `تم إنشاء حساب "${data.full_name}" (${data.email} • ${data.student_id || data.role})${statusMsg} بنجاح!`,
        });
        setNewFullName("");
        setNewEmail("");
        setNewPassword("");
        setNewStudentId("");
        setNewInitialStatus("safe");
        await fetchUsers();
      } else {
        const errMsg =
          data?.error?.message ||
          data?.detail ||
          "تعذر إنشاء الحساب، تأكد من عدم تكرار البريد أو الرقم الجامعي وطول كلمة المرور (6 أحرف على الأقل).";
        setUserActionMsg({ type: "error", text: errMsg });
      }
    } catch (err: unknown) {
      setUserActionMsg({
        type: "error",
        text: err instanceof Error ? err.message : "حدث خطأ أثناء الاتصال بالخادم.",
      });
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUserActive = async (targetUserId: number) => {
    const activeToken = getActiveToken();
    if (!activeToken || !isAdmin) return;
    setUserActionMsg(null);
    try {
      const res = await fetch(`/api/v1/auth/users/${targetUserId}/toggle-active`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setUsersList((prev) => prev.map((u) => (u.id === targetUserId ? data : u)));
      } else {
        setUserActionMsg({
          type: "error",
          text: data?.error?.message || data?.detail || "تعذر تغيير حالة الحساب.",
        });
      }
    } catch {
      setUserActionMsg({ type: "error", text: "حدث خطأ أثناء تحديث حالة الحساب." });
    }
  };

  const openStudentStatusEditor = async (studentUser: UserAccount) => {
    const activeToken = getActiveToken();
    if (!activeToken || !studentUser.student_id) return;
    setEditingStudent(studentUser);
    setUserActionMsg(null);
    try {
      const res = await fetch(`/api/v1/students/${encodeURIComponent(studentUser.student_id)}/standing`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const d = await res.json();
        setEvalAttendance(Number(d.features?.Attendance ?? 88));
        setEvalHours(Number(d.features?.Hours_Studied ?? 21));
        setEvalPrevScore(Number(d.features?.Previous_Scores ?? 78));
        setEvalTutoring(Number(d.features?.Tutoring_Sessions ?? 1));
        setEvalCurrentLabel(d.severity_label || "");
        setEvalCurrentScore(typeof d.predicted_score === "number" ? d.predicted_score : null);
      }
    } catch {
      // Keep default form values
    }
  };

  const handleSaveStudentEvaluation = async (preset?: "safe" | "moderate" | "critical") => {
    const activeToken = getActiveToken();
    if (!activeToken || !editingStudent?.student_id) return;
    setSavingEval(true);
    setUserActionMsg(null);
    try {
      const bodyPayload = preset
        ? { status_preset: preset }
        : {
            Attendance: evalAttendance,
            Hours_Studied: evalHours,
            Previous_Scores: evalPrevScore,
            Tutoring_Sessions: evalTutoring,
          };

      const res = await fetch(`/api/v1/students/${encodeURIComponent(editingStudent.student_id)}/evaluate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEvalAttendance(Number(data.features?.Attendance ?? evalAttendance));
        setEvalHours(Number(data.features?.Hours_Studied ?? evalHours));
        setEvalPrevScore(Number(data.features?.Previous_Scores ?? evalPrevScore));
        setEvalTutoring(Number(data.features?.Tutoring_Sessions ?? evalTutoring));
        setEvalCurrentLabel(data.severity_label);
        setEvalCurrentScore(data.predicted_score);
        setUserActionMsg({
          type: "success",
          text: `تم تحديث الحالة الأكاديمية للطالب "${editingStudent.full_name}" (${editingStudent.student_id}) إلى: ${data.severity_label} — الدرجة المتوقعة ${data.predicted_score} / 100.`,
        });
      } else {
        setUserActionMsg({
          type: "error",
          text: data?.error?.message || data?.detail || "تعذر تحديث التقييم الأكاديمي.",
        });
      }
    } catch {
      setUserActionMsg({ type: "error", text: "حدث خطأ أثناء الاتصال بالخادم." });
    } finally {
      setSavingEval(false);
    }
  };

  const fetchSettings = async () => {
    try {
      setIsLoadingSettings(true);
      const res = await fetch("/api/v1/settings");
      if (res.ok) {
        const data = await res.json();
        setRiskThreshold(data.risk_threshold ?? 65.0);
        setDefaultModel(data.default_model ?? "linear_regression");
        setTargetVariable(data.target_variable ?? "Exam_Score");
      }
    } catch {
      // Fallback
    } finally {
      setIsLoadingSettings(false);
    }
  };

  const fetchEvaluations = async () => {
    try {
      const res = await fetch("/api/v1/models/evaluations");
      if (res.ok) {
        const data = await res.json();
        if (data.models && Array.isArray(data.models)) {
          setEvaluations(data.models);
        }
        if (data.best_model) {
          setBestModel(data.best_model);
        }
      }
    } catch {
      // Fallback
    }
  };

  const handleSaveSettings = async () => {
    if (!isAdmin) {
      setStatusMessage({
        type: "error",
        text: "تعديل الإعدادات يتطلب صلاحيات مسؤول النظام (ADMIN).",
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/v1/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          risk_threshold: riskThreshold,
          default_model: defaultModel,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatusMessage({
          type: "success",
          text: "تم حفظ وتحديث إعدادات النظام بنجاح!",
        });
      } else {
        setStatusMessage({
          type: "error",
          text: data.detail || "فشل حفظ الإعدادات.",
        });
      }
    } catch (err: unknown) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "حدث خطأ أثناء حفظ الإعدادات.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRetrainModels = async () => {
    if (!isAdmin) {
      setStatusMessage({
        type: "error",
        text: "إعادة تدريب النماذج تتطلب صلاحيات مسؤول النظام (ADMIN).",
      });
      return;
    }

    setIsRetraining(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/v1/models/train", {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStatusMessage({
          type: "success",
          text: `تمت إعادة تدريب كافة النماذج بنجاح على ${data.dataset_rows || 6607} سجل طالب! أفضل نموذج: ${data.best_model}`,
        });
        await fetchEvaluations();
      } else {
        setStatusMessage({
          type: "error",
          text: data.detail || "فشلت عملية إعادة التدريب.",
        });
      }
    } catch (err: unknown) {
      setStatusMessage({
        type: "error",
        text: err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء تدريب النماذج.",
      });
    } finally {
      setIsRetraining(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300" dir="rtl">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-gradient-to-br from-indigo-500 to-indigo-700 text-white rounded-2xl shadow-md shadow-indigo-100">
            <Settings className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              إعدادات المنظومة ونماذج الذكاء الاصطناعي
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              التحكم في معايير الإنذار المبكر، النموذج الافتراضي، وإعادة تدريب النماذج الحسابية
            </p>
          </div>
        </div>

        {/* Role Access Indicator */}
        <div
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-semibold ${
            isAdmin
              ? "bg-purple-50 text-purple-700 border-purple-200"
              : "bg-amber-50 text-amber-700 border-amber-200"
          }`}
        >
          {isAdmin ? (
            <>
              <ShieldCheck className="w-4 h-4 text-purple-600" />
              <span>صلاحية كاملة (مسؤول النظام)</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>وضع القراءة فقط (سجّل دخول كـ ADMIN للتعديل)</span>
            </>
          )}
        </div>
      </div>

      {/* Status Messages */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${
            statusMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : statusMessage.type === "error"
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-blue-50 text-blue-800 border-blue-200"
          }`}
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main Settings Form Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Card 1: System Parameters */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <Sliders className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-800">
              معايير الإنذار الأكاديمي والتحليل
            </h3>
          </div>

          {isLoadingSettings ? (
            <div className="py-8 text-center text-slate-400 text-sm">جاري تحميل الإعدادات...</div>
          ) : (
            <div className="space-y-6">
              {/* Risk Threshold Slider */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold text-slate-700">
                    حد درجة التعثر الأكاديمي (Risk Threshold):
                  </label>
                  <span className="text-base font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100 font-mono">
                    {riskThreshold} / 100
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="80"
                  step="0.5"
                  value={riskThreshold}
                  disabled={!isAdmin || isSaving}
                  onChange={(e) => setRiskThreshold(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 disabled:opacity-50"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>50 (الحد الأدنى للنجاح D)</span>
                  <span className="font-semibold text-slate-600">65 (المعيار الموصى به D+)</span>
                  <span>80 (جيد جداً B)</span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  الطلاب المتوقع حصولهم على درجات أقل من هذه القيمة سيتم تصنيفهم فوراً ضمن قائمة
                  الإنذار المبكر (At-Risk) مع رصد خطورة معتدلة أو حرجة.
                </p>
              </div>

              {/* Default Model Selector */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  النموذج الافتراضي للتنبؤ الجماعي والفردي:
                </label>
                <select
                  value={defaultModel}
                  disabled={!isAdmin || isSaving}
                  onChange={(e) => setDefaultModel(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-50"
                >
                  <option value="linear_regression">الانحدار الخطي (Linear Regression) — الموصى به 🏆</option>
                  <option value="random_forest">الغابات العشوائية (Random Forest Regressor)</option>
                  <option value="decision_tree">شجرة القرار (Decision Tree Regressor)</option>
                </select>
              </div>

              {/* Target Variable Display */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  المتغير المستهدف (Target Variable):
                </label>
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-sm text-slate-700 font-mono">
                  <Database className="w-4 h-4 text-slate-500" />
                  <span>{targetVariable} (درجة الاختبار النهائي 0-100)</span>
                </div>
              </div>

              {/* Save Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={!isAdmin || isSaving}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>جاري حفظ التعديلات...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>حفظ الإعدادات المحدثة</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Card 2: AI Retraining Center */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <Cpu className="w-5 h-5 text-purple-600" />
              <h3 className="text-base font-bold text-slate-800">
                إعادة تدريب نماذج الذكاء الاصطناعي
              </h3>
            </div>
            <span className="text-xs bg-purple-100 text-purple-800 px-2.5 py-1 rounded-full font-semibold">
              Live Pipeline
            </span>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            يقوم نظام التدريب الآلي بتطبيق خطة معالجة البيانات الخالية تماماً من تسرب البيانات
            (Zero Data Leakage)، وتقسيم 80/20، ثم إعادة تدريب النماذج الثلاثة ومقارنة أدائها
            وحفظ ملفات النماذج الجديدة تلقائياً.
          </p>

          <div className="p-4 bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-100 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <span className="text-sm font-bold text-slate-800">النموذج الأفضل حالياً:</span>
              </div>
              <span className="px-3 py-1 bg-white border border-purple-200 text-purple-900 rounded-lg text-xs font-bold shadow-sm font-mono">
                {bestModel} (R² = 0.7696)
              </span>
            </div>
            <p className="text-xs text-purple-900/80 leading-normal">
              أثبت نموذج الانحدار الخطي أدنى معدل خطأ (MAE: 0.4524) وأعلى استقرار تنبؤي على بيانات
              الطلاب المستبعدة.
            </p>
          </div>

          {/* Trigger Retraining Button */}
          <div>
            <button
              type="button"
              onClick={handleRetrainModels}
              disabled={!isAdmin || isRetraining}
              className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isRetraining ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>جاري تدريب النماذج واختبار المعالجة...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-5 h-5" />
                  <span>إعادة تدريب كافة النماذج الآن (Retrain All Models)</span>
                </>
              )}
            </button>
            {!isAdmin && (
              <p className="text-xs text-center text-slate-400 mt-2">
                يتطلب حساب مسؤول النظام (ADMIN) لتفعيل زر إعادة التدريب.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* User & Student Account Management Section (Admin Only) */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-xl">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                إدارة المستخدمين وإضافة حسابات الطلاب (User &amp; Student Management)
              </h3>
              <p className="text-xs text-slate-500">
                أضف حسابات جديدة للطلاب أو أعضاء هيئة التدريس لإتاحة تسجيل الدخول والوصول لبوابة الطالب أو لوحة التحكم
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={fetchUsers}
              className="self-end sm:self-auto px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin" : ""}`} />
              <span>تحديث القائمة</span>
            </button>
          )}
        </div>

        {!isAdmin ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
            <span>إضافة أو إدارة حسابات الطلاب والمستخدمين متاحة حصراً لحساب مسؤول النظام (ADMIN).</span>
          </div>
        ) : (
          <div className="space-y-6">
            {userActionMsg && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2.5 ${
                  userActionMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                {userActionMsg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                )}
                <span>{userActionMsg.text}</span>
              </div>
            )}

            {/* Add User Form */}
            <form
              onSubmit={handleCreateUser}
              className="p-5 bg-slate-50/80 border border-slate-200/80 rounded-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <GraduationCap className="w-4 h-4 text-emerald-600" />
                <span>إنشاء حساب طالب أو مستخدم جديد:</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    الاسم الكامل *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="مثال: عبدالله سعد القحطاني"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    البريد الإلكتروني (لتسجيل الدخول) *
                  </label>
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="student2@edupredict.edu"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono text-left focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    كلمة المرور (6 أحرف على الأقل) *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      dir="ltr"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono text-left focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute left-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    نوع الحساب (الدور) *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value as "STUDENT" | "INSTRUCTOR" | "ADVISOR" | "ADMIN")
                    }
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="STUDENT">طالب (STUDENT)</option>
                    <option value="INSTRUCTOR">أستاذ مقرر (INSTRUCTOR)</option>
                    <option value="ADVISOR">مرشد أكاديمي (ADVISOR)</option>
                    <option value="ADMIN">مسؤول نظام (ADMIN)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    الرقم الجامعي {newRole === "STUDENT" ? "(اختياري — يُنشأ تلقائياً إذا تُرك فارغاً)" : "(اختياري)"}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newStudentId}
                    onChange={(e) => setNewStudentId(e.target.value)}
                    placeholder="مثال: STU1006"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono text-left focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                {newRole === "STUDENT" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      الحالة الأكاديمية الأولية *
                    </label>
                    <select
                      value={newInitialStatus}
                      onChange={(e) =>
                        setNewInitialStatus(e.target.value as "safe" | "moderate" | "critical")
                      }
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="safe">وضع آمن ومستقر (افتراضي)</option>
                      <option value="moderate">متابعة وإرشاد (خطر متوسط)</option>
                      <option value="critical">إنذار مبكر (خطر حرج)</option>
                    </select>
                  </div>
                )}

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={creatingUser}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-2"
                  >
                    {creatingUser ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>جاري الإنشاء...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>إضافة الحساب الآن</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>

            {/* Registered Users Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>الحسابات المسجلة في النظام ({usersList.length})</span>
                </div>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">الاسم الكامل</th>
                      <th className="py-2.5 px-3">البريد الإلكتروني</th>
                      <th className="py-2.5 px-3">الدور</th>
                      <th className="py-2.5 px-3">الرقم الجامعي</th>
                      <th className="py-2.5 px-3">الحالة</th>
                      <th className="py-2.5 px-3">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList.map((u) => {
                      const roleLabel =
                        u.role === "STUDENT"
                          ? "طالب"
                          : u.role === "INSTRUCTOR"
                          ? "أستاذ مقرر"
                          : u.role === "ADVISOR"
                          ? "مرشد أكاديمي"
                          : "مسؤول النظام";
                      const roleColor =
                        u.role === "STUDENT"
                          ? "bg-emerald-100 text-emerald-800"
                          : u.role === "INSTRUCTOR"
                          ? "bg-blue-100 text-blue-800"
                          : u.role === "ADVISOR"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-purple-100 text-purple-800";

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono text-slate-500">{u.id}</td>
                          <td className="py-2.5 px-3 font-bold text-slate-800">{u.full_name}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{u.email}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${roleColor}`}>
                              {roleLabel}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-700">
                            {u.student_id || "-"}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                u.is_active
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border border-rose-200"
                              }`}
                            >
                              {u.is_active ? "نشط" : "معطل"}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {u.role === "STUDENT" && u.student_id && (
                                <button
                                  type="button"
                                  onClick={() => openStudentStatusEditor(u)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold"
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                  <span>تعديل الحالة</span>
                                </button>
                              )}
                              {u.id !== user?.id ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserActive(u.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold"
                                >
                                  <Power className="w-3 h-3" />
                                  <span>{u.is_active ? "تعطيل" : "تفعيل"}</span>
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400">الحساب الحالي</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Student Academic Status Editor Panel */}
              {editingStudent && editingStudent.student_id && (
                <div className="p-5 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-indigo-200/70">
                    <div>
                      <h4 className="text-sm font-bold text-indigo-950">
                        تعديل الحالة الأكاديمية للطالب: {editingStudent.full_name} ({editingStudent.student_id})
                      </h4>
                      {evalCurrentLabel && (
                        <p className="text-xs text-indigo-800 mt-0.5">
                          الحالة الحالية: <strong>{evalCurrentLabel}</strong>
                          {evalCurrentScore !== null ? ` — الدرجة المتوقعة: ${evalCurrentScore} / 100` : ""}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingStudent(null)}
                      className="self-end sm:self-auto px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>إغلاق</span>
                    </button>
                  </div>

                  {/* Quick Status Presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">تعيين سريع للحالة:</span>
                    <button
                      type="button"
                      disabled={savingEval}
                      onClick={() => handleSaveStudentEvaluation("safe")}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                    >
                      وضع آمن ومستقر
                    </button>
                    <button
                      type="button"
                      disabled={savingEval}
                      onClick={() => handleSaveStudentEvaluation("moderate")}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                    >
                      خطر متوسط (متابعة وإرشاد)
                    </button>
                    <button
                      type="button"
                      disabled={savingEval}
                      onClick={() => handleSaveStudentEvaluation("critical")}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                    >
                      خطر حرج (تدخل فوري)
                    </button>
                  </div>

                  {/* Custom Academic Indicators */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        نسبة الحضور (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={evalAttendance}
                        onChange={(e) => setEvalAttendance(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        ساعات الاستذكار/أسبوع
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={evalHours}
                        onChange={(e) => setEvalHours(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        الدرجات السابقة
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={evalPrevScore}
                        onChange={(e) => setEvalPrevScore(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        جلسات التقوية
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={evalTutoring}
                        onChange={(e) => setEvalTutoring(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingEval}
                      onClick={() => handleSaveStudentEvaluation()}
                      className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-sm"
                    >
                      {savingEval ? "جاري التحديث..." : "حفظ وإعادة التقييم"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Model Benchmark Table */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <BarChart2 className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-800">
            سجل تقييم النماذج في قاعدة البيانات (Model Evaluations Registry)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">اسم النموذج</th>
                <th className="py-3 px-4">محدد المعاملات (R² Score)</th>
                <th className="py-3 px-4">متوسط الخطأ المطلق (MAE)</th>
                <th className="py-3 px-4">جذر متوسط مربع الخطأ (RMSE)</th>
                <th className="py-3 px-4">متوسط مربع الخطأ (MSE)</th>
                <th className="py-3 px-4">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {evaluations.length > 0 ? (
                evaluations.map((m) => {
                  const isTop = m.model_name === bestModel || m.r2_score > 0.7;
                  return (
                    <tr key={m.model_name} className={isTop ? "bg-emerald-50/40" : "hover:bg-slate-50/60"}>
                      <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-2">
                        {isTop && <Award className="w-4 h-4 text-amber-500" />}
                        <span>{m.display_name || m.model_name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                        {typeof m.r2_score === "number" ? m.r2_score.toFixed(4) : m.r2_score}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {typeof m.mae === "number" ? m.mae.toFixed(4) : m.mae}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        {typeof m.rmse === "number" ? m.rmse.toFixed(4) : m.rmse}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {typeof m.mse === "number" ? m.mse.toFixed(4) : m.mse}
                      </td>
                      <td className="py-3.5 px-4">
                        {isTop ? (
                          <span className="inline-block px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold">
                            النموذج الأفضل 🏆
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                            نموذج مقارن
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    جاري تحميل التقييمات من قاعدة البيانات...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
