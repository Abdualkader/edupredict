# EduPredict — Database Architecture & Schema Documentation

## 1. Overview
EduPredict utilizes **MySQL / MariaDB via XAMPP** (port 3306) with **SQLAlchemy ORM** and **Alembic** migrations to manage all relational data, authentication, historical prediction sessions, and academic records.

- **DBMS:** MySQL / MariaDB (via XAMPP default port `3306`)
- **Database Name:** `edupredict_db`
- **ORM / Toolkit:** SQLAlchemy 2.0+
- **Driver:** `mysql+pymysql`
- **Migration Tool:** Alembic (with autogenerate tracking)
- **Character Set & Collation:** `utf8mb4` / `utf8mb4_unicode_ci`

---

## 2. Relational Schema & Tables Specification

### 2.1 `users`
Stores authenticated users and system accounts.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto-increment | Unique identifier |
| `full_name` | `VARCHAR(150)` | Not Null | User full name |
| `email` | `VARCHAR(190)` | Unique, Indexed, Not Null | Normalized login email |
| `password_hash`| `VARCHAR(255)` | Not Null | Bcrypt hashed password |
| `role` | `VARCHAR(30)` | Not Null, Default 'INSTRUCTOR'| Role (`ADMIN`, `INSTRUCTOR`, `ADVISOR`) |
| `is_active` | `BOOLEAN` | Not Null, Default `True` | Account activation flag |
| `created_at` | `DATETIME` | Not Null, Server Default `NOW()`| Creation timestamp |
| `updated_at` | `DATETIME` | Not Null, Auto-update `NOW()` | Modification timestamp |

---

### 2.2 `prediction_sessions`
Maintains audit logs of prediction runs and uploaded datasets.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto-increment | Unique session ID |
| `user_id` | `INTEGER` | Foreign Key (`users.id`, ON DELETE CASCADE), Indexed | User who initiated the session |
| `file_name` | `VARCHAR(255)` | Not Null | Name of uploaded CSV file |
| `model_name` | `VARCHAR(100)` | Not Null | Active ML model key |
| `target_name` | `VARCHAR(100)` | Not Null, Default 'Exam_Score'| Target predicted |
| `risk_threshold`| `FLOAT` | Not Null | Configured threshold for this session |
| `total_students`| `INTEGER` | Not Null, Default 0 | Total records evaluated |
| `at_risk_count` | `INTEGER` | Not Null, Default 0 | Number of students flagged as At Risk |
| `created_at` | `DATETIME` | Not Null, Server Default `NOW()`| Session timestamp |

---

### 2.3 `student_records`
Preserves academic feature inputs to ensure historical reproducibility.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto-increment | Unique record ID |
| `prediction_session_id` | `INTEGER` | Foreign Key (`prediction_sessions.id`, ON DELETE CASCADE), Indexed | Parent session |
| `external_student_id` | `VARCHAR(100)` | Nullable, Indexed | Student ID from external school system |
| `input_features` | `JSON` | Not Null | Dictionary of all 19 predictive factors |
| `created_at` | `DATETIME` | Not Null, Server Default `NOW()`| Creation timestamp |

---

### 2.4 `prediction_results`
Stores the outputs produced by ML regression models for each student.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto-increment | Unique result ID |
| `student_record_id` | `INTEGER` | Foreign Key (`student_records.id`, ON DELETE CASCADE), Indexed | Student record reference |
| `model_name` | `VARCHAR(100)` | Not Null | Model used for prediction |
| `predicted_score` | `FLOAT` | Not Null | Predicted score |
| `actual_score` | `FLOAT` | Nullable | Ground truth score if available |
| `absolute_error` | `FLOAT` | Nullable | `abs(actual - predicted)` |
| `is_at_risk` | `BOOLEAN` | Not Null, Indexed | True if `predicted_score < risk_threshold` |
| `created_at` | `DATETIME` | Not Null, Server Default `NOW()`| Timestamp |

---

### 2.5 `model_evaluations`
Maintains training benchmarks for Linear Regression, Decision Tree, and Random Forest.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto-increment | Unique evaluation ID |
| `model_name` | `VARCHAR(100)` | Not Null, Indexed | Model key |
| `mae` | `FLOAT` | Not Null | Mean Absolute Error |
| `mse` | `FLOAT` | Not Null | Mean Squared Error |
| `rmse` | `FLOAT` | Not Null | Root Mean Squared Error |
| `r2_score` | `FLOAT` | Not Null | Coefficient of Determination ($R^2$) |
| `artifact_version` | `VARCHAR(50)` | Not Null, Default '1.0.0' | Artifact release tag |
| `training_timestamp`| `DATETIME` | Not Null, Server Default `NOW()`| When model was trained |

---

### 2.6 `system_settings`
Configurable dynamic application parameters.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | Primary Key, Auto-increment | Unique setting ID |
| `key` | `VARCHAR(100)` | Unique, Indexed, Not Null | Setting lookup key |
| `value` | `VARCHAR(255)` | Not Null | Configured value |
| `description` | `VARCHAR(255)` | Nullable | Human-readable explanation |

---

## 3. Database Migration Management (Alembic)

Alembic tracks schema migrations version-by-version:

```bash
cd backend

# Generate autodetected migration when models change:
alembic revision --autogenerate -m "description_of_change"

# Apply pending migrations to MySQL database:
alembic upgrade head

# Rollback last migration:
alembic downgrade -1
```

---

## 4. Controlled Development Seeding

To initialize development user accounts and sync initial model evaluation metrics, run:

```bash
cd backend
python scripts/seed.py
```

### Development Accounts:
- **Administrator:** `admin@edupredict.edu` / `Admin@EduPredict2026` (Full system access)
- **Instructor:** `instructor@edupredict.edu` / `Instructor@EduPredict2026` (Data upload & predictions)
- **Academic Advisor:** `advisor@edupredict.edu` / `Advisor@EduPredict2026` (At-Risk student monitoring)
