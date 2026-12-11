"""Automated Tests for System Settings and Model Retraining Endpoints"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.models.system_setting import SystemSetting
from app.models.model_evaluation import ModelEvaluation

client = TestClient(app)


@pytest.fixture(scope="module", autouse=True)
def setup_settings_test():
    """Ensure database tables and initial settings exist."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(SystemSetting).filter(SystemSetting.key == "risk_threshold").first():
            db.add(SystemSetting(key="risk_threshold", value="65.0", description="Default risk threshold"))
        if not db.query(SystemSetting).filter(SystemSetting.key == "default_model").first():
            db.add(SystemSetting(key="default_model", value="linear_regression", description="Default model"))
        db.commit()
    finally:
        db.close()


def test_get_system_settings():
    response = client.get("/api/v1/settings")
    assert response.status_code == 200
    data = response.json()
    assert "settings" in data
    assert "items" in data
    assert "risk_threshold" in data["settings"]
    assert "default_model" in data["settings"]


def test_update_system_settings():
    payload = {
        "risk_threshold": 68.0,
        "default_model": "linear_regression",
    }
    response = client.put("/api/v1/settings", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["settings"]["risk_threshold"] == "68.0"

    # Verify directly in DB
    db = SessionLocal()
    try:
        s = db.query(SystemSetting).filter(SystemSetting.key == "risk_threshold").first()
        assert s is not None
        assert s.value == "68.0"
    finally:
        db.close()


def test_trigger_model_retraining():
    response = client.post("/api/v1/models/train")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "best_model" in data
    assert data["best_model"] == "linear_regression"
    assert "evaluations" in data
    assert "linear_regression" in data["evaluations"]

    # Verify DB model_evaluations updated
    db = SessionLocal()
    try:
        evals = db.query(ModelEvaluation).all()
        assert len(evals) >= 3
        linear_ev = db.query(ModelEvaluation).filter(ModelEvaluation.model_name == "linear_regression").first()
        assert linear_ev is not None
        assert linear_ev.r2_score > 0.70
    finally:
        db.close()


def test_root_convenience_settings_and_ml_routes():
    res1 = client.get("/api/settings")
    assert res1.status_code == 200

    res2 = client.post("/api/ml/train")
    assert res2.status_code == 200
    assert res2.json()["success"] is True
