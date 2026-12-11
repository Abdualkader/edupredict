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
} from "lucide-react";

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

  useEffect(() => {
    fetchSettings();
    fetchEvaluations();
  }, []);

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
