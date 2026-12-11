import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mode = "compare", model_name, student, actual_score, risk_threshold } = body;

    const endpoint = mode === "single" ? "/api/v1/predictions/single" : "/api/v1/predictions/compare";

    const payload = mode === "single"
      ? {
          model_name: model_name || "linear_regression",
          student,
          risk_threshold: typeof risk_threshold === "number" ? risk_threshold : undefined,
        }
      : {
          student,
          actual_score: typeof actual_score === "number" ? actual_score : undefined,
          risk_threshold: typeof risk_threshold === "number" ? risk_threshold : undefined,
        };

    // Prioritize configured cloud backend URLs first, then fall back to local FastAPI defaults.
    // Explicit 127.0.0.1 before localhost avoids IPv6 ::1 resolution issues in local dev.
    const candidateBases = Array.from(
      new Set(
        [
          process.env.BACKEND_INTERNAL_URL,
          process.env.NEXT_PUBLIC_API_URL,
          "http://127.0.0.1:8000",
          "http://localhost:8000",
        ].filter(Boolean) as string[]
      )
    );

    const authHeader = req.headers.get("authorization");

    let res: Response | null = null;
    let lastError: unknown = null;

    for (const base of candidateBases) {
      try {
        const cleanBase = base.replace(/\/+$/, "");
        const targetUrl = `${cleanBase}${endpoint}`;

        const candidateRes = await fetch(targetUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authHeader ? { Authorization: authHeader } : {}),
          },
          body: JSON.stringify(payload),
          cache: "no-store",
        });

        res = candidateRes;
        break; // Successfully connected!
      } catch (err) {
        lastError = err;
      }
    }

    if (!res) {
      const errMsg = lastError instanceof Error ? lastError.message : "Connection failed";
      throw new Error(`Failed to connect to FastAPI backend at ${candidateBases.join(", ")} (${errMsg})`);
    }

    if (!res.ok) {
      const errText = await res.text();
      let errJson;
      try {
        errJson = JSON.parse(errText);
      } catch {
        errJson = { detail: errText || `Backend returned status ${res.status}` };
      }
      return NextResponse.json(errJson, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to connect to ML prediction backend";
    return NextResponse.json(
      {
        error: "BackendConnectionError",
        detail: `تعذر الاتصال بخادم الذكاء الاصطناعي (FastAPI): ${message}. يرجى التأكد من تشغيل خادم الباك إند على المنفذ 8000.`,
      },
      { status: 502 }
    );
  }
}
