# EduPredict — Dataset Analysis & Schema Documentation

## 1. Overview
This document details the exploratory data analysis and schema specification for `StudentPerformanceFactors.csv`, which serves as the primary dataset for the **EduPredict — Student Grade Prediction System**.

- **File Name:** `StudentPerformanceFactors.csv`
- **Total Records:** 6,607 student rows
- **Total Features:** 19 predictive attributes (6 numeric, 13 categorical)
- **Target Variable:** `Exam_Score`
- **Duplicate Rows:** 0 (clean dataset with no duplicate records)

---

## 2. Complete Schema & Attribute Dictionary

| # | Attribute Name | Data Type | Kind | Value Domain / Example Values | Missing Count (%) |
|---|---|---|---|---|---|
| 1 | `Hours_Studied` | `int64` | Numeric | Range: [1 – 44], Mean: 19.98, Median: 20 | 0 (0.00%) |
| 2 | `Attendance` | `int64` | Numeric | Range: [60 – 100], Mean: 79.98, Median: 80 | 0 (0.00%) |
| 3 | `Parental_Involvement` | `str` | Categorical | `Low`, `Medium`, `High` | 0 (0.00%) |
| 4 | `Access_to_Resources` | `str` | Categorical | `Low`, `Medium`, `High` | 0 (0.00%) |
| 5 | `Extracurricular_Activities` | `str` | Categorical | `Yes`, `No` | 0 (0.00%) |
| 6 | `Sleep_Hours` | `int64` | Numeric | Range: [4 – 10], Mean: 7.03, Median: 7 | 0 (0.00%) |
| 7 | `Previous_Scores` | `int64` | Numeric | Range: [50 – 100], Mean: 75.07, Median: 75 | 0 (0.00%) |
| 8 | `Motivation_Level` | `str` | Categorical | `Low`, `Medium`, `High` | 0 (0.00%) |
| 9 | `Internet_Access` | `str` | Categorical | `Yes`, `No` | 0 (0.00%) |
| 10 | `Tutoring_Sessions` | `int64` | Numeric | Range: [0 – 8], Mean: 1.49, Median: 1 | 0 (0.00%) |
| 11 | `Family_Income` | `str` | Categorical | `Low`, `Medium`, `High` | 0 (0.00%) |
| 12 | `Teacher_Quality` | `str` | Categorical | `Low`, `Medium`, `High` | 78 (1.18%) |
| 13 | `School_Type` | `str` | Categorical | `Public`, `Private` | 0 (0.00%) |
| 14 | `Peer_Influence` | `str` | Categorical | `Positive`, `Neutral`, `Negative` | 0 (0.00%) |
| 15 | `Physical_Activity` | `int64` | Numeric | Range: [0 – 6], Mean: 2.97, Median: 3 | 0 (0.00%) |
| 16 | `Learning_Disabilities` | `str` | Categorical | `Yes`, `No` | 0 (0.00%) |
| 17 | `Parental_Education_Level` | `str` | Categorical | `High School`, `College`, `Postgraduate` | 90 (1.36%) |
| 18 | `Distance_from_Home` | `str` | Categorical | `Near`, `Moderate`, `Far` | 67 (1.01%) |
| 19 | `Gender` | `str` | Categorical | `Male`, `Female` | 0 (0.00%) |
| 20 | **`Exam_Score`** | `int64` | **Target** | Range: [55 – 101], Mean: 67.24, Median: 67 | 0 (0.00%) |

---

## 3. Statistical Analysis

### 3.1 Numerical Variables Summary
| Attribute | Count | Mean | Std Dev | Min | 25% | 50% | 75% | Max |
|---|---|---|---|---|---|---|---|---|
| `Hours_Studied` | 6607 | 19.98 | 5.99 | 1.0 | 16.0 | 20.0 | 24.0 | 44.0 |
| `Attendance` | 6607 | 79.98 | 11.55 | 60.0 | 70.0 | 80.0 | 90.0 | 100.0 |
| `Sleep_Hours` | 6607 | 7.03 | 1.47 | 4.0 | 6.0 | 7.0 | 8.0 | 10.0 |
| `Previous_Scores` | 6607 | 75.07 | 14.40 | 50.0 | 63.0 | 75.0 | 88.0 | 100.0 |
| `Tutoring_Sessions` | 6607 | 1.49 | 1.23 | 0.0 | 1.0 | 1.0 | 2.0 | 8.0 |
| `Physical_Activity` | 6607 | 2.97 | 1.03 | 0.0 | 2.0 | 3.0 | 4.0 | 6.0 |
| **`Exam_Score`** | 6607 | 67.24 | 3.89 | 55.0 | 65.0 | 67.0 | 69.0 | 101.0 |

### 3.2 Target Distribution (`Exam_Score`)
- **Distribution Shape:** Approximately normal distribution centered at mean $\approx 67.24$ with a standard deviation of $\approx 3.89$.
- **Interquartile Range:** $65.0$ to $69.0$ with median at $67.0$.
- **Default Risk Threshold Recommendation:** Scores $< 65.0$ represent the lower quartile (~25% of the student population at academic risk).

---

## 4. Preprocessing Strategy & Data Leakage Prevention

1. **Split First:** An 80/20 train/test split with deterministic seed `random_state=42` is executed before any imputation or scaling.
2. **Missing Value Imputation:**
   - Numerical attributes: `SimpleImputer(strategy='median')`
   - Categorical attributes: `SimpleImputer(strategy='most_frequent')`
3. **Encoding & Scaling:**
   - Categorical features: `OneHotEncoder(handle_unknown='ignore', sparse_output=False)`
   - Numerical features: `StandardScaler()`
4. **ColumnTransformer Pipeline:** All transformers are bundled into a single Scikit-Learn `ColumnTransformer` fitted strictly on $X_{train}$. The fitted preprocessor is saved alongside model weights via `joblib`.
