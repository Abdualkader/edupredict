from fastapi.testclient import TestClient
from app.main import app
from app.tests.test_ml import SAMPLE_STUDENT

client = TestClient(app)


def test_list_models_endpoint():
    response = client.get("/api/v1/models")
    assert response.status_code == 200
    data = response.json()
    assert "models" in data
    assert len(data["models"]) == 3
    assert data["target_variable"] == "Exam_Score"


def test_evaluation_endpoint():
    response = client.get("/api/v1/models/evaluation")
    assert response.status_code == 200
    data = response.json()
    assert "evaluations" in data
    assert "linear_regression" in data["evaluations"]
    assert "decision_tree" in data["evaluations"]
    assert "random_forest" in data["evaluations"]
    assert "best_model" in data


def test_predict_single_endpoint():
    payload = {
        "model_name": "linear_regression",
        "student": SAMPLE_STUDENT,
        "risk_threshold": 65.0,
    }
    response = client.post("/api/v1/predictions/single", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["model_name"] == "linear_regression"
    assert "predicted_score" in data
    assert "is_at_risk" in data


def test_compare_models_endpoint():
    payload = {
        "student": SAMPLE_STUDENT,
        "actual_score": 67.0,
        "risk_threshold": 65.0,
    }
    response = client.post("/api/v1/predictions/compare", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "predictions" in data
    assert len(data["predictions"]) == 3
    assert "linear_regression" in data["predictions"]
    assert "decision_tree" in data["predictions"]
    assert "random_forest" in data["predictions"]
    assert data["predictions"]["linear_regression"]["actual_score"] == 67.0
