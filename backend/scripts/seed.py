"""Controlled Development Database Seed Script

Usage:
    python scripts/seed.py
"""

import os
import sys
import json

# Ensure backend root is on sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.models.system_setting import SystemSetting
from app.models.model_evaluation import ModelEvaluation
from app.models.message import Message
from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.core.security import hash_password
from app.core.config import settings


DEV_USERS = [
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

DEFAULT_SETTINGS = [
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


def seed_database():
    print("=" * 70)
    print("      EduPredict — Controlled Development Data Seeding")
    print("=" * 70)
    print(f"Target Database: {settings.DB_NAME} on {settings.DB_HOST}:{settings.DB_PORT}")

    # Ensure tables and new columns exist
    try:
        from sqlalchemy import text
        with engine.connect() as conn:
            try:
                conn.execute(text("ALTER TABLE users ADD COLUMN student_id VARCHAR(100)"))
                conn.commit()
            except Exception:
                pass
        Base.metadata.create_all(bind=engine)
    except Exception as e:
        print(f"Table verification note: {e}")

    db = SessionLocal()
    try:
        # 1. Seed System Settings
        print("\n[1/3] Seeding System Settings...")
        for s in DEFAULT_SETTINGS:
            existing = db.query(SystemSetting).filter(SystemSetting.key == s["key"]).first()
            if not existing:
                setting_obj = SystemSetting(**s)
                db.add(setting_obj)
                print(f"  + Added setting: {s['key']} = {s['value']}")
            else:
                print(f"  - Setting exists: {s['key']}")
        db.commit()

        # 2. Seed Development Users
        print("\n[2/4] Seeding Development Users for all 4 Roles...")
        for u in DEV_USERS:
            existing = db.query(User).filter(User.email == u["email"].lower()).first()
            if not existing:
                user_obj = User(
                    full_name=u["full_name"],
                    email=u["email"].lower(),
                    student_id=u.get("student_id"),
                    password_hash=hash_password(u["password"]),
                    role=u["role"],
                    is_active=True,
                )
                db.add(user_obj)
                print(f"  + Created {u['role']:<10}: {u['email']} (Password: {u['password']})")
            else:
                if u.get("student_id") and not existing.student_id:
                    existing.student_id = u.get("student_id")
                print(f"  - User exists: {u['email']} ({existing.role})")
        db.commit()

        # 3. Seed Model Evaluations from Week 1 Artifacts
        print("\n[3/4] Synchronizing Model Evaluations from Week 1 Artifacts...")
        metadata_file = os.path.join(settings.MODEL_ARTIFACTS_DIR, "model_metadata.json")
        if os.path.exists(metadata_file):
            with open(metadata_file, "r", encoding="utf-8") as f:
                meta = json.load(f)
            evals = meta.get("evaluations", {})
            for m_key, m_metrics in evals.items():
                existing_eval = db.query(ModelEvaluation).filter(ModelEvaluation.model_name == m_key).first()
                if not existing_eval:
                    eval_obj = ModelEvaluation(
                        model_name=m_key,
                        mae=m_metrics["mae"],
                        mse=m_metrics["mse"],
                        rmse=m_metrics["rmse"],
                        r2_score=m_metrics["r2_score"],
                        artifact_version="1.0.0",
                    )
                    db.add(eval_obj)
                    print(f"  + Added Evaluation for {m_key}: R2={m_metrics['r2_score']}, MAE={m_metrics['mae']}")
                else:
                    print(f"  - Evaluation exists for {m_key}")
            db.commit()
        else:
            print("  ! Model metadata not found in artifacts, skipping evaluation seeding.")

        # 4. Seed Initial Academic Guidance Message
        print("\n[4/4] Seeding Initial Academic Guidance Message...")
        instructor = db.query(User).filter(User.email == "instructor@edupredict.edu").first()
        student = db.query(User).filter(User.email == "student@edupredict.edu").first()
        if instructor and student:
            existing_msg = db.query(Message).filter(
                Message.sender_id == instructor.id,
                Message.recipient_id == student.id
            ).first()
            if not existing_msg:
                sample_msg = Message(
                    sender_id=instructor.id,
                    recipient_id=student.id,
                    subject="خطة الدعم الأكاديمي ودعوة للساعات المكتبية",
                    content="مرحباً فهد، لاحظنا تراجعاً في ساعات الاستذكار ونسبة الحضور الأخيرة وفق مؤشرات الإنذار المبكر. نود دعوتك لحضور الساعات المكتبية يوم الثلاثاء القادم لمراجعة مفاهيم المقرر معاً ومساعدتك في تحسين درجاتك قبل الاختبار النهائي.",
                    is_read=False,
                )
                db.add(sample_msg)
                db.commit()
                print("  + Created initial guidance message from Instructor to Student.")
            else:
                print("  - Guidance message already exists.")

        print("\n" + "=" * 70)
        print(" Development seeding completed successfully!")
        print("=" * 70)
    except Exception as e:
        db.rollback()
        print(f"ERROR: Seeding failed: {str(e)}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
