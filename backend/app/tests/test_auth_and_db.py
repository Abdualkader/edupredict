"""Week 2 Automated Tests: Database, Authentication, Role Authorization, and ML Verification"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.main import app
from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.models.system_setting import SystemSetting
from app.core.security import hash_password, verify_password, create_access_token
from app.ml.predictor import predictor_service
from app.tests.test_ml import SAMPLE_STUDENT

client = TestClient(app)


def test_password_hashing_and_verification():
    """Verify that bcrypt hashes and validates passwords securely."""
    raw_pass = "SecurePass2026!"
    hashed = hash_password(raw_pass)
    
    assert hashed != raw_pass
    assert hashed.startswith("$2b$") or hashed.startswith("$2a$")
    assert verify_password(raw_pass, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False


def test_database_connection_and_seeded_data():
    """Verify that MySQL connection works and seed data exists."""
    db: Session = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.email == "admin@edupredict.edu").first()
        assert admin_user is not None
        assert admin_user.role == UserRole.ADMIN.value
        assert admin_user.is_active is True

        # Verify System Settings
        threshold_setting = db.query(SystemSetting).filter(SystemSetting.key == "risk_threshold").first()
        assert threshold_setting is not None
        assert float(threshold_setting.value) in [65.0, 68.0]
    finally:
        db.close()


def test_valid_login_root_and_v1():
    """Verify login at both /api/auth/login and /api/v1/auth/login."""
    payload = {
        "email": "admin@edupredict.edu",
        "password": "Admin@EduPredict2026",
    }
    
    # 1. Test /api/v1/auth/login
    res1 = client.post("/api/v1/auth/login", json=payload)
    assert res1.status_code == 200
    data1 = res1.json()
    assert "access_token" in data1
    assert data1["token_type"] == "bearer"
    assert data1["user"]["email"] == "admin@edupredict.edu"
    assert data1["user"]["role"] == "ADMIN"

    # 2. Test /api/auth/login
    res2 = client.post("/api/auth/login", json=payload)
    assert res2.status_code == 200
    assert "access_token" in res2.json()


def test_invalid_login_wrong_password():
    """Verify 401 error with standard error format on invalid credentials."""
    payload = {
        "email": "admin@edupredict.edu",
        "password": "WrongPassword123!",
    }
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    err = response.json()
    assert err["success"] is False
    assert err["error"]["type"] == "AuthenticationError"
    assert "Incorrect email or password" in err["error"]["message"]


def test_invalid_login_nonexistent_user():
    """Verify 401 error on nonexistent email."""
    payload = {
        "email": "ghost.user@edupredict.edu",
        "password": "Password123!",
    }
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401
    assert response.json()["success"] is False


def test_get_current_user_profile():
    """Verify GET /api/auth/me and /api/v1/auth/me returns current user profile."""
    # Obtain token
    login_res = client.post("/api/auth/login", json={
        "email": "instructor@edupredict.edu",
        "password": "Instructor@EduPredict2026",
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Root endpoint
    res_root = client.get("/api/auth/me", headers=headers)
    assert res_root.status_code == 200
    user_root = res_root.json()
    assert user_root["email"] == "instructor@edupredict.edu"
    assert user_root["role"] == "INSTRUCTOR"

    # V1 endpoint
    res_v1 = client.get("/api/v1/auth/me", headers=headers)
    assert res_v1.status_code == 200
    assert res_v1.json()["email"] == "instructor@edupredict.edu"


def test_protected_endpoint_without_token():
    """Verify 401 when token is missing."""
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    err = response.json()
    assert err["success"] is False
    assert err["error"]["type"] == "AuthenticationError"


def test_role_authorization_admin_access():
    """Verify that an ADMIN user successfully accesses admin-only endpoint."""
    login_res = client.post("/api/auth/login", json={
        "email": "admin@edupredict.edu",
        "password": "Admin@EduPredict2026",
    })
    admin_token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {admin_token}"}

    response = client.get("/api/v1/auth/admin-only-test", headers=headers)
    assert response.status_code == 200
    assert "Authorization verified" in response.json()["message"]


def test_role_authorization_forbidden_for_instructor():
    """Verify that an INSTRUCTOR receives 403 Forbidden on admin-only endpoint."""
    login_res = client.post("/api/auth/login", json={
        "email": "instructor@edupredict.edu",
        "password": "Instructor@EduPredict2026",
    })
    instructor_token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {instructor_token}"}

    response = client.get("/api/v1/auth/admin-only-test", headers=headers)
    assert response.status_code == 403
    err = response.json()
    assert err["success"] is False
    assert err["error"]["type"] == "ForbiddenError"
    assert "not authorized" in err["error"]["message"].lower()


def test_ml_artifacts_still_functional():
    """Deliverable verification: Ensure Week 1 ML artifacts still load and infer cleanly."""
    assert predictor_service.is_loaded is True
    res = predictor_service.predict_single(SAMPLE_STUDENT, model_name="linear_regression")
    assert isinstance(res["predicted_score"], float)
    assert res["predicted_score"] > 0
    assert res["status"] in ["Safe", "At Risk"]


def test_admin_create_list_and_login_new_student():
    """Verify Admin can list users, add a new student account, and the new student can log in."""
    import uuid

    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin@edupredict.edu",
        "password": "Admin@EduPredict2026",
    })
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    # Non-admin must be forbidden
    stud_login = client.post("/api/v1/auth/login", json={
        "email": "student@edupredict.edu",
        "password": "Student@EduPredict2026",
    })
    stud_headers = {"Authorization": f"Bearer {stud_login.json()['access_token']}"}
    assert client.get("/api/v1/auth/users", headers=stud_headers).status_code == 403

    # Admin lists users
    list_res = client.get("/api/v1/auth/users", headers=admin_headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 4

    unique_suffix = uuid.uuid4().hex[:6]
    temp_email = f"new_student_{unique_suffix}@edupredict.edu"
    temp_sid = f"STU_TEST_{unique_suffix}"
    temp_pass = "StudentNew@2026"

    try:
        create_res = client.post(
            "/api/v1/auth/users",
            json={
                "full_name": "Test Added Student",
                "email": temp_email,
                "password": temp_pass,
                "role": "STUDENT",
                "student_id": temp_sid,
                "is_active": True,
            },
            headers=admin_headers,
        )
        assert create_res.status_code == 201, create_res.text
        created = create_res.json()
        assert created["email"] == temp_email
        assert created["role"] == "STUDENT"
        assert created["student_id"] == temp_sid

        # New student can immediately log in
        new_login = client.post("/api/v1/auth/login", json={
            "email": temp_email,
            "password": temp_pass,
        })
        assert new_login.status_code == 200
        assert new_login.json()["user"]["email"] == temp_email
    finally:
        db = SessionLocal()
        try:
            u = db.query(User).filter(User.email == temp_email).first()
            if u:
                db.delete(u)
                db.commit()
        finally:
            db.close()
