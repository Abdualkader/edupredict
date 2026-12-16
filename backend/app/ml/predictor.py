"""EduPredict ML Predictor Service"""

import os
import json
import joblib
import pandas as pd
from typing import Dict, Any, Optional

from app.core.config import settings
from app.core.logging import logger
from app.core.errors import ModelNotFoundError, EduPredictException
from app.ml.constants import (
    ALL_FEATURES,
    DEFAULT_RISK_THRESHOLD,
    DEFAULT_TARGET,
    MODEL_DISPLAY_NAMES,
    MODEL_NAMES,
)


class MLPredictorService:
    def __init__(self, artifacts_dir: Optional[str] = None):
        self.artifacts_dir = artifacts_dir or settings.MODEL_ARTIFACTS_DIR
        self.preprocessor = None
        self.models: Dict[str, Any] = {}
        self.metadata: Dict[str, Any] = {}
        self.is_loaded = False
        self.load_artifacts()

    def load_artifacts(self) -> bool:
        """
        Loads the preprocessor and all 3 trained models into memory.
        """
        logger.info(f"Loading ML artifacts from: {self.artifacts_dir}")
        preprocessor_path = os.path.join(self.artifacts_dir, "preprocessor.joblib")
        metadata_path = os.path.join(self.artifacts_dir, "model_metadata.json")

        if not os.path.exists(preprocessor_path):
            logger.warning(f"Preprocessor artifact not found at {preprocessor_path}. Models need training.")
            self.is_loaded = False
            return False

        try:
            self.preprocessor = joblib.load(preprocessor_path)
            
            # Load Models
            for m_key in MODEL_NAMES:
                m_path = os.path.join(self.artifacts_dir, f"{m_key}.joblib")
                if os.path.exists(m_path):
                    self.models[m_key] = joblib.load(m_path)
                    logger.debug(f"Loaded model: {m_key}")
                else:
                    logger.warning(f"Model file {m_path} missing!")

            # Load Metadata
            if os.path.exists(metadata_path):
                with open(metadata_path, "r", encoding="utf-8") as f:
                    self.metadata = json.load(f)

            self.is_loaded = True
            logger.info("All ML artifacts successfully loaded into memory.")
            return True
        except Exception as e:
            logger.error(f"Failed to load ML artifacts: {str(e)}", exc_info=True)
            self.is_loaded = False
            return False

    def reload_artifacts(self) -> bool:
        """Forces a clean reload of all artifacts."""
        self.preprocessor = None
        self.models.clear()
        self.metadata.clear()
        return self.load_artifacts()

    def _ensure_loaded(self):
        if not self.is_loaded or self.preprocessor is None or not self.models:
            loaded = self.load_artifacts()
            if not loaded:
                raise EduPredictException("ML artifacts are not available. Please run training first.")

    def _prepare_dataframe(self, student_dict: Dict[str, Any]) -> pd.DataFrame:
        """Validates features and constructs a single-row DataFrame."""
        clean_dict = {col: [student_dict.get(col)] for col in ALL_FEATURES}
        df = pd.DataFrame(clean_dict)
        return df

    def predict_single(
        self,
        student_dict: Dict[str, Any],
        model_name: str = "linear_regression",
        risk_threshold: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        Generates a prediction for a single student with a chosen model.
        """
        self._ensure_loaded()
        threshold = risk_threshold if risk_threshold is not None else settings.DEFAULT_RISK_THRESHOLD

        if model_name not in self.models:
            raise ModelNotFoundError(model_name)

        model = self.models[model_name]
        df = self._prepare_dataframe(student_dict)
        X_trans = self.preprocessor.transform(df)
        
        raw_pred = float(model.predict(X_trans)[0])
        predicted_score = round(raw_pred, 2)
        is_at_risk = predicted_score < threshold

        return {
            "model_name": model_name,
            "display_name": MODEL_DISPLAY_NAMES.get(model_name, model_name),
            "target": settings.TARGET_VARIABLE,
            "predicted_score": predicted_score,
            "risk_threshold": threshold,
            "is_at_risk": is_at_risk,
            "status": "At Risk" if is_at_risk else "Safe",
        }

    def compare_models(
        self,
        student_dict: Dict[str, Any],
        actual_score: Optional[float] = None,
        risk_threshold: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        Sends the same student record to all three models and produces a side-by-side comparison.
        """
        self._ensure_loaded()
        threshold = risk_threshold if risk_threshold is not None else settings.DEFAULT_RISK_THRESHOLD

        df = self._prepare_dataframe(student_dict)
        X_trans = self.preprocessor.transform(df)

        comparison_results = {}
        for m_key, m_obj in self.models.items():
            raw_pred = float(m_obj.predict(X_trans)[0])
            pred_score = round(raw_pred, 2)
            is_at_risk = pred_score < threshold
            abs_err = round(abs(actual_score - pred_score), 2) if actual_score is not None else None

            comparison_results[m_key] = {
                "display_name": MODEL_DISPLAY_NAMES.get(m_key, m_key),
                "predicted_score": pred_score,
                "is_at_risk": is_at_risk,
                "status": "At Risk" if is_at_risk else "Safe",
                "actual_score": actual_score,
                "absolute_error": abs_err,
            }

        best_model = self.metadata.get("best_model", "linear_regression")

        return {
            "target": settings.TARGET_VARIABLE,
            "risk_threshold": threshold,
            "actual_score": actual_score,
            "predictions": comparison_results,
            "best_model_by_evaluation": best_model,
        }

    def predict_batch(
        self,
        df: pd.DataFrame,
        model_name: str = "linear_regression",
        risk_threshold: Optional[float] = None,
        student_id_column: Optional[str] = None,
        actual_score_column: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Executes vectorized batch inference for multiple student records.
        Returns student-level prediction items and summary metrics.
        """
        self._ensure_loaded()
        threshold = risk_threshold if risk_threshold is not None else settings.DEFAULT_RISK_THRESHOLD

        if model_name not in self.models:
            raise ModelNotFoundError(model_name)

        model = self.models[model_name]
        
        # Prepare feature matrix
        X_df = df[ALL_FEATURES].copy()
        X_trans = self.preprocessor.transform(X_df)
        raw_predictions = model.predict(X_trans)

        # Extract native Python lists once to avoid slow per-cell df.iloc lookups
        def _series_to_native(series: pd.Series) -> list:
            vals = series.tolist()
            return [None if pd.isna(v) else v for v in vals]

        feature_cols_native = {feat: _series_to_native(X_df[feat]) for feat in ALL_FEATURES}

        student_ids_native = (
            _series_to_native(df[student_id_column])
            if student_id_column and student_id_column in df.columns
            else None
        )
        actual_scores_native = (
            _series_to_native(df[actual_score_column])
            if actual_score_column and actual_score_column in df.columns
            else None
        )

        items = []
        at_risk_count = 0
        total_score_sum = 0.0

        for i in range(len(df)):
            pred_score = round(float(raw_predictions[i]), 2)
            is_at_risk = pred_score < threshold
            if is_at_risk:
                at_risk_count += 1
            total_score_sum += pred_score

            # Student ID
            raw_id = student_ids_native[i] if student_ids_native is not None else None
            if raw_id is not None and str(raw_id).strip():
                if isinstance(raw_id, float) and raw_id.is_integer():
                    ext_id = str(int(raw_id))
                else:
                    ext_id = str(raw_id).strip()
            else:
                ext_id = f"STU-{i + 1:04d}"

            # Actual score and error
            actual_score = None
            abs_err = None
            if actual_scores_native is not None:
                val = actual_scores_native[i]
                if val is not None:
                    try:
                        actual_score = round(float(val), 2)
                        abs_err = round(abs(actual_score - pred_score), 2)
                    except (ValueError, TypeError):
                        pass

            # Input features dictionary with native Python serializable types
            row_features = {feat: feature_cols_native[feat][i] for feat in ALL_FEATURES}

            items.append({
                "external_student_id": ext_id,
                "input_features": row_features,
                "predicted_score": pred_score,
                "actual_score": actual_score,
                "absolute_error": abs_err,
                "is_at_risk": is_at_risk,
                "status": "At Risk" if is_at_risk else "Safe",
            })

        total_students = len(items)
        avg_score = round(total_score_sum / total_students, 2) if total_students > 0 else 0.0
        at_risk_pct = round((at_risk_count / total_students) * 100, 1) if total_students > 0 else 0.0

        return {
            "model_name": model_name,
            "display_name": MODEL_DISPLAY_NAMES.get(model_name, model_name),
            "target": settings.TARGET_VARIABLE,
            "risk_threshold": threshold,
            "total_students": total_students,
            "at_risk_count": at_risk_count,
            "safe_count": total_students - at_risk_count,
            "at_risk_percentage": at_risk_pct,
            "average_predicted_score": avg_score,
            "items": items,
        }

    def get_metadata(self) -> Dict[str, Any]:
        self._ensure_loaded()
        return self.metadata


# Singleton Instance
predictor_service = MLPredictorService()
