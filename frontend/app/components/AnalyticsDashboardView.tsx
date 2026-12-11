'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Brain,
  Award,
  BookOpen,
  Users,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  Sparkles,
  GraduationCap,
} from 'lucide-react';

interface ScoreBin {
  bin_label: string;
  min_score: number;
  max_score: number;
  count: number;
  percentage: number;
}

interface GradeItem {
  letter: string;
  description: string;
  count: number;
  percentage: number;
  color: string;
}

interface CorrelationItem {
  feature_name: string;
  category_or_range: string;
  average_predicted_score: number;
  student_count: number;
}

interface BenchmarkItem {
  model_name: string;
  display_name: string;
  mae: number;
  mse: number;
  rmse: number;
  r2_score: number;
  is_best_model: boolean;
  rank: number;
}

interface AnalyticsData {
  total_students_evaluated: number;
  total_sessions_recorded: number;
  overall_at_risk_count: number;
  overall_safe_count: number;
  overall_at_risk_percentage: number;
  average_predicted_score: number;
  score_distribution: ScoreBin[];
  grade_distribution: GradeItem[];
  study_time_impact: CorrelationItem[];
  attendance_impact: CorrelationItem[];
  resources_impact: CorrelationItem[];
  motivation_impact: CorrelationItem[];
  model_benchmarks: BenchmarkItem[];
}

export default function AnalyticsDashboardView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/analytics/overview');
      if (!res.ok) {
        throw new Error('فشل جلب الإحصائيات الأكاديمية.');
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-3xl p-6 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-400/30 mb-2">
            <BarChart3 className="h-4 w-4" />
            <span>لوحة التحليلات والإحصائيات التنبؤية</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            مؤشرات الأداء الأكاديمي وعوامل التأثير على درجات الطلاب
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm mt-1">
            تحليل إحصائي شامل لتوزيع التقديرات وعلاقة عادات الاستذكار والحضور بالدرجات الأكاديمية ونماذج الذكاء الاصطناعي.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAnalytics}
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all border border-white/10 shrink-0"
          title="تحديث البيانات"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && (
        <div className="bg-white/10 rounded-2xl p-12 text-center text-white border border-white/10 flex items-center justify-center gap-3">
          <RefreshCw className="h-5 w-5 animate-spin text-indigo-400" />
          <span className="text-sm">جاري تجميع المؤشرات الإحصائية الأكاديمية...</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-500/20 border border-rose-500/40 rounded-2xl p-4 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && data && (
        <>
          {/* Row 1: KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block mb-1">
                إجمالي الطلاب الخاضعين للتقييم
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {data.total_students_evaluated.toLocaleString('ar-SA')}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                عبر {data.total_sessions_recorded} جلسة تنبؤ مسجلة
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-200 shadow-md">
              <span className="text-xs font-semibold text-emerald-700 block mb-1">
                نسبة الطلاب في النطاق الآمن
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700">
                {(100 - data.overall_at_risk_percentage).toFixed(1)}%
              </div>
              <span className="text-[11px] text-emerald-600 mt-1 block">
                {data.overall_safe_count.toLocaleString('ar-SA')} طالب فوق عتبة الخطر
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-rose-200 shadow-md">
              <span className="text-xs font-semibold text-rose-600 block mb-1">
                نسبة المعرضين للتعثر
              </span>
              <div className="text-2xl sm:text-3xl font-black text-rose-600">
                {data.overall_at_risk_percentage}%
              </div>
              <span className="text-[11px] text-rose-500 mt-1 block">
                {data.overall_at_risk_count.toLocaleString('ar-SA')} طالب بحاجة لرعاية أكاديمية
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md">
              <span className="text-xs font-semibold text-slate-500 block mb-1">
                متوسط الدرجة العامة
              </span>
              <div className="text-2xl sm:text-3xl font-black text-indigo-700">
                {data.average_predicted_score.toFixed(1)}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                معدل التحصيل التقديري العام
              </span>
            </div>
          </div>

          {/* Row 2: Grade Scale and Score Range Distributions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Grade Scale Distribution */}
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <GraduationCap className="h-5 w-5 text-indigo-600" />
                    <span>توزيع التقديرات الأكاديمية (Saudi Scale)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    تصنيف الطلاب حسب سلم التقديرات الجامعي السعودي
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {data.grade_distribution.map((grade) => (
                  <div key={grade.letter} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-bold font-mono px-2 py-0.5 rounded text-white text-[11px]"
                          style={{ backgroundColor: grade.color }}
                        >
                          {grade.letter}
                        </span>
                        <span className="font-medium text-slate-700">{grade.description}</span>
                      </div>
                      <div className="font-mono text-slate-600 text-xs">
                        <strong>{grade.count.toLocaleString('ar-SA')}</strong> ({grade.percentage}%)
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(grade.percentage, 2)}%`,
                          backgroundColor: grade.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Score Range Distribution Bins */}
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-indigo-600" />
                    <span>توزيع نطاقات الدرجات (Histogram)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    كثافة توزيع الطلاب حسب فئات الدرجة المتوقعة
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {data.score_distribution.map((bin) => (
                  <div key={bin.bin_label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 font-mono">{bin.bin_label} درجة</span>
                      <span className="font-mono text-slate-600">
                        <strong>{bin.count.toLocaleString('ar-SA')} طالب</strong> ({bin.percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-700 transition-all duration-500"
                        style={{ width: `${Math.max(bin.percentage, 2)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Behavioral Factors & Correlation Analysis */}
          <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-indigo-600" />
                  <span>أثر العوامل الأكاديمية والسلوكية على متوسط درجات الطلاب</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  مقارنة تأثير عادات الاستذكار والحضور والدافعية والمصادر على التحصيل الفعلي
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Study Time */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-indigo-600" />
                  ساعات الاستذكار
                </span>
                <div className="space-y-2">
                  {data.study_time_impact.map((item, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div className="text-[11px] text-slate-500">{item.category_or_range}</div>
                      <div className="font-mono font-bold text-sm text-indigo-700 mt-0.5">
                        {item.average_predicted_score} درجة
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Attendance */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-600" />
                  نسبة الحضور
                </span>
                <div className="space-y-2">
                  {data.attendance_impact.map((item, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div className="text-[11px] text-slate-500">{item.category_or_range}</div>
                      <div className="font-mono font-bold text-sm text-emerald-700 mt-0.5">
                        {item.average_predicted_score} درجة
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Resources */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-blue-600" />
                  مصادر التعلم
                </span>
                <div className="space-y-2">
                  {data.resources_impact.map((item, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div className="text-[11px] text-slate-500">{item.category_or_range}</div>
                      <div className="font-mono font-bold text-sm text-blue-700 mt-0.5">
                        {item.average_predicted_score} درجة
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Motivation */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  مستوى الدافعية
                </span>
                <div className="space-y-2">
                  {data.motivation_impact.map((item, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div className="text-[11px] text-slate-500">{item.category_or_range}</div>
                      <div className="font-mono font-bold text-sm text-amber-700 mt-0.5">
                        {item.average_predicted_score} درجة
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Machine Learning Benchmark Evaluation */}
          <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Brain className="h-5 w-5 text-indigo-600" />
                  <span>مقارنة أداء وتفوق نماذج الذكاء الاصطناعي (Model Benchmarks)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  التقييم المقارن لنماذج الانحدار الثلاثة على نفس مجموعة بيانات الاختبار المستقلة (20% Holdout)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-xs text-right">
                <thead className="bg-slate-50 text-slate-700 font-bold">
                  <tr>
                    <th className="p-3">الترتيب</th>
                    <th className="p-3">النموذج</th>
                    <th className="p-3 text-center">معامل التحديد ($R^2$ Score)</th>
                    <th className="p-3 text-center">متوسط الخطأ المطلق (MAE)</th>
                    <th className="p-3 text-center">جذر متوسط مربعات الخطأ (RMSE)</th>
                    <th className="p-3 text-center">الحالة والنتيجة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {data.model_benchmarks.map((m) => (
                    <tr
                      key={m.model_name}
                      className={`hover:bg-slate-50 transition-colors ${
                        m.is_best_model ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="p-3 font-mono font-bold">
                        {m.rank === 1 ? '🥇 الأول' : m.rank === 2 ? '🥈 الثاني' : '🥉 الثالث'}
                      </td>
                      <td className="p-3 font-bold text-slate-900">
                        {m.display_name}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-indigo-700 text-sm">
                        {(m.r2_score * 100).toFixed(2)}%
                      </td>
                      <td className="p-3 text-center font-mono text-slate-700">
                        {m.mae.toFixed(4)}
                      </td>
                      <td className="p-3 text-center font-mono text-slate-700">
                        {m.rmse.toFixed(4)}
                      </td>
                      <td className="p-3 text-center">
                        {m.is_best_model ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <Award className="h-3.5 w-3.5 text-emerald-600" />
                            النموذج الفائز (Best Model)
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium text-slate-500 bg-slate-100">
                            نموذج مقارن
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
