"""Automated Tests for At-Risk Students Registry and Academic Analytics Endpoints"""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.csv_validator import CSVValidator

client = TestClient(app)


@pytest.fixture(scope="module", autouse=True)
def setup_test_batch():
    """Ensure at least one batch session with at-risk students exists."""
    template_str = CSVValidator.generate_csv_template(include_sample_rows=True)
    files = {"file": ("students_test.csv", template_str.encode("utf-8"), "text/csv")}
    data = {
        "model_name": "linear_regression",
        "risk_threshold": 65.0,
    }
    client.post("/api/v1/predictions/upload", files=files, data=data)


def test_get_at_risk_students_endpoint():
    response = client.get("/api/v1/students/at-risk")
    assert response.status_code == 200
    data = response.json()
    assert "summary" in data
    assert "students" in data
    assert "total" in data
    assert "page" in data
    assert "total_pages" in data

    summary = data["summary"]
    assert "total_at_risk" in summary
    assert "critical_count" in summary
    assert "moderate_count" in summary
    assert "average_score" in summary
    assert "top_risk_factors" in summary


def test_at_risk_severity_filter():
    # Test critical filter
    res_crit = client.get("/api/v1/students/at-risk?severity=critical")
    assert res_crit.status_code == 200
    data_crit = res_crit.json()
    for s in data_crit["students"]:
        assert s["severity"] == "critical"

    # Test moderate filter
    res_mod = client.get("/api/v1/students/at-risk?severity=moderate")
    assert res_mod.status_code == 200
    data_mod = res_mod.json()
    for s in data_mod["students"]:
        assert s["severity"] == "moderate"


def test_at_risk_export_csv():
    response = client.get("/api/v1/students/at-risk/export")
    assert response.status_code == 200
    assert "text/csv" in response.headers.get("content-type", "")
    assert "EduPredict_At_Risk_Registry.csv" in response.headers.get("content-disposition", "")
    text = response.text
    assert "StudentID" in text
    assert "Predicted_Score" in text
    assert "Severity" in text
    assert "Primary_Risk_Factors" in text
    assert "Recommended_Interventions" in text


def test_get_analytics_overview_endpoint():
    response = client.get("/api/v1/analytics/overview")
    assert response.status_code == 200
    data = response.json()

    # Core KPI fields
    assert "total_students_evaluated" in data
    assert "total_sessions_recorded" in data
    assert "overall_at_risk_count" in data
    assert "overall_safe_count" in data
    assert "overall_at_risk_percentage" in data
    assert "average_predicted_score" in data

    # Distributions
    assert len(data["score_distribution"]) == 5
    for b in data["score_distribution"]:
        assert "bin_label" in b
        assert "count" in b
        assert "percentage" in b

    assert len(data["grade_distribution"]) == 8
    for g in data["grade_distribution"]:
        assert "letter" in g
        assert "count" in g
        assert "color" in g

    # Habit correlations
    assert len(data["study_time_impact"]) == 3
    assert len(data["attendance_impact"]) == 3
    assert len(data["resources_impact"]) == 3
    assert len(data["motivation_impact"]) == 3

    # Model Benchmarks
    assert len(data["model_benchmarks"]) == 3
    best_models = [m for m in data["model_benchmarks"] if m["is_best_model"]]
    assert len(best_models) == 1
    assert "linear" in best_models[0]["model_name"].lower()


def test_root_level_convenience_routes():
    res1 = client.get("/api/students/at-risk")
    assert res1.status_code == 200

    res2 = client.get("/api/analytics/overview")
    assert res2.status_code == 200

