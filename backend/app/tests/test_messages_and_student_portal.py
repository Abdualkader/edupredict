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
