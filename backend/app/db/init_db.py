"""Database schema creation and idempotent initial data seeding."""

import json
import os
from typing import Dict, List, Any

from sqlalchemy import text

from app.core.config import settings
from app.core.logging import logger
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.message import Message
from app.models.model_evaluation import ModelEvaluation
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


def ensure_db_initialized_and_seeded(force_seed: bool = False) -> None:
    """Create missing tables and seed starter records when the database is empty."""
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
        if has_users and not force_seed:
            return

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

        logger.info("Initial database seeding completed.")
    except Exception as exc:
        db.rollback()
        logger.warning(f"Initial database seeding skipped/failed: {exc}")
    finally:
        db.close()
