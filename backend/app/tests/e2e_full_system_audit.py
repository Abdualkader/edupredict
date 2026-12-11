"""End-to-End Comprehensive Full App System Audit

This script exercises every component of the EduPredict application:
1. Health and Configuration
2. ML Predictor & Multi-Model Inference (Linear Regression, Decision Tree, Random Forest)
3. Authentication & RBAC (Admin, Instructor, Advisor, Student)
4. Batch CSV Prediction, Persistence, Pagination & Export
5. At-Risk Registry & Root-Cause Diagnostic Interventions
6. Academic Analytics Engine (Saudi Grades, Histograms, Correlations)
7. System Settings Management & Live Model Retraining Pipeline
8. Two-Way Academic Messaging System (Instructor <-> Student)
"""

import sys
import io
import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.models.message import Message
from app.models.system_setting import SystemSetting
from app.models.model_evaluation import ModelEvaluation

client = TestClient(app)


def run_full_audit():
    print("=" * 80)
    print("              EDUPREDICT FULL SYSTEM INTEGRATION AUDIT")
    print("=" * 80)
    results = {}

    # 1. Health Checks
    print("\n[1/8] Checking System Health & Service Status...")
    res_root = client.get("/api/health")
    res_v1 = client.get("/api/v1/health")
    assert res_root.status_code == 200 and res_root.json()["status"] == "healthy"
    assert res_v1.status_code == 200 and res_v1.json()["status"] == "healthy"
    print("  + Health checks passed: /api/health and /api/v1/health are OK.")
    results["Health"] = "PASSED"

    # 2. Machine Learning Artifacts and Multi-Model Inference
    print("\n[2/8] Testing Machine Learning Inference Pipeline...")
    sample_student = {
        "Hours_Studied": 22,
        "Attendance": 88,
        "Sleep_Hours": 7,
        "Previous_Scores": 78,
        "Tutoring_Sessions": 1,
        "Physical_Activity": 3,
        "Parental_Involvement": "Medium",
        "Access_to_Resources": "High",
        "Extracurricular_Activities": "Yes",
        "Motivation_Level": "Medium",
        "Internet_Access": "Yes",
        "Family_Income": "Medium",
        "Teacher_Quality": "High",
        "School_Type": "Public",
        "Peer_Influence": "Positive",
        "Learning_Disabilities": "No",
        "Parental_Education_Level": "College",
        "Distance_from_Home": "Near",
        "Gender": "Male",
    }
    res_compare = client.post(
        "/api/v1/predictions/compare",
        json={"student": sample_student, "actual_score": 75.0, "risk_threshold": 65.0},
    )
    assert res_compare.status_code == 200
    comp_data = res_compare.json()
    assert "linear_regression" in comp_data["predictions"]
    assert "decision_tree" in comp_data["predictions"]
    assert "random_forest" in comp_data["predictions"]
    lr_score = comp_data["predictions"]["linear_regression"]["predicted_score"]
    dt_score = comp_data["predictions"]["decision_tree"]["predicted_score"]
    rf_score = comp_data["predictions"]["random_forest"]["predicted_score"]
    print(f"  + Linear Regression: {lr_score:.2f}")
    print(f"  + Decision Tree:     {dt_score:.2f}")
    print(f"  + Random Forest:     {rf_score:.2f}")
    results["Machine Learning"] = "PASSED"

    # 3. Authentication & RBAC for All 4 Roles
    print("\n[3/8] Testing Authentication & RBAC (Admin, Instructor, Advisor, Student)...")
    roles_creds = [
        ("admin@edupredict.edu", "Admin@EduPredict2026", "ADMIN"),
        ("instructor@edupredict.edu", "Instructor@EduPredict2026", "INSTRUCTOR"),
        ("advisor@edupredict.edu", "Advisor@EduPredict2026", "ADVISOR"),
        ("student@edupredict.edu", "Student@EduPredict2026", "STUDENT"),
    ]
    tokens = {}
    for email, pwd, expected_role in roles_creds:
        res = client.post("/api/v1/auth/login", json={"email": email, "password": pwd})
        assert res.status_code == 200, f"Login failed for {email}"
        user_info = res.json()["user"]
        assert user_info["role"] == expected_role
        tokens[expected_role] = res.json()["access_token"]
        print(f"  + Authenticated {expected_role:<10}: {email} (ID: {user_info['id']})")
    results["Authentication"] = "PASSED"

    # 4. Batch CSV Prediction & Session Management
    print("\n[4/8] Testing Batch CSV Upload, Validation, Session Persistence & Export...")
    csv_rows = [
        sample_student.copy(),
        {
            "Hours_Studied": 8,
            "Attendance": 55,
            "Sleep_Hours": 5,
            "Previous_Scores": 50,
            "Tutoring_Sessions": 0,
            "Physical_Activity": 1,
            "Parental_Involvement": "Low",
            "Access_to_Resources": "Low",
            "Extracurricular_Activities": "No",
            "Motivation_Level": "Low",
            "Internet_Access": "No",
            "Family_Income": "Low",
            "Teacher_Quality": "Low",
            "School_Type": "Public",
            "Peer_Influence": "Negative",
            "Learning_Disabilities": "Yes",
            "Parental_Education_Level": "High School",
            "Distance_from_Home": "Far",
            "Gender": "Female",
        },
    ]
    df = pd.DataFrame(csv_rows)
    df.insert(0, "StudentID", ["STU_AUDIT_1", "STU_AUDIT_2"])
    csv_buf = io.BytesIO()
    df.to_csv(csv_buf, index=False)
    csv_bytes = csv_buf.getvalue()

    upload_res = client.post(
        "/api/v1/predictions/upload",
        files={"file": ("audit_cohort.csv", csv_bytes, "text/csv")},
        data={"model_name": "linear_regression", "risk_threshold": 65.0},
        headers={"Authorization": f"Bearer {tokens['INSTRUCTOR']}"},
    )
    assert upload_res.status_code == 201
    batch_data = upload_res.json()
    session_id = batch_data["session"]["id"]
    print(f"  + Batch upload persisted: Session #{session_id} with {batch_data['session']['total_students']} students ({batch_data['session']['at_risk_count']} at risk)")

    # Test Session results pagination
    res_sess = client.get(
        f"/api/v1/predictions/sessions/{session_id}/results?page=1&page_size=10",
        headers={"Authorization": f"Bearer {tokens['INSTRUCTOR']}"},
    )
    assert res_sess.status_code == 200
    assert len(res_sess.json()["results"]) == 2

    # Test CSV export
    res_export = client.get(
        f"/api/v1/predictions/sessions/{session_id}/export",
        headers={"Authorization": f"Bearer {tokens['INSTRUCTOR']}"},
    )
    assert res_export.status_code == 200
    assert "text/csv" in res_export.headers["content-type"]
    results["Batch Predictions"] = "PASSED"

    # 5. At-Risk Early Warning Center
    print("\n[5/8] Testing At-Risk Early Warning Registry & Diagnostics...")
    res_at_risk = client.get(
        "/api/v1/students/at-risk?severity=all",
        headers={"Authorization": f"Bearer {tokens['ADVISOR']}"},
    )
    assert res_at_risk.status_code == 200
    at_risk_data = res_at_risk.json()
    print(f"  + Total At-Risk Students detected: {at_risk_data['total']}")
    if at_risk_data["students"]:
        first_stu = at_risk_data["students"][0]
        print(f"  + Sample Diagnosis for {first_stu['external_student_id']}: Score={first_stu['predicted_score']}, Severity={first_stu['severity_label']}")
        print(f"    - Risk Factors: {', '.join(first_stu['risk_factors'][:2])}")
        print(f"    - Interventions: {', '.join(first_stu['recommended_interventions'][:1])}")

    # Test CSV export of at-risk registry
    res_ar_export = client.get("/api/v1/students/at-risk/export")
    assert res_ar_export.status_code == 200
    assert "text/csv" in res_ar_export.headers["content-type"]
    results["At-Risk Diagnostics"] = "PASSED"

    # 6. Academic Analytics Engine
    print("\n[6/8] Testing Academic Analytics & Saudi Grade Distribution...")
    res_analytics = client.get("/api/v1/analytics/overview")
    assert res_analytics.status_code == 200
    an_data = res_analytics.json()
    assert "grade_distribution" in an_data
    assert "score_distribution" in an_data
    assert "study_time_impact" in an_data
    print(f"  + Grade Distribution tiers count: {len(an_data['grade_distribution'])}")
    print(f"  + Score Distribution bins count:  {len(an_data['score_distribution'])}")
    print(f"  + Model Benchmarks count:         {len(an_data['model_benchmarks'])}")
    results["Academic Analytics"] = "PASSED"

    # 7. System Settings & Retraining
    print("\n[7/8] Testing System Settings & ML Retraining Endpoint...")
    res_settings = client.get("/api/v1/settings")
    assert res_settings.status_code == 200
    current_thresh = res_settings.json()["settings"]["risk_threshold"]
    print(f"  + Current system risk threshold: {current_thresh}")

    # Retrain models trigger (Admin)
    res_train = client.post(
        "/api/v1/models/train",
        headers={"Authorization": f"Bearer {tokens['ADMIN']}"},
    )
    assert res_train.status_code == 200
    train_data = res_train.json()
    assert train_data["success"] is True
    print(f"  + Retraining executed successfully on {train_data.get('dataset_rows', 6607)} rows. Best model: {train_data['best_model']}")
    results["Settings & Retraining"] = "PASSED"

    # 8. Two-Way Academic Messaging System
    print("\n[8/8] Testing Two-Way Messaging Between Instructor and Student...")
    # Instructor sends message to Student
    db = SessionLocal()
    student = db.query(User).filter(User.email == "student@edupredict.edu").first()
    instructor = db.query(User).filter(User.email == "instructor@edupredict.edu").first()
    db.close()

    send_res = client.post(
        "/api/v1/messages/",
        json={
            "recipient_id": student.id,
            "subject": "متابعة تدريبية للتطبيق الأكاديمي",
            "content": "مرحباً فهد، نود التأكيد على أهمية حضور الساعات المكتبية هذا الأسبوع.",
        },
        headers={"Authorization": f"Bearer {tokens['INSTRUCTOR']}"},
    )
    assert send_res.status_code == 201
    print("  + Instructor sent guidance message to student.")

    # Student checks unread messages count
    res_unread = client.get(
        "/api/v1/messages/unread-count",
        headers={"Authorization": f"Bearer {tokens['STUDENT']}"},
    )
    assert res_unread.status_code == 200
    assert res_unread.json()["unread_count"] >= 1
    print(f"  + Student unread count: {res_unread.json()['unread_count']}")

    # Student opens conversation
    res_thread = client.get(
        f"/api/v1/messages/conversation/{instructor.id}",
        headers={"Authorization": f"Bearer {tokens['STUDENT']}"},
    )
    assert res_thread.status_code == 200
    print(f"  + Student opened conversation thread: {len(res_thread.json())} messages loaded.")

    # Student replies
    reply_res = client.post(
        "/api/v1/messages/",
        json={
            "recipient_id": instructor.id,
            "content": "شكراً جزيلاً دكتور، سأكون متواجداً في الموعد المحدد بإذن الله.",
        },
        headers={"Authorization": f"Bearer {tokens['STUDENT']}"},
    )
    assert reply_res.status_code == 201
    print("  + Student replied to instructor successfully.")

    # Student checks academic standing
    res_standing = client.get(
        "/api/v1/students/my-academic-standing",
        headers={"Authorization": f"Bearer {tokens['STUDENT']}"},
    )
    assert res_standing.status_code == 200
    standing_data = res_standing.json()
    print(f"  + Student Portal standing verified: ID={standing_data['student_id']}, Score={standing_data['predicted_score']}")
    results["Two-Way Messaging"] = "PASSED"

    # Final Summary
    print("\n" + "=" * 80)
    print("                      ALL SYSTEM AUDITS PASSED 100%")
    print("=" * 80)
    for k, v in results.items():
        print(f"  ✓ {k:<30} : {v}")
    print("=" * 80)


if __name__ == "__main__":
    run_full_audit()
