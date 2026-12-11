"""EduPredict Machine Learning Training and Evaluation Pipeline"""

import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, List

# Ensure backend root is on sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(CURRENT_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

# Ensure console output handles UTF-8 on Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    root_mean_squared_error,
    r2_score,
)

from app.ml.constants import (
    ALL_FEATURES,
    DEFAULT_RANDOM_STATE,
    DEFAULT_RISK_THRESHOLD,
    DEFAULT_TARGET,
    MODEL_DISPLAY_NAMES,
)
from app.ml.pipeline import build_preprocessor


def run_training(
    dataset_path: str = None,
    artifacts_dir: str = None,
    random_state: int = DEFAULT_RANDOM_STATE,
    test_size: float = 0.20,
    risk_threshold: float = DEFAULT_RISK_THRESHOLD,
) -> Dict[str, Any]:
    # Resolve Paths
    if dataset_path is None:
        dataset_path = os.path.join(BACKEND_DIR, "..", "data", "StudentPerformanceFactors.csv")
    if artifacts_dir is None:
        artifacts_dir = os.path.join(BACKEND_DIR, "artifacts")
    
    os.makedirs(artifacts_dir, exist_ok=True)
    
    print("=" * 80)
    print("       EduPredict — Student Grade Prediction Model Training")
    print("=" * 80)
    print(f"Loading dataset from: {dataset_path}")
    
    if not os.path.exists(dataset_path):
        raise FileNotFoundError(f"Dataset file not found at: {dataset_path}")
        
    df = pd.read_csv(dataset_path)
    print(f"Dataset loaded: {df.shape[0]} rows, {df.shape[1]} columns.")
    
    # Validation
    if DEFAULT_TARGET not in df.columns:
        raise ValueError(f"Target column '{DEFAULT_TARGET}' not found in dataset columns: {list(df.columns)}")
        
    missing_cols = [c for c in ALL_FEATURES if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Missing required feature columns: {missing_cols}")
        
    # Isolate Features and Target (Strictly prevent target leakage)
    X = df[ALL_FEATURES].copy()
    y = df[DEFAULT_TARGET].copy()
    
    assert DEFAULT_TARGET not in X.columns, "CRITICAL ERROR: Target leakage detected in features matrix!"
    
    # Train / Test Split
    print(f"\nPerforming 80/20 train/test split (random_state={random_state})...")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )
    print(f"Training set: {len(X_train)} samples")
    print(f"Testing set:  {len(X_test)} samples")
    
    # Build & Fit Preprocessing Pipeline (Fitted ONLY on training data)
    print("\nFitting preprocessing pipeline strictly on training data...")
    preprocessor = build_preprocessor()
    X_train_transformed = preprocessor.fit_transform(X_train)
    X_test_transformed = preprocessor.transform(X_test)
    print(f"Preprocessed feature vector dimension: {X_train_transformed.shape[1]}")
    
    # Models Definition
    models = {
        "linear_regression": LinearRegression(),
        "decision_tree": DecisionTreeRegressor(
            max_depth=6,
            min_samples_split=10,
            min_samples_leaf=5,
            random_state=random_state,
        ),
        "random_forest": RandomForestRegressor(
            n_estimators=100,
            max_depth=10,
            min_samples_split=10,
            min_samples_leaf=4,
            random_state=random_state,
            n_jobs=-1,
        ),
    }
    
    # Train and Evaluate Models
    print("\n" + "=" * 80)
    print("                     Models Evaluation & Benchmarking")
    print("=" * 80)
    
    evaluations: Dict[str, Dict[str, float]] = {}
    fitted_models: Dict[str, Any] = {}
    
    for model_key, model_obj in models.items():
        display_name = MODEL_DISPLAY_NAMES[model_key]
        print(f"\nTraining [{display_name}]...")
        model_obj.fit(X_train_transformed, y_train)
        fitted_models[model_key] = model_obj
        
        # Inference on Test Set
        y_pred = model_obj.predict(X_test_transformed)
        
        # Calculate Metrics
        mae = float(mean_absolute_error(y_test, y_pred))
        mse = float(mean_squared_error(y_test, y_pred))
        rmse = float(root_mean_squared_error(y_test, y_pred))
        r2 = float(r2_score(y_test, y_pred))
        
        evaluations[model_key] = {
            "model_key": model_key,
            "display_name": display_name,
            "mae": round(mae, 4),
            "mse": round(mse, 4),
            "rmse": round(rmse, 4),
            "r2_score": round(r2, 4),
        }
        
    # Print Comparison Table
    print("\n" + "-" * 75)
    print(f"{'Model':<28} | {'MAE':<8} | {'MSE':<8} | {'RMSE':<8} | {'R² Score':<8}")
    print("-" * 75)
    for model_key, m in evaluations.items():
        print(f"{m['display_name']:<28} | {m['mae']:<8.4f} | {m['mse']:<8.4f} | {m['rmse']:<8.4f} | {m['r2_score']:<8.4f}")
    print("-" * 75)
    
    # Dynamically Determine Best Model (highest R² score)
    best_model_key = max(evaluations, key=lambda k: evaluations[k]["r2_score"])
    print(f"\n[BEST MODEL based on evaluation]: {evaluations[best_model_key]['display_name']} (R2: {evaluations[best_model_key]['r2_score']})")
    
    # Task 5: Supervisor Model Comparison Requirement on Held-Out Test Students
    print("\n" + "=" * 80)
    print("      Supervisor Requirement: Held-Out Test Students Model Comparison")
    print("=" * 80)
    
    sample_indices = [0, 5, 12, 25, 50, 100]
    held_out_comparison: List[Dict[str, Any]] = []
    
    sample_X_test = X_test.iloc[sample_indices].copy()
    sample_y_test = y_test.iloc[sample_indices].copy()
    sample_transformed = preprocessor.transform(sample_X_test)
    
    for i, idx in enumerate(sample_indices):
        actual = float(sample_y_test.iloc[i])
        student_input = sample_X_test.iloc[i].to_dict()
        
        preds = {}
        for m_key, m_obj in fitted_models.items():
            val = float(m_obj.predict(sample_transformed[i : i + 1])[0])
            err = abs(actual - val)
            preds[m_key] = {
                "predicted": round(val, 2),
                "absolute_error": round(err, 2),
                "is_at_risk": val < risk_threshold,
            }
            
        record = {
            "test_sample_index": idx,
            "actual_exam_score": actual,
            "hours_studied": student_input.get("Hours_Studied"),
            "attendance": student_input.get("Attendance"),
            "previous_scores": student_input.get("Previous_Scores"),
            "linear_regression": preds["linear_regression"],
            "decision_tree": preds["decision_tree"],
            "random_forest": preds["random_forest"],
        }
        held_out_comparison.append(record)
        
    print(f"{'Sample #':<10} | {'Actual':<8} | {'Linear Reg':<12} | {'Decision Tree':<14} | {'Random Forest':<14}")
    print("-" * 75)
    for r in held_out_comparison:
        lr_str = f"{r['linear_regression']['predicted']} (err: {r['linear_regression']['absolute_error']})"
        dt_str = f"{r['decision_tree']['predicted']} (err: {r['decision_tree']['absolute_error']})"
        rf_str = f"{r['random_forest']['predicted']} (err: {r['random_forest']['absolute_error']})"
        print(f"Student #{r['test_sample_index']:<8} | {r['actual_exam_score']:<8.1f} | {lr_str:<12} | {dt_str:<14} | {rf_str:<14}")
    print("-" * 75)
    
    # Task 6: Save Artifacts
    print("\nSaving artifacts using Joblib...")
    preprocessor_path = os.path.join(artifacts_dir, "preprocessor.joblib")
    joblib.dump(preprocessor, preprocessor_path)
    print(f"Saved: {preprocessor_path}")
    
    for m_key, m_obj in fitted_models.items():
        m_path = os.path.join(artifacts_dir, f"{m_key}.joblib")
        joblib.dump(m_obj, m_path)
        print(f"Saved: {m_path}")
        
    # Save Metadata and Evaluation Results
    metadata = {
        "dataset_name": "StudentPerformanceFactors.csv",
        "dataset_rows": len(df),
        "target_variable": DEFAULT_TARGET,
        "features": ALL_FEATURES,
        "risk_threshold": risk_threshold,
        "evaluations": evaluations,
        "best_model": best_model_key,
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "random_state": random_state,
    }
    
    metadata_path = os.path.join(artifacts_dir, "model_metadata.json")
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"Saved metadata: {metadata_path}")
    
    held_out_path = os.path.join(artifacts_dir, "held_out_comparison.json")
    with open(held_out_path, "w", encoding="utf-8") as f:
        json.dump(held_out_comparison, f, indent=2)
    print(f"Saved held-out comparison: {held_out_path}")
    
    print("\nTraining and artifact persistence complete successfully!")
    return {
        "metadata": metadata,
        "evaluations": evaluations,
        "held_out_comparison": held_out_comparison,
    }


if __name__ == "__main__":
    run_training()
