'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  Download,
  Search,
  Filter,
  CheckCircle2,
  RefreshCw,
  FileSpreadsheet,
  ChevronRight,
  ChevronLeft,
  UserCheck,
  GraduationCap,
  Sparkles,
  ClipboardList,
  Clock,
  BookOpen,
  MessageSquare,
} from 'lucide-react';

interface RiskFactorMetric {
  factor_key: string;
  factor_label: string;
  student_count: number;
  percentage: number;
}

interface AtRiskStudentItem {
  id: number;
  session_id: number;
  file_name: string;
  external_student_id: string;
  predicted_score: number;
  risk_threshold: number;
  severity: 'critical' | 'moderate';
  severity_label: string;
  risk_factors: string[];
  recommended_interventions: string[];
  input_features: Record<string, any>;
  created_at: string;
}

interface AtRiskSummary {
  total_at_risk: number;
  critical_count: number;
  moderate_count: number;
  average_score: number;
  top_risk_factors: RiskFactorMetric[];
}

interface AtRiskResponse {
  summary: AtRiskSummary;
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  students: AtRiskStudentItem[];
}

interface AtRiskCenterViewProps {
  onContactStudent?: (studentId: number, externalStudentId: string) => void;
}

export default function AtRiskCenterView({ onContactStudent }: AtRiskCenterViewProps = {}) {
  const [data, setData] = useState<AtRiskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'moderate'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const fetchAtRiskStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: pageSize.toString(),
        severity: severityFilter,
      });
      if (search.trim()) params.append('search', search.trim());

      const res = await fetch(`/api/v1/students/at-risk?${params.toString()}`);
      if (!res.ok) {
        throw new Error('فشل جلب بيانات الطلاب المعرضين للتعثر.');
      }
      const resData = await res.json();
      setData(resData);
    } catch (err: any) {
      setError(err?.message || 'تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAtRiskStudents();
  }, [severityFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchAtRiskStudents();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-3xl p-6 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold border border-rose-400/30 mb-2">
            <ShieldAlert className="h-4 w-4" />
            <span>نظام الإنذار المبكر والتدخل الأكاديمي</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            مركز رعاية ومتابعة الطلاب المعرضين للتعثر الأكاديمي
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm mt-1">
            سجل موحد للمرشدين الأكاديميين لتحديد الطلاب المتعثرين، تشخيص المسببات الأساسية، وتطبيق خطط التدخل العلاجية.
          </p>
        </div>

        <a
          href="/api/v1/students/at-risk/export"
          download
          className="inline-flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl border border-rose-400/30 transition-all shadow-lg hover:shadow-rose-500/20"
        >
          <Download className="h-4 w-4" />
          <span>تصدير تقرير المتعثرين إلى CSV</span>
        </a>
      </div>

      {/* KPI Cards */}
      {data?.summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md">
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              إجمالي الطلاب المتعثرين
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900">
              {data.summary.total_at_risk}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              عبر جميع جلسات التنبؤ المسجلة
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-rose-200 shadow-md">
            <span className="text-xs font-semibold text-rose-600 block mb-1 flex items-center gap-1">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
              حالات حرجة (تدخل فوري)
            </span>
            <div className="text-2xl sm:text-3xl font-black text-rose-600">
              {data.summary.critical_count}
            </div>
            <span className="text-[11px] text-rose-500 mt-1 block">
              درجة متوقعة &lt; 60 أو حضور &lt; 70%
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-200 shadow-md">
            <span className="text-xs font-semibold text-amber-700 block mb-1">
              حالات متوسطة (متابعة وإرشاد)
            </span>
            <div className="text-2xl sm:text-3xl font-black text-amber-600">
              {data.summary.moderate_count}
            </div>
            <span className="text-[11px] text-amber-600 mt-1 block">
              أداء متذبذب قريب من عتبة الخطر
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md">
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              متوسط درجة الطلاب المتعثرين
            </span>
            <div className="text-2xl sm:text-3xl font-black text-indigo-700">
              {data.summary.average_score.toFixed(1)}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              من أصل 100 درجة في الاختبار
            </span>
          </div>
        </div>
      )}

      {/* Top Risk Drivers Pill Bar */}
      {data?.summary && data.summary.top_risk_factors.length > 0 && (
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 text-white">
          <div className="flex items-center gap-2 mb-2 text-xs font-bold text-indigo-200">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>أبرز العوامل المشتركة المسببة للتعثر في الدفعة:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.summary.top_risk_factors.map((factor, idx) => (
              <div
                key={idx}
                className="bg-white/15 border border-white/10 rounded-xl px-3 py-1.5 text-xs flex items-center gap-2"
              >
                <span className="font-medium text-slate-200">{factor.factor_label}</span>
                <span className="bg-rose-500/40 text-rose-200 font-mono font-bold px-1.5 py-0.5 rounded-md text-[11px]">
                  {factor.percentage}% ({factor.student_count} طالب)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Interactive Registry Card */}
      <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-6">
        {/* Toolbar: Search & Severity Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="ابحث بالرقم الجامعي..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-9 pl-3 focus:border-indigo-500 focus:bg-white text-slate-800"
              />
              <Search className="h-4 w-4 text-slate-400 absolute right-3 top-3" />
            </div>
            <button
              type="submit"
              className="text-xs font-semibold px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white shrink-0"
            >
              بحث
            </button>
          </form>

          {/* Severity Tabs */}
          <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('all');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                severityFilter === 'all'
                  ? 'bg-white shadow text-slate-900 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الكل ({data?.summary.total_at_risk ?? '-'})
            </button>
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('critical');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                severityFilter === 'critical'
                  ? 'bg-rose-600 text-white shadow font-bold'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              حالات حرجة ({data?.summary.critical_count ?? '-'})
            </button>
            <button
              type="button"
              onClick={() => {
                setSeverityFilter('moderate');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                severityFilter === 'moderate'
                  ? 'bg-amber-600 text-white shadow font-bold'
                  : 'text-amber-700 hover:bg-amber-50'
              }`}
            >
              حالات متوسطة ({data?.summary.moderate_count ?? '-'})
            </button>
          </div>
        </div>

        {/* Loading / Error States */}
        {loading && (
          <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
            <span className="text-sm">جاري تشخيص وتحديث سجل الطلاب المتعثرين...</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && data && data.students.length === 0 && (
          <div className="py-12 text-center text-slate-500 space-y-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
            <p className="text-base font-bold text-slate-800">
              لا توجد حالات تعثر مطابقة للمعايير المحددة
            </p>
            <p className="text-xs text-slate-500">
              جميع الطلاب ضمن النطاق الآمن أو لا توجد نتائج للبحث الحالي.
            </p>
          </div>
        )}

        {/* Student Cards Grid */}
        {!loading && !error && data && data.students.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.students.map((student) => {
              const isCrit = student.severity === 'critical';
              return (
                <div
                  key={student.id}
                  className={`rounded-2xl p-5 border transition-all hover:shadow-lg ${
                    isCrit
                      ? 'border-rose-200 bg-rose-50/20 hover:border-rose-300'
                      : 'border-amber-200 bg-amber-50/15 hover:border-amber-300'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-sm text-slate-900">
                          {student.external_student_id}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            isCrit
                              ? 'bg-rose-100 text-rose-800 border-rose-200'
                              : 'bg-amber-100 text-amber-800 border-amber-200'
                          }`}
                        >
                          {student.severity_label}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        الملف: {student.file_name} (جلسة #{student.session_id})
                      </span>
                    </div>

                    <div className="text-left shrink-0">
                      <span className="text-[10px] text-slate-500 block">الدرجة المتوقعة</span>
                      <span className="font-mono font-black text-lg text-rose-600">
                        {student.predicted_score.toFixed(1)}
                      </span>
                      <span className="text-[10px] text-slate-400 block font-mono">
                        (العتبة: {student.risk_threshold})
                      </span>
                    </div>
                  </div>

                  {/* Academic Indicators Bar */}
                  <div className="grid grid-cols-3 gap-2 py-3 text-center text-xs border-b border-slate-100">
                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">نسبة الحضور</span>
                      <strong className={`font-mono text-xs ${Number(student.input_features?.Attendance) < 75 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {student.input_features?.Attendance ?? '-'}%
                      </strong>
                    </div>

                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">ساعات الاستذكار</span>
                      <strong className={`font-mono text-xs ${Number(student.input_features?.Hours_Studied) < 15 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {student.input_features?.Hours_Studied ?? '-'} س/أسبوع
                      </strong>
                    </div>

                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">الدرجات السابقة</span>
                      <strong className={`font-mono text-xs ${Number(student.input_features?.Previous_Scores) < 65 ? 'text-rose-600' : 'text-slate-800'}`}>
                        {student.input_features?.Previous_Scores ?? '-'}
                      </strong>
                    </div>
                  </div>

                  {/* Risk Factors */}
                  <div className="mt-3">
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                      الأسباب والمسببات الرئيسية للتعثر:
                    </span>
                    <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside bg-white p-2.5 rounded-xl border border-slate-100">
                      {student.risk_factors.map((factor, i) => (
                        <li key={i} className="text-slate-700">{factor}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommended Interventions */}
                  <div className="mt-3">
                    <span className="text-[11px] font-bold text-indigo-700 flex items-center gap-1.5 mb-1.5">
                      <ClipboardList className="h-3.5 w-3.5 text-indigo-600" />
                      التدخل الأكاديمي الموصى به:
                    </span>
                    <div className="bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-100 space-y-1">
                      {student.recommended_interventions.map((action, i) => (
                        <div key={i} className="text-xs text-indigo-950 flex items-start gap-1.5">
                          <span className="text-indigo-600 font-bold shrink-0">•</span>
                          <span>{action}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Button: Direct Contact / Academic Guidance */}
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">إجراء المتابعة:</span>
                    <button
                      type="button"
                      onClick={() => onContactStudent && onContactStudent(student.id, student.external_student_id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-all shadow-sm"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-indigo-600" />
                      <span>تواصل مع الطالب / إرسال توجيه</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {data && data.total_pages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <div>
              عرض <strong className="text-slate-900">{(data.page - 1) * data.page_size + 1}</strong> إلى{' '}
              <strong className="text-slate-900">{Math.min(data.page * data.page_size, data.total)}</strong> من{' '}
              <strong className="text-slate-900">{data.total}</strong> طالب متعثر
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span className="px-3 py-1 font-medium text-slate-700">
                صفحة {data.page} من {data.total_pages}
              </span>

              <button
                type="button"
                disabled={data.page >= data.total_pages}
                onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

