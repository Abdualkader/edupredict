# EduPredict — Student Grade Prediction System
## Master Project Reference & Architectural Blueprint

> **Document Type:** Master Reference & Specification Guide  
> **Target Project:** EduPredict Graduation Project  
> **Status:** Reference Ready — Development Awaiting User Weekly Prompts  
> **Workspace Root:** `my_student_app`

---

## 1. Executive Summary & Purpose

**EduPredict** is an enterprise-grade, web-based academic early-warning and decision-support system. It empowers university administrators, instructors, and academic advisors to identify at-risk students well before final examinations using supervised machine learning regression models.

### Key Value Propositions
- **Multi-Model Evaluation:** Trains and validates **Linear Regression**, **Decision Tree Regressor**, and **Random Forest Regressor** dynamically (no predetermined winner).
- **Side-by-Side Model Comparison:** Evaluates holistic model performance (MAE, MSE, RMSE, R²) and compares individual student predictions simultaneously across all 3 models.
- **Configurable Early Warning Engine:** Dynamic risk thresholds identifying students needing academic intervention without hardcoded constants.
- **Auditable Prediction History:** Historical session recording, CSV bulk upload with strict schema validation, and CSV export.
- **Role-Based Access Control (RBAC):** Tailored views and capabilities for Administrators, Instructors, and Academic Advisors.

---

## 2. Current Workspace Audit & Baseline State

| Asset / Directory | Status / Description | Action Plan for Project |
| :--- | :--- | :--- |
| **`package.json` / Next.js app** | Next.js 16.4.3 (Turbopack), React 19, Tailwind CSS v4, TypeScript, Lucide Icons. Verified 0 vulnerabilities. | Will serve as the Presentation Tier. |
| **`data/reference/Student_performance_data.csv`** | 2,392 student records. Columns: `StudentID`, `Age`, `Gender`, `Ethnicity`, `ParentalEducation`, `StudyTimeWeekly`, `Absences`, `Tutoring`, `ParentalSupport`, `Extracurricular`, `Sports`, `Music`, `Volunteering`, `GPA`, `GradeClass`. | Available reference dataset. |
| **`Student_GPA_Three_Model_Comparison_Complete (2).ipynb`** | Reference Jupyter Notebook demonstrating: StandardScaler, 80/20 train/test split (`random_state=42`), Linear Regression, Decision Tree, Random Forest, MAE/MSE/RMSE/R² metrics, and At-Risk detection. | Provides the core ML logic to be ported into a production FastAPI ML service. |
| **`app/page.tsx`** | Preliminary standalone student form in Arabic. | To be refactored into the structured Next.js App Router layout and feature pages when frontend milestones begin. |

### Prediction Target Strategy
- **Primary Specification Target:** `Exam_Score` (as in `StudentPerformanceFactors.csv`).
- **Alternate / Local Reference Target:** `GPA` (as in `Student_performance_data.csv` and existing notebook).
- **Architectural Requirement:** The backend ML service and database schema **must make the target variable configurable** via system settings/metadata, avoiding hardcoded column labels across the UI and API layers.

---

## 3. System Architecture (Decoupled 3-Tier)

```
┌─────────────────────────────────────────────────────────────┐
│             Presentation Tier: Next.js (App Router)         │
│  TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons, Recharts│
└──────────────────────────────┬──────────────────────────────┘
                               │ HTTPS / JSON REST API
┌──────────────────────────────▼──────────────────────────────┐
│             Application Tier: Python FastAPI                │
│  ├── API Routers (Auth, Predictions, Models, Analytics)     │
│  ├── Business Services (Session Manager, Risk Evaluator)    │
│  ├── ML Services & Pipelines (Scikit-Learn, Joblib)         │
│  └── Repositories & Data Access (SQLAlchemy, Pydantic)      │
└──────────────────────────────┬──────────────────────────────┘
                               │ SQLAlchemy ORM / AsyncPG
┌──────────────────────────────▼──────────────────────────────┐
│             Data Tier: PostgreSQL Database                  │
│     (Docker Compose for Local Dev / Production DB)          │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. Machine Learning Engine & Pipeline

### 4.1 Models to Train & Compare
1. **Linear Regression:** Baseline parametric regression model.
2. **Decision Tree Regressor:** Non-linear decision rules with controllable depth.
3. **Random Forest Regressor:** Ensemble bagging predictor for higher variance reduction.

### 4.2 Metrics & Evaluation Framework
Every model is evaluated on identical holdout test sets (e.g. 80/20 train/test split with deterministic `random_state=42`):
- **MAE (Mean Absolute Error):** Average magnitude of errors in target units.
- **MSE (Mean Squared Error):** Penalizes larger prediction deviations.
- **RMSE (Root Mean Squared Error):** Quadratic scoring metric in target units.
- **R² Score (Coefficient of Determination):** Proportion of variance explained by features.

> **Crucial Rule:** The system must determine the "Best Model" dynamically based on evaluation metrics, never hardcoded.

### 4.3 Prevention of Data Leakage
- Preprocessing components (`StandardScaler`, categorical encoders) must be fitted **strictly on the training split**.
- The entire fitted pipeline (transformer + regressor) is serialized to disk (`.joblib`) so inference applies identical transformations without fitting test or runtime records.

### 4.4 Model Comparison Features
1. **Global Model Comparison:** Benchmarking table and bar charts comparing all three models on MAE, MSE, RMSE, R².
2. **Student-Level Comparison:** Sending a single student record to all 3 models simultaneously:
   | Model | Predicted Grade | Risk Status | Absolute Error (if actual known) |
   | :--- | :---: | :---: | :---: |
   | Linear Regression | 78.3 | Safe | 1.7 |
   | Decision Tree | 74.0 | Safe | 2.6 |
   | Random Forest | 76.8 | Safe | 0.2 |

---

## 5. Target Users & Role-Based Access Control (RBAC)

| Capability / Resource | Administrator | Instructor | Academic Advisor |
| :--- | :---: | :---: | :---: |
| **Manage Users & Accounts** | ✅ Full | ❌ | ❌ |
| **Configure System Risk Threshold** | ✅ Full | ❌ | ❌ |
| **Upload Student Data (CSV)** | ✅ Full | ✅ Full | ❌ |
| **Create & Run Prediction Sessions** | ✅ Full | ✅ Full | ❌ |
| **Select Model for Predictions** | ✅ Full | ✅ Full | ❌ |
| **View Student Results & Profiles** | ✅ Full | ✅ Full | ✅ Full |
| **Export Prediction Results (CSV)** | ✅ Full | ✅ Full | ✅ View/Export |
| **Access At-Risk Student Registry** | ✅ Full | ✅ Full | ✅ Primary Focus |
| **Inspect Academic Indicators & Interventions** | ✅ Full | ✅ Full | ✅ Full |
| **View Analytics & Model Benchmarks** | ✅ Full | ✅ Full | ✅ Full |

---

## 6. Database Entity-Relationship Specification

### Tables & Relational Schema:
1. **`users`**
   - `id` (UUID / Integer, Primary Key)
   - `full_name` (String, Not Null)
   - `email` (String, Unique, Indexed, Not Null)
   - `password_hash` (String, Not Null)
   - `role` (Enum: `admin`, `instructor`, `advisor`, Not Null)
   - `is_active` (Boolean, Default True)
   - `created_at`, `updated_at` (Timestamps)

2. **`prediction_sessions`**
   - `id` (UUID / Integer, Primary Key)
   - `user_id` (Foreign Key -> `users.id`)
   - `file_name` (String, Not Null)
   - `model_name` (String, Not Null)
   - `target_name` (String, Default 'Exam_Score')
   - `risk_threshold` (Float, Not Null)
   - `total_students` (Integer, Not Null)
   - `at_risk_count` (Integer, Not Null)
   - `created_at` (Timestamp)

3. **`student_records`**
   - `id` (UUID / Integer, Primary Key)
   - `prediction_session_id` (Foreign Key -> `prediction_sessions.id`)
   - `external_student_id` (String, Nullable, Indexed)
   - `input_features` (JSONB / Structured Columns for academic factors)
   - `created_at` (Timestamp)

4. **`prediction_results`**
   - `id` (UUID / Integer, Primary Key)
   - `student_record_id` (Foreign Key -> `student_records.id`)
   - `model_name` (String, Not Null)
   - `predicted_score` (Float, Not Null)
   - `actual_score` (Float, Nullable)
   - `absolute_error` (Float, Nullable)
   - `is_at_risk` (Boolean, Indexed, Not Null)
   - `created_at` (Timestamp)

5. **`model_evaluations`**
   - `id` (UUID / Integer, Primary Key)
   - `model_name` (String, Not Null)
   - `mae` (Float, Not Null)
   - `mse` (Float, Not Null)
   - `rmse` (Float, Not Null)
   - `r2_score` (Float, Not Null)
   - `training_timestamp` (Timestamp, Not Null)
   - `artifact_version` (String, Not Null)

6. **`system_settings`**
   - `id` (UUID / Integer, Primary Key)
   - `key` (String, Unique, Not Null)
   - `value` (String / JSONB, Not Null)

---

## 7. REST API Endpoints Specification

### Authentication & Authorization
- `POST /api/auth/login` — Authenticate and issue JWT.
- `POST /api/auth/register` — Development account creation / admin user provision.
- `GET  /api/auth/me` — Current authenticated user profile & permissions.

### Machine Learning & Models
- `GET  /api/models` — List available models (Linear, DecisionTree, RandomForest).
- `GET  /api/models/evaluation` — Retrieve current training metrics (MAE, MSE, RMSE, R²).
- `POST /api/ml/train` — Admin-only trigger for model retraining and artifact generation.

### Prediction Services
- `POST /api/predictions/single` — Predict score for a single student record using selected model.
- `POST /api/predictions/compare` — Predict single student record across **all 3 models** simultaneously.
- `POST /api/predictions/upload` — Upload CSV, validate schema, run batch inference, persist session.
- `GET  /api/predictions/sessions` — List all historical prediction sessions.
- `GET  /api/predictions/sessions/{id}` — Session details & summary stats.
- `GET  /api/predictions/sessions/{id}/results` — Paginated, searchable, filterable student prediction results.
- `GET  /api/predictions/sessions/{id}/export` — Stream CSV export of prediction session results.

### At-Risk & Analytics
- `GET  /api/students/at-risk` — Query across students filtered by risk status, severity, and score threshold.
- `GET  /api/analytics/overview` — Aggregated charts data (feature correlations, score distribution).

### System Settings (Admin)
- `GET  /api/settings` — Read system-wide configurations (default risk threshold, target variable).
- `PUT  /api/settings` — Update configurations.

---

## 8. Screen Catalog & UI/UX Design System

### 8.1 Visual & UI Identity
- **Theme:** Clean, academic, high-legibility enterprise management aesthetic.
- **Palette:** Deep Navy (`#0F172A`), Indigo (`#4F46E5`), Slate backgrounds (`#F8FAFC`), Emerald for Safe status (`#10B981`), Amber/Rose for At-Risk warnings (`#EF4444`).
- **Layout:** Left persistent sidebar for desktop, responsive collapsible header navigation on mobile, standard card elevation with subtle borders.

### 8.2 Main Screens
1. **Login & Auth (`/login`):** Role-based login with clear error feedback.
2. **Dashboard (`/dashboard`):** KPI cards (Total Students, Predictions Generated, At-Risk Count, Average Predicted Score, Active Best Model), Trend charts, and Quick-Action cards.
3. **Students Registry (`/students`):** Searchable, filterable student table with individual profile side-panels.
4. **Data Upload (`/upload`):** Drag-and-drop CSV zone, sample template download, instant pre-flight validation summary (valid row count, missing column notifications, invalid range detection).
5. **Prediction Workflow (`/predictions`):** Guided wizard: select dataset -> pick model -> set risk threshold -> generate.
6. **Prediction Results (`/predictions/[id]`):** Paginated table with student attributes, predicted grade, risk badge, search, filter, and one-click CSV export.
7. **At-Risk Students Center (`/at-risk`):** Prioritized list of students below threshold, filterable by risk severity and attendance.
8. **Model Comparison (`/models/comparison`):** 
   - Global benchmarks (interactive charts comparing MAE, MSE, RMSE, R² for Linear Regression, Decision Tree, Random Forest).
   - "Compare Student Across Models" interactive sandbox.
9. **Analytics & Insights (`/analytics`):** Scatter plots and bar charts: Study Hours vs Score, Absences vs Risk, Feature Importance.
10. **Prediction History (`/history`):** Complete audit log of past sessions with timestamps, user who initiated, and summary metrics.
11. **Settings (`/settings`):** Admin control over default risk threshold and active target variable.

---

## 9. Data Validation & At-Risk Logic Rules

### 9.1 CSV Upload Validation Rules
- **Format:** Strict `.csv` MIME validation; maximum file size limit (e.g., 10MB).
- **Schema Conformity:** Verifies all expected features are present; flags extra or missing columns explicitly by name.
- **Data Type & Range Bounds:**
  - Study Time / Hours: numeric, non-negative.
  - Absences: integer $\ge 0$.
  - Scores: within plausible bounds (e.g. 0–100 for `Exam_Score`, 0.0–5.0 for `GPA`).
- **Missing Value Handling:** Rejects malformed rows with line numbers and field names rather than failing silently.

### 9.2 At-Risk Logic
$$\text{Status} = \begin{cases} \text{At Risk}, & \text{if } \text{Predicted Score} < \text{Risk Threshold} \\ \text{Safe}, & \text{otherwise} \end{cases}$$
- The threshold is stored per session so historical evaluations never change retrospectively when system defaults update.

---

## 10. Weekly Milestone Execution Roadmap

| Phase / Milestone | Core Scope | Deliverables & Verification |
| :--- | :--- | :--- |
| **Phase 1: Environment & Architecture Setup** | Project folder scaffolding (`backend/` & `frontend/`), Docker Compose PostgreSQL setup, environment configuration. | Database connection test, clean API health check. |
| **Phase 2: Machine Learning Pipeline** | Model training scripts (`training/train.py`), model serialization (`.joblib`), evaluation metric calculation (MAE, MSE, RMSE, R²). | Generated artifacts, evaluation JSON, unit tests on inference. |
| **Phase 3: Database Models & Migrations** | SQLAlchemy models, Alembic migrations, initial seed data (admin user, system settings). | Successful migration run, schema verification. |
| **Phase 4: Backend Core Services & Auth** | JWT Authentication, User services, CSV validation engine, prediction repository. | Auth tests, CSV validation unit tests. |
| **Phase 5: Backend ML & Prediction APIs** | Prediction endpoints (single, batch, compare), session management, export stream. | API integration tests via pytest. |
| **Phase 6: Frontend Foundation & Navigation** | Next.js sidebar layout, theme tokens, authentication context, API client layer. | Responsive layout, protected routes. |
| **Phase 7: Dashboard & Student Views** | Dashboard KPIs, student listing, profile view, analytics charts. | Interactive dashboard rendering. |
| **Phase 8: Data Upload & Prediction Workflow** | CSV upload with drag-and-drop, validation preview, batch prediction runner. | End-to-end file upload & prediction execution. |
| **Phase 9: Model Comparison & At-Risk Center** | Comparison dashboard (metrics + individual student side-by-side), At-Risk center with filters. | Verified side-by-side comparison UI. |
| **Phase 10: Polishing, Testing & Documentation** | End-to-end testing, error handling polish, complete documentation suite. | Full test suite passing, final README and guides. |

---

## 11. Developer Standard Operating Rules

1. **Incremental Scope Discipline:** Implement strictly the scope of each weekly prompt without preemptively adding speculative code.
2. **Preserve Working Code:** Do not overwrite existing working components or configurations unless explicitly refactoring.
3. **No Mock Backends in Production Code:** Build real, verified implementations (FastAPI services, real database persistence).
4. **Strict Typing:** Enforce TypeScript interfaces on the frontend and Pydantic schemas on the backend.
5. **Reproducible ML Pipeline:** Preprocessing steps in training must perfectly match inference pipelines.
6. **No Stored Secrets:** Keep all credentials, secrets, and connection strings in `.env` files.
