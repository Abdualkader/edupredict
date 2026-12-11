# EduPredict — Week 2 Progress & Milestone Report
## Database, Authentication & Backend Core Implementation

> **Project Name:** EduPredict — Student Grade Prediction & Early Warning System  
> **Milestone:** Week 2 — Database Architecture, Authentication & RBAC Core  
> **Status:** Completed Successfully (100%)  
> **Date:** October 25, 2026  
> **Target Graduation Project:** Student Academic Performance Prediction  

---

## 1. Executive Summary

During **Week 2**, the persistent application backend and security architecture for **EduPredict** were built and integrated into the existing codebase without disrupting Week 1 achievements.

Per explicit requirements, **MySQL via XAMPP** (port `3306`) was configured as the primary relational database system with database `edupredict_db`. A complete object-relational mapping (ORM) layer was built using **SQLAlchemy 2.0**, and database schema migrations were established using **Alembic**.

A production-grade authentication and Role-Based Access Control (RBAC) subsystem was implemented featuring **Bcrypt** password hashing, signed **JWT** access tokens, and route authorization guards. Three academic user personas were provisioned: **Administrator (`ADMIN`)**, **Instructor (`INSTRUCTOR`)**, and **Academic Advisor (`ADVISOR`)**. 

All 21 automated unit, integration, and regression tests passed with a 100% success rate, confirming that database persistence, authentication, role authorization, and Week 1 machine learning artifacts are working cohesively.

---

## 2. Deliverables Checklist & Status

| Task / Deliverable | Status | Details / Reference |
| :--- | :---: | :--- |
| **MySQL via XAMPP Setup** | ✅ Completed | Connected on port `3306` with database `edupredict_db` (`utf8mb4_unicode_ci`). |
| **SQLAlchemy 2.0 Models** | ✅ Completed | Implemented `User`, `PredictionSession`, `StudentRecord`, `PredictionResult`, `ModelEvaluation`, `SystemSetting`. |
| **Alembic Database Migrations** | ✅ Completed | Generated and executed initial migration `66e1653627d6_create_initial_schema.py` (`alembic upgrade head`). |
| **Bcrypt Password Hashing** | ✅ Completed | Salted, secure hashing via `bcrypt.hashpw` and verification via `bcrypt.checkpw`. |
| **JWT Authentication Engine** | ✅ Completed | Signed JWT access tokens with user ID, role, and expiration timestamp. |
| **Role-Based Access Control (RBAC)** | ✅ Completed | Implemented `RoleChecker` dependency factory for `ADMIN`, `INSTRUCTOR`, and `ADVISOR`. |
| **Authentication Endpoints** | ✅ Completed | Implemented `POST /api/auth/login` and `GET /api/auth/me` (both at root and `/api/v1/`). |
| **Controlled Development Seeding** | ✅ Completed | Created `backend/scripts/seed.py` provisioning development accounts and system settings. |
| **API Error Handling Standard** | ✅ Completed | Standardized JSON responses for 401, 403, 404, 422, and 500 errors. |
| **Automated Testing Suite (21/21)** | ✅ Completed | 10 new database/auth tests + 11 Week 1 ML/API tests passing via `pytest`. |
| **ML Artifacts Functionality** | ✅ Completed | Verified that all three ML models (`linear_regression`, `decision_tree`, `random_forest`) still load and infer. |

---

## 3. Database Architecture & Schema Specification

The relational database layer consists of 6 primary tables created in MySQL `edupredict_db`:

### 3.1 Schema Overview & Relationships

```
┌────────────────────────┐
│         users          │
│────────────────────────│
│ id (PK)                │◄───────┐
│ email (UQ, IDX)        │        │
│ password_hash          │        │
│ role (ADMIN/INST/ADV)  │        │
│ is_active              │        │
│ created_at / updated_at│        │
└────────────────────────┘        │ 1:N
                                  │
┌────────────────────────┐        │
│  prediction_sessions   │        │
│────────────────────────│        │
│ id (PK)                │        │
│ user_id (FK) ──────────┼────────┘
│ file_name              │
│ model_name             │
│ target_name            │◄───────┐
│ risk_threshold         │        │
│ total_students         │        │ 1:N
│ at_risk_count          │        │
│ created_at             │        │
└────────────────────────┘        │
                                  │
┌────────────────────────┐        │
│    student_records     │        │
│────────────────────────│        │
│ id (PK)                │        │
│ prediction_session_id  ├────────┘
│ external_student_id    │◄───────┐
│ input_features (JSON)  │        │ 1:N
│ created_at             │        │
└────────────────────────┘        │
                                  │
┌────────────────────────┐        │
│   prediction_results   │        │
│────────────────────────│        │
│ id (PK)                │        │
│ student_record_id (FK) ├────────┘
│ model_name             │
│ predicted_score        │
│ actual_score (nullable)│
│ absolute_error (null)  │
│ is_at_risk (IDX)       │
│ created_at             │
└────────────────────────┘

┌────────────────────────┐       ┌────────────────────────┐
│   model_evaluations    │       │    system_settings     │
│────────────────────────│       │────────────────────────│
│ id (PK)                │       │ id (PK)                │
│ model_name (IDX)       │       │ key (UQ, IDX)          │
│ mae / mse / rmse / r2  │       │ value                  │
│ artifact_version       │       │ description            │
│ training_timestamp     │       └────────────────────────┘
└────────────────────────┘
```

### 3.2 Migration Status
- Migration tool: **Alembic**
- Current revision: `66e1653627d6` (`create_initial_schema`)
- Target: `head` (MySQL `alembic_version` synchronized)

---

## 4. Authentication, Security & RBAC Implementation

### 4.1 Password Security
- Passwords are never stored in plain text.
- Standardized on **Bcrypt** with dynamic salt generation.
- Validated to reject invalid passwords and corrupted hashes safely.

### 4.2 JWT Token Specifications
- **Algorithm:** `HS256`
- **Payload Claims:**
  - `sub`: User ID (`str`)
  - `role`: User Role (`ADMIN`, `INSTRUCTOR`, `ADVISOR`)
  - `exp`: Expiration timestamp (default 24 hours / 1440 minutes)
  - `iat`: Token issuance timestamp

### 4.3 Role-Based Authorization
- **ADMIN:** Unrestricted administrative access (manage settings, audit sessions, test endpoints).
- **INSTRUCTOR:** Prediction session creation, dataset uploads, student evaluations.
- **ADVISOR:** Early-warning registry inspection, academic intervention tracking.
- Tested: An instructor attempting to access an admin-guarded route receives `403 Forbidden` with a standardized error response.

---

## 5. Standardized Error Handling Architecture

Consistent JSON format across the entire application:

```json
{
  "success": false,
  "error": {
    "type": "AuthenticationError | ForbiddenError | NotFoundError | ValidationError | InternalServerError",
    "message": "Human-readable explanation of what went wrong",
    "status_code": 401,
    "details": null
  }
}
```

---

## 6. Development Seeding & Credentials

The controlled development seed script (`backend/scripts/seed.py`) provisions:

### System Settings:
- `risk_threshold`: `65.0`
- `target_variable`: `Exam_Score`
- `default_model`: `linear_regression`
- `allow_self_registration`: `false`

### Seeded Development Accounts:
| Role | Email | Password | Full Name |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@edupredict.edu` | `Admin@EduPredict2026` | Dr. Sarah Al-Otaibi (Admin) |
| **INSTRUCTOR** | `instructor@edupredict.edu` | `Instructor@EduPredict2026` | Prof. Khalid Mansour (Instructor) |
| **ADVISOR** | `advisor@edupredict.edu` | `Advisor@EduPredict2026` | Noura Al-Ghamdi (Academic Advisor) |

### Synced Model Evaluations (From Week 1 Artifacts):
- `linear_regression`: MAE = `0.4524`, RMSE = `1.8044`, R² = `0.7696`
- `random_forest`: MAE = `1.0938`, RMSE = `2.1313`, R² = `0.6787`
- `decision_tree`: MAE = `1.6089`, RMSE = `2.5616`, R² = `0.5358`

---

## 7. Testing & Quality Assurance Verification

Automated test execution using `pytest -v`:

```
backend/app/tests/test_api.py::test_list_models_endpoint PASSED                  [  4%]
backend/app/tests/test_api.py::test_evaluation_endpoint PASSED                   [  9%]
backend/app/tests/test_api.py::test_predict_single_endpoint PASSED               [ 14%]
backend/app/tests/test_api.py::test_compare_models_endpoint PASSED               [ 19%]
backend/app/tests/test_auth_and_db.py::test_password_hashing_and_verification PASSED [ 23%]
backend/app/tests/test_auth_and_db.py::test_database_connection_and_seeded_data PASSED [ 28%]
backend/app/tests/test_auth_and_db.py::test_valid_login_root_and_v1 PASSED       [ 33%]
backend/app/tests/test_auth_and_db.py::test_invalid_login_wrong_password PASSED  [ 38%]
backend/app/tests/test_auth_and_db.py::test_invalid_login_nonexistent_user PASSED [ 42%]
backend/app/tests/test_auth_and_db.py::test_get_current_user_profile PASSED      [ 47%]
backend/app/tests/test_auth_and_db.py::test_protected_endpoint_without_token PASSED [ 52%]
backend/app/tests/test_auth_and_db.py::test_role_authorization_admin_access PASSED [ 57%]
backend/app/tests/test_auth_and_db.py::test_role_authorization_forbidden_for_instructor PASSED [ 61%]
backend/app/tests/test_auth_and_db.py::test_ml_artifacts_still_functional PASSED [ 66%]
backend/app/tests/test_health.py::test_root_health_check PASSED                  [ 71%]
backend/app/tests/test_health.py::test_v1_health_check PASSED                    [ 76%]
backend/app/tests/test_ml.py::test_target_never_in_features PASSED               [ 80%]
backend/app/tests/test_ml.py::test_artifacts_loaded PASSED                       [ 85%]
backend/app/tests/test_ml.py::test_inference_consistency_after_reload PASSED     [ 90%]
backend/app/tests/test_ml.py::test_all_three_models_inference PASSED             [ 95%]
backend/app/tests/test_ml.py::test_single_student_multi_model_comparison PASSED  [100%]

======================== 21 passed in 9.45s ========================
```

---

## 8. Summary of Commands to Run Week 2 System

```powershell
# Navigate to backend directory:
cd backend

# Run Database Migrations on MySQL via XAMPP:
alembic upgrade head

# Run Development Data Seeding:
python scripts/seed.py

# Run the full automated test suite:
pytest -v

# Start the FastAPI server:
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

---

## 9. Conclusion & Readiness for Week 3

All objectives for Week 2 have been completed:
- ✅ MySQL database is fully configured and connected via XAMPP.
- ✅ All 6 database models and Alembic migrations are active.
- ✅ Bcrypt hashing, JWT generation, and role authorization are thoroughly tested.
- ✅ Seed data and test accounts are provisioned.
- ✅ Week 1 machine learning artifacts continue to operate seamlessly.
- ✅ 21/21 automated tests passing.

The project is now fully prepared for **Week 3** (Dataset Upload, Validation Engine & Batch Prediction Pipeline).
