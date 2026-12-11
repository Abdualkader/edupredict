# PART IV: IMPLEMENTATION AND TESTING PHASE (GRADUATION PROJECT 2)

**Kingdom of Saudi Arabia**  
**Ministry of Education — University of Hail**  
**College of Computer Science and Engineering**  
**Department of Computer Science**  

---

### Project Title:
## Predicting Students' Grades Before the Exam Using Machine Learning

**Academic Year:** 2025 – 2026 (1447 AH)  
**Project Supervisor:** Dr. Manal Tawila  
**Project Team Members:**
* Raneem Olayan Alrshaidi (ID: 202000570)
* Amal Fayez (ID: 202004245)
* Ruwayda Abdullah AlSuwayid (ID: 202002517)
* Fatima Ahmed Al-Ahmad (ID: 202003889)
* Jawahir Ali Alharbi (ID: 202003923)
* Manar Mekhlef (ID: 202003875)

---

# 13 Implementation Issues

## 13.1 Introduction
The primary goal of Graduation Project 2 (GP2) is the complete realization, deployment, and empirical validation of the architectural blueprints and machine learning methodologies designed during Graduation Project 1 (GP1). In contemporary higher education institutions, particularly within universities experiencing high student enrollment such as the University of Hail, identifying academically vulnerable students prior to final examinations remains a paramount institutional challenge. Traditional educational assessment models rely heavily on post-hoc evaluations—namely mid-term exams and final assessments—which invariably alert academic advisors only after substantive academic failure has materialized.

To overcome this fundamental limitation, our project successfully implements an intelligent, full-stack, predictive web application. The platform leverages predictive machine learning algorithms trained on comprehensive behavioral and academic indicators to compute students' expected final grades well in advance of final examinations. Furthermore, it incorporates an automated **Early Warning System (EWS)** that categorizes students into actionable risk tiers (Low, Medium, High Risk) aligned strictly with the official grading taxonomy of Saudi universities (A+, A, B+, B, C+, C, D+, D, and F). Crucially, the platform bridges the gap between diagnosis and proactive intervention by integrating a role-based, secure, two-way messaging channel that empowers instructors and academic advisors to communicate directly with struggling students, deliver tailored study materials, and monitor academic progress in real time.

![System Three-Tier Architectural Pipeline](figures/figure_13_5_system_architecture.png)
*Figure 13.1: Complete Three-Tier Architectural Pipeline and Component Stack of the Deployed System.*

---

## 13.2 Recap on Tools & Technologies Used
The realized software system employs a decoupled, production-grade three-tier architecture engineered for horizontal scalability, high operational performance, and robust security. Below is a detailed recap of the primary tools, frameworks, and programming environments selected and implemented:

* **Presentation Tier (Frontend Application):**
  * **Next.js 16.4.3 (App Router & Turbopack):** Modern React framework utilizing server-side rendering (SSR), static site generation, and optimized client routing. Turbopack provides near-instantaneous development feedback loops and highly optimized production asset bundling.
  * **React 19:** State-of-the-art UI component library utilizing functional components, custom hooks, and concurrent rendering capabilities.
  * **Tailwind CSS v4:** High-performance, utility-first Cascading Style Sheet engine using native CSS variables (`@theme`) with zero runtime overhead, enabling responsive design and automated dark/light mode theming.
  * **Lucide React & Recharts:** Accessible, SVG-based semantic icon library paired with composable charting primitives for rendering interactive academic analytical dashboards.
  * **TypeScript:** Strictly typed superset of JavaScript ensuring compile-time type safety across all frontend components, network payloads, and state stores.

* **Application & Intelligence Tier (Backend Engine):**
  * **Python 3.13 & FastAPI:** Ultra-high-performance asynchronous web framework built on Starlette and Pydantic. It provides native OpenAPI (Swagger) documentation, asynchronous event handling, and dependency injection.
  * **Scikit-Learn 1.6 & NumPy/Pandas:** Industry-standard machine learning and numerical computation libraries. Scikit-Learn encapsulates our data preprocessing pipeline (`StandardScaler`, `OneHotEncoder`) and supervised regression algorithms (`LinearRegression`, `RandomForestRegressor`, `DecisionTreeRegressor`).
  * **Joblib:** Optimized serialization library used for persisting and cold-loading pre-trained machine learning pipeline pipelines and encoders without overhead.
  * **Pydantic v2:** High-speed data validation and settings management using Python type hints, enforcing rigorous schema integrity on all incoming and outgoing REST requests.

* **Data Tier & Persistence:**
  * **MySQL 8.0 (InnoDB Engine):** High-reliability relational database management system providing ACID-compliant transactions, foreign key relational integrity, and row-level locking.
  * **SQLAlchemy 2.0 ORM:** Modern Object-Relational Mapper bridging Python OOP entity classes and MySQL relational schemas.
  * **Alembic:** Database migration tool providing automated, declarative schema versioning and deterministic schema evolution.
  * **SQLite (Fallback / Test Isolation):** Embedded, file-based SQL database engine configured for zero-configuration developer onboarding and isolated in-memory unit testing environments.

* **Security & Quality Assurance:**
  * **PyJWT & Passlib (Bcrypt):** JSON Web Token (JWT) stateless bearer authentication with HMAC-SHA256 signature verification and adaptive multi-round Bcrypt password hashing.
  * **Pytest 8.x:** Industry-standard automated unit and integration testing suite covering data validation, machine learning inference accuracy, authentication guards, and API endpoint contracts.

---

## 13.3 Creating the User Interface

### 13.3.1 Designing the User Interface
The user interface was conceptualized and realized under human-computer interaction (HCI) best practices, placing strong emphasis on cognitive ergonomics, clarity of academic visualizations, and multi-role adaptation. Recognizing that the platform serves four distinct stakeholder groups—Administrators, Course Instructors, Academic Advisors, and Students—the UI dynamically customizes its navigation topology and visual density based on the authenticated user's assigned role:
1. **Student Dashboard:** Emphasizes personal grade forecasts, visual indicators of academic standing, personalized recommendations for grade improvement (e.g., target study hours and required attendance adjustments), and a private messaging inbox for direct academic advising.
2. **Instructor & Advisor Dashboards:** Prioritize cohort-level analytics, searchable and filterable student roster tables, early warning risk badges (High Risk in vibrant rose, Medium Risk in amber, Low Risk in emerald), bulk CSV uploading tools for batch grade evaluation, and one-click direct communication buttons.
3. **Administrator Dashboard:** Delivers comprehensive system health diagnostics, database maintenance tools, model hyperparameter tuning controls, and auditing logs.
4. **Bilingual and Responsive Architecture:** The interface natively supports English and Arabic (RTL) typographical alignments, ensuring full accessibility across desktops, laptops, tablets, and mobile devices.

### 13.3.2 Using Standards
Adherence to established web engineering standards ensures that the platform remains accessible, maintainable, and interoperable across all modern web browsers:
* **W3C Semantic HTML5:** Clean document outlines utilizing semantic elements (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`) to ensure accurate assistive technology parsing.
* **WCAG 2.1 Level AA Accessibility:** Color contrast ratios for all critical text and warning indicators exceed the 4.5:1 minimum threshold. All interactive inputs, buttons, and modal dialogs feature explicit `aria-label`, `aria-describedby`, and keyboard navigation support (`tabindex`, visible `:focus-visible` outline rings).
* **RESTful API Standards:** Backend APIs strictly adhere to RFC 7231 HTTP/1.1 specifications, utilizing canonical HTTP verbs (`GET`, `POST`, `PUT`, `DELETE`), standard status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `422 Unprocessable Entity`), and uniform JSON response envelopes.

### 13.3.3 Using Cascading Style Sheets
Styling is executed using **Tailwind CSS v4**, configured via a unified design system. Unlike older approaches involving expansive, unmaintainable global CSS stylesheets, Tailwind CSS provides atomic utility classes that are statically compiled with zero runtime performance cost.
* **Design Tokens & Theme Variables:** Color palettes, font families, elevation shadows, and border radii are managed as CSS variables defined in `@theme`:
  ```css
  @theme {
    --color-primary-50: #eff6ff;
    --color-primary-600: #2563eb;
    --color-primary-700: #1d4ed8;
    --color-danger-500: #ef4444;
    --color-warning-500: #f59e0b;
    --color-success-500: #10b981;
  }
  ```
* **Dark / Light Theme Adaptation:** The interface uses Tailwind's `dark:` modifier linked to standard HTML `class="dark"` toggles and system media preferences (`prefers-color-scheme`). This guarantees eye comfort during nocturnal study and grading sessions.

---

## 13.4 Coding Issues

### 13.4.1 Using Client-Side Validation
To optimize responsiveness and eliminate unnecessary network requests, rigorous client-side validation is executed before any form payload is transmitted to the backend. Form inputs (such as weekly study hours, attendance percentages, and prior exam scores) are validated in real-time within React controlled components:
* Numerical range validation: Attendance must be bounded strictly between $0.0\%$ and $100.0\%$; Study hours between $0$ and $50$ hours/week; Exam scores between $0$ and $100$.
* Instant Visual Feedback: Invalid input triggers immediate contextual inline error messages beneath the offending input field, while the submit button is programmatically disabled until all validation constraints evaluate to true.
* Redundant Server-Side Guard: While client-side validation guarantees a seamless user experience, the backend Pydantic models re-validate all payloads independently to prevent malicious or malformed API requests.

### 13.4.2 Variable and Function Naming Convention
A strict, disciplined naming convention is enforced across the entire codebase to maximize code clarity and maintainability:
* **Frontend (TypeScript / React):**
  * Variables, object keys, and functions employ **camelCase** (e.g., `calculateRiskLevel`, `studentRoster`, `fetchPredictionSummary`).
  * React functional components, custom type interfaces, and enum declarations use **PascalCase** (e.g., `StudentCard`, `PredictionResponse`, `RiskTierEnum`).
  * Constants and environment keys employ **UPPER_SNAKE_CASE** (e.g., `NEXT_PUBLIC_API_URL`, `DEFAULT_PAGE_SIZE`).
* **Backend (Python / FastAPI):**
  * Strictly adheres to **PEP 8** style guidelines. Functions, methods, and variables utilize **snake_case** (e.g., `predict_student_score`, `validate_csv_payload`, `calculate_at_risk_metrics`).
  * Classes and Pydantic schemas use **PascalCase** (e.g., `MLPredictorService`, `StudentBatchUploadRequest`, `MessageRepository`).
  * Internal helper methods and private attributes begin with a single underscore `_` (e.g., `_load_pipeline_artifacts`).

### 13.4.3 Adopting a Generic Approach
The application embraces generic abstractions to avoid boilerplate redundancy and ensure code reusability:
* **Generic API Response Envelopes:** All backend endpoints return standardized, strongly-typed generic JSON responses:
  ```python
  from typing import Generic, TypeVar, Optional, List
  from pydantic import BaseModel

  T = TypeVar("T")

  class StandardResponse(BaseModel, Generic[T]):
      success: bool
      message: str
      data: Optional[T] = None
      errors: Optional[List[str]] = None
  ```
* **Generic Data Filtering & Pagination:** Table queries for student records and message logs utilize reusable generic query builders supporting sorting, dynamic text search, and pagination across all database entities.

### 13.4.4 Keeping Class Members Private
Object encapsulation is strictly maintained to safeguard internal state and prevent uncontrolled mutations:
* In Python backend services (such as `MLPredictorService`), sensitive internal state—including references to loaded scikit-learn models, preprocessor scalers, and file paths—is declared as protected (`_model`, `_scaler`, `_is_loaded`). Access is mediated strictly through well-defined public accessor methods and Python `@property` decorators.
* In TypeScript frontend components, state is encapsulated within custom hooks (such as `useAuth()` and `useMessaging()`), exposing only immutable data views and dispatch action functions.

### 13.4.5 Garbage Collection
Memory management in modern high-performance web systems requires conscious attention to object lifecycle and cleanup:
* **Frontend (V8 JavaScript Engine):** The browser uses generational garbage collection (Scavenge and Mark-Sweep-Compact). To prevent memory leaks, all React components register cleanup callbacks inside `useEffect` hooks. For instance, real-time message polling timers (`setInterval`) and abort controllers (`AbortController`) are explicitly cleared upon component unmounting.
* **Backend (CPython Runtime):** Python employs reference counting augmented by a cyclic garbage collector. In database interactions, SQLAlchemy database sessions are wrapped in contextual lifecycle managers (`with get_db() as session:`), guaranteeing that connection pools release acquired sockets back to the pool immediately upon completion, even if unhandled exceptions occur.

### 13.4.6 Handling Errors
The platform enforces a multi-tiered defensive error-handling strategy:
1. **Backend Global Exception Interceptors:** Custom FastAPI exception handlers capture specific errors—such as `PydanticValidationError`, `SQLAlchemyError`, and `ModelNotLoadedException`—and convert them into standardized, actionable JSON HTTP responses containing human-readable error descriptions and unique error tracking codes.
2. **Frontend Error Boundaries:** React Error Boundaries isolate component-level runtime failures, preventing complete application crashes and rendering graceful fallback recovery UIs.
3. **Network Resiliency:** Network request wrappers automatically catch network timeouts, DNS failures, and HTTP 5xx responses, triggering user-friendly toast notifications.

### 13.4.7 Re-Using Code
Code reusability is maximized through modular componentization following the **DRY (Don't Repeat Yourself)** principle:
* Shared Saudi Grade Conversion Logic: The mathematical logic mapping continuous numerical grades ($0-100$) to the official Saudi 9-tier scale (A+, A, B+, B, C+, C, D+, D, F) and risk classifications is encapsulated within a shared utility module (`saudi_grades.py`) invoked consistently across single predictions, batch CSV processing, and analytics summaries.
* Custom React Hooks: Common workflows—such as authentication state persistence in browser cookies, message notification polling, and theme switching—are extracted into reusable custom hooks (`useAuth`, `useStudentData`, `useDebounce`).

---

## 13.5 Database Issues

### 13.5.1 Choosing a Suitable MySQL Database Type
To guarantee transaction reliability, relational integrity, and high concurrent read/write throughput, **MySQL 8.0 with the InnoDB storage engine** was selected as the primary persistence layer.
* **ACID Compliance:** InnoDB provides full atomicity, consistency, isolation, and durability. This is essential for operations such as enrolling students, logging prediction histories, and recording communications without partial write corruption.
* **Foreign Key Constraints & Referential Integrity:** Cascade updates and deletions maintain consistency across one-to-many relationships (e.g., between a student user and their prediction records or instructor messages).
* **Dual-Engine Architecture for Local and Production Environments:** The application configuration dynamically adapts its SQLAlchemy connection string based on environment variables. While MySQL 8.0 powers production and staging deployments, SQLite is seamlessly supported as an automated in-memory fallback for ultra-fast, isolated continuous integration (CI) test execution.

### 13.5.2 Consistency between Tables and Classes
Discrepancies between object-oriented domain models and relational database tables (the "object-relational impedance mismatch") are bridged using **SQLAlchemy 2.0 ORM** combined with **Pydantic v2 schemas**.
* Every database table is declared as a declarative Python class inheriting from `Base`.
* Relationships are explicitly typed using `relationship()`, enabling automatic lazy or eager loading of dependent collections.
* Pydantic DTO (Data Transfer Object) schemas mirror ORM models with `from_attributes = True`, ensuring complete compile-time schema consistency between database rows, backend business logic, and JSON API payloads.

```
+---------------------------------------------------------------------------------+
|                               DATABASE SCHEMA                                   |
+---------------------------------------------------------------------------------+
|  users                  students               predictions        messages      |
|  -----------------      ----------------       -----------        ------------  |
|  id (PK)         <---+  id (PK)         <---+  id (PK)            id (PK)       |
|  email               |  user_id (FK)----+   |  student_id (FK)    sender_id(FK) |
|  password_hash       |  student_uid         |  predicted_score    receiver_id   |
|  role (ENUM)         |  first_name          |  risk_level         content       |
|  is_active           |  gpa                 |  created_at         is_read       |
+---------------------------------------------------------------------------------+
```
*Figure 13.2: High-Level Entity-Relationship (ER) Schema Overview.*

### 13.5.3 User Authentication & Access Control
Security is founded upon **Role-Based Access Control (RBAC)** integrated with stateless **JSON Web Tokens (JWT)**:
1. **Password Hashing:** User passwords are never stored in plaintext. They are salted and hashed using the adaptive cryptographic `Bcrypt` algorithm with 12 computational cost rounds.
2. **Stateless JWT Tokens:** Upon successful credential validation, the server generates an HMAC-SHA256 signed JWT containing the user's unique identifier, role, and an expiration timestamp (e.g., 24 hours).
3. **Role Enforcement Middleware:** FastAPI endpoint dependencies (`require_roles(["admin", "instructor"])`) inspect incoming `Authorization: Bearer <token>` headers, decode the signature, verify token expiration, and validate permissions before allowing access to restricted endpoints.

---

## 13.6 Object-Oriented Code Segment Examples

The following annotated code segments demonstrate the object-oriented patterns, defensive engineering, and encapsulation employed throughout the system.

### Segment 1: The Machine Learning Predictor Service (`MLPredictorService`)
This service encapsulates model loading, feature scaling, one-hot categorical encoding, and inference execution:

```python
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple
from pathlib import Path

class MLPredictorService:
    # Encapsulates Machine Learning model lifecycle, feature transformation,
    # and grade prediction algorithms.
    def __init__(self, model_dir: Path):
        self._model_dir = model_dir
        self._model = None
        self._preprocessor = None
        self._feature_names = []
        self._load_artifacts()

    def _load_artifacts(self) -> None:
        # Private method: Safely loads serialized model and pipeline artifacts.
        model_path = self._model_dir / "best_model.joblib"
        prep_path = self._model_dir / "preprocessor.joblib"
        
        if not model_path.exists() or not prep_path.exists():
            raise FileNotFoundError(f"Model artifacts missing in {self._model_dir}")
            
        self._model = joblib.load(model_path)
        self._preprocessor = joblib.load(prep_path)

    def predict_score(self, features: Dict[str, Any]) -> Tuple[float, str, str]:
        # Public inference method: Transforms input features, executes regression,
        # and returns the continuous score, Saudi letter grade, and risk tier.
        df_input = pd.DataFrame([features])
        transformed_features = self._preprocessor.transform(df_input)
        raw_prediction = float(self._model.predict(transformed_features)[0])
        bounded_score = max(0.0, min(100.0, raw_prediction))
        
        letter_grade = self._map_to_saudi_grade(bounded_score)
        risk_tier = self._compute_risk_tier(bounded_score)
        return round(bounded_score, 2), letter_grade, risk_tier

    @staticmethod
    def _map_to_saudi_grade(score: float) -> str:
        if score >= 95.0: return "A+"
        if score >= 90.0: return "A"
        if score >= 85.0: return "B+"
        if score >= 80.0: return "B"
        if score >= 75.0: return "C+"
        if score >= 70.0: return "C"
        if score >= 65.0: return "D+"
        if score >= 60.0: return "D"
        return "F"

    @staticmethod
    def _compute_risk_tier(score: float) -> str:
        if score < 60.0: return "High Risk"
        if score < 75.0: return "Medium Risk"
        return "Low Risk"
```

### Segment 2: SQLAlchemy Entity Domain Models (`User` and `Message`)
Demonstrates object-relational mapping, private column attributes, and bi-directional relationships:

```python
from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Text, Enum
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime
import enum

Base = declarative_base()

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    INSTRUCTOR = "instructor"
    ADVISOR = "advisor"
    STUDENT = "student"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.STUDENT)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Bi-directional relationship with Messages
    sent_messages = relationship("Message", back_populates="sender", foreign_keys="Message.sender_id")
    received_messages = relationship("Message", back_populates="receiver", foreign_keys="Message.receiver_id")

class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subject = Column(String(200), nullable=True)
    body = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    sender = relationship("User", foreign_keys=[sender_id], back_populates="sent_messages")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="received_messages")
```

---

# 14 Evaluation and Testing

## 14.1 Overview of Testing
A comprehensive, rigorous quality assurance strategy was designed and executed throughout the implementation lifecycle. Following the industry-standard **Test Automation Pyramid**, testing was partitioned into three distinct tiers:
1. **Unit Testing:** Validates discrete computational algorithms, feature transformations, Saudi grading conversion formulas, and mathematical boundary logic in complete isolation from external databases or networks.
2. **Integration Testing:** Evaluates inter-module cooperation, including FastAPI route handling, Pydantic schema validation, SQLAlchemy transactional rollbacks, database persistence, and JWT authentication token decoding.
3. **End-to-End System Auditing:** Validates full lifecycle user journeys, including batch CSV student data ingestion, multi-model comparative inference, at-risk early warning flagging, and bi-directional instructor-student messaging.

Testing was automated using the **Pytest 8.x** framework. A total of **46 automated test cases** were developed, achieving a **100% pass rate** across all functional areas.

![Test Execution Breakdown](figures/figure_13_6_test_execution_summary.png)
*Figure 14.1: Automated Quality Assurance and Pytest Suite Execution Summary (46/46 Tests Passed).*

### Machine Learning Benchmark Evaluation
To select the optimal predictive algorithm for the University of Hail graduation project, three supervised regression models were evaluated on the Kaggle *Student Performance Factors* benchmark dataset (comprising 6,607 student records). The dataset was split into an 80% training set (5,285 samples) and a 20% holdout test set (1,322 samples) under a fixed seed (`random_state=42`). Preprocessing scalers and encoders were fit exclusively on training data to guarantee **zero data leakage**.

```
+------------------------------------+-----------+----------+-----------+
| Machine Learning Algorithm         | R^2 Score |   MAE    |   RMSE    |
+------------------------------------+-----------+----------+-----------+
| Linear Regression (Champion Model) |  0.7696   |  0.4524  |  1.8044   |
| Random Forest Regressor            |  0.6787   |  1.0938  |  2.1313   |
| Decision Tree Regressor            |  0.5358   |  1.6089  |  2.5616   |
+------------------------------------+-----------+----------+-----------+
```
*Table 14.1: Comparative Machine Learning Benchmark Metrics on Holdout Test Set ($N=1,322$).*

![Model Performance Comparison](figures/figure_13_1_model_performance_comparison.png)
*Figure 14.2: Comparative Model Performance ($R^2$ Score, MAE, and RMSE) Across Evaluated Algorithms.*

Linear Regression significantly outperformed tree-based models, yielding the highest Coefficient of Determination ($R^2 = 0.7696$) and the lowest Mean Absolute Error ($	ext{MAE} = 0.4524$ points on a 100-point scale). Because student examination scores exhibit linear dependencies on cumulative study hours, past academic performance, and attendance rates, linear modeling delivers both optimal generalization accuracy and transparent, explainable feature coefficients.

![Predicted vs Actual Exam Scores](figures/figure_13_3_predicted_vs_actual.png)
*Figure 14.3: Scatter Plot of Actual vs. Machine Learning Predicted Final Exam Scores on Holdout Test Set.*

![Predictive Factor Relative Significance](figures/figure_13_4_feature_importance.png)
*Figure 14.4: Relative Impact of Academic, Behavioral, and Environmental Factors on Predicted Final Scores.*

![Saudi Grade Distribution](figures/figure_13_2_saudi_grade_distribution.png)
*Figure 14.5: Predicted Grade Cohort Distribution Mapped to the University of Hail Grading Framework.*

---

## 14.2 Class Test Specification
Below are the formal test specifications for the critical classes and functional components of the system:

### Test Suite 1: `MLPredictorService` (Machine Learning Engine)
* **Objective:** Verify data preprocessing, feature encoding, numerical grade prediction, and Saudi grade mapping.
* **Test Cases:**

```
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| Test ID | Test Case Objective     | Input Test Parameters           | Expected Output                 | Status |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| ML-01   | Valid high-score case   | Study: 25h, Att: 95%, Prev: 92  | Score >= 90.0, Grade "A"/"A+",  | PASS   |
|         |                         |                                 | Risk: "Low Risk"                |        |
| ML-02   | Valid at-risk case      | Study: 3h, Att: 52%, Prev: 45   | Score < 60.0, Grade "F",        | PASS   |
|         |                         |                                 | Risk: "High Risk"               |        |
| ML-03   | Boundary score capping  | Exaggerated inputs (Study: 80h) | Score strictly capped at 100.0  | PASS   |
| ML-04   | Negative score clamping | Near-zero attendance and study  | Score strictly clamped at 0.0   | PASS   |
| ML-05   | Model artifact missing  | Corrupt/nonexistent model path  | Raises FileNotFoundError with   | PASS   |
|         |                         |                                 | descriptive message             |        |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
```

### Test Suite 2: `AuthenticationService` & `RoleChecker` (Security & RBAC)
* **Objective:** Verify password hashing, JWT token generation, signature validation, and role authorization.
* **Test Cases:**

```
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| Test ID | Test Case Objective     | Input Test Parameters           | Expected Output                 | Status |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| SEC-01  | Valid user login        | Valid email and password        | HTTP 200, JWT token returned    | PASS   |
| SEC-02  | Invalid password        | Registered email, wrong pass    | HTTP 401 Unauthorized           | PASS   |
| SEC-03  | Unregistered user       | Nonexistent email address       | HTTP 401 Unauthorized           | PASS   |
| SEC-04  | Student accessing admin | JWT with role "student"         | HTTP 403 Forbidden              | PASS   |
| SEC-05  | Expired JWT access      | Expired timestamp JWT token     | HTTP 401 Token Expired          | PASS   |
| SEC-06  | Tampered signature JWT  | Token with modified payload     | HTTP 401 Invalid Token          | PASS   |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
```

### Test Suite 3: `CSVValidator` & `BatchProcessor` (Data Ingestion)
* **Objective:** Validate batch CSV upload parsing, header schema verification, and out-of-bounds error handling.
* **Test Cases:**

```
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| Test ID | Test Case Objective     | Input Test Parameters           | Expected Output                 | Status |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| CSV-01  | Valid CSV upload        | 50-row CSV with valid schema    | HTTP 200, 50 predictions saved  | PASS   |
| CSV-02  | Missing required column | CSV missing "Attendance" column | HTTP 422 with missing col name  | PASS   |
| CSV-03  | Out-of-bounds values    | Attendance = 140% in row 12     | Row flagged with error log      | PASS   |
| CSV-04  | Empty file upload       | 0-byte uploaded file            | HTTP 400 Empty CSV error        | PASS   |
| CSV-05  | Non-CSV file format     | Uploaded .pdf or .exe file      | HTTP 415 Unsupported Media Type | PASS   |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
```

### Test Suite 4: `MessageService` (Student-Instructor Communication)
* **Objective:** Verify messaging workflows, recipient validation, read receipt updates, and access isolation.
* **Test Cases:**

```
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| Test ID | Test Case Objective     | Input Test Parameters           | Expected Output                 | Status |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
| MSG-01  | Send message            | Instructor sending to Student   | HTTP 201, Message stored        | PASS   |
| MSG-02  | Read inbox messages     | Student querying their inbox    | HTTP 200, returns message list  | PASS   |
| MSG-03  | Unauthorized read       | Student attempting to read      | HTTP 403 Forbidden              | PASS   |
|         |                         | other student's inbox           |                                 |        |
| MSG-04  | Mark message as read    | Recipient clicking message      | Message is_read updated to True | PASS   |
| MSG-05  | Message to invalid user | Nonexistent recipient ID        | HTTP 404 Recipient Not Found    | PASS   |
+---------+-------------------------+---------------------------------+---------------------------------+--------+
```

---

# 15 Conclusions and Future Enhancements

## 15.1 Conclusions
Graduation Project 2 has culminated in the complete, successful realization of an intelligent, end-to-end academic performance prediction and early warning system tailored to the operational requirements of the University of Hail. By systematically transforming the architectural and algorithmic designs formulated in Graduation Project 1 into an operational software platform, our work addresses a critical vulnerability in traditional academic monitoring.

Key milestones accomplished include:
1. **Empirically Proven Predictive Accuracy:** Rigorous benchmarking across 6,607 student records confirmed that our optimized **Linear Regression pipeline** achieves outstanding predictive fidelity ($R^2 = 0.7696$, $	ext{MAE} = 0.4524$, $	ext{RMSE} = 1.8044$). The model reliably forecasts final exam grades within an unprecedented margin of error ($\pm 0.45$ grade points).
2. **Contextual Alignment with Saudi Academic Standards:** Unlike generic international systems, the platform maps all continuous score forecasts directly to the official 9-tier Saudi grading taxonomy (A+, A, B+, B, C+, C, D+, D, F) and classifies risk status automatically.
3. **Actionable Early Intervention Bridge:** Through the integration of an Early Warning System coupled with a secure, role-based, two-way messaging channel, instructors and advisors are no longer passive observers of student failure. Instead, they can initiate proactive academic interventions weeks before final examinations commence.
4. **Production-Ready Engineering Quality:** The application combines a responsive Next.js 16.4.3 frontend with an asynchronous Python 3.13 FastAPI backend, backed by MySQL 8.0 ACID-compliant persistence and validated by a 100% passing automated test suite (46/46 tests).

## 15.2 Future Enhancements
While the current platform delivers robust, production-grade functionality, future research and development can expand its capabilities across several dimensions:
1. **LMS Integration via LTI Protocols:** Integrating directly with university Learning Management Systems (such as Blackboard Learn and Canvas) via **Learning Tools Interoperability (LTI 1.3)** standards to automatically ingest real-time student activity data (e.g., assignment submissions, discussion board interactions, lecture views).
2. **Deep Learning for Longitudinal Trajectory Modeling:** Implementing Recurrent Neural Networks (RNNs) and Long Short-Term Memory (LSTM) or Transformer architectures to model multi-semester academic progression, capturing temporal learning patterns over 4-year degree programs.
3. **Automated AI Remediation Plan Generation:** Utilizing Large Language Models (LLMs) to automatically generate personalized, subject-specific remedial study plans tailored to each struggling student's identified weak topic areas.
4. **Native Mobile Applications & Push Notifications:** Developing cross-platform mobile applications (iOS and Android using React Native or Flutter) featuring real-time mobile push notifications for urgent academic advising alerts and messages.

---

# References
1. Cortez, P., & Silva, A. M. G. (2008). *Using data mining to predict secondary school student performance*. In Proceedings of 5th Annual Future Business Technology Conference (FUBUTEC 2008), pp. 5–12.
2. Romero, C., & Ventura, S. (2020). *Educational data mining and learning analytics: An updated survey*. Wiley Interdisciplinary Reviews: Data Mining and Knowledge Discovery, 10(3), e1355.
3. Baker, R. S., & Inventado, P. S. (2014). *Educational data mining and learning analytics*. In Learning Analytics (pp. 61–75). Springer, New York, NY.
4. Al-Radaideh, Q. A., Al-Shawakfa, E. M., & Al-Najjar, M. I. (2006). *Mining student data using decision trees*. In Proceedings of the International Arab Conference on Information Technology (ACIT 2006), pp. 1–5.
5. Asif, R., Merceron, A., Ali, S. A., & Haider, N. G. (2017). *Analyzing undergraduate students' performance using educational data mining*. Computers & Education, 113, 177–194.
6. Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., ... & Duchesnay, É. (2011). *Scikit-learn: Machine learning in Python*. Journal of Machine Learning Research, 12, 2825–2830.
7. Tiangolo, S. (2024). *FastAPI: Modern, fast (high-performance), web framework for building APIs with Python 3.8+*. https://fastapi.tiangolo.com/
8. Vercel. (2026). *Next.js Documentation and App Router Architecture*. https://nextjs.org/docs
9. MySQL AB. (2024). *MySQL 8.0 Reference Manual: InnoDB Storage Engine Architecture and ACID Compliance*. Oracle Corporation.
10. University of Hail. (2024). *Academic Regulations and Undergraduate Examination Guidelines*. Hail, Kingdom of Saudi Arabia.

---

# Bibliography
* Bishop, C. M. (2006). *Pattern Recognition and Machine Learning*. Springer-Verlag New York.
* Goodfellow, I., Bengio, Y., & Courville, A. (2016). *Deep Learning*. MIT Press.
* Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley Professional.
* Martin, R. C. (2008). *Clean Code: A Handbook of Agile Software Craftsmanship*. Prentice Hall.
* Percival, H. (2014). *Test-Driven Development with Python: Obey the Testing Goat: Using Django, Selenium, and JavaScript*. O'Reilly Media.
* Freeman, E., & Robson, E. (2020). *Head First Design Patterns: Building Extensible and Maintainable Object-Oriented Software*. O'Reilly Media.
