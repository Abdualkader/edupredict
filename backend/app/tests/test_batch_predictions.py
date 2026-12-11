"""Automated Tests for CSV Validation, Batch Upload, Session Persistence, and CSV Export"""

import io
import pytest
import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.db.session import SessionLocal
from app.models.prediction_session import PredictionSession
from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.services.csv_validator import CSVValidator

client = TestClient(app)


@pytest.fixture(scope="module")
def sample_csv_bytes():
    """Generates a valid CSV with 5 student records for testing."""
    template_str = CSVValidator.generate_csv_template(include_sample_rows=True)
    return template_str.encode("utf-8")


def test_download_template():
    response = client.get("/api/v1/predictions/template")
    assert response.status_code == 200
    assert "text/csv" in response.headers.get("content-type", "")
    assert "EduPredict_Student_Template.csv" in response.headers.get("content-disposition", "")
    content = response.text
    assert "StudentID" in content
    assert "Hours_Studied" in content
    assert "Attendance" in content


def test_validate_csv_endpoint_valid(sample_csv_bytes):
    files = {"file": ("test_students.csv", sample_csv_bytes, "text/csv")}
    response = client.post("/api/v1/predictions/validate-csv", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["is_valid"] is True
    assert data["total_rows"] == 2
    assert len(data["errors"]) == 0
    assert data["has_student_id"] is True
    assert len(data["preview_rows"]) == 2


def test_validate_csv_endpoint_invalid_missing_columns():
    bad_csv = "StudentID,Hours_Studied,Attendance\nSTU1,20,80\n"
    files = {"file": ("bad.csv", bad_csv.encode("utf-8"), "text/csv")}
    response = client.post("/api/v1/predictions/validate-csv", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["is_valid"] is False
    assert len(data["errors"]) > 0
    assert any("Missing required feature columns" in e for e in data["errors"])


def test_batch_upload_prediction_and_persistence(sample_csv_bytes):
    files = {"file": ("test_cohort.csv", sample_csv_bytes, "text/csv")}
    data = {
        "model_name": "linear_regression",
        "risk_threshold": 65.0,
    }
    response = client.post("/api/v1/predictions/upload", files=files, data=data)
    assert response.status_code == 201
    resp_data = response.json()
    assert resp_data["success"] is True
    session_data = resp_data["session"]
    assert session_data["total_students"] == 2
    session_id = session_data["id"]

    # Verify DB directly
    db = SessionLocal()
    try:
        session = db.query(PredictionSession).filter(PredictionSession.id == session_id).first()
        assert session is not None
        assert session.total_students == 2
        assert session.model_name == "linear_regression"

        records = db.query(StudentRecord).filter(StudentRecord.prediction_session_id == session_id).all()
        assert len(records) == 2

        results = db.query(PredictionResult).join(StudentRecord).filter(StudentRecord.prediction_session_id == session_id).all()
        assert len(results) == 2
        for r in results:
            assert isinstance(r.predicted_score, float)
            assert r.model_name == "linear_regression"
            assert isinstance(r.is_at_risk, bool)
    finally:
        db.close()


def test_list_sessions():
    response = client.get("/api/v1/predictions/sessions")
    assert response.status_code == 200
    sessions = response.json()
    assert isinstance(sessions, list)
    assert len(sessions) >= 1
    s = sessions[0]
    assert "id" in s
    assert "file_name" in s
    assert "total_students" in s
    assert "at_risk_count" in s


def test_get_session_details():
    # First get list to find an ID
    sessions_res = client.get("/api/v1/predictions/sessions")
    session_id = sessions_res.json()[0]["id"]

    res = client.get(f"/api/v1/predictions/sessions/{session_id}")
    assert res.status_code == 200
    data = res.json()
    assert data["id"] == session_id
    assert "total_students" in data
    assert "at_risk_percentage" in data


def test_get_session_results_pagination_and_filter():
    sessions_res = client.get("/api/v1/predictions/sessions")
    session_id = sessions_res.json()[0]["id"]

    # Test pagination
    res = client.get(f"/api/v1/predictions/sessions/{session_id}/results?page=1&page_size=1")
    assert res.status_code == 200
    data = res.json()
    assert data["page"] == 1
    assert data["page_size"] == 1
    assert len(data["results"]) == 1
    assert data["total"] >= 1

    # Test risk_status filter (all)
    res_all = client.get(f"/api/v1/predictions/sessions/{session_id}/results?risk_status=all")
    assert res_all.status_code == 200
    assert len(res_all.json()["results"]) >= 1


def test_export_session_results_csv():
    sessions_res = client.get("/api/v1/predictions/sessions")
    session_id = sessions_res.json()[0]["id"]

    res = client.get(f"/api/v1/predictions/sessions/{session_id}/export")
    assert res.status_code == 200
    assert "text/csv" in res.headers.get("content-type", "")
    assert "attachment" in res.headers.get("content-disposition", "")
    content = res.text
    assert "StudentID" in content
    assert "Predicted_Exam_Score" in content
    assert "Risk_Status" in content


def test_delete_session(sample_csv_bytes):
    # Upload a sacrificial session to delete
    files = {"file": ("to_delete.csv", sample_csv_bytes, "text/csv")}
    up_res = client.post("/api/v1/predictions/upload", files=files, data={"model_name": "decision_tree"})
    assert up_res.status_code == 201
    del_id = up_res.json()["session"]["id"]

    del_res = client.delete(f"/api/v1/predictions/sessions/{del_id}")
    assert del_res.status_code == 200
    assert del_res.json()["success"] is True

    # Verify 404
    check_res = client.get(f"/api/v1/predictions/sessions/{del_id}")
    assert check_res.status_code == 404

