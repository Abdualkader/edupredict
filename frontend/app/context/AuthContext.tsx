"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  role: "ADMIN" | "INSTRUCTOR" | "ADVISOR" | "STUDENT";
  student_id?: string | null;
  is_active: boolean;
  last_login?: string | null;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemo: (role: "ADMIN" | "INSTRUCTOR" | "ADVISOR" | "STUDENT") => Promise<void>;
  logout: () => void;
}

const DEMO_ACCOUNTS = {
  ADMIN: {
    email: "admin@edupredict.edu",
    password: "Admin@EduPredict2026",
    label: "د. سارة العتيبي (مسؤول النظام)",
  },
  INSTRUCTOR: {
    email: "instructor@edupredict.edu",
    password: "Instructor@EduPredict2026",
    label: "أ.د. خالد منصور (أستاذ المقرر)",
  },
  ADVISOR: {
    email: "advisor@edupredict.edu",
    password: "Advisor@EduPredict2026",
    label: "نورة الغامدي (مرشدة أكاديمية)",
  },
  STUDENT: {
    email: "student@edupredict.edu",
    password: "Student@EduPredict2026",
    label: "فهد خالد الدوسري (طالب متعثر)",
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const refreshUnreadCount = async () => {
    const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null);
    if (!activeToken) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await fetch("/api/v1/messages/unread-count", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.unread_count || 0);
      }
    } catch {
      // Ignore background refresh errors
    }
  };

  // Restore session on mount
  useEffect(() => {
    const savedToken = typeof window !== "undefined" ? localStorage.getItem("edupredict_token") : null;
    if (savedToken) {
      setToken(savedToken);
      fetchUserProfile(savedToken);
    } else {
      setIsLoading(false);
    }
  }, []);

  // Poll unread messages count periodically when user is logged in
  useEffect(() => {
    if (user && token) {
      refreshUnreadCount();
      const interval = setInterval(refreshUnreadCount, 15000);
      return () => clearInterval(interval);
    }
  }, [user, token]);

  const fetchUserProfile = async (jwtToken: string) => {
    try {
      const res = await fetch("/api/v1/auth/me", {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
        },
      });
      if (res.ok) {
        const userData = await res.json();
        setUser(userData);
        refreshUnreadCount();
      } else {
        // Token invalid or expired
        logout();
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setIsLoading(false);
        return {
          success: false,
          error: data.message || data.detail || "فشل تسجيل الدخول. يرجى التحقق من صحة البيانات.",
        };
      }

      const receivedToken = data.access_token;
      setToken(receivedToken);
      setUser(data.user);
      if (typeof window !== "undefined") {
        localStorage.setItem("edupredict_token", receivedToken);
      }
      setIsLoading(false);
      refreshUnreadCount();
      return { success: true };
    } catch (err: unknown) {
      setIsLoading(false);
      return {
        success: false,
        error: err instanceof Error ? err.message : "حدث خطأ غير متوقع في الاتصال بالخادم",
      };
    }
  };

  const loginAsDemo = async (role: "ADMIN" | "INSTRUCTOR" | "ADVISOR" | "STUDENT") => {
    const creds = DEMO_ACCOUNTS[role];
    if (creds) {
      await login(creds.email, creds.password);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setUnreadCount(0);
    if (typeof window !== "undefined") {
      localStorage.removeItem("edupredict_token");
    }
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, unreadCount, refreshUnreadCount, login, loginAsDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
