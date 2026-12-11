import pytest
from app.ml.predictor import predictor_service, MLPredictorService
from app.ml.constants import ALL_FEATURES, DEFAULT_TARGET, MODEL_NAMES

SAMPLE_STUDENT = {
    "Hours_Studied": 23,
    "Attendance": 84,
    "Parental_Involvement": "Low",
    "Access_to_Resources": "High",
    "Extracurricular_Activities": "No",
    "Sleep_Hours": 7,
    "Previous_Scores": 73,
    "Motivation_Level": "Low",
    "Internet_Access": "Yes",
    "Tutoring_Sessions": 0,
    "Family_Income": "Low",
    "Teacher_Quality": "Medium",
    "School_Type": "Public",
    "Peer_Influence": "Positive",
    "Physical_Activity": 3,
    "Learning_Disabilities": "No",
    "Parental_Education_Level": "High School",
    "Distance_from_Home": "Near",
    "Gender": "Male",
}


def test_target_never_in_features():
    """Verify DEFAULT_TARGET is never present in the input feature set (prevents leakage)."""
    assert DEFAULT_TARGET not in ALL_FEATURES
    assert "GPA" not in ALL_FEATURES
    assert len(ALL_FEATURES) == 19


def test_artifacts_loaded():
    """Verify all 3 models and preprocessor exist and load properly."""
    assert predictor_service.is_loaded is True
    assert predictor_service.preprocessor is not None
    for model_name in MODEL_NAMES:
        assert model_name in predictor_service.models


def test_inference_consistency_after_reload():
    """Verify that reloading artifacts yields identical prediction results for the same input."""
    # First prediction
    pred1 = predictor_service.predict_single(SAMPLE_STUDENT, model_name="linear_regression")
    
    # Fresh reload
    new_service = MLPredictorService()
    pred2 = new_service.predict_single(SAMPLE_STUDENT, model_name="linear_regression")
    
    assert pred1["predicted_score"] == pred2["predicted_score"]
    assert pred1["is_at_risk"] == pred2["is_at_risk"]
    assert pred1["status"] == pred2["status"]


def test_all_three_models_inference():
    """Verify that all 3 models generate valid numeric predictions."""
    for model_name in MODEL_NAMES:
        result = predictor_service.predict_single(SAMPLE_STUDENT, model_name=model_name)
        assert isinstance(result["predicted_score"], float)
        assert 0.0 <= result["predicted_score"] <= 120.0
        assert "is_at_risk" in result
        assert result["status"] in ["Safe", "At Risk"]


def test_single_student_multi_model_comparison():
    """Verify single student inputs are sent to all 3 models and compared side-by-side."""
    actual_score = 67.0
    comparison = predictor_service.compare_models(SAMPLE_STUDENT, actual_score=actual_score)
    
    assert "predictions" in comparison
    preds = comparison["predictions"]
    
    for m in MODEL_NAMES:
        assert m in preds
        assert isinstance(preds[m]["predicted_score"], float)
        assert isinstance(preds[m]["absolute_error"], float)
        assert abs(preds[m]["predicted_score"] - actual_score) == pytest.approx(preds[m]["absolute_error"], 0.01)
        assert preds[m]["status"] in ["Safe", "At Risk"]
