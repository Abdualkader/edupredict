'use client';

import React, { useState, useEffect } from 'react';
import {
  History,
  FileSpreadsheet,
  Download,
  Eye,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Users,
} from 'lucide-react';

interface SessionsHistoryViewProps {
  onSelectSession: (sessionId: number) => void;
  onNewBatchClick: () => void;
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

export default function SessionsHistoryView({
  onSelectSession,
  onNewBatchClick,
}: SessionsHistoryViewProps) {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/v1/predictions/sessions');
      if (!res.ok) {
        throw new Error('فشل جلب سجل جلسات التنبؤ.');
      }
      const data: SessionSummary[] = await res.json();
      setSessions(data);
    } catch (err: any) {
      setError(err?.message || 'تعذر الاتصال بقاعدة البيانات.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleDelete = async (sessionId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`هل أنت متأكد من رغبتك في حذف الجلسة رقم #${sessionId} وجميع بياناتها؟`)) {
      return;
    }

    setDeletingId(sessionId);
    try {
      const res = await fetch(`/api/v1/predictions/sessions/${sessionId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        throw new Error('فشل حذف الجلسة.');
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err: any) {
      alert(err?.message || 'حدث خطأ أثناء محاولة الحذف.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-3xl p-6 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6 text-indigo-400" />
            <span>سجل جلسات التنبؤ والتحليل السابقة</span>
          </h2>
          <p className="text-slate-300 text-xs sm:text-sm mt-1">
            أرشيف كامل لجلسات التنبؤ الأكاديمي، مع إمكانية مراجعة تفاصيل الطلاب وتحميل ملفات النتائج.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSessions}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all border border-white/10"
            title="تحديث القائمة"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onNewBatchClick}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-lg hover:shadow-indigo-500/20"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>رفع دفعة جديدة</span>
          </button>
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="bg-white/10 rounded-2xl p-12 text-center text-white border border-white/10 flex items-center justify-center gap-3">
          <RefreshCw className="h-5 w-5 animate-spin text-indigo-400" />
          <span className="text-sm">جاري تحميل سجل الجلسات...</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="bg-rose-500/20 border border-rose-500/40 rounded-2xl p-4 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && sessions.length === 0 && (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-xl space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <History className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">لا توجد جلسات تنبؤ سابقة مسجلة</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            لم يتم رفع أي دفعات طلابية بعد. يمكنك البدء برفع ملف CSV لتوليد أول جلسة تنبؤ وحفظها في قاعدة البيانات.
          </p>
          <button
            type="button"
            onClick={onNewBatchClick}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-all shadow-md"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>رفع وتحليل أول دفعة طلابية</span>
          </button>
        </div>
      )}

      {/* Sessions Table */}
      {!loading && !error && sessions.length > 0 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs text-right">
              <thead className="bg-slate-50 text-slate-700 font-bold">
                <tr>
                  <th className="p-3"># الجلسة</th>
                  <th className="p-3">اسم الملف</th>
                  <th className="p-3">النموذج</th>
                  <th className="p-3">تاريخ ووقت التحليل</th>
                  <th className="p-3 text-center">إجمالي الطلاب</th>
                  <th className="p-3 text-center">المعرضون للتعثر</th>
                  <th className="p-3 text-center">عتبة الخطر</th>
                  <th className="p-3 text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {sessions.map((session) => (
                  <tr
                    key={session.id}
                    onClick={() => onSelectSession(session.id)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                  >
                    <td className="p-3 font-mono font-bold text-indigo-700">
                      #{session.id}
                    </td>
                    <td className="p-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="truncate max-w-[200px]">{session.file_name}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                        {session.model_name}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{new Date(session.created_at).toLocaleString('ar-SA')}</span>
                      </div>
                    </td>
                    <td className="p-3 text-center font-bold text-slate-800">
                      {session.total_students} طالب
                    </td>
                    <td className="p-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[11px] bg-rose-100 text-rose-800 border border-rose-200">
                        <AlertTriangle className="h-3 w-3 text-rose-600" />
                        {session.at_risk_count} ({session.at_risk_percentage}%)
                      </span>
                    </td>
                    <td className="p-3 text-center font-mono font-medium text-slate-600">
                      {session.risk_threshold}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onSelectSession(session.id)}
                          className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors"
                          title="عرض نتائج الدفعة"
                        >
                          <Eye className="h-4 w-4" />
                        </button>

                        <a
                          href={`/api/v1/predictions/sessions/${session.id}/export`}
                          download
                          className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                          title="تصدير النتائج إلى CSV"
                        >
                          <Download className="h-4 w-4" />
                        </a>

                        <button
                          type="button"
                          disabled={deletingId === session.id}
                          onClick={(e) => handleDelete(session.id, e)}
                          className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors disabled:opacity-40"
                          title="حذف الجلسة"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

