"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  GraduationCap,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpen,
  Calendar,
  Send,
  MessageSquare,
  Sparkles,
  ClipboardList,
  User,
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Users,
  Shield,
  Mail,
  Search,
} from "lucide-react";

interface StandingData {
  student_id: string;
  full_name: string;
  email: string;
  predicted_score: number;
  actual_score?: number | null;
  risk_threshold: number;
  is_at_risk: boolean;
  severity: string;
  severity_label: string;
  features: Record<string, any>;
  risk_factors: string[];
  recommended_interventions: string[];
  primary_instructor?: {
    id: number;
    full_name: string;
    email: string;
    role: string;
  } | null;
}

interface MessageItem {
  id: number;
  sender_id: number;
  recipient_id: number;
  subject?: string | null;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_name?: string;
  sender_role?: string;
}

interface AcademicContact {
  id: number;
  name: string;
  role: string;
  email: string;
  lastMessage?: string;
  lastMessageAt?: string;
  unreadCount?: number;
}

const DEFAULT_FACULTY_CONTACTS: AcademicContact[] = [
  {
    id: 2,
    name: "أ.د. خالد منصور",
    role: "INSTRUCTOR",
    email: "instructor@edupredict.edu",
  },
  {
    id: 3,
    name: "نورة الغامدي",
    role: "ADVISOR",
    email: "advisor@edupredict.edu",
  },
  {
    id: 1,
    name: "د. سارة العتيبي",
    role: "ADMIN",
    email: "admin@edupredict.edu",
  },
];

export default function StudentPortalView() {
  const { user, token, refreshUnreadCount } = useAuth();
  const [standing, setStanding] = useState<StandingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Chat State
  const [contacts, setContacts] = useState<AcademicContact[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchConversationsAndContacts = async (standingInstructor?: { id: number; full_name: string; email: string; role: string } | null) => {
    setLoadingContacts(true);
    try {
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);
      const res = await fetch("/api/v1/messages/conversations", {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
      });

      let fetchedConvs: any[] = [];
      if (res.ok) {
        fetchedConvs = await res.json();
      }

      // Map to keep unique contacts by id
      const contactMap = new Map<number, AcademicContact>();

      // Seed with default faculty contacts
      DEFAULT_FACULTY_CONTACTS.forEach((c) => contactMap.set(c.id, { ...c }));

      // Override with primary instructor if defined in student record
      if (standingInstructor?.id) {
        contactMap.set(standingInstructor.id, {
          id: standingInstructor.id,
          name: standingInstructor.full_name,
          role: standingInstructor.role || "INSTRUCTOR",
          email: standingInstructor.email,
        });
      }

      // Merge data from active conversations
      fetchedConvs.forEach((c: any) => {
        const existing = contactMap.get(c.other_user_id);
        contactMap.set(c.other_user_id, {
          id: c.other_user_id,
          name: c.other_user_name || existing?.name || `مشرف/أستاذ #${c.other_user_id}`,
          role: c.other_user_role || existing?.role || "FACULTY",
          email: c.other_user_email || existing?.email || "",
          lastMessage: c.last_message,
          lastMessageAt: c.last_message_at,
          unreadCount: c.unread_count || 0,
        });
      });

      const mergedList = Array.from(contactMap.values());
      // Sort contacts: contacts with unread messages first, then by last message timestamp
      mergedList.sort((a, b) => {
        if ((b.unreadCount || 0) !== (a.unreadCount || 0)) {
          return (b.unreadCount || 0) - (a.unreadCount || 0);
        }
        if (b.lastMessageAt && a.lastMessageAt) {
          return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
        }
        return 0;
      });

      setContacts(mergedList);

      // Determine initial active contact
      setSelectedPartnerId((prev) => {
        if (prev && contactMap.has(prev)) {
          fetchChatThread(prev);
          return prev;
        }
        const withUnread = mergedList.find((c) => (c.unreadCount || 0) > 0);
        const targetId = withUnread?.id || mergedList[0]?.id || 2;
        fetchChatThread(targetId);
        return targetId;
      });
    } catch {
      // Fallback
    } finally {
      setLoadingContacts(false);
    }
  };

  const fetchStanding = async () => {
    setLoading(true);
    setError(null);
    try {
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);
      const res = await fetch("/api/v1/students/my-academic-standing", {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
      });
      if (!res.ok) throw new Error("تعذر جلب السجل الأكاديمي للطالب.");
      const data = await res.json();
      setStanding(data);

      await fetchConversationsAndContacts(data.primary_instructor);
    } catch (err: any) {
      setError(err?.message || "حدث خطأ أثناء تحميل بيانات الطالب.");
    } finally {
      setLoading(false);
    }
  };

  const fetchChatThread = async (partnerId: number) => {
    setLoadingChat(true);
    try {
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);
      const res = await fetch(`/api/v1/messages/conversation/${partnerId}`, {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : {},
      });
      if (res.ok) {
        const msgs = await res.json();
        setMessages(msgs);
        refreshUnreadCount();

        // Clear unread count for this contact locally
        setContacts((prev) =>
          prev.map((c) => (c.id === partnerId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch {
      // Chat fetch fallback
    } finally {
      setLoadingChat(false);
    }
  };

  const handleSelectContact = (partnerId: number) => {
    setSelectedPartnerId(partnerId);
    fetchChatThread(partnerId);
  };

  useEffect(() => {
    fetchStanding();
  }, []);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !selectedPartnerId) return;

    setSendingMessage(true);
    setSendError(null);
    setSendSuccess(null);

    const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);

    const payload = JSON.stringify({
      recipient_id: selectedPartnerId,
      content: newMessage.trim(),
      subject: "رد من الطالب - استفسار ومتابعة أكاديمية",
    });

    try {
      let res = await fetch("/api/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
        },
        body: payload,
      });

      if (!res.ok && res.status !== 400 && res.status !== 401 && res.status !== 403 && res.status !== 422) {
        res = await fetch("/api/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
          },
          body: payload,
        });
      }

      if (res.ok) {
        const sentMsg = await res.json();
        setMessages((prev) => [...prev, sentMsg]);
        setNewMessage("");
        setSendSuccess("تم إرسال استفسارك بنجاح!");
        setTimeout(() => setSendSuccess(null), 3500);
        refreshUnreadCount();

        // Update last message in contacts list
        setContacts((prev) =>
          prev.map((c) =>
            c.id === selectedPartnerId
              ? {
                  ...c,
                  lastMessage: sentMsg.content.slice(0, 100),
                  lastMessageAt: sentMsg.created_at,
                }
              : c
          )
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        setSendError(errData.detail || errData.message || "تعذر إرسال الرسالة، يرجى المحاولة مرة أخرى.");
      }
    } catch (err: unknown) {
      setSendError(err instanceof Error ? err.message : "حدث خطأ في الاتصال بالخادم");
    } finally {
      setSendingMessage(false);
    }
  };

  const applyQuickReply = (text: string) => {
    setNewMessage(text);
  };

  const filteredContacts = contacts.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const roleLabel =
      c.role === "INSTRUCTOR"
        ? "أستاذ المقرر"
        : c.role === "ADVISOR"
        ? "المرشد الأكاديمي"
        : c.role === "ADMIN"
        ? "مسؤول النظام"
        : c.role;
    return (
      c.name.toLowerCase().includes(q) ||
      roleLabel.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
    );
  });

  const activeContact = contacts.find((c) => c.id === selectedPartnerId) || contacts[0] || null;

  if (loading) {
    return (
      <div className="bg-white/10 backdrop-blur-md rounded-3xl p-12 text-center text-white space-y-3">
        <RefreshCw className="h-8 w-8 animate-spin mx-auto text-emerald-400" />
        <p className="text-sm font-medium">جاري تحميل السجل الأكاديمي الخاص بك...</p>
      </div>
    );
  }

  if (error || !standing) {
    return (
      <div className="bg-rose-500/10 border border-rose-500/20 rounded-3xl p-8 text-center text-rose-200">
        <AlertTriangle className="h-8 w-8 mx-auto text-rose-400 mb-2" />
        <p className="text-sm font-bold">{error || "تعذر تحميل البيانات"}</p>
        <button
          onClick={fetchStanding}
          className="mt-4 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const isAtRisk = standing.is_at_risk;
  const isCritical = standing.severity === "critical";

  return (
    <div className="space-y-6 animate-in fade-in duration-300" dir="rtl">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-6 text-white border border-white/10 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30 mb-2">
            <GraduationCap className="h-4 w-4" />
            <span>بوابة الطالب الأكاديمية التفاعلية</span>
          </div>
          <h2 className="text-2xl font-black">
            أهلاً بك، {standing.full_name}
          </h2>
          <p className="text-emerald-100/80 text-xs sm:text-sm mt-1">
            الرقم الجامعي: <span className="font-mono font-bold text-white">{standing.student_id}</span> • البريد: {standing.email}
          </p>
        </div>

        {/* Status Badge */}
        <div
          className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-sm font-bold shadow-md ${
            isAtRisk
              ? isCritical
                ? "bg-rose-600 text-white border-rose-400"
                : "bg-amber-600 text-white border-amber-400"
              : "bg-emerald-600 text-white border-emerald-400"
          }`}
        >
          {isAtRisk ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
          <span>{standing.severity_label}</span>
        </div>
      </div>

      {/* Main Grid: Prediction Standing & Academic Habits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Score & Predicted Grade */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500">الدرجة المتوقعة في الاختبار النهائي</span>
              <Sparkles className="h-4 w-4 text-emerald-600" />
            </div>

            <div className="my-6 text-center">
              <span className="text-5xl font-black font-mono text-slate-900 block">
                {standing.predicted_score.toFixed(1)}
              </span>
              <span className="text-xs text-slate-400 block mt-1">
                من أصل 100 درجة (عتبة النجاح الآمن: {standing.risk_threshold})
              </span>

              <div className="mt-4 inline-block px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 font-mono">
                {standing.predicted_score >= 95
                  ? "التقدير المتوقع: A+ (ممتاز مرتفع)"
                  : standing.predicted_score >= 90
                  ? "التقدير المتوقع: A (ممتاز)"
                  : standing.predicted_score >= 85
                  ? "التقدير المتوقع: B+ (جيد جداً مرتفع)"
                  : standing.predicted_score >= 80
                  ? "التقدير المتوقع: B (جيد جداً)"
                  : standing.predicted_score >= 75
                  ? "التقدير المتوقع: C+ (جيد مرتفع)"
                  : standing.predicted_score >= 70
                  ? "التقدير المتوقع: C (جيد)"
                  : standing.predicted_score >= 65
                  ? "التقدير المتوقع: D+ (مقبول مرتفع)"
                  : standing.predicted_score >= 60
                  ? "التقدير المتوقع: D (مقبول)"
                  : "التقدير المتوقع: F (خطر تعثر)"}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center leading-relaxed">
            تم احتساب هذه النتيجة استناداً إلى نماذج الانحدار الخطي وخوارزميات الذكاء الاصطناعي بناءً على عاداتك الأكاديمية الحالية.
          </p>
        </div>

        {/* Card 2: Key Academic Habits Indicators */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-sm font-bold text-slate-800">مؤشرات الأداء والعادات الدراسية</span>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-center">
              <span className="text-[11px] text-slate-500 block mb-1">نسبة الحضور</span>
              <span className={`text-xl font-black font-mono ${Number(standing.features?.Attendance) < 75 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {standing.features?.Attendance ?? "-"}%
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {Number(standing.features?.Attendance) < 75 ? "أقل من الموصى به" : "مستوى جيد"}
              </span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-center">
              <span className="text-[11px] text-slate-500 block mb-1">ساعات الاستذكار</span>
              <span className={`text-xl font-black font-mono ${Number(standing.features?.Hours_Studied) < 15 ? 'text-rose-600' : 'text-emerald-700'}`}>
                {standing.features?.Hours_Studied ?? "-"}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">ساعة / أسبوعياً</span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-center">
              <span className="text-[11px] text-slate-500 block mb-1">الدرجات السابقة</span>
              <span className={`text-xl font-black font-mono ${Number(standing.features?.Previous_Scores) < 65 ? 'text-rose-600' : 'text-slate-800'}`}>
                {standing.features?.Previous_Scores ?? "-"}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">معدل الاختبارات</span>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-center">
              <span className="text-[11px] text-slate-500 block mb-1">جلسات التقوية</span>
              <span className="text-xl font-black font-mono text-slate-800">
                {standing.features?.Tutoring_Sessions ?? "0"}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">جلسات منجزة</span>
            </div>
          </div>

          {/* Risk Factors & Recommendations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div
              className={`rounded-2xl p-4 border ${
                isAtRisk
                  ? "bg-rose-50/70 border-rose-100"
                  : "bg-teal-50/70 border-teal-100"
              }`}
            >
              <div
                className={`flex items-center gap-2 mb-2 text-xs font-bold ${
                  isAtRisk ? "text-rose-800" : "text-teal-800"
                }`}
              >
                {isAtRisk ? (
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                )}
                <span>
                  {isAtRisk
                    ? "أسباب تراجع التحصيل المرصودة:"
                    : "حالة التحصيل والمؤشرات المرصودة:"}
                </span>
              </div>
              <ul
                className={`text-xs space-y-1 list-disc list-inside ${
                  isAtRisk ? "text-rose-950" : "text-teal-950"
                }`}
              >
                {standing.risk_factors.map((factor, i) => (
                  <li key={i}>{factor}</li>
                ))}
              </ul>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4">
              <div className="flex items-center gap-2 mb-2 text-emerald-800 text-xs font-bold">
                <ClipboardList className="h-4 w-4 text-emerald-600" />
                <span>خطة التدخل والتحسين الموصى بها:</span>
              </div>
              <ul className="text-xs text-emerald-950 space-y-1 list-disc list-inside">
                {standing.recommended_interventions.map((action, i) => (
                  <li key={i}>{action}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Two-Way Messaging Section */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-2xl">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">
                مركز التوجيه الأكاديمي والمراسلة المباشرة
              </h3>
              <p className="text-xs text-slate-500">
                يمكنك الاطلاع على توجيهات أستاذ المقرر، المرشد الأكاديمي، وإدارة النظام والتواصل المباشر معهم
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              fetchConversationsAndContacts(standing.primary_instructor);
              if (selectedPartnerId) fetchChatThread(selectedPartnerId);
            }}
            className="self-end sm:self-auto px-3 py-1.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all flex items-center gap-1.5"
            title="تحديث الرسائل"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingChat || loadingContacts ? "animate-spin" : ""}`} />
            <span>تحديث المحادثات</span>
          </button>
        </div>

        {/* Main Two-Column Layout (Sidebar 4 cols + Chat Area 8 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
          {/* Sidebar: Academic Contacts & Conversations (4 cols) */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-sm font-bold text-slate-800">قائمة الأساتذة والمحادثات</span>
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-mono font-bold">
                  {filteredContacts.length}
                </span>
              </div>

              {/* Search Box */}
              <div className="relative">
                <Search className="h-4 w-4 absolute right-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث بالاسم أو الصفة..."
                  className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
                />
              </div>

              {/* Contacts List */}
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
                {loadingContacts ? (
                  <div className="py-12 text-center text-slate-400 text-xs">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    جاري تحميل المحادثات...
                  </div>
                ) : filteredContacts.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 text-xs">
                    لا توجد محادثات مطابقة للبحث
                  </div>
                ) : (
                  filteredContacts.map((c) => {
                    const isSelected = c.id === selectedPartnerId;
                    const isInstructor = c.role === "INSTRUCTOR";
                    const isAdvisor = c.role === "ADVISOR";
                    const isAdmin = c.role === "ADMIN";
                    const roleLabel = isInstructor
                      ? "أستاذ المقرر"
                      : isAdvisor
                      ? "المرشد الأكاديمي"
                      : isAdmin
                      ? "مسؤول النظام"
                      : c.role;
                    const hasUnread = (c.unreadCount || 0) > 0;

                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectContact(c.id)}
                        className={`w-full text-right p-3 rounded-2xl border transition-all text-xs flex flex-col gap-1.5 ${
                          isSelected
                            ? "bg-emerald-50/90 border-emerald-400 shadow-sm ring-1 ring-emerald-400"
                            : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/80"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div className="flex items-center gap-2">
                            <div
                              className={`p-1.5 rounded-lg text-white ${
                                isInstructor
                                  ? "bg-blue-600"
                                  : isAdvisor
                                  ? "bg-amber-600"
                                  : isAdmin
                                  ? "bg-purple-600"
                                  : "bg-indigo-600"
                              }`}
                            >
                              {isInstructor ? (
                                <BookOpen className="h-3.5 w-3.5" />
                              ) : isAdvisor ? (
                                <Users className="h-3.5 w-3.5" />
                              ) : (
                                <Shield className="h-3.5 w-3.5" />
                              )}
                            </div>
                            <div className="text-right">
                              <span className="font-bold text-slate-900 text-xs block">
                                {c.name}
                              </span>
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-medium inline-block mt-0.5 ${
                                  isInstructor
                                    ? "bg-blue-100 text-blue-800"
                                    : isAdvisor
                                    ? "bg-amber-100 text-amber-800"
                                    : isAdmin
                                    ? "bg-purple-100 text-purple-800"
                                    : "bg-indigo-100 text-indigo-800"
                                }`}
                              >
                                {roleLabel}
                              </span>
                            </div>
                          </div>

                          {/* Unread badge */}
                          {hasUnread && (
                            <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full animate-pulse shadow-sm">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-500 truncate w-full mt-0.5">
                          {c.lastMessage || "لا توجد رسائل سابقة. ابدأ المحادثة الآن."}
                        </p>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                          <span className="font-mono truncate max-w-[130px]">{c.email}</span>
                          <span>
                            {c.lastMessageAt
                              ? new Date(c.lastMessageAt).toLocaleTimeString("ar-SA", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : ""}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Chat Area (8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
            {/* Active Chat Header */}
            {activeContact ? (
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-2xl text-white ${
                      activeContact.role === "INSTRUCTOR"
                        ? "bg-blue-600"
                        : activeContact.role === "ADVISOR"
                        ? "bg-amber-600"
                        : "bg-purple-600"
                    }`}
                  >
                    {activeContact.role === "INSTRUCTOR" ? (
                      <BookOpen className="h-5 w-5" />
                    ) : activeContact.role === "ADVISOR" ? (
                      <Users className="h-5 w-5" />
                    ) : (
                      <Shield className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-base font-bold text-slate-900">
                        {activeContact.name}
                      </h4>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-lg font-bold ${
                          activeContact.role === "INSTRUCTOR"
                            ? "bg-blue-100 text-blue-800"
                            : activeContact.role === "ADVISOR"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {activeContact.role === "INSTRUCTOR"
                          ? "أستاذ المقرر"
                          : activeContact.role === "ADVISOR"
                          ? "المرشد الأكاديمي"
                          : activeContact.role === "ADMIN"
                          ? "مسؤول النظام"
                          : activeContact.role}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 font-mono block mt-0.5">
                      {activeContact.email}
                    </span>
                  </div>
                </div>

                <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-xl font-medium hidden sm:inline-block">
                  قناة توجيه معتمدة
                </span>
              </div>
            ) : null}

            {/* Chat History Box */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 min-h-[300px] max-h-[420px] overflow-y-auto space-y-3">
              {loadingChat ? (
                <div className="py-16 text-center text-slate-400 text-xs space-y-2">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto text-emerald-500" />
                  <p>جاري تحميل المحادثة...</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs space-y-2">
                  <MessageSquare className="h-8 w-8 mx-auto text-slate-300" />
                  <p>
                    لا توجد رسائل سابقة مع {activeContact?.name || "هذه الجهة"}. يمكنك إرسال استفسار أو طلب مساعدة أكاديمية أدناه.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isFromMe = msg.sender_id === user?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isFromMe ? "items-start" : "items-end"}`}
                    >
                      <div className="text-[10px] text-slate-400 mb-1 px-1">
                        {isFromMe
                          ? "أنت (الطالب)"
                          : `${msg.sender_name || activeContact?.name || "الأكاديمي المسؤول"}`} •{" "}
                        {new Date(msg.created_at).toLocaleTimeString("ar-SA", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                          isFromMe
                            ? "bg-emerald-600 text-white rounded-tr-none"
                            : "bg-white text-slate-800 border border-slate-200/90 rounded-tl-none"
                        }`}
                      >
                        {msg.subject && (
                          <div
                            className={`font-bold mb-1 pb-1 border-b ${
                              isFromMe ? "border-emerald-500/50 text-emerald-100" : "border-slate-100 text-slate-900"
                            }`}
                          >
                            {msg.subject}
                          </div>
                        )}
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Reply Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-600 block">
                ردود سريعة مقترحة للاستجابة للتوجيهات:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    applyQuickReply(
                      "شكراً لك، سأحضر في موعد الساعات المكتبية القادمة لمراجعة المنهج بإذن الله."
                    )
                  }
                  className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded-xl transition-all"
                >
                  📅 تأكيد حضور الساعات المكتبية
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyQuickReply(
                      "بدأت بالعمل على زيادة ساعات الاستذكار وتطبيق خطة التدخل الموصى بها."
                    )
                  }
                  className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded-xl transition-all"
                >
                  📚 الالتزام بجدول الاستذكار
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyQuickReply(
                      "أود الاستفسار عن إمكانية الانضمام إلى جلسات التقوية ومجموعات الدعم الأكاديمي."
                    )
                  }
                  className="text-xs px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200 rounded-xl transition-all"
                >
                  👥 طلب الانضمام لجلسات التقوية
                </button>
              </div>
            </div>

            {/* Status Alerts */}
            {sendError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{sendError}</span>
              </div>
            )}
            {sendSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{sendSuccess}</span>
              </div>
            )}

            {/* Message Input Form */}
            <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={`اكتب ردك أو استفسارك لـ ${activeContact?.name || "الأكاديمي المسؤول"} هنا...`}
                disabled={sendingMessage || !selectedPartnerId}
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all"
              />
              <button
                type="submit"
                disabled={sendingMessage || !newMessage.trim() || !selectedPartnerId}
                className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-2xl font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 shrink-0"
              >
                {sendingMessage ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>إرسال</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
