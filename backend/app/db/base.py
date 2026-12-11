"""Import all models for Alembic and SQLAlchemy discovery"""

from app.db.base_class import Base
from app.models.user import User, UserRole
from app.models.prediction_session import PredictionSession
from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.models.model_evaluation import ModelEvaluation
from app.models.system_setting import SystemSetting
from app.models.message import Message

__all__ = [
    "Base",
    "User",
    "UserRole",
    "PredictionSession",
    "StudentRecord",
    "PredictionResult",
    "ModelEvaluation",
    "SystemSetting",
    "Message",
]
