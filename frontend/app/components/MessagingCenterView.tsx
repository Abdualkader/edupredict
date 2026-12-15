"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import {
  MessageSquare,
  Send,
  User,
  Search,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Clock,
  RefreshCw,
  ShieldAlert,
  ChevronLeft,
  Mail,
  GraduationCap,
} from "lucide-react";

interface Conversation {
  other_user_id: number;
  other_user_name: string;
  other_user_role: string;
  other_user_email: string;
  student_id?: string | null;
  last_message: string;
  last_message_at: string;
  last_sender_id: number;
  unread_count: number;
  predicted_score?: number | null;
  is_at_risk?: boolean | null;
  severity?: string | null;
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

interface MessagingCenterProps {
  initialRecipientId?: number | null;
  initialStudentId?: string | null;
}

export default function MessagingCenterView({ initialRecipientId, initialStudentId }: MessagingCenterProps) {
  const { user, token, refreshUnreadCount } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(initialRecipientId || null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [search, setSearch] = useState("");

  // New Message Form
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    setLoadingList(true);
    try {
      const res = await fetch("/api/v1/messages/conversations", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data: Conversation[] = await res.json();
        setConversations(data);

        // Auto select matching student conversation, target recipient, or first conversation
        const matchedByStudentId = initialStudentId
          ? data.find((c) => c.student_id === initialStudentId)
          : undefined;
        const targetId =
          matchedByStudentId?.other_user_id ||
          (selectedPartnerId && data.some((c) => c.other_user_id === selectedPartnerId)
            ? selectedPartnerId
            : data[0]?.other_user_id || null);

        if (targetId) {
          setSelectedPartnerId(targetId);
          fetchThread(targetId);
        }
      }
    } catch {
      // Error fetching conversations
    } finally {
      setLoadingList(false);
    }
  };

  const fetchThread = async (partnerId: number) => {
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/v1/messages/conversation/${partnerId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
        refreshUnreadCount();

        // Update unread count locally in conversations list
        setConversations((prev) =>
          prev.map((c) =>
            c.other_user_id === partnerId ? { ...c, unread_count: 0 } : c
          )
        );
      }
    } catch {
      // Error fetching thread
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSelectPartner = (partnerId: number) => {
    setSelectedPartnerId(partnerId);
    fetchThread(partnerId);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!content.trim() || !selectedPartnerId) return;

    setSending(true);
    setSendError(null);
    setSendSuccess(null);

    const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);

    const payload = JSON.stringify({
      recipient_id: selectedPartnerId,
      subject: subject.trim() || undefined,
      content: content.trim(),
    });

    try {
      // First attempt: /api/v1/messages
      let res = await fetch("/api/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
        },
        body: payload,
      });

      // Fallback attempt if 404 or redirect: /api/messages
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
        const sent = await res.json();
        setMessages((prev) => [...prev, sent]);
        setContent("");
        setSubject("");
        setSendSuccess("تم إرسال الرسالة والتوجيه الأكاديمي بنجاح!");
        setTimeout(() => setSendSuccess(null), 3500);

        // Refresh conversation snippet
        setConversations((prev) =>
          prev.map((c) =>
            c.other_user_id === selectedPartnerId
              ? {
                  ...c,
                  last_message: sent.content.slice(0, 100),
                  last_message_at: sent.created_at,
                  last_sender_id: user?.id || 0,
                }
              : c
          )
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        setSendError(errData.detail || errData.message || "تعذر إرسال الرسالة، يرجى المحاولة مرة أخرى.");
      }
    } catch (err: unknown) {
      setSendError(err instanceof Error ? err.message : "حدث خطأ في الاتصال بالخادم أثناء إرسال الرسالة");
    } finally {
      setSending(false);
    }
  };

  const applyTemplate = (tmplSubject: string, tmplContent: string) => {
    setSubject(tmplSubject);
    setContent(tmplContent);
  };

  const filteredConversations = conversations.filter(
    (c) =>
      c.other_user_name.toLowerCase().includes(search.toLowerCase()) ||
      c.other_user_email.toLowerCase().includes(search.toLowerCase()) ||
      (c.student_id && c.student_id.toLowerCase().includes(search.toLowerCase()))
  );

  const activePartner = conversations.find((c) => c.other_user_id === selectedPartnerId);

  return (
    <div className="space-y-6 animate-in fade-in duration-300" dir="rtl">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white border border-white/10 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30 mb-2">
            <MessageSquare className="h-4 w-4" />
            <span>مركز التوجيه الأكاديمي والمراسلة المباشرة</span>
          </div>
          <h2 className="text-2xl font-black">
            التواصل الفوري مع الطلاب ودعم المتعثرين
          </h2>
          <p className="text-blue-100/80 text-xs sm:text-sm mt-1">
            إرسال خطط التدخل العلاجية، وتحديد مواعيد الساعات المكتبية، وتتبع تفاعل الطلاب المتعثرين
          </p>
        </div>

        <button
          onClick={fetchConversations}
          className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 border border-white/10 shadow-sm"
        >
          <RefreshCw className={`h-4 w-4 ${loadingList ? "animate-spin" : ""}`} />
          <span>تحديث المحادثات</span>
        </button>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[580px]">
        {/* Sidebar: Conversation List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-sm font-bold text-slate-800">قائمة الطلاب والمحادثات</span>
              <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-mono font-bold">
                {filteredConversations.length}
              </span>
            </div>

            {/* Search Box */}
            <div className="relative">
              <Search className="h-4 w-4 absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو الرقم الجامعي..."
                className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
              />
            </div>

            {/* List */}
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
              {loadingList ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-500" />
                  جاري تحميل المحادثات...
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  لا توجد محادثات مطابقة للبحث
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const isSelected = c.other_user_id === selectedPartnerId;
                  const isCritical = c.severity === "critical";
                  const hasUnread = c.unread_count > 0;

                  return (
                    <button
                      key={c.other_user_id}
                      onClick={() => handleSelectPartner(c.other_user_id)}
                      className={`w-full text-right p-3 rounded-2xl border transition-all text-xs flex flex-col gap-1.5 ${
                        isSelected
                          ? "bg-indigo-50/80 border-indigo-300 shadow-sm ring-1 ring-indigo-400"
                          : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/80"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-xs">
                            {c.other_user_name}
                          </span>
                          {c.student_id && (
                            <span className="text-[10px] font-mono text-slate-500">
                              ({c.student_id})
                            </span>
                          )}
                        </div>

                        {/* Unread badge or severity tag */}
                        <div className="flex items-center gap-1">
                          {c.is_at_risk && (
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                                isCritical
                                  ? "bg-rose-100 text-rose-700 border border-rose-200"
                                  : "bg-amber-100 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {isCritical ? "خطر حرج" : "معتدل"}
                            </span>
                          )}
                          {hasUnread && (
                            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-500 truncate w-full">
                        {c.last_message}
                      </p>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100/80">
                        <span>
                          {c.predicted_score ? `الدرجة المتوقعة: ${c.predicted_score}` : c.other_user_role}
                        </span>
                        <span>
                          {new Date(c.last_message_at).toLocaleTimeString("ar-SA", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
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
          {activePartner ? (
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-100 text-indigo-700 rounded-2xl">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {activePartner.other_user_name}
                    </h3>
                    {activePartner.student_id && (
                      <span className="font-mono text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-lg">
                        {activePartner.student_id}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 block">
                    {activePartner.other_user_email} • {activePartner.other_user_role}
                  </span>
                </div>
              </div>

              {activePartner.predicted_score && (
                <div className="text-left bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">الدرجة المتوقعة</span>
                  <span className="text-sm font-black font-mono text-rose-600">
                    {activePartner.predicted_score} / 100
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="pb-3 border-b border-slate-100 text-xs text-slate-400">
              اختر طالباً من القائمة للبدء في المراسلة والتوجيه
            </div>
          )}

          {/* Messages Thread Box */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 min-h-[300px] max-h-[340px] overflow-y-auto space-y-3">
            {loadingMessages ? (
              <div className="py-12 text-center text-slate-400 text-xs space-y-2">
                <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-500" />
                <p>جاري تحميل الرسائل...</p>
              </div>
            ) : !selectedPartnerId ? (
              <div className="py-16 text-center text-slate-400 text-xs space-y-2">
                <MessageSquare className="h-10 w-10 mx-auto text-slate-300" />
                <p>يرجى اختيار طالب من القائمة لعرض المحادثة.</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs space-y-2">
                <MessageSquare className="h-10 w-10 mx-auto text-slate-300" />
                <p>لا توجد رسائل سابقة مع هذا الطالب. يمكنك إرسال توجيه أكاديمي الآن.</p>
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
                      {isFromMe ? "أنت (الأستاذ/المرشد)" : `${msg.sender_name || "الطالب"}`} •{" "}
                      {new Date(msg.created_at).toLocaleTimeString("ar-SA", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm ${
                        isFromMe
                          ? "bg-indigo-600 text-white rounded-tr-none"
                          : "bg-white text-slate-800 border border-slate-200/90 rounded-tl-none"
                      }`}
                    >
                      {msg.subject && (
                        <div
                          className={`font-bold mb-1 pb-1 border-b ${
                            isFromMe ? "border-indigo-400/50 text-indigo-100" : "border-slate-100 text-slate-900"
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

          {/* Quick Academic Guidance Templates */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-600 block">
              قوالب توجيه ودعم سريعة للأستاذ بنقرة واحدة:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  applyTemplate(
                    "📅 دعوة لحضور الساعات المكتبية ومراجعة المنهج",
                    "السلام عليكم، لاحظنا تراجعاً في نسبة درجاتك الأخيرة. نود دعوتك لحضور الساعات المكتبية يوم الثلاثاء القادم لمراجعة الموضوعات الصعبة ومساعدتك في الاستعداد للاختبار النهائي."
                  )
                }
                className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-800 border border-slate-200 rounded-xl transition-all"
              >
                📅 دعوة للساعات المكتبية
              </button>

              <button
                type="button"
                onClick={() =>
                  applyTemplate(
                    "⚠️ تنبيه تراجع الحضور وساعات الاستذكار",
                    "عزيزي الطالب، يرجى العلم بأن نسبة غيابك تجاوزت الحد الآمن وفق نظام الإنذار المبكر. نرجو الالتزام بالحضور وتخصيص ما لا يقل عن 18 ساعة أسبوعياً للاستذكار لتفادي التعثر."
                  )
                }
                className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-800 border border-slate-200 rounded-xl transition-all"
              >
                ⚠️ تنبيه نسبة الحضور
              </button>

              <button
                type="button"
                onClick={() =>
                  applyTemplate(
                    "📚 خطة مقترحة لاجتياز الاختبار النهائي بنجاح",
                    "نحيطك علماً بتوفر مذكرات مراجعة وملخصات في المنصة، ونوصيك بحل نماذج الاختبارات السابقة والتواصل مع المرشد الأكاديمي للاستفادة من ورش الدعم."
                  )
                }
                className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-800 border border-slate-200 rounded-xl transition-all"
              >
                📚 خطة تنظيم الاستذكار
              </button>
            </div>
          </div>

          {/* Alert Messages for Send Status */}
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

          {/* Message Composition Form */}
          <form onSubmit={handleSendMessage} className="space-y-2 pt-1">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="موضوع الرسالة (اختياري، مثلاً: توجيه أكاديمي / استدعاء)"
              disabled={sending || !selectedPartnerId}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
            />
            <div className="flex items-center gap-2">
              <textarea
                rows={2}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="اكتب التوجيه أو رسالة الدعم الأكاديمي للطالب هنا..."
                disabled={sending || !selectedPartnerId}
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all resize-none"
              />
              <button
                type="submit"
                disabled={sending || !content.trim() || !selectedPartnerId}
                className="px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 shrink-0"
              >
                {sending ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>إرسال التوجيه</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
