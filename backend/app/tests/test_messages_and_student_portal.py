"""Tests for Student Authentication, Academic Standing, and Two-Way Messaging"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.models.message import Message

client = TestClient(app)


def get_token_for(email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, f"Login failed for {email}: {res.text}"
    return res.json()["access_token"]


def test_student_login_and_profile():
    token = get_token_for("student@edupredict.edu", "Student@EduPredict2026")
    assert token is not None

    res = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 200
    data = res.json()
    assert data["email"] == "student@edupredict.edu"
    assert data["role"] == "STUDENT"
    assert data["student_id"] == "STU1002"


def test_student_academic_standing_endpoint():
    token = get_token_for("student@edupredict.edu", "Student@EduPredict2026")
    res = client.get(
        "/api/v1/students/my-academic-standing",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert "predicted_score" in data
    assert "risk_factors" in data
    assert isinstance(data["risk_factors"], list)
    assert "recommended_interventions" in data
    assert "primary_instructor" in data
    assert data["primary_instructor"] is not None


def test_instructor_send_message_to_student():
    inst_token = get_token_for("instructor@edupredict.edu", "Instructor@EduPredict2026")

    db: Session = SessionLocal()
    student = db.query(User).filter(User.email == "student@edupredict.edu").first()
    db.close()
    assert student is not None

    payload = {
        "recipient_id": student.id,
        "subject": "متابعة الحضور وساعات الاستذكار",
        "content": "عزيزي فهد، نود التنسيق معك بخصوص جدول المراجعة للأسبوع القادم.",
    }

    res = client.post(
        "/api/v1/messages/",
        json=payload,
        headers={"Authorization": f"Bearer {inst_token}"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["content"] == payload["content"]
    assert data["recipient_id"] == student.id
    assert data["is_read"] is False
    assert data["sender_name"] is not None


def test_student_get_conversations_and_unread_count():
    stud_token = get_token_for("student@edupredict.edu", "Student@EduPredict2026")

    # Check unread count
    res_count = client.get(
        "/api/v1/messages/unread-count",
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res_count.status_code == 200
    assert res_count.json()["unread_count"] >= 1

    # Check conversations list
    res_conv = client.get(
        "/api/v1/messages/conversations",
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res_conv.status_code == 200
    convs = res_conv.json()
    assert len(convs) >= 1
    instructor_conv = next((c for c in convs if c["other_user_email"] == "instructor@edupredict.edu"), None)
    assert instructor_conv is not None
    assert instructor_conv["unread_count"] >= 1


def test_student_open_thread_and_mark_read():
    stud_token = get_token_for("student@edupredict.edu", "Student@EduPredict2026")

    db: Session = SessionLocal()
    instructor = db.query(User).filter(User.email == "instructor@edupredict.edu").first()
    db.close()
    assert instructor is not None

    # Opening thread automatically marks incoming messages as read
    res = client.get(
        f"/api/v1/messages/conversation/{instructor.id}",
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res.status_code == 200
    messages = res.json()
    assert len(messages) >= 1

    # Verify unread count is now 0 for this student from instructor
    res_count = client.get(
        "/api/v1/messages/unread-count",
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res_count.status_code == 200
    assert res_count.json()["unread_count"] == 0


def test_student_reply_to_instructor():
    stud_token = get_token_for("student@edupredict.edu", "Student@EduPredict2026")

    db: Session = SessionLocal()
    instructor = db.query(User).filter(User.email == "instructor@edupredict.edu").first()
    db.close()

    payload = {
        "recipient_id": instructor.id,
        "content": "شكراً دكتور خالد، سأحضر في موعد الساعات المكتبية بإذن الله.",
    }

    res = client.post(
        "/api/v1/messages/",
        json=payload,
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["content"] == payload["content"]


def test_prevent_messaging_self_and_invalid_recipient():
    stud_token = get_token_for("student@edupredict.edu", "Student@EduPredict2026")

    db: Session = SessionLocal()
    student = db.query(User).filter(User.email == "student@edupredict.edu").first()
    db.close()

    # Messaging self should fail
    res_self = client.post(
        "/api/v1/messages/",
        json={"recipient_id": student.id, "content": "ملاحظة لنفسي"},
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res_self.status_code == 400

    # Messaging non-existent user should return 404
    res_404 = client.post(
        "/api/v1/messages/",
        json={"recipient_id": 999999, "content": "مرحبا"},
        headers={"Authorization": f"Bearer {stud_token}"},
    )
    assert res_404.status_code == 404


def test_new_student_defaults_safe_and_admin_can_evaluate_status():
    """Verify newly created students default to safe (not critical) and staff can update their status."""
    import uuid
    from app.models.student_record import StudentRecord
    from app.models.prediction_result import PredictionResult

    admin_token = get_token_for("admin@edupredict.edu", "Admin@EduPredict2026")
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    suffix = uuid.uuid4().hex[:6]
    email = f"safe_new_{suffix}@edupredict.edu"
    password = "StudentSafe@2026"
    created_sid = None

    try:
        # 1. Admin creates a new student without specifying student_id
        c_res = client.post(
            "/api/v1/auth/users",
            json={
                "full_name": "New Safe Student",
                "email": email,
                "password": password,
                "role": "STUDENT",
                "is_active": True,
            },
            headers=admin_headers,
        )
        assert c_res.status_code == 201, c_res.text
        created_sid = c_res.json()["student_id"]
        assert created_sid is not None and created_sid != "STU1002"

        # 2. Student checks their standing -> must NOT be classified as critical by default
        new_stud_token = get_token_for(email, password)
        standing_res = client.get(
            "/api/v1/students/my-academic-standing",
            headers={"Authorization": f"Bearer {new_stud_token}"},
        )
        assert standing_res.status_code == 200
        st = standing_res.json()
        assert st["is_at_risk"] is False
        assert st["severity"] == "safe"

        # 3. Admin updates the student status to critical, then back to safe
        crit_res = client.post(
            f"/api/v1/students/{created_sid}/evaluate",
            json={"status_preset": "critical"},
            headers=admin_headers,
        )
        assert crit_res.status_code == 200, crit_res.text
        assert crit_res.json()["is_at_risk"] is True
        assert crit_res.json()["severity"] == "critical"

        safe_res = client.post(
            f"/api/v1/students/{created_sid}/evaluate",
            json={"status_preset": "safe"},
            headers=admin_headers,
        )
        assert safe_res.status_code == 200, safe_res.text
        assert safe_res.json()["is_at_risk"] is False
        assert safe_res.json()["severity"] == "safe"
    finally:
        db: Session = SessionLocal()
        try:
            if created_sid:
                recs = db.query(StudentRecord).filter(StudentRecord.external_student_id == created_sid).all()
                for r in recs:
                    db.query(PredictionResult).filter(PredictionResult.student_record_id == r.id).delete()
                    db.delete(r)
            u = db.query(User).filter(User.email == email).first()
            if u:
                db.delete(u)
            db.commit()
        finally:
            db.close()
