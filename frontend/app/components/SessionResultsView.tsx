'use client';

import React, { useState, useEffect } from 'react';
import {
  Download,
  Search,
  Filter,
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Users,
  GraduationCap,
  Award,
  RefreshCw,
  ChevronRight,
  ChevronLeft,
  FileSpreadsheet,
} from 'lucide-react';

interface SessionResultsViewProps {
  sessionId: number;
  onBack: () => void;
}

interface StudentResultItem {
  id: number;
  external_student_id?: string;
  input_features: Record<string, any>;
  predicted_score: number;
  actual_score?: number | null;
  absolute_error?: number | null;
  is_at_risk: boolean;
  status: string;
  created_at: string;
}

interface SessionSummary {
  id: number;
  file_name: string;
  model_name: string;
  target_name: string;
  risk_threshold: number;
  total_students: number;
  at_risk_count: number;
  safe_count: number;
  at_risk_percentage: number;
  created_at: string;
  user_name?: string;
}

interface PaginatedData {
  session: SessionSummary;
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  results: StudentResultItem[];
}

function getGradeLetter(score: number): { letter: string; description: string; color: string } {
  if (score >= 95) return { letter: 'A+', description: 'ممتاز مرتفع', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  if (score >= 90) return { letter: 'A', description: 'ممتاز', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };
  if (score >= 85) return { letter: 'B+', description: 'جيد جداً مرتفع', color: 'text-teal-600 bg-teal-50 border-teal-200' };
  if (score >= 80) return { letter: 'B', description: 'جيد جداً', color: 'text-blue-600 bg-blue-50 border-blue-200' };
  if (score >= 75) return { letter: 'C+', description: 'جيد مرتفع', color: 'text-indigo-600 bg-indigo-50 border-indigo-200' };
  if (score >= 70) return { letter: 'C', description: 'جيد', color: 'text-amber-600 bg-amber-50 border-amber-200' };
  if (score >= 60) return { letter: 'D', description: 'مقبول', color: 'text-orange-600 bg-orange-50 border-orange-200' };
  return { letter: 'F', description: 'راسب / متعثر', color: 'text-rose-600 bg-rose-50 border-rose-200' };
}

export default function SessionResultsView({ sessionId, onBack }: SessionResultsViewProps) {
  const [data, setData] = useState<PaginatedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | 'at_risk' | 'safe'>('all');
  const [sortBy, setSortBy] = useState<'id' | 'score' | 'error'>('id');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const fetchResults = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        page_size: pageSize.toString(),
        sort_by: sortBy,
        sort_order: sortOrder,
      });

      if (search.trim()) params.append('search', search.trim());
      if (riskFilter !== 'all') params.append('risk_status', riskFilter);

      const res = await fetch(`/api/v1/predictions/sessions/${sessionId}/results?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`فشل تحميل نتائج الجلسة #${sessionId}`);
      }

      const resData = await res.json();
      setData(resData);
    } catch (err: any) {
      setError(err?.message || 'حدث خطأ أثناء جلب نتائج الجلسة.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [sessionId, page, pageSize, riskFilter, sortBy, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchResults();
  };

  return (
    <div className="space-y-6">
      {/* Top Bar with Back and Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/10 backdrop-blur-md border border-white/10 rounded-3xl p-5 text-white">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all border border-white/10"
            title="العودة للجلسات"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-300 font-mono font-bold border border-indigo-400/30">
                جلسة #{sessionId}
              </span>
              <span className="text-xs text-slate-300">
                {data?.session.created_at ? new Date(data.session.created_at).toLocaleString('ar-SA') : ''}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold mt-1 text-white">
              نتائج تحليل الدفعة: {data?.session.file_name || 'ملف الطلاب'}
            </h2>
          </div>
        </div>

        <a
          href={`/api/v1/predictions/sessions/${sessionId}/export`}
          download
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl border border-emerald-400/30 transition-all shadow-lg hover:shadow-emerald-500/20"
        >
          <Download className="h-4 w-4" />
          <span>تصدير النتائج الكاملة إلى CSV</span>
        </a>
      </div>

      {/* KPI Summary Cards */}
      {data?.session && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Total Students */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">إجمالي طلاب الدفعة</span>
              <Users className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {data.session.total_students}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              النموذج: <strong className="text-indigo-600">{data.session.model_name}</strong>
            </span>
          </div>

          {/* Card 2: At-Risk Count */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-rose-200 shadow-md">
            <div className="flex items-center justify-between text-rose-600 mb-2">
              <span className="text-xs font-semibold">المعرضون للتعثر الأكاديمي</span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-rose-600">
              {data.session.at_risk_count}
              <span className="text-sm font-normal text-rose-500 mr-2">
                ({data.session.at_risk_percentage}%)
              </span>
            </div>
            <span className="text-[11px] text-rose-500 mt-1 block">
              درجة أقل من عتبة الإنذار ({data.session.risk_threshold})
            </span>
          </div>

          {/* Card 3: Safe Count */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-200 shadow-md">
            <div className="flex items-center justify-between text-emerald-600 mb-2">
              <span className="text-xs font-semibold">الطلاب في النطاق الآمن</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700">
              {data.session.safe_count}
              <span className="text-sm font-normal text-emerald-600 mr-2">
                ({((data.session.safe_count / data.session.total_students) * 100).toFixed(1)}%)
              </span>
            </div>
            <span className="text-[11px] text-emerald-600 mt-1 block">
              أداء مستقر فوق العتبة المحددة
            </span>
          </div>

          {/* Card 4: Target & Threshold */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">متغير التوقع والعتبة</span>
              <Award className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {data.session.target_name}
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              عتبة الخطر المعتمدة: <strong>{data.session.risk_threshold} نقطة</strong>
            </span>
          </div>
        </div>
      )}

      {/* Main Results Table Card */}
      <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4">
        {/* Toolbar: Search, Filters, Sorters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          {/* Search form */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-sm w-full">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="ابحث بالرقم الجامعي للطالب..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-9 pl-3 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 text-slate-800"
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

          {/* Filters and Sorters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Risk filter buttons */}
            <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => {
                  setRiskFilter('all');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  riskFilter === 'all'
                    ? 'bg-white shadow text-slate-900 font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الكل ({data?.session.total_students ?? '-'})
              </button>
              <button
                type="button"
                onClick={() => {
                  setRiskFilter('at_risk');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  riskFilter === 'at_risk'
                    ? 'bg-rose-500 text-white shadow font-bold'
                    : 'text-rose-600 hover:bg-rose-50'
                }`}
              >
                معرض للتعثر ({data?.session.at_risk_count ?? '-'})
              </button>
              <button
                type="button"
                onClick={() => {
                  setRiskFilter('safe');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  riskFilter === 'safe'
                    ? 'bg-emerald-600 text-white shadow font-bold'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                آمن ({data?.session.safe_count ?? '-'})
              </button>
            </div>

            {/* Sorter */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [sb, so] = e.target.value.split('-') as [any, any];
                setSortBy(sb);
                setSortOrder(so);
                setPage(1);
              }}
              className="text-xs rounded-xl border border-slate-300 bg-white py-2 px-3 text-slate-700 focus:border-indigo-500"
            >
              <option value="id-asc">الترتيب الافتراضي</option>
              <option value="score-desc">الدرجة: من الأعلى للأدنى</option>
              <option value="score-asc">الدرجة: من الأدنى للأعلى</option>
              <option value="error-desc">الخطأ: من الأكبر للأصغر</option>
            </select>
          </div>
        </div>

        {/* Loading / Error States */}
        {loading && (
          <div className="py-12 text-center text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
            <span className="text-sm">جاري جلب سجلات الطلاب...</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        {/* Results Table */}
        {!loading && !error && data && data.results.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            <p className="text-sm font-medium">لم يتم العثور على أي نتائج مطابقة للشروط المحددة.</p>
          </div>
        )}

        {!loading && !error && data && data.results.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs text-right">
              <thead className="bg-slate-50 text-slate-700 font-bold">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">الرقم الجامعي</th>
                  <th className="p-3">ساعات الاستذكار</th>
                  <th className="p-3">نسبة الحضور</th>
                  <th className="p-3">الدرجات السابقة</th>
                  <th className="p-3 text-center">الدرجة المتوقعة</th>
                  <th className="p-3 text-center">التقدير</th>
                  <th className="p-3 text-center">حالة الإنذار</th>
                  <th className="p-3 text-center">الدرجة الفعلية / الخطأ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {data.results.map((item, idx) => {
                  const grade = getGradeLetter(item.predicted_score);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50 transition-colors ${
                        item.is_at_risk ? 'bg-rose-50/30' : ''
                      }`}
                    >
                      <td className="p-3 text-slate-400 font-mono">
                        {(data.page - 1) * data.page_size + idx + 1}
                      </td>
                      <td className="p-3 font-mono font-bold text-indigo-700">
                        {item.external_student_id || `STU-${item.id}`}
                      </td>
                      <td className="p-3 text-slate-700">
                        {item.input_features?.Hours_Studied ?? '-'} س/أسبوع
                      </td>
                      <td className="p-3 text-slate-700">
                        {item.input_features?.Attendance ?? '-'}%
                      </td>
                      <td className="p-3 text-slate-700">
                        {item.input_features?.Previous_Scores ?? '-'}
                      </td>
                      <td className="p-3 text-center">
                        <span className="font-mono font-black text-sm text-slate-900">
                          {item.predicted_score.toFixed(1)}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-lg border font-bold text-xs ${grade.color}`}
                        >
                          {grade.letter}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        {item.is_at_risk ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            <AlertTriangle className="h-3 w-3 text-rose-600" />
                            معرض للتعثر
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            آمن
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center font-mono text-slate-600">
                        {item.actual_score !== null && item.actual_score !== undefined ? (
                          <span>
                            {item.actual_score} (خطأ: ±{item.absolute_error})
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {data && data.total_pages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <div>
              عرض{' '}
              <strong className="text-slate-900">
                {(data.page - 1) * data.page_size + 1}
              </strong>{' '}
              إلى{' '}
              <strong className="text-slate-900">
                {Math.min(data.page * data.page_size, data.total)}
              </strong>{' '}
              من إجمالي <strong className="text-slate-900">{data.total}</strong> طالب
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700"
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
                className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700"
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

