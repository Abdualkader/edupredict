"""Models Evaluation, Retraining, and Information Endpoints"""

from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_user_optional
from app.models.user import User, UserRole
from app.models.model_evaluation import ModelEvaluation
from app.ml.predictor import predictor_service
from app.ml.constants import MODEL_DISPLAY_NAMES
from training.train import run_training

router = APIRouter()


@router.get("", summary="List Available Machine Learning Models")
async def list_models() -> Dict[str, Any]:
    meta = predictor_service.get_metadata()
    return {
        "models": [
            {
                "key": k,
                "display_name": v,
                "is_best_model": k == meta.get("best_model"),
            }
            for k, v in MODEL_DISPLAY_NAMES.items()
        ],
        "best_model": meta.get("best_model"),
        "target_variable": meta.get("target_variable"),
    }


@router.get("/evaluation", summary="Get Models Evaluation Metrics")
async def get_models_evaluation() -> Dict[str, Any]:
    meta = predictor_service.get_metadata()
    return {
        "target_variable": meta.get("target_variable"),
        "dataset_rows": meta.get("dataset_rows"),
        "train_samples": meta.get("train_samples"),
        "test_samples": meta.get("test_samples"),
        "best_model": meta.get("best_model"),
        "evaluations": meta.get("evaluations", {}),
    }


@router.post("/train", summary="Trigger Supervised ML Retraining for All 3 Models")
def trigger_model_retraining(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
) -> Dict[str, Any]:
    """
    Retrains Linear Regression, Decision Tree, and Random Forest on the dataset.
    Updates artifacts (.joblib), synchronizes database benchmarks, and refreshes the in-memory predictor.
    """
    if current_user and current_user.role != UserRole.ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators are authorized to trigger model retraining.",
        )

    # Run the reproducible training pipeline
    train_result = run_training()

    # Force in-memory predictor reload
    predictor_service.reload_artifacts()

    # Synchronize ModelEvaluation rows in the database
    evaluations = train_result.get("evaluations", {})
    for m_key, metrics in evaluations.items():
        r2_val = metrics.get("r2_score", metrics.get("r2", 0.0))
        existing = db.query(ModelEvaluation).filter(ModelEvaluation.model_name == m_key).first()
        if existing:
            existing.mae = metrics["mae"]
            existing.mse = metrics["mse"]
            existing.rmse = metrics["rmse"]
            existing.r2_score = r2_val
        else:
            new_eval = ModelEvaluation(
                model_name=m_key,
                mae=metrics["mae"],
                mse=metrics["mse"],
                rmse=metrics["rmse"],
                r2_score=r2_val,
                artifact_version="1.0.0",
            )
            db.add(new_eval)

    db.commit()

    metadata = train_result.get("metadata", {})
    return {
        "success": True,
        "message": "All 3 machine learning models retrained and artifacts successfully reloaded.",
        "best_model": metadata.get("best_model"),
        "dataset_rows": metadata.get("dataset_rows"),
        "evaluations": evaluations,
    }
