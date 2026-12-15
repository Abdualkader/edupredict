"""Database schema creation and idempotent initial data seeding."""

import json
import os
from typing import Dict, List, Any

import pandas as pd
from sqlalchemy import text

from app.core.config import settings
from app.core.logging import logger
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.ml.predictor import predictor_service
from app.models.message import Message
from app.models.model_evaluation import ModelEvaluation
from app.models.prediction_result import PredictionResult
from app.models.prediction_session import PredictionSession
from app.models.student_record import StudentRecord
from app.models.system_setting import SystemSetting
from app.models.user import User, UserRole


DEFAULT_USERS: List[Dict[str, Any]] = [
    {
        "full_name": "Dr. Sarah Al-Otaibi (Admin)",
        "email": "admin@edupredict.edu",
        "password": "Admin@EduPredict2026",
        "role": UserRole.ADMIN.value,
    },
    {
        "full_name": "Prof. Khalid Mansour (Instructor)",
        "email": "instructor@edupredict.edu",
        "password": "Instructor@EduPredict2026",
        "role": UserRole.INSTRUCTOR.value,
    },
    {
        "full_name": "Noura Al-Ghamdi (Academic Advisor)",
        "email": "advisor@edupredict.edu",
        "password": "Advisor@EduPredict2026",
        "role": UserRole.ADVISOR.value,
    },
    {
        "full_name": "Fahad Khalid Al-Dossari (Student)",
        "email": "student@edupredict.edu",
        "password": "Student@EduPredict2026",
        "role": UserRole.STUDENT.value,
        "student_id": "STU1002",
    },
]

DEFAULT_SETTINGS: List[Dict[str, str]] = [
    {
        "key": "risk_threshold",
        "value": str(settings.DEFAULT_RISK_THRESHOLD),
        "description": "Default grade threshold below which a student is flagged as At Risk",
    },
    {
        "key": "target_variable",
        "value": settings.TARGET_VARIABLE,
        "description": "Active target prediction variable",
    },
    {
        "key": "default_model",
        "value": "linear_regression",
        "description": "Default active regression model",
    },
    {
        "key": "allow_self_registration",
        "value": "false",
        "description": "Enable or disable public user self-registration",
    },
]

STARTER_COHORT_ROWS: List[Dict[str, Any]] = [
    {
        "StudentID": "STU1001",
        "Hours_Studied": 23,
        "Attendance": 85,
        "Parental_Involvement": "High",
        "Access_to_Resources": "High",
        "Extracurricular_Activities": "Yes",
        "Sleep_Hours": 7,
        "Previous_Scores": 80,
        "Motivation_Level": "High",
        "Internet_Access": "Yes",
        "Tutoring_Sessions": 1,
        "Family_Income": "Medium",
        "Teacher_Quality": "High",
        "School_Type": "Public",
        "Peer_Influence": "Positive",
        "Physical_Activity": 3,
        "Learning_Disabilities": "No",
        "Parental_Education_Level": "College",
        "Distance_from_Home": "Near",
        "Gender": "Male",
        "Exam_Score": 75,
    },
    {
        "StudentID": "STU1002",
        "Hours_Studied": 12,
        "Attendance": 65,
        "Parental_Involvement": "Low",
        "Access_to_Resources": "Low",
        "Extracurricular_Activities": "No",
        "Sleep_Hours": 6,
        "Previous_Scores": 58,
        "Motivation_Level": "Low",
        "Internet_Access": "No",
        "Tutoring_Sessions": 0,
        "Family_Income": "Low",
        "Teacher_Quality": "Medium",
        "School_Type": "Public",
        "Peer_Influence": "Negative",
        "Physical_Activity": 1,
        "Learning_Disabilities": "Yes",
        "Parental_Education_Level": "High School",
        "Distance_from_Home": "Far",
        "Gender": "Male",
        "Exam_Score": 55,
    },
    {
        "StudentID": "STU1003",
        "Hours_Studied": 9,
        "Attendance": 62,
        "Parental_Involvement": "Low",
        "Access_to_Resources": "Low",
        "Extracurricular_Activities": "No",
        "Sleep_Hours": 5,
        "Previous_Scores": 54,
        "Motivation_Level": "Low",
        "Internet_Access": "No",
        "Tutoring_Sessions": 0,
        "Family_Income": "Low",
        "Teacher_Quality": "Low",
        "School_Type": "Public",
        "Peer_Influence": "Negative",
        "Physical_Activity": 1,
        "Learning_Disabilities": "No",
        "Parental_Education_Level": "High School",
        "Distance_from_Home": "Far",
        "Gender": "Male",
        "Exam_Score": 52,
    },
    {
        "StudentID": "STU1004",
        "Hours_Studied": 15,
        "Attendance": 74,
        "Parental_Involvement": "Medium",
        "Access_to_Resources": "Low",
        "Extracurricular_Activities": "No",
        "Sleep_Hours": 6,
        "Previous_Scores": 64,
        "Motivation_Level": "Medium",
        "Internet_Access": "Yes",
        "Tutoring_Sessions": 0,
        "Family_Income": "Medium",
        "Teacher_Quality": "Medium",
        "School_Type": "Public",
        "Peer_Influence": "Neutral",
        "Physical_Activity": 2,
        "Learning_Disabilities": "No",
        "Parental_Education_Level": "High School",
        "Distance_from_Home": "Moderate",
        "Gender": "Female",
        "Exam_Score": 62,
    },
    {
        "StudentID": "STU1005",
        "Hours_Studied": 27,
        "Attendance": 93,
        "Parental_Involvement": "High",
        "Access_to_Resources": "High",
        "Extracurricular_Activities": "Yes",
        "Sleep_Hours": 8,
        "Previous_Scores": 88,
        "Motivation_Level": "High",
        "Internet_Access": "Yes",
        "Tutoring_Sessions": 2,
        "Family_Income": "High",
        "Teacher_Quality": "High",
        "School_Type": "Public",
        "Peer_Influence": "Positive",
        "Physical_Activity": 4,
        "Learning_Disabilities": "No",
        "Parental_Education_Level": "Postgraduate",
        "Distance_from_Home": "Near",
        "Gender": "Female",
        "Exam_Score": 84,
    },
]


def ensure_db_initialized_and_seeded(force_seed: bool = False) -> None:
    """Create missing tables and seed starter records when missing."""
    db_uri_str = str(settings.SQLALCHEMY_DATABASE_URI)

    if "sqlite" in db_uri_str:
        with engine.connect() as conn:
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN student_id VARCHAR(100)"))
                conn.commit()
            except Exception:
                pass

    Base.metadata.create_all(bind=engine)
    logger.info("Database tables verified/created successfully.")

    db = SessionLocal()
    try:
        has_users = db.query(User).first() is not None
        if not has_users or force_seed:
            for s in DEFAULT_SETTINGS:
                existing = db.query(SystemSetting).filter(SystemSetting.key == s["key"]).first()
                if not existing:
                    db.add(SystemSetting(**s))
            db.commit()

            for u in DEFAULT_USERS:
                existing_user = db.query(User).filter(User.email == u["email"].lower()).first()
                if not existing_user:
                    db.add(
                        User(
                            full_name=u["full_name"],
                            email=u["email"].lower(),
                            student_id=u.get("student_id"),
                            password_hash=hash_password(u["password"]),
                            role=u["role"],
                            is_active=True,
                        )
                    )
                elif u.get("student_id") and not existing_user.student_id:
                    existing_user.student_id = u.get("student_id")
            db.commit()

            metadata_file = os.path.join(settings.MODEL_ARTIFACTS_DIR, "model_metadata.json")
            if os.path.exists(metadata_file):
                with open(metadata_file, "r", encoding="utf-8") as f:
                    meta = json.load(f)
                for m_key, m_metrics in meta.get("evaluations", {}).items():
                    if not db.query(ModelEvaluation).filter(ModelEvaluation.model_name == m_key).first():
                        db.add(
                            ModelEvaluation(
                                model_name=m_key,
                                mae=m_metrics["mae"],
                                mse=m_metrics["mse"],
                                rmse=m_metrics["rmse"],
                                r2_score=m_metrics["r2_score"],
                                artifact_version="1.0.0",
                            )
                        )
                db.commit()

            instructor = db.query(User).filter(User.email == "instructor@edupredict.edu").first()
            student = db.query(User).filter(User.email == "student@edupredict.edu").first()
            if instructor and student:
                existing_msg = db.query(Message).filter(
                    Message.sender_id == instructor.id,
                    Message.recipient_id == student.id,
                ).first()
                if not existing_msg:
                    db.add(
                        Message(
                            sender_id=instructor.id,
                            recipient_id=student.id,
                            subject="خطة الدعم الأكاديمي ودعوة للساعات المكتبية",
                            content=(
                                "مرحباً فهد، لاحظنا تراجعاً في ساعات الاستذكار ونسبة الحضور الأخيرة وفق "
                                "مؤشرات الإنذار المبكر. نود دعوتك لحضور الساعات المكتبية يوم الثلاثاء القادم "
                                "لمراجعة مفاهيم المقرر معاً ومساعدتك في تحسين درجاتك قبل الاختبار النهائي."
                            ),
                            is_read=False,
                        )
                    )
                    db.commit()

        # Ensure at least one starter prediction session exists so At-Risk Center and Student Standing stay synchronized
        has_sessions = db.query(PredictionSession).first() is not None
        if not has_sessions:
            owner = (
                db.query(User).filter(User.email == "instructor@edupredict.edu").first()
                or db.query(User).filter(User.role == UserRole.ADMIN.value).first()
            )
            df = pd.DataFrame(STARTER_COHORT_ROWS)
            batch_output = predictor_service.predict_batch(
                df=df,
                model_name="linear_regression",
                risk_threshold=settings.DEFAULT_RISK_THRESHOLD,
                student_id_column="StudentID",
                actual_score_column="Exam_Score",
            )

            starter_session = PredictionSession(
                user_id=owner.id if owner else None,
                file_name="EduPredict_Starter_Cohort.csv",
                model_name="linear_regression",
                target_name=settings.TARGET_VARIABLE,
                risk_threshold=settings.DEFAULT_RISK_THRESHOLD,
                total_students=batch_output["total_students"],
                at_risk_count=batch_output["at_risk_count"],
            )
            db.add(starter_session)
            db.flush()

            for item in batch_output["items"]:
                rec = StudentRecord(
                    prediction_session_id=starter_session.id,
                    external_student_id=item["external_student_id"],
                    input_features=item["input_features"],
                )
                db.add(rec)
                db.flush()

                db.add(
                    PredictionResult(
                        student_record_id=rec.id,
                        model_name="linear_regression",
                        predicted_score=item["predicted_score"],
                        actual_score=item["actual_score"],
                        absolute_error=item["absolute_error"],
                        is_at_risk=item["is_at_risk"],
                    )
                )
            db.commit()
            logger.info(
                f"Starter cohort session seeded ({starter_session.total_students} students, "
                f"{starter_session.at_risk_count} at-risk)."
            )

        logger.info("Initial database seeding check completed.")
    except Exception as exc:
        db.rollback()
        logger.warning(f"Initial database seeding skipped/failed: {exc}")
    finally:
        db.close()
