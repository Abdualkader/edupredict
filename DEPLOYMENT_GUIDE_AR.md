# دليل استضافة مشروع EduPredict مجاناً بالكامل (بدون بطاقة بنكية)

تم تجهيز المشروع ليعمل على أفضل بنية استضافة سحابية مجانية:
- **قاعدة البيانات (PostgreSQL):** [Neon.tech](https://neon.tech) — مجانية ودائمة لحفظ المستخدمين والرسائل والتوقعات.
- **الخادم الخلفي والذكاء الاصطناعي (FastAPI + ML):** [Render.com](https://render.com) — خطة Free لـ Python.
- **الواجهة الأمامية (Next.js 16):** [Vercel.com](https://vercel.com) — الاستضافة الرسمية المجانية لـ Next.js.

---

## الخطوة 1: رفع المشروع على GitHub

افتح الطرفية (PowerShell) في مجلد المشروع ونفّذ الأوامر التالية (بعد إنشاء مستودع Repository جديد فارغ على حسابك في GitHub):

```powershell
git init
git add .
git commit -m "Prepare EduPredict for free cloud hosting"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/edupredict.git
git push -u origin main
```

---

## الخطوة 2: إنشاء قاعدة بيانات مجانية على Neon.tech

1. سجّل مجاناً في [Neon.tech](https://neon.tech) عبر حساب GitHub.
2. أنشئ مشروعاً جديداً (مثلاً: `edupredict-db`) واختر أقرب منطقة (مثل `Europe (Frankfurt)`).
3. انسخ رابط الاتصال **Connection String** (يبدو بهذا الشكل):
   ```text
   postgresql://neondb_owner:xxxx@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```
   > **ملاحظة:** عند أول تشغيل للخادم السحابي، سيقوم النظام تلقائياً بإنشاء جميع الجداول وإضافة الحسابات الافتراضية (المدير، الأستاذ، المرشد الأكاديمي، والطالب).

---

## الخطوة 3: نشر الخادم الخلفي (Backend) على Render.com

1. سجّل مجاناً في [Render.com](https://render.com) عبر حساب GitHub.
2. اضغط **New +** ← **Blueprint** (أو **Web Service**).
   - **إذا اخترت Blueprint:** سيتعرف Render تلقائياً على ملف `render.yaml` الموجود في المشروع، وسيطلب منك فقط إدخال قيمة `DATABASE_URL` (انسخ رابط Neon من الخطوة 2).
   - **أو إذا أنشأت Web Service يدوياً:**
     - **Root Directory:** اتركه فارغاً (`.`)
     - **Runtime:** `Python 3`
     - **Build Command:** `pip install -r backend/requirements.txt && python backend/training/train.py`
     - **Start Command:** `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
     - **Instance Type:** `Free`
     - **Environment Variables:**
       - `DATABASE_URL` = رابط قاعدة بيانات Neon
       - `SECRET_KEY` = أي نص سري طويل وعشوائي
       - `APP_ENV` = `production`
       - `DEBUG` = `false`
       - `CORS_ORIGIN_REGEX` = `https://.*\.vercel\.app`
3. بعد اكتمال البناء، انسخ رابط خدمة Render الخاص بك (مثال: `https://edupredict-backend.onrender.com`) وتأكد من عمله بفتح `/api/health`.

> **ملاحظة مهمة عن خطة Render المجانية:** تدخل الخدمة في وضع السكون بعد 15 دقيقة من عدم الاستخدام، وعند فتح الموقع لأول مرة بعد السكون يستغرق الاستيقاظ حوالي 30–50 ثانية ثم يعمل بشكل طبيعي.

---

## الخطوة 4: نشر الواجهة الأمامية (Frontend) على Vercel.com

1. سجّل مجاناً في [Vercel.com](https://vercel.com) عبر حساب GitHub.
2. اضغط **Add New...** ← **Project** واختر مستودع المشروع.
3. في إعدادات المشروع:
   - **Root Directory:** اضغط **Edit** واختر مجلد `frontend`
   - **Framework Preset:** `Next.js` (يُحدد تلقائياً)
4. في قسم **Environment Variables** أضف المتغيرين التاليين (ضع رابط Render من الخطوة 3 بدون `/` في النهاية):
   - `NEXT_PUBLIC_API_URL` = `https://edupredict-backend.onrender.com`
   - `BACKEND_INTERNAL_URL` = `https://edupredict-backend.onrender.com`
5. اضغط **Deploy**.

---

## الخطوة 5: تجربة الموقع المنشور

بعد انتهاء Vercel من البناء، ستحصل على رابط HTTPS مباشر (مثل `https://edupredict.vercel.app`)، ويمكنك تسجيل الدخول فوراً بحسابات النظام المهيأة تلقائياً:
- **مسؤول النظام:** `admin@edupredict.edu` / `Admin@EduPredict2026`
- **أستاذ المقرر:** `instructor@edupredict.edu` / `Instructor@EduPredict2026`
- **المرشد الأكاديمي:** `advisor@edupredict.edu` / `Advisor@EduPredict2026`
- **الطالب:** `student@edupredict.edu` / `Student@EduPredict2026`
