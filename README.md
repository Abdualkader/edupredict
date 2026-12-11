# EduPredict — Student Grade Prediction & Early Warning System

EduPredict is an academic decision-support and early-warning management system. It forecasts student academic performance before final examinations using supervised machine learning regression models, enabling instructors and academic advisors to identify and intervene with at-risk students proactively.

---

## 🏗 System Architecture (Decoupled 3-Tier)

- **Presentation Tier (`/frontend`):** Next.js 16.4.3 (Turbopack, App Router), React 19, Tailwind CSS v4, Lucide Icons, TypeScript.
- **Application Tier (`/backend`):** Python FastAPI, Pydantic, Scikit-Learn, Pandas, NumPy, Joblib, SQLAlchemy 2.0, Alembic, Bcrypt, PyJWT.
- **Data Tier (MySQL via XAMPP):** MariaDB / MySQL on port `3306` with database `edupredict_db`.
- **Docs (`/docs`):** Complete specifications, dataset analysis, ML benchmarks, and database schema.

---

## 👥 Roles and Access Control (RBAC)

The system enforces role-based authorization across three distinct personas:
1. **ADMIN:** System configuration, user management, global session auditing, and model retraining.
2. **INSTRUCTOR:** Student dataset uploads, prediction session creation, model comparison, and CSV export.
3. **ADVISOR:** Dedicated At-Risk student registry, academic indicators inspection, and student intervention tracking.

---

## 🤖 Machine Learning Models (Baseline)

Three regression models are benchmarked on the identical holdout test split (80/20 split, `random_state=42`):

| Algorithm | Mean Absolute Error (MAE) | Mean Squared Error (MSE) | Root Mean Squared Error (RMSE) | R² Score | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Linear Regression** | **0.4524** | **3.2560** | **1.8044** | **0.7696** | 🏆 **Best Model** |
| **Random Forest Regressor** | 1.0938 | 4.5423 | 2.1313 | 0.6787 | 2nd |
| **Decision Tree Regressor** | 1.6089 | 6.5616 | 2.5616 | 0.5358 | 3rd |

* **Target Variable:** `Exam_Score` (configurable).
* **Fitted Transformers:** Preprocessing pipeline (`StandardScaler` + `OneHotEncoder`) fitted **strictly on training data** to prevent leakage.
* **Supervisor Requirement:** Supports single-student multi-model side-by-side comparison across all 3 models.

---

## 🚀 Quickstart Guide (One-Command Launcher)

EduPredict includes an automated all-in-one runner script that:
1. **Checks system prerequisites:** Python (>= 3.10), Node.js, npm, MySQL/XAMPP, `.env`.
2. **Auto-starts MySQL:** Detects XAMPP MySQL and starts it automatically if not running.
3. **Installs/Downloads dependencies:** Runs `pip install` and `npm install` automatically if needed.
4. **Applies database migrations & seeds data:** Runs `alembic upgrade head` and `seed.py`.
5. **Verifies ML models:** Auto-trains and packages models if artifacts are missing.
6. **Runs both apps concurrently:** Starts FastAPI (`:8000`) and Next.js (`:3000`), opening the browser.

### Run with a Single Command:

#### On macOS & Linux:
```bash
# Grant execution permissions (first time only)
chmod +x run.sh

# Run the launcher
./run.sh
```

#### On Windows:
```cmd
# Windows Batch (or double-click run.bat in file explorer)
run.bat

# Or via PowerShell:
.\run.ps1
```

#### Cross-Platform (Direct Python):
```bash
python3 run.py    # macOS / Linux
python run.py     # Windows
```

#### Optional CLI flags:
```bash
python run.py --check-only   # Verify prerequisites without downloading or running
python run.py --setup-only   # Install dependencies, migrate/seed DB, without starting servers
```

---

### Manual Setup (Alternative)

If you prefer running services independently:

```bash
cd backend
pip install -r requirements.txt
alembic upgrade head
python scripts/seed.py
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **Health Check Endpoint:** [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)
- **Interactive Swagger Docs:** [http://127.0.0.1:8000/api/v1/docs](http://127.0.0.1:8000/api/v1/docs)

### 3. Development Credentials
- **Admin:** `admin@edupredict.edu` / `Admin@EduPredict2026`
- **Instructor:** `instructor@edupredict.edu` / `Instructor@EduPredict2026`
- **Advisor:** `advisor@edupredict.edu` / `Advisor@EduPredict2026`

### 4. Frontend Development

From the project root:

```bash
npm run dev
# or: cd frontend && npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## 📚 Documentation Reference

- **[Master Project Reference](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/PROJECT_REFERENCE.md)**
- **[Database Architecture & Schema](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/database.md)**
- **[Dataset Analysis & Schema](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/dataset-analysis.md)**
- **[ML Models & Evaluation Benchmarks](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/ml-models.md)**
- **[Week 1 Progress Report](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/week-1-progress-report.md)**
- **[Week 2 Progress Report](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/week-2-progress-report.md)**
- **[Week 3 Progress Report](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/week-3-progress-report.md)**
- **[Week 4 Progress Report](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/week-4-progress-report.md)**
- **[Week 5 Progress Report](file:///d:/StudentsKSAProjects/Students/مشروع%20تخرج%20توقع%20نتائج%20الطلاب%20منار/my_student_app/docs/week-5-progress-report.md)**
