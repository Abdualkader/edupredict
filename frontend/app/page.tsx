'use client';

import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Send,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Brain,
  Clock,
  Sparkles,
  RefreshCw,
  GraduationCap,
  ShieldCheck,
  AlertCircle,
  SlidersHorizontal,
  ChevronDown,
  Printer,
  User,
  HeartHandshake,
  Activity,
  Compass,
  UploadCloud,
  History,
  Layers,
  FileSpreadsheet,
  ShieldAlert,
  Settings,
  LogIn,
  LogOut,
  MessageSquare,
} from 'lucide-react';
import BatchUploadView from './components/BatchUploadView';
import SessionResultsView from './components/SessionResultsView';
import SessionsHistoryView from './components/SessionsHistoryView';
import AtRiskCenterView from './components/AtRiskCenterView';
import AnalyticsDashboardView from './components/AnalyticsDashboardView';
import SettingsView from './components/SettingsView';
import LoginModal from './components/LoginModal';
import LoginPage from './components/LoginPage';
import StudentPortalView from './components/StudentPortalView';
import MessagingCenterView from './components/MessagingCenterView';
import { AuthProvider, useAuth } from './context/AuthContext';

// Form Data Interface matching StudentInput & Student Profile
interface StudentFormData {
  studentName: string;
  studentId: string;
  department: string;
  semester: string;
  gender: 'Male' | 'Female';
  // ML numerical features
  hoursStudied: number;
  attendance: number;
  sleepHours: number;
  previousScores: number;
  tutoringSessions: number;
  physicalActivity: number;
  // ML categorical features
  parentalInvolvement: 'Low' | 'Medium' | 'High';
  accessToResources: 'Low' | 'Medium' | 'High';
  extracurricularActivities: 'Yes' | 'No';
  motivationLevel: 'Low' | 'Medium' | 'High';
  internetAccess: 'Yes' | 'No';
  familyIncome: 'Low' | 'Medium' | 'High';
  teacherQuality: 'Low' | 'Medium' | 'High';
  schoolType: 'Public' | 'Private';
  peerInfluence: 'Positive' | 'Neutral' | 'Negative';
  learningDisabilities: 'Yes' | 'No';
  parentalEducationLevel: 'High School' | 'College' | 'Postgraduate';
  distanceFromHome: 'Near' | 'Moderate' | 'Far';
  // Prediction configuration
  predictionMode: 'compare' | 'single';
  selectedModel: 'linear_regression' | 'decision_tree' | 'random_forest';
  riskThreshold: number;
  actualScore: string | number;
}

const initialFormData: StudentFormData = {
  studentName: '',
  studentId: '',
  department: 'علوم الحاسب',
  semester: 'الفصل الأول',
  gender: 'Male',
  hoursStudied: 20,
  attendance: 85,
  sleepHours: 7,
  previousScores: 75,
  tutoringSessions: 1,
  physicalActivity: 3,
  parentalInvolvement: 'Medium',
  accessToResources: 'High',
  extracurricularActivities: 'Yes',
  motivationLevel: 'Medium',
  internetAccess: 'Yes',
  familyIncome: 'Medium',
  teacherQuality: 'Medium',
  schoolType: 'Public',
  peerInfluence: 'Positive',
  learningDisabilities: 'No',
  parentalEducationLevel: 'College',
  distanceFromHome: 'Near',
  predictionMode: 'compare',
  selectedModel: 'random_forest',
  riskThreshold: 65,
  actualScore: '',
};

// Preset sample data for rapid testing
const PRESETS = {
  highAchiever: {
    studentName: 'سارة عبدالرحمن القحطاني',
    studentId: '442109845',
    department: 'هندسة البرمجيات',
    semester: 'الفصل الأول',
    gender: 'Female' as const,
    hoursStudied: 32,
    attendance: 96,
    sleepHours: 8,
    previousScores: 92,
    tutoringSessions: 2,
    physicalActivity: 4,
    parentalInvolvement: 'High' as const,
    accessToResources: 'High' as const,
    extracurricularActivities: 'Yes' as const,
    motivationLevel: 'High' as const,
    internetAccess: 'Yes' as const,
    familyIncome: 'High' as const,
    teacherQuality: 'High' as const,
    schoolType: 'Public' as const,
    peerInfluence: 'Positive' as const,
    learningDisabilities: 'No' as const,
    parentalEducationLevel: 'Postgraduate' as const,
    distanceFromHome: 'Near' as const,
    riskThreshold: 65,
    actualScore: '90',
  },
  averageStudent: {
    studentName: 'محمد أحمد الغامدي',
    studentId: '442105512',
    department: 'علوم الحاسب',
    semester: 'الفصل الثاني',
    gender: 'Male' as const,
    hoursStudied: 18,
    attendance: 80,
    sleepHours: 7,
    previousScores: 72,
    tutoringSessions: 1,
    physicalActivity: 2,
    parentalInvolvement: 'Medium' as const,
    accessToResources: 'Medium' as const,
    extracurricularActivities: 'No' as const,
    motivationLevel: 'Medium' as const,
    internetAccess: 'Yes' as const,
    familyIncome: 'Medium' as const,
    teacherQuality: 'Medium' as const,
    schoolType: 'Public' as const,
    peerInfluence: 'Neutral' as const,
    learningDisabilities: 'No' as const,
    parentalEducationLevel: 'College' as const,
    distanceFromHome: 'Moderate' as const,
    riskThreshold: 65,
    actualScore: '',
  },
  atRiskStudent: {
    studentName: 'فهد خالد الدوسري',
    studentId: '442103219',
    department: 'نظم المعلومات',
    semester: 'الفصل الأول',
    gender: 'Male' as const,
    hoursStudied: 6,
    attendance: 58,
    sleepHours: 5,
    previousScores: 52,
    tutoringSessions: 0,
    physicalActivity: 1,
    parentalInvolvement: 'Low' as const,
    accessToResources: 'Low' as const,
    extracurricularActivities: 'No' as const,
    motivationLevel: 'Low' as const,
    internetAccess: 'No' as const,
    familyIncome: 'Low' as const,
    teacherQuality: 'Low' as const,
    schoolType: 'Public' as const,
    peerInfluence: 'Negative' as const,
    learningDisabilities: 'Yes' as const,
    parentalEducationLevel: 'High School' as const,
    distanceFromHome: 'Far' as const,
    riskThreshold: 65,
    actualScore: '',
  },
};

// Response types from FastAPI
interface ModelDetail {
  display_name: string;
  predicted_score: number;
  is_at_risk: boolean;
  status: 'Safe' | 'At Risk';
  actual_score?: number | null;
  absolute_error?: number | null;
}

interface MultiModelResponse {
  target: string;
  risk_threshold: number;
  actual_score?: number | null;
  predictions: Record<string, ModelDetail>;
  best_model_by_evaluation: string;
}

interface SingleModelResponse {
  model_name: string;
  display_name: string;
  target: string;
  predicted_score: number;
  risk_threshold: number;
  is_at_risk: boolean;
  status: 'Safe' | 'At Risk';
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

function StudentFormMain() {
  const { user, logout, unreadCount, isLoading } = useAuth();
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'single' | 'batch_upload' | 'at_risk' | 'analytics' | 'session_results' | 'history' | 'settings' | 'student_portal' | 'messages'>('single');
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messagingRecipientId, setMessagingRecipientId] = useState<number | null>(null);
  const [messagingStudentExternalId, setMessagingStudentExternalId] = useState<string | null>(null);
  const [formData, setFormData] = useState<StudentFormData>(initialFormData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [multiResult, setMultiResult] = useState<MultiModelResponse | null>(null);
  const [singleResult, setSingleResult] = useState<SingleModelResponse | null>(null);

  const isStudent = user?.role === 'STUDENT';

  // Automatically switch tab when user role is detected
  React.useEffect(() => {
    if (user?.role === 'STUDENT') {
      setActiveTab('student_portal');
    } else if (user?.role === 'ADVISOR') {
      setActiveTab('at_risk');
    } else if (user?.role === 'ADMIN') {
      setActiveTab('analytics');
    } else if (user?.role === 'INSTRUCTOR') {
      setActiveTab('single');
    }
  }, [user?.role]);

  // If session state is still loading from localStorage
  if (isLoading) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white font-sans"
      >
        <div className="flex flex-col items-center gap-4 p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-md shadow-2xl">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <GraduationCap className="w-9 h-9 text-white animate-pulse" />
            </div>
            <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin absolute -bottom-1 -right-1" />
          </div>
          <div className="text-center">
            <h3 className="font-bold text-base text-white">منظومة EduPredict الأكاديمية</h3>
            <p className="text-xs text-slate-400 mt-1">جاري التحقق من جلسة الاعتماد وصلاحيات الدخول...</p>
          </div>
        </div>
      </div>
    );
  }

  // If user is NOT authenticated, display ONLY the Login Page!
  if (!user) {
    return <LoginPage />;
  }

  const applyPreset = (presetKey: keyof typeof PRESETS) => {
    setFormData((prev) => ({
      ...prev,
      ...PRESETS[presetKey],
    }));
    setError('');
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value,
    }));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    // Validations
    if (!String(formData.studentName ?? '').trim()) {
      setError('يرجى إدخال اسم الطالب الكامل.');
      return;
    }
    if (!String(formData.studentId ?? '').trim()) {
      setError('يرجى إدخال الرقم الجامعي.');
      return;
    }
    if (formData.attendance < 0 || formData.attendance > 100) {
      setError('نسبة الحضور يجب أن تكون بين 0 و 100.');
      return;
    }
    if (formData.hoursStudied < 0 || formData.hoursStudied > 100) {
      setError('ساعات الاستذكار الأسبوعية يجب أن تكون بين 0 و 100.');
      return;
    }
    if (formData.previousScores < 0 || formData.previousScores > 100) {
      setError('الدرجات السابقة يجب أن تكون بين 0 و 100.');
      return;
    }

    setLoading(true);
    setMultiResult(null);
    setSingleResult(null);

    // Prepare student payload strictly conforming to FastAPI StudentInput
    const studentPayload = {
      Hours_Studied: Number(formData.hoursStudied) || 0,
      Attendance: Number(formData.attendance) || 0,
      Parental_Involvement: formData.parentalInvolvement,
      Access_to_Resources: formData.accessToResources,
      Extracurricular_Activities: formData.extracurricularActivities,
      Sleep_Hours: Number(formData.sleepHours) || 7,
      Previous_Scores: Number(formData.previousScores) || 0,
      Motivation_Level: formData.motivationLevel,
      Internet_Access: formData.internetAccess,
      Tutoring_Sessions: Number(formData.tutoringSessions) || 0,
      Family_Income: formData.familyIncome,
      Teacher_Quality: formData.teacherQuality,
      School_Type: formData.schoolType,
      Peer_Influence: formData.peerInfluence,
      Physical_Activity: Number(formData.physicalActivity) || 0,
      Learning_Disabilities: formData.learningDisabilities,
      Parental_Education_Level: formData.parentalEducationLevel,
      Distance_from_Home: formData.distanceFromHome,
      Gender: formData.gender,
    };

    const actualScoreStr = String(formData.actualScore ?? '').trim();
    const actualScoreNum =
      actualScoreStr !== '' && !isNaN(Number(actualScoreStr))
        ? Number(actualScoreStr)
        : undefined;

    try {
      let data: any = null;
      let errorDetail: string | null = null;

      // 1. Primary: Next.js API proxy route (/api/predict)
      try {
        const response = await fetch('/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: formData.predictionMode,
            model_name: formData.selectedModel,
            student: studentPayload,
            actual_score: actualScoreNum,
            risk_threshold: Number(formData.riskThreshold) || 65,
          }),
        });

        const resJson = await response.json();
        if (response.ok) {
          data = resJson;
        } else {
          errorDetail = resJson.detail || resJson.message || null;
        }
      } catch (err: any) {
        errorDetail = err?.message || null;
      }

      // 2. Secondary: Direct browser fetch via configured NEXT_PUBLIC_API_URL or Next.js rewrite (localhost in local dev)
      if (!data) {
        try {
          const isLocalBrowser =
            typeof window !== 'undefined' &&
            (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
          const publicApiBase = (
            process.env.NEXT_PUBLIC_API_URL ||
            (isLocalBrowser ? 'http://127.0.0.1:8000' : '')
          ).replace(/\/+$/, '');

          const directEndpoint =
            formData.predictionMode === 'single'
              ? `${publicApiBase}/api/v1/predictions/single`
              : `${publicApiBase}/api/v1/predictions/compare`;

          const directPayload =
            formData.predictionMode === 'single'
              ? {
                  model_name: formData.selectedModel,
                  student: studentPayload,
                  risk_threshold: Number(formData.riskThreshold) || 65,
                }
              : {
                  student: studentPayload,
                  actual_score: actualScoreNum,
                  risk_threshold: Number(formData.riskThreshold) || 65,
                };

          const directRes = await fetch(directEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(directPayload),
          });

          if (directRes.ok) {
            data = await directRes.json();
            errorDetail = null;
          } else {
            const errBody = await directRes.json().catch(() => null);
            errorDetail = errBody?.detail || errorDetail;
          }
        } catch {
          // Direct fetch failed too, keep original errorDetail
        }
      }

      if (!data) {
        throw new Error(
          errorDetail ||
            'تعذر الاتصال بخادم الذكاء الاصطناعي (FastAPI). يرجى التأكد من تشغيل خادم الباك إند على المنفذ 8000 (عبر تشغيل python run.py أو ./run.sh).'
        );
      }

      if (formData.predictionMode === 'compare') {
        setMultiResult(data as MultiModelResponse);
      } else {
        setSingleResult(data as SingleModelResponse);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'تعذر الاتصال بخادم التنبؤ الذكي';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFormData(initialFormData);
    setMultiResult(null);
    setSingleResult(null);
    setError('');
  };

  // Extract primary predicted score to display in the header summary
  const primaryPredictedScore = multiResult
    ? (multiResult.predictions[multiResult.best_model_by_evaluation] ||
        Object.values(multiResult.predictions)[0])?.predicted_score
    : singleResult?.predicted_score ?? 0;

  const isAtRisk = multiResult
    ? (multiResult.predictions[multiResult.best_model_by_evaluation] ||
        Object.values(multiResult.predictions)[0])?.is_at_risk
    : singleResult?.is_at_risk ?? false;

  const gradeInfo = getGradeLetter(primaryPredictedScore);

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 py-10 px-4 sm:px-6 lg:px-8 text-slate-800 font-sans"
    >
      <div className="mx-auto max-w-5xl">
        {/* Top Auth Profile Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white/10 border border-white/10 px-5 py-3 rounded-2xl backdrop-blur-md text-white">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl text-white ${
                user?.role === 'ADMIN'
                  ? 'bg-purple-600'
                  : user?.role === 'INSTRUCTOR'
                  ? 'bg-blue-600'
                  : user?.role === 'ADVISOR'
                  ? 'bg-amber-600'
                  : user?.role === 'STUDENT'
                  ? 'bg-emerald-600'
                  : 'bg-slate-700'
              }`}
            >
              <User className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-300">المستخدم النشط:</div>
              <div className="text-sm font-bold flex items-center gap-2">
                <span>{user.full_name}</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-white/20 text-indigo-200">
                  {user.role}
                </span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white flex items-center gap-1 animate-pulse">
                    <MessageSquare className="h-3 w-3" />
                    <span>{unreadCount} رسائل جديدة</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLoginModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white border border-indigo-400/40 transition-all shadow-sm"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>تبديل الحساب</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/10 hover:bg-rose-500/20 text-rose-300 border border-white/10 hover:border-rose-500/30 transition-all"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>

        {/* Top Branding Banner */}
        <div className="mb-8 text-center text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-4 py-1.5 text-xs font-semibold text-indigo-300 ring-1 ring-inset ring-indigo-400/30 mb-3 backdrop-blur-sm">
            <Sparkles className="h-4 w-4" />
            <span>مشروع التخرج — نظام EduPredict للإنذار المبكر والتنبؤ الأكاديمي</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2">
            تحليل وتوقع نتائج وأداء الطلاب بالذكاء الاصطناعي
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto">
            تقييم استباقي لمستوى تحصيل الطالب الأكاديمي بالاعتماد على نماذج الانحدار الثلاثة (الانحدار الخطي، شجرة القرار، والغابة العشوائية)
          </p>
        </div>

        {/* Navigation Tabs Switcher */}
        <div className="mb-8 flex flex-wrap justify-center gap-2 bg-white/10 p-1.5 rounded-2xl backdrop-blur-md border border-white/10 max-w-5xl mx-auto">
          {/* If Logged in as Student, show dedicated Student Portal Tab */}
          {isStudent ? (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('student_portal')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'student_portal'
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/30 ring-1 ring-emerald-400'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <GraduationCap className="h-4 w-4" />
                <span>بوابتي الأكاديمية والمراسلة</span>
                {unreadCount > 0 && (
                  <span className="bg-rose-500 text-white rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('single')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'single'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>محاكي التنبؤ بالدرجات</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('single')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'single'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <User className="h-4 w-4" />
                <span>التنبؤ الفردي المباشر</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('batch_upload')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'batch_upload'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <UploadCloud className="h-4 w-4" />
                <span>الرفع الجماعي (CSV)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('at_risk')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'at_risk'
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <ShieldAlert className="h-4 w-4 text-rose-300" />
                <span>مركز متابعة المتعثرين</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('messages')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'messages'
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <MessageSquare className="h-4 w-4 text-blue-300" />
                <span>مركز الرسائل والتوجيه</span>
                {unreadCount > 0 && (
                  <span className="bg-rose-500 text-white rounded-full px-1.5 py-0.2 text-[10px] font-mono font-bold animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'analytics'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                <span>لوحة التحليلات الأكاديمية</span>
              </button>

              {activeSessionId && (
                <button
                  type="button"
                  onClick={() => setActiveTab('session_results')}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    activeTab === 'session_results'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>نتائج الدفعة (#{activeSessionId})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'history'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <History className="h-4 w-4" />
                <span>سجل الجلسات السابقة</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                  activeTab === 'settings'
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Settings className="h-4 w-4 text-purple-300" />
                <span>الإعدادات والمستخدمين</span>
              </button>
            </>
          )}
        </div>

        {/* Student Portal View */}
        {activeTab === 'student_portal' && <StudentPortalView />}

        {/* Messaging Center View */}
        {activeTab === 'messages' && (
          <MessagingCenterView
            initialRecipientId={messagingRecipientId}
            initialStudentId={messagingStudentExternalId}
          />
        )}

        {/* Settings View */}
        {activeTab === 'settings' && <SettingsView />}

        {/* At-Risk Center View */}
        {activeTab === 'at_risk' && (
          <AtRiskCenterView
            onContactStudent={(_studId, externalStudentId) => {
              setMessagingRecipientId(null);
              setMessagingStudentExternalId(externalStudentId);
              setActiveTab('messages');
            }}
          />
        )}

        {/* Academic Analytics View */}
        {activeTab === 'analytics' && <AnalyticsDashboardView />}

        {/* Batch Upload View */}
        {activeTab === 'batch_upload' && (
          <BatchUploadView
            onSessionCreated={(sessionId) => {
              setActiveSessionId(sessionId);
              setActiveTab('session_results');
            }}
          />
        )}

        {/* Batch Session Results View */}
        {activeTab === 'session_results' && activeSessionId && (
          <SessionResultsView
            sessionId={activeSessionId}
            onBack={() => setActiveTab('history')}
          />
        )}

        {/* Sessions History View */}
        {activeTab === 'history' && (
          <SessionsHistoryView
            onSelectSession={(sessionId) => {
              setActiveSessionId(sessionId);
              setActiveTab('session_results');
            }}
            onNewBatchClick={() => setActiveTab('batch_upload')}
          />
        )}

        {/* Single Student Prediction View */}
        {activeTab === 'single' && (
          <>
        {/* Quick Presets Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 bg-white/10 p-3.5 rounded-2xl backdrop-blur-md border border-white/10 text-white">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-200">
            <Compass className="h-4 w-4 text-indigo-400" />
            <span>تعبئة سريعة للتجربة والعرض:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset('highAchiever')}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>طالب متفوق (آمن)</span>
            </button>
            <button
              type="button"
              onClick={() => applyPreset('averageStudent')}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/30 transition-all flex items-center gap-1.5"
            >
              <Activity className="h-3.5 w-3.5" />
              <span>طالب متوسط</span>
            </button>
            <button
              type="button"
              onClick={() => applyPreset('atRiskStudent')}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-all flex items-center gap-1.5"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>طالب معرض للتعثر</span>
            </button>
          </div>
        </div>

        {/* Prediction Results Modal / View */}
        {(multiResult || singleResult) && (
          <div className="mb-10 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl">
              {/* Header result */}
              <div
                className={`p-6 sm:p-8 text-white relative ${
                  isAtRisk
                    ? 'bg-gradient-to-r from-rose-600 via-rose-700 to-amber-700'
                    : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <GraduationCap className="h-6 w-6 text-white/90" />
                      <span className="text-xs uppercase tracking-wider text-white/80 font-bold">
                        تقرير التنبؤ الأكاديمي الفوري
                      </span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-white">
                      {formData.studentName}
                    </h2>
                    <p className="text-sm text-white/85 mt-1">
                      الرقم الجامعي: <span className="font-mono font-bold">{formData.studentId}</span> | التخصص: {formData.department} ({formData.semester})
                    </p>
                  </div>

                  {/* Early Warning Status Badge */}
                  <div className="flex items-center gap-3">
                    <div className="bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl px-5 py-3 text-center min-w-[140px]">
                      <span className="block text-xs text-white/80 font-medium">حالة الإنذار المبكر</span>
                      <div className="flex items-center justify-center gap-1.5 mt-1 font-bold text-lg">
                        {isAtRisk ? (
                          <>
                            <AlertTriangle className="h-5 w-5 text-amber-300 animate-pulse" />
                            <span className="text-amber-200">معرض للتعثر</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-5 w-5 text-emerald-200" />
                            <span className="text-white">آمن أكاديمياً</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Score & Comparison Cards */}
              <div className="p-6 sm:p-8 space-y-8">
                {/* Score Summary Overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Primary Score */}
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500">الدرجة المتوقعة الرئيسية</span>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-4xl font-extrabold text-slate-900 font-mono">
                          {primaryPredictedScore}
                        </span>
                        <span className="text-sm font-semibold text-slate-500">من 100</span>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                      <span className="text-slate-500">حد الأمان المعتمد:</span>
                      <span className="font-bold text-slate-700 font-mono">{formData.riskThreshold} درجة</span>
                    </div>
                  </div>

                  {/* Estimated Grade Letter */}
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500">التقدير المتوقع</span>
                      <div className="mt-2 flex items-center gap-3">
                        <span
                          className={`inline-flex items-center justify-center h-12 w-12 rounded-xl text-2xl font-black border ${gradeInfo.color}`}
                        >
                          {gradeInfo.letter}
                        </span>
                        <div>
                          <span className="font-bold text-slate-800 text-lg">{gradeInfo.description}</span>
                          <p className="text-xs text-slate-500">وفق مقياس المعدلات الجامعية</p>
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-500">
                      معادلة تقريبية: {((primaryPredictedScore / 100) * 5).toFixed(2)} من 5.00 GPA
                    </div>
                  </div>

                  {/* Evaluation vs Actual (if provided) */}
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500">التحقق من الدرجة الفعلية</span>
                      {formData.actualScore ? (
                        <div className="mt-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-4xl font-extrabold text-indigo-600 font-mono">
                              {formData.actualScore}
                            </span>
                            <span className="text-xs text-slate-500">الدرجة الفعلية</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            فارق الخطأ المطلق: {Math.abs(Number(formData.actualScore) - primaryPredictedScore).toFixed(2)} درجة
                          </p>
                        </div>
                      ) : (
                        <div className="mt-2 text-slate-400 text-sm italic">
                          لم يتم إدخال درجة فعلية (اختياري للتحقق)
                        </div>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-500">
                      مستوى دقة النموذج: معتمد على بيانات التدريب
                    </div>
                  </div>
                </div>

                {/* Visual Score Bar */}
                <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                  <div className="flex justify-between items-center mb-2 text-xs font-bold">
                    <span className="text-slate-600">موقع الدرجة بالنسبة لحد الأمان ({formData.riskThreshold})</span>
                    <span className={isAtRisk ? 'text-rose-600' : 'text-emerald-600'}>
                      {isAtRisk
                        ? `أقل من حد الأمان بـ ${(formData.riskThreshold - primaryPredictedScore).toFixed(1)} درجة`
                        : `أعلى من حد الأمان بـ ${(primaryPredictedScore - formData.riskThreshold).toFixed(1)} درجة`}
                    </span>
                  </div>
                  <div className="relative h-4 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 ${
                        isAtRisk ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(Math.max(primaryPredictedScore, 0), 100)}%` }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-1 bg-slate-800 z-10"
                      style={{ right: `${100 - formData.riskThreshold}%` }}
                      title={`حد الأمان: ${formData.riskThreshold}`}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 font-mono">
                    <span>0 (رسوب)</span>
                    <span className="text-slate-700 font-bold">حد الأمان: {formData.riskThreshold}</span>
                    <span>100 (ممتاز)</span>
                  </div>
                </div>

                {/* Multi-Model Comparison Section */}
                {multiResult && (
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-indigo-600" />
                        <h3 className="text-lg font-bold text-slate-900">
                          مقارنة متزامنة بين نماذج الذكاء الاصطناعي الثلاثة
                        </h3>
                      </div>
                      <span className="text-xs bg-indigo-50 text-indigo-700 font-semibold px-2.5 py-1 rounded-full border border-indigo-100">
                        النموذج الأفضل تقييماً: {multiResult.predictions[multiResult.best_model_by_evaluation]?.display_name || 'Random Forest'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {Object.entries(multiResult.predictions).map(([mKey, detail]) => {
                        const isBest = mKey === multiResult.best_model_by_evaluation;
                        return (
                          <div
                            key={mKey}
                            className={`relative rounded-2xl p-5 border transition-all ${
                              isBest
                                ? 'border-indigo-500 bg-indigo-50/40 shadow-md ring-1 ring-indigo-400/30'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            {isBest && (
                              <span className="absolute -top-3 left-4 bg-indigo-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                                النموذج الأفضل أداءً
                              </span>
                            )}
                            <h4 className="font-bold text-slate-900 text-sm mb-1">
                              {detail.display_name}
                            </h4>
                            <div className="mt-3 flex items-baseline justify-between">
                              <span className="text-3xl font-extrabold text-slate-800 font-mono">
                                {detail.predicted_score}
                              </span>
                              <span
                                className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                  detail.is_at_risk
                                    ? 'bg-rose-100 text-rose-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {detail.status === 'At Risk' ? 'معرض للتعثر' : 'آمن'}
                              </span>
                            </div>
                            {detail.absolute_error !== null && detail.absolute_error !== undefined && (
                              <div className="mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-500 flex justify-between">
                                <span>الخطأ المطلق (MAE):</span>
                                <span className="font-bold font-mono text-slate-700">
                                  {detail.absolute_error}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Recommendations & Action Plan */}
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="h-5 w-5 text-indigo-600" />
                    <h3 className="font-bold text-slate-900 text-base">
                      التوصيات الأكاديمية وخطة التدخل المقترحة
                    </h3>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {formData.attendance < 75 && (
                      <li className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-rose-600 mt-0.5 shrink-0" />
                        <span>
                          <strong>رفع نسبة الحضور:</strong> نسبة الحضور الحالية ({formData.attendance}%) منخفضة وتشكل عامل خطورة رئيسي، يوصى بالتنسيق مع المرشد الأكاديمي لمتابعة الغياب.
                        </span>
                      </li>
                    )}
                    {formData.hoursStudied < 15 && (
                      <li className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                        <span>
                          <strong>زيادة ساعات الاستذكار:</strong> يخصص الطالب ({formData.hoursStudied} ساعات أسبوعياً)، يُنصح بجدولة ما لا يقل عن 20-25 ساعة أسبوعياً لضمان الإلمام بالمقررات.
                        </span>
                      </li>
                    )}
                    {formData.tutoringSessions === 0 && isAtRisk && (
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
                        <span>
                          <strong>الالتحاق بدروس التقوية:</strong> الاستفادة من ساعات الدعم الإضافية ومجموعات التقوية بالكلية لرفع مستوى الاستيعاب.
                        </span>
                      </li>
                    )}
                    {!isAtRisk && (
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>
                          <strong>الحفاظ على وتيرة الأداء:</strong> الطالب يسير في المسار الآمن مع مؤشرات إيجابية، يُوصى بالاستمرار في نفس النمط الأكاديمي والأنشطة الإثرائية.
                        </span>
                      </li>
                    )}
                  </ul>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMultiResult(null);
                      setSingleResult(null);
                    }}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-all"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>تعديل المدخلات وإعادة التحليل</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50 transition-all"
                    >
                      <Printer className="h-4 w-4" />
                      <span>طباعة التقرير</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 shadow-sm transition-all"
                    >
                      <User className="h-4 w-4" />
                      <span>إدخال طالب جديد</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Input Form Card */}
        <div className="overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl backdrop-blur-xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white border-b border-indigo-900/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-indigo-600/30 p-2.5 ring-1 ring-indigo-400/40">
                  <Award className="h-7 w-7 text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">نموذج إدخال بيانات الطالب للتنبؤ</h2>
                  <p className="text-xs sm:text-sm text-slate-400">
                    أدخل المؤشرات الأكاديمية والسلوكية لتشغيل محرك التنبؤ الذكي
                  </p>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8" noValidate>
            {/* Section 1: Basic Student Identification */}
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                <User className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">١. البيانات الأساسية والأكاديمية</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="studentName" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    اسم الطالب الكامل <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="studentName"
                    type="text"
                    name="studentName"
                    required
                    value={formData.studentName}
                    onChange={handleChange}
                    placeholder="مثال: منار صالح المطيري"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  />
                </div>

                <div>
                  <label htmlFor="studentId" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الرقم الجامعي <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="studentId"
                    type="text"
                    name="studentId"
                    required
                    value={formData.studentId}
                    onChange={handleChange}
                    placeholder="مثال: 442100891"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="department" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    التخصص الأكاديمي
                  </label>
                  <select
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="علوم الحاسب">علوم الحاسب</option>
                    <option value="هندسة البرمجيات">هندسة البرمجيات</option>
                    <option value="نظم المعلومات">نظم المعلومات</option>
                    <option value="الأمن السيبراني">الأمن السيبراني</option>
                    <option value="الذكاء الاصطناعي">الذكاء الاصطناعي</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="semester" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الفصل الدراسي
                  </label>
                  <select
                    id="semester"
                    name="semester"
                    value={formData.semester}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="الفصل الأول">الفصل الأول</option>
                    <option value="الفصل الثاني">الفصل الثاني</option>
                    <option value="الفصل الصيفي">الفصل الصيفي</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="gender" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الجنس
                  </label>
                  <select
                    id="gender"
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="Male">ذكر (Male)</option>
                    <option value="Female">أنثى (Female)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="actualScore" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الدرجة الفعلية <span className="text-slate-400 font-normal">(اختياري للتحقق)</span>
                  </label>
                  <input
                    id="actualScore"
                    type="number"
                    name="actualScore"
                    min="0"
                    max="100"
                    step="0.5"
                    value={formData.actualScore}
                    onChange={handleChange}
                    placeholder="مثال: 78.5"
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Core Academic Predictors */}
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">٢. المؤشرات الدراسية الرئيسية</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <label htmlFor="hoursStudied">ساعات الاستذكار أسبوعياً</label>
                    <span className="font-mono text-indigo-600 font-bold">{formData.hoursStudied} س</span>
                  </div>
                  <input
                    id="hoursStudied"
                    type="number"
                    name="hoursStudied"
                    min="0"
                    max="100"
                    required
                    value={formData.hoursStudied}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <label htmlFor="attendance">نسبة الحضور (%)</label>
                    <span className="font-mono text-indigo-600 font-bold">{formData.attendance}%</span>
                  </div>
                  <input
                    id="attendance"
                    type="number"
                    name="attendance"
                    min="0"
                    max="100"
                    required
                    value={formData.attendance}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
                    <label htmlFor="previousScores">الدرجات السابقة (من 100)</label>
                    <span className="font-mono text-indigo-600 font-bold">{formData.previousScores}</span>
                  </div>
                  <input
                    id="previousScores"
                    type="number"
                    name="previousScores"
                    min="0"
                    max="100"
                    required
                    value={formData.previousScores}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="tutoringSessions" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    جلسات التقوية شهرياً
                  </label>
                  <input
                    id="tutoringSessions"
                    type="number"
                    name="tutoringSessions"
                    min="0"
                    max="20"
                    value={formData.tutoringSessions}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="sleepHours" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ساعات النوم اليومية
                  </label>
                  <input
                    id="sleepHours"
                    type="number"
                    name="sleepHours"
                    min="0"
                    max="24"
                    value={formData.sleepHours}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="physicalActivity" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    ساعات النشاط البدني أسبوعياً
                  </label>
                  <input
                    id="physicalActivity"
                    type="number"
                    name="physicalActivity"
                    min="0"
                    max="20"
                    value={formData.physicalActivity}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Motivation, Support & Resources */}
            <div>
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                <HeartHandshake className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">٣. البيئة الأسرية والمحفزات الذاتية</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="motivationLevel" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    مستوى الدافعية والشغف
                  </label>
                  <select
                    id="motivationLevel"
                    name="motivationLevel"
                    value={formData.motivationLevel}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="High">مرتفع (High)</option>
                    <option value="Medium">متوسط (Medium)</option>
                    <option value="Low">منخفض (Low)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="parentalInvolvement" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    مستوى اهتمام ودعم الأسرة
                  </label>
                  <select
                    id="parentalInvolvement"
                    name="parentalInvolvement"
                    value={formData.parentalInvolvement}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="High">مرتفع (High)</option>
                    <option value="Medium">متوسط (Medium)</option>
                    <option value="Low">منخفض (Low)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="accessToResources" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    توفر المصادر التعليمية والمراجع
                  </label>
                  <select
                    id="accessToResources"
                    name="accessToResources"
                    value={formData.accessToResources}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="High">متوفرة بكثرة (High)</option>
                    <option value="Medium">متوسطة (Medium)</option>
                    <option value="Low">محدودة (Low)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="internetAccess" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    توفر اتصال إنترنت منزلي
                  </label>
                  <select
                    id="internetAccess"
                    name="internetAccess"
                    value={formData.internetAccess}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="Yes">نعم (Yes)</option>
                    <option value="No">لا (No)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="extracurricularActivities" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    المشاركة في الأنشطة اللاصفية
                  </label>
                  <select
                    id="extracurricularActivities"
                    name="extracurricularActivities"
                    value={formData.extracurricularActivities}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="Yes">نعم (Yes)</option>
                    <option value="No">لا (No)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="learningDisabilities" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    صعوبات تعلم
                  </label>
                  <select
                    id="learningDisabilities"
                    name="learningDisabilities"
                    value={formData.learningDisabilities}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                  >
                    <option value="No">لا توجد (No)</option>
                    <option value="Yes">توجد صعوبات (Yes)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Toggleable Advanced Socio-Economic Factors */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>
                  {showAdvanced ? 'إخفاء العوامل الاجتماعية والبيئية الإضافية' : 'عرض العوامل الاجتماعية والبيئية الإضافية (مستوى الدخل، المدرسة، الزملاء...)'}
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
              </button>

              {showAdvanced && (
                <div className="mt-4 p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-in fade-in duration-200">
                  <div>
                    <label htmlFor="familyIncome" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      مستوى دخل الأسرة
                    </label>
                    <select
                      id="familyIncome"
                      name="familyIncome"
                      value={formData.familyIncome}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
                    >
                      <option value="Low">منخفض (Low)</option>
                      <option value="Medium">متوسط (Medium)</option>
                      <option value="High">مرتفع (High)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="parentalEducationLevel" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      مستوى تعليم الوالدين
                    </label>
                    <select
                      id="parentalEducationLevel"
                      name="parentalEducationLevel"
                      value={formData.parentalEducationLevel}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
                    >
                      <option value="High School">ثانوي (High School)</option>
                      <option value="College">جامعي (College)</option>
                      <option value="Postgraduate">دراسات عليا (Postgraduate)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="peerInfluence" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      تأثير الأقران والزملاء
                    </label>
                    <select
                      id="peerInfluence"
                      name="peerInfluence"
                      value={formData.peerInfluence}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
                    >
                      <option value="Positive">إيجابي (Positive)</option>
                      <option value="Neutral">محايد (Neutral)</option>
                      <option value="Negative">سلبي (Negative)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="schoolType" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      نوع التعليم / المدرسة
                    </label>
                    <select
                      id="schoolType"
                      name="schoolType"
                      value={formData.schoolType}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
                    >
                      <option value="Public">حكومي (Public)</option>
                      <option value="Private">خاص / أهلي (Private)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="teacherQuality" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      كفاءة المعلمين والتدريس
                    </label>
                    <select
                      id="teacherQuality"
                      name="teacherQuality"
                      value={formData.teacherQuality}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
                    >
                      <option value="High">مرتفعة (High)</option>
                      <option value="Medium">متوسطة (Medium)</option>
                      <option value="Low">منخفضة (Low)</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="distanceFromHome" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      المسافة من السكن
                    </label>
                    <select
                      id="distanceFromHome"
                      name="distanceFromHome"
                      value={formData.distanceFromHome}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none"
                    >
                      <option value="Near">قريب (Near)</option>
                      <option value="Moderate">متوسط (Moderate)</option>
                      <option value="Far">بعيد (Far)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Section 4: Prediction Settings */}
            <div className="rounded-2xl bg-indigo-50/50 p-5 border border-indigo-100">
              <div className="flex items-center gap-2 mb-3">
                <Brain className="h-5 w-5 text-indigo-700" />
                <h3 className="font-bold text-slate-900 text-sm">
                  ٤. إعدادات محرك التنبؤ والإنذار المبكر
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="predictionMode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    نمط التنبؤ المطلوب
                  </label>
                  <select
                    id="predictionMode"
                    name="predictionMode"
                    value={formData.predictionMode}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    <option value="compare">مقارنة جميع النماذج الثلاثة (الموصى به)</option>
                    <option value="single">استخدام نموذج محدد فقط</option>
                  </select>
                </div>

                {formData.predictionMode === 'single' && (
                  <div>
                    <label htmlFor="selectedModel" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      النموذج المختار
                    </label>
                    <select
                      id="selectedModel"
                      name="selectedModel"
                      value={formData.selectedModel}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-300"
                    >
                      <option value="random_forest">Random Forest Regressor (الغابة العشوائية)</option>
                      <option value="decision_tree">Decision Tree Regressor (شجرة القرار)</option>
                      <option value="linear_regression">Linear Regression (الانحدار الخطي)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label htmlFor="riskThreshold" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    حد الأمان للإنذار المبكر (Risk Threshold)
                  </label>
                  <input
                    id="riskThreshold"
                    type="number"
                    name="riskThreshold"
                    min="40"
                    max="90"
                    step="1"
                    value={formData.riskThreshold}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-300 font-mono"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    إذا كانت الدرجة المتوقعة أقل من {formData.riskThreshold} يصنف الطالب كـ "معرض للتعثر"
                  </span>
                </div>
              </div>
            </div>

            {/* Error Message Display */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800"
              >
                <AlertCircle className="h-5 w-5 text-rose-600 mt-0.5 shrink-0" />
                <div>
                  <span className="font-bold block">تعذر إكمال التنبؤ:</span>
                  <span>{error}</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 py-4 font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:from-indigo-700 hover:to-indigo-800 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin" />
                  <span>جاري تحليل البيانات وتشغيل نماذج الذكاء الاصطناعي...</span>
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  <span>تنفيذ التنبؤ الذكي وتحليل أداء الطالب</span>
                </>
              )}
            </button>
          </form>
        </div>
        </>
        )}

        {/* Global Login Modal */}
        <LoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
        />
      </div>
    </main>
  );
}

export default function StudentFormPage() {
  return (
    <AuthProvider>
      <StudentFormMain />
    </AuthProvider>
  );
}
