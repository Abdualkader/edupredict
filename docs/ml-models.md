# EduPredict — Machine Learning Models & Evaluation

## 1. Overview
EduPredict trains, benchmarks, and serves three distinct supervised machine learning regression algorithms to forecast student academic performance (`Exam_Score`):

1. **Linear Regression (Baseline Parametric Regressor):**  
   Ordinary least squares regressor providing interpretable coefficients and fast execution.
2. **Decision Tree Regressor (Non-Parametric Regressor):**  
   Captures non-linear thresholds and interaction effects (constrained with `max_depth=6`, `min_samples_split=10`, `min_samples_leaf=5` to prevent overfitting).
3. **Random Forest Regressor (Ensemble Bagging Regressor):**  
   Ensemble of 100 decision trees (`n_estimators=100`, `max_depth=10`, `min_samples_split=10`, `min_samples_leaf=4`) reducing prediction variance.

---

## 2. Evaluation Metrics Definition
To ensure rigorous and unbiased evaluation, all three models were evaluated on the identical holdout test split (20% holdout, $N=1,322$ samples, `random_state=42`):

- **Mean Absolute Error (MAE):**
  $$\text{MAE} = \frac{1}{n} \sum_{i=1}^n |y_i - \hat{y}_i|$$
- **Mean Squared Error (MSE):**
  $$\text{MSE} = \frac{1}{n} \sum_{i=1}^n (y_i - \hat{y}_i)^2$$
- **Root Mean Squared Error (RMSE):**
  $$\text{RMSE} = \sqrt{\frac{1}{n} \sum_{i=1}^n (y_i - \hat{y}_i)^2}$$
- **Coefficient of Determination ($R^2$ Score):**
  $$R^2 = 1 - \frac{\sum_{i=1}^n (y_i - \hat{y}_i)^2}{\sum_{i=1}^n (y_i - \bar{y})^2}$$

---

## 3. Benchmark Results & Model Comparison

| Algorithm | Mean Absolute Error (MAE) | Mean Squared Error (MSE) | Root Mean Squared Error (RMSE) | $R^2$ Score | Rank |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Linear Regression** | **0.4524** | **3.2560** | **1.8044** | **0.7696** | 🥇 **Best Model** |
| **Random Forest Regressor** | 1.0938 | 4.5423 | 2.1313 | 0.6787 | 🥈 2nd |
| **Decision Tree Regressor** | 1.6089 | 6.5616 | 2.5616 | 0.5358 | 🥉 3rd |

> **Evaluation Insight:**  
> The relationship between the engineered factors and `Exam_Score` is strongly linear and additive. Linear Regression achieved the highest explained variance ($R^2 \approx 76.96\%$) with an exceptionally low average deviation ($\text{MAE} \approx 0.45$ score points). The system automatically detects and registers Linear Regression as the active best model in `model_metadata.json`.

---

## 4. Supervisor Requirement: Held-Out Test Students Comparison

Evaluation on selected held-out test students demonstrates side-by-side performance:

| Student Index | Actual Score | Linear Regression (Abs Err) | Decision Tree (Abs Err) | Random Forest (Abs Err) | Best Model Match |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **#0** | 65.0 | **64.53** (err: 0.47) | 66.26 (err: 1.26) | 64.68 (err: 0.32) | Random Forest |
| **#5** | 66.0 | 66.61 (err: 0.61) | **65.99** (err: 0.01) | 66.58 (err: 0.58) | Decision Tree |
| **#12** | 66.0 | **66.38** (err: 0.38) | 66.70 (err: 0.70) | **66.38** (err: 0.38) | Linear / Random Forest |
| **#25** | 74.0 | **74.14** (err: 0.14) | 73.31 (err: 0.69) | 73.15 (err: 0.85) | Linear Regression |
| **#50** | 62.0 | **62.57** (err: 0.57) | 65.27 (err: 3.27) | 66.09 (err: 4.09) | Linear Regression |
| **#100** | 75.0 | **75.26** (err: 0.26) | 73.76 (err: 1.24) | 76.90 (err: 1.90) | Linear Regression |

---

## 5. Artifacts and Re-loadability
The following artifacts are persisted in `backend/artifacts/` using `joblib`:
- `preprocessor.joblib`: Fitted Scikit-Learn `ColumnTransformer` (Median Imputer + StandardScaler for numerics; Most Frequent Imputer + OneHotEncoder for categoricals).
- `linear_regression.joblib`: Serialized model weights.
- `decision_tree.joblib`: Serialized model weights.
- `random_forest.joblib`: Serialized model weights.
- `model_metadata.json`: Complete benchmark metrics, target metadata, and active best model indicator.
- `held_out_comparison.json`: Supervisor comparison samples.
