'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Play,
  RefreshCw,
  FileText,
  Sliders,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface BatchUploadViewProps {
  onSessionCreated: (sessionId: number) => void;
}

interface ValidationPreview {
  is_valid: boolean;
  total_rows: number;
  valid_rows: number;
  errors: string[];
  warnings: string[];
  recognized_features: string[];
  missing_features: string[];
  has_student_id: boolean;
  has_actual_score: boolean;
  preview_rows: Record<string, any>[];
}

export default function BatchUploadView({ onSessionCreated }: BatchUploadViewProps) {
  const { token } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validation, setValidation] = useState<ValidationPreview | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [modelName, setModelName] = useState<'linear_regression' | 'random_forest' | 'decision_tree'>(
    'linear_regression'
  );
  const [riskThreshold, setRiskThreshold] = useState<number>(65);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const postWithDirectFallback = async (path: string, formData: FormData, headers?: HeadersInit) => {
    const publicApiBase = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
    const endpoints = publicApiBase ? [`${publicApiBase}${path}`, path] : [path];
    let lastErr: unknown = null;

    for (const url of endpoints) {
      try {
        return await fetch(url, {
          method: 'POST',
          headers,
          body: formData,
        });
      } catch (err) {
        lastErr = err;
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('تعذر الاتصال بخادم التنبؤ.');
  };

  const handleFileSelection = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setValidationError('الملف المحدد ليس بصيغة CSV صالحة. يرجى اختيار ملف CSV.');
      setSelectedFile(null);
      setValidation(null);
      return;
    }

    setSelectedFile(file);
    setValidationError(null);
    setValidation(null);
    setIsValidating(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await postWithDirectFallback('/api/v1/predictions/validate-csv', formData);

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const msg =
          errJson?.error?.message ||
          errJson?.detail ||
          errJson?.message ||
          `فشل التحقق من ملف CSV (HTTP ${res.status}).`;
        throw new Error(msg);
      }

      const data: ValidationPreview = await res.json();
      setValidation(data);
    } catch (err: any) {
      setValidationError(err?.message || 'حدث خطأ أثناء فحص بنية الملف.');
    } finally {
      setIsValidating(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleRunBatch = async () => {
    if (!selectedFile || !validation?.is_valid) return;

    setIsSubmitting(true);
    setValidationError(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('model_name', modelName);
      formData.append('risk_threshold', riskThreshold.toString());

      const res = await postWithDirectFallback(
        '/api/v1/predictions/upload',
        formData,
        token ? { Authorization: `Bearer ${token}` } : undefined
      );

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const msg =
          errJson?.error?.message ||
          errJson?.detail ||
          errJson?.message ||
          `فشل تنفيذ التنبؤ للدفعة (HTTP ${res.status}).`;
        throw new Error(msg);
      }

      const data = await res.json();
      if (data.success && data.session?.id) {
        onSessionCreated(data.session.id);
      }
    } catch (err: any) {
      setValidationError(err?.message || 'تعذر تشغيل التنبؤ الجماعي وحفظ الجلسة.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Download Template */}
      <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-3xl p-6 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <UploadCloud className="h-6 w-6 text-indigo-400" />
            <span>الرفع الجماعي لملفات بيانات الطلاب (CSV)</span>
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm mt-1">
            ارفع ملف CSV يحتوي على سجلات الطلاب لتوليد توقعات شاملة وتحديد حالات الإنذار المبكر تلقائياً.
          </p>
        </div>

        <a
          href="/api/v1/predictions/template?sample=true"
          download="EduPredict_Student_Template.csv"
          className="inline-flex items-center gap-2 bg-indigo-600/80 hover:bg-indigo-600 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl border border-indigo-400/30 transition-all shadow-lg hover:shadow-indigo-500/20"
        >
          <Download className="h-4 w-4" />
          <span>تحميل نموذج CSV التجريبي</span>
        </a>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative cursor-pointer rounded-3xl border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
          isDragOver
            ? 'border-indigo-400 bg-indigo-500/10 scale-[1.01]'
            : 'border-white/20 bg-white/5 hover:border-white/40 hover:bg-white/10'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              handleFileSelection(file);
            }
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 mb-4 border border-indigo-400/30">
          <FileSpreadsheet className="h-8 w-8" />
        </div>

        <h3 className="text-lg font-bold text-white mb-1">
          {selectedFile ? selectedFile.name : 'اسحب وأفلت ملف CSV هنا، أو انقر للاختيار'}
        </h3>
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
          يدعم ملفات CSV بحجم أقصى 10 ميجابايت. يجب أن يحتوي الملف على خصائص الطالب الأكاديمية الـ 19.
        </p>

        {selectedFile && (
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-xs text-indigo-200 border border-white/15">
            <FileText className="h-3.5 w-3.5 text-indigo-400" />
            <span>حجم الملف: {(selectedFile.size / 1024).toFixed(1)} كيلوبايت</span>
          </div>
        )}
      </div>

      {/* Validating indicator */}
      {isValidating && (
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 text-center text-white border border-white/10 flex items-center justify-center gap-3">
          <RefreshCw className="h-5 w-5 animate-spin text-indigo-400" />
          <span className="text-sm font-medium">جاري فحص وتدقيق بنية الأعمدة والبيانات في الملف...</span>
        </div>
      )}

      {/* Validation Error Banner */}
      {validationError && (
        <div className="bg-rose-500/20 border border-rose-500/40 rounded-2xl p-4 text-rose-200 text-sm flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block mb-1">خطأ في التحقق من الملف:</span>
            <span>{validationError}</span>
          </div>
        </div>
      )}

      {/* Validation Results Card */}
      {validation && !isValidating && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 text-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <div className="flex items-center gap-2">
                {validation.is_valid ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    الملف سليم وجاهز للتنبؤ
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                    <AlertTriangle className="h-4 w-4 text-rose-600" />
                    الملف يحتوي على أخطاء يجب معالجتها
                  </span>
                )}
                <span className="text-xs text-slate-500">
                  إجمالي السجلات: <strong className="text-slate-800">{validation.total_rows} طالب</strong>
                </span>
              </div>
              <h4 className="text-lg font-bold text-slate-900 mt-2">
                تقرير التحقق المسبق من بنية البيانات (Pre-flight Validation)
              </h4>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className={`px-2.5 py-1 rounded-lg ${validation.has_student_id ? 'bg-slate-100 font-medium' : 'bg-amber-50 text-amber-800'}`}>
                {validation.has_student_id ? '✓ يتضمن أرقام الطلاب' : 'ℹ سيتم توليد أرقام تلقائية للطلاب'}
              </span>
              {validation.has_actual_score && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-medium">
                  ✓ يتضمن درجات فعلية للمقارنة
                </span>
              )}
            </div>
          </div>

          {/* Errors list if invalid */}
          {!validation.is_valid && validation.errors.length > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-2">
              <h5 className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                الملاحظات والأخطاء المكتشفة ({validation.errors.length}):
              </h5>
              <ul className="text-xs text-rose-800 space-y-1 list-disc list-inside">
                {validation.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Sample Preview Table */}
          {validation.preview_rows.length > 0 && (
            <div>
              <h5 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-indigo-600" />
                معاينة عينة من السجلات الأولى ({validation.preview_rows.length} من {validation.total_rows}):
              </h5>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-xs text-right">
                  <thead className="bg-slate-50 text-slate-700 font-semibold">
                    <tr>
                      <th className="p-2.5">رقم الطالب</th>
                      <th className="p-2.5">ساعات الاستذكار</th>
                      <th className="p-2.5">نسبة الحضور</th>
                      <th className="p-2.5">الدرجات السابقة</th>
                      <th className="p-2.5">ساعات النوم</th>
                      <th className="p-2.5">المشاركة الأسرية</th>
                      <th className="p-2.5">الدرجة الفعلية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {validation.preview_rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 font-mono font-medium text-indigo-700">
                          {row.StudentID || row.student_id || `طالب #${idx + 1}`}
                        </td>
                        <td className="p-2.5">{row.Hours_Studied ?? '-'}</td>
                        <td className="p-2.5">{row.Attendance ?? '-'}%</td>
                        <td className="p-2.5">{row.Previous_Scores ?? '-'}</td>
                        <td className="p-2.5">{row.Sleep_Hours ?? '-'}</td>
                        <td className="p-2.5">{row.Parental_Involvement ?? '-'}</td>
                        <td className="p-2.5 font-bold text-slate-700">{row.Exam_Score ?? 'غير متوفر'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Model Selection and Execution Controls */}
          {validation.is_valid && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
              <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sliders className="h-4 w-4 text-indigo-600" />
                إعدادات تشغيل التنبؤ الجماعي:
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Model Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    النموذج الذكي للتنبؤ:
                  </label>
                  <select
                    value={modelName}
                    onChange={(e: any) => setModelName(e.target.value)}
                    className="w-full text-xs font-medium rounded-xl border border-slate-300 bg-white p-2.5 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 text-slate-800"
                  >
                    <option value="linear_regression">الانحدار الخطي — Linear Regression (النموذج الأفضل 🏆)</option>
                    <option value="random_forest">الغابة العشوائية — Random Forest Regressor</option>
                    <option value="decision_tree">شجرة القرار — Decision Tree Regressor</option>
                  </select>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    حقق الانحدار الخطي أعلى دقة $R^2 = 76.96\%$ وأقل نسبة خطأ $MAE = 0.45$.
                  </span>
                </div>

                {/* Risk Threshold */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    عتبة درجة الإنذار المبكر (الخطر): {riskThreshold}
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={50}
                      max={85}
                      step={1}
                      value={riskThreshold}
                      onChange={(e) => setRiskThreshold(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <span className="font-mono font-bold text-sm text-indigo-700 bg-white border border-slate-200 px-3 py-1 rounded-lg">
                      {riskThreshold}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    يُصنف الطالب كـ "معرض للتعثر" إذا كانت درجته المتوقعة أقل من {riskThreshold}.
                  </span>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleRunBatch}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all shadow-lg hover:shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>جاري معالجة وتوليد التوقعات لـ {validation.total_rows} طالب...</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-white" />
                      <span>بدء التنبؤ للدفعة وحفظ الجلسة ({validation.total_rows} طالب)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

