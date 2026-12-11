# EduPredict — Week 1 Progress & Milestone Report
## Project Foundation, Dataset Analysis & Machine Learning Experiment

> **Project Name:** EduPredict — Student Grade Prediction & Early Warning System  
> **Milestone:** Week 1 — Technical Foundation & ML Baseline  
> **Status:** Completed Successfully (100%)  
> **Date:** October 25, 2026  
> **Target Graduation Project:** Student Academic Performance Prediction  

---

## 1. Executive Summary

During **Week 1**, the primary technical foundation for the **EduPredict** graduation project was established. The system was structured into a clean, decoupled architecture (`/frontend`, `/backend`, `/data`, `/docs`). Comprehensive exploratory data analysis was conducted on the official dataset (`StudentPerformanceFactors.csv`), followed by building a zero-data-leakage preprocessing pipeline.

Three supervised machine learning regression models were trained, evaluated, and persisted using Joblib:
1. **Linear Regression**
2. **Decision Tree Regressor**
3. **Random Forest Regressor**

All models were evaluated using **MAE, MSE, RMSE, and R² Score**. In strict compliance with supervisor instructions, the system determines the best model dynamically from actual empirical evaluation rather than hardcoded assumptions. Furthermore, side-by-side comparison across all three models was implemented and tested for individual student inputs.

A modern **FastAPI** backend skeleton was developed featuring configuration management, error handling, versioned routing, health endpoints, and automated tests (11/11 tests passing).

---

## 2. Deliverables Checklist & Status

| Task / Deliverable | Status | Details / Reference |
| :--- | :---: | :--- |
| **Repository Restructuring** | ✅ Completed | Created `/frontend`, `/backend`, `/docs`, `/data`. Set up root `README.md`, `.gitignore`, `.env.example`. |
| **FastAPI Backend Skeleton** | ✅ Completed | Configuration via `pydantic-settings`, structured logging, error handling, versioned router (`/api/v1`). |
| **Health Check Endpoint** | ✅ Completed | `GET /api/health` returns `{"status": "healthy"}`. |
| **Dataset Analysis & Schema Document** | ✅ Completed | 6,607 records analyzed, schema mapped in `docs/dataset-analysis.md`. |
| **ML Preprocessing Pipeline** | ✅ Completed | `ColumnTransformer` fitted strictly on 80% training data (`preprocessor.joblib`). |
| **Three ML Models Trained** | ✅ Completed | Linear Regression, Decision Tree, and Random Forest trained with identical split seed (`random_state=42`). |
| **Comprehensive Model Benchmarks** | ✅ Completed | Evaluated on MAE, MSE, RMSE, and R² Score; documented in `docs/ml-models.md`. |
| **Supervisor Multi-Model Comparison** | ✅ Completed | Side-by-side comparison of held-out test students and single-student comparison API. |
| **Artifacts Persistence via Joblib** | ✅ Completed | Saved preprocessor, models, evaluation metadata, and sample comparisons in `backend/artifacts/`. |
| **Automated Testing Suite** | ✅ Completed | 11 unit and integration tests passing via `pytest`. |

---

## 3. Repository Architecture & File Organization

The project was structured into clear domain boundaries:

```
my_student_app/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── endpoints/
│   │   │       │   ├── health.py         # /api/health and /api/v1/health
│   │   │       │   ├── models.py         # /api/v1/models and /evaluation
│   │   │       │   └── predictions.py    # /api/v1/predictions/single and /compare
│   │   │       └── api.py                # Router aggregator
│   │   ├── core/
│   │   │   ├── config.py                 # Pydantic BaseSettings & .env reader
│   │   │   ├── errors.py                 # Custom app exceptions & handlers
│   │   │   └── logging.py                # Structured console logging
│   │   ├── ml/
│   │   │   ├── constants.py              # Feature lists, target, display names
│   │   │   ├── pipeline.py               # ColumnTransformer builder
│   │   │   └── predictor.py              # MLPredictorService (singleton)
│   │   ├── schemas/
│   │   │   ├── student.py                # StudentInput Pydantic model
│   │   │   └── prediction.py             # Prediction request/response models
│   │   ├── tests/
│   │   │   ├── test_api.py               # API integration tests
│   │   │   ├── test_health.py            # Health endpoints test
│   │   │   └── test_ml.py                # ML pipeline & reload invariance tests
│   │   └── main.py                       # FastAPI application entry point
│   ├── artifacts/
│   │   ├── preprocessor.joblib           # Fitted ColumnTransformer
│   │   ├── linear_regression.joblib      # Fitted Linear Regression model
│   │   ├── decision_tree.joblib          # Fitted Decision Tree model
│   │   ├── random_forest.joblib          # Fitted Random Forest model
│   │   ├── model_metadata.json           # Benchmark metrics and best model
│   │   └── held_out_comparison.json      # Supervisor held-out sample tests
│   ├── training/
│   │   └── train.py                      # Reproducible training script
│   ├── pytest.ini                        # Pytest configuration
│   └── requirements.txt                  # Python dependencies
├── data/
│   ├── StudentPerformanceFactors.csv     # Primary dataset (6,607 rows)
│   └── reference/
│       └── Student_performance_data.csv  # Supplementary reference dataset
├── docs/
│   ├── dataset-analysis.md               # Detailed EDA and attribute dictionary
│   ├── ml-models.md                      # ML evaluation results and benchmarks
│   └── week-1-progress-report.md         # This report
├── frontend/                             # Next.js 16.4.3 App Router (Ready for UI)
├── .env.example                          # Environment variable template
├── .gitignore                            # Python and Node.js ignore rules
├── package.json                          # Monorepo root command proxy
├── PROJECT_REFERENCE.md                  # Master project reference guide
└── README.md                             # Comprehensive project documentation
```

---

## 4. Dataset Analysis Findings

- **Source File:** `StudentPerformanceFactors.csv`
- **Total Student Records:** 6,607
- **Target Variable:** `Exam_Score` (Integer range 55 to 101, Mean: 67.24, Median: 67.0)
- **Features Analyzed:** 19 predictive features (6 numeric, 13 categorical)
- **Missing Values:** Handled automatically in pipeline:
  - `Teacher_Quality`: 78 missing (1.18%)
  - `Parental_Education_Level`: 90 missing (1.36%)
  - `Distance_from_Home`: 67 missing (1.01%)
- **Zero Target Leakage Verification:** Confirmed that `Exam_Score` is never included in the feature set $X$.

---

## 5. Machine Learning Models & Evaluation Benchmarks

All models were evaluated on the exact same holdout test split (20% holdout, $N=1,322$ samples, seed `42`):

| Algorithm | MAE | MSE | RMSE | R² Score | Evaluation Rank |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Linear Regression** | **0.4524** | **3.2560** | **1.8044** | **0.7696** | 🥇 **Best Model (Winner)** |
| **Random Forest Regressor** | 1.0938 | 4.5423 | 2.1313 | 0.6787 | 🥈 Second Place |
| **Decision Tree Regressor** | 1.6089 | 6.5616 | 2.5616 | 0.5358 | 🥉 Third Place |

### Key Findings:
1. **Dynamic Determination:** Linear Regression was determined as the optimal model based on achieving the highest $R^2$ ($76.96\%$) and lowest MAE ($0.4524$ points).
2. **Side-by-Side Prediction Verification (Held-out Test Students):**
   - **Student #0:** Actual: 65.0 | Linear: 64.53 (err: 0.47) | Decision Tree: 66.26 (err: 1.26) | Random Forest: 64.68 (err: 0.32)
   - **Student #5:** Actual: 66.0 | Linear: 66.61 (err: 0.61) | Decision Tree: 65.99 (err: 0.01) | Random Forest: 66.58 (err: 0.58)
   - **Student #25:** Actual: 74.0 | Linear: 74.14 (err: 0.14) | Decision Tree: 73.31 (err: 0.69) | Random Forest: 73.15 (err: 0.85)
   - **Student #50:** Actual: 62.0 | Linear: 62.57 (err: 0.57) | Decision Tree: 65.27 (err: 3.27) | Random Forest: 66.09 (err: 4.09)

---

## 6. API Endpoints Implemented in Week 1

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Root health check (`{"status": "healthy"}`) |
| `GET` | `/api/v1/health` | Versioned health check |
| `GET` | `/api/v1/models` | List all 3 models and designate the best model |
| `GET` | `/api/v1/models/evaluation` | Returns MAE, MSE, RMSE, R² scores for all models |
| `POST` | `/api/v1/predictions/single` | Predicts score & risk status using selected model |
| `POST` | `/api/v1/predictions/compare` | Evaluates single student across all 3 models simultaneously |

---

## 7. Testing & Quality Assurance Verification

Automated test execution using `pytest`:

```
backend/app/tests/test_api.py::test_list_models_endpoint PASSED          [  9%]
backend/app/tests/test_api.py::test_evaluation_endpoint PASSED           [ 18%]
backend/app/tests/test_api.py::test_predict_single_endpoint PASSED       [ 27%]
backend/app/tests/test_api.py::test_compare_models_endpoint PASSED       [ 36%]
backend/app/tests/test_health.py::test_root_health_check PASSED          [ 45%]
backend/app/tests/test_health.py::test_v1_health_check PASSED            [ 54%]
backend/app/tests/test_ml.py::test_target_never_in_features PASSED       [ 63%]
backend/app/tests/test_ml.py::test_artifacts_loaded PASSED               [ 72%]
backend/app/tests/test_ml.py::test_inference_consistency_after_reload PASSED [ 81%]
backend/app/tests/test_ml.py::test_all_three_models_inference PASSED     [ 90%]
backend/app/tests/test_ml.py::test_single_student_multi_model_comparison PASSED [100%]

======================== 11 passed in 5.81s ========================
```

---

## 8. Summary of Commands to Run Week 1 System

```powershell
# 1. Train models and generate artifacts (if needed):
cd backend
python training/train.py

# 2. Run test suite:
pytest -v

# 3. Start the Backend API server:
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# 4. Access Interactive API Documentation:
# Open browser at: http://127.0.0.1:8000/api/v1/docs
```

---

## 9. Conclusion & Readiness for Week 2

All criteria for Week 1 have been met without exception:
- ✅ The backend skeleton is fully functional.
- ✅ The dataset is thoroughly analyzed and documented.
- ✅ Preprocessing pipeline is fitted without data leakage.
- ✅ All three models are trained, evaluated, and saved via Joblib.
- ✅ All three models can be reloaded and used for live inference.
- ✅ Full test suite passed with 100% success rate.

The project is in an ideal, robust state to proceed to **Week 2** (Database Architecture & Authentication).
