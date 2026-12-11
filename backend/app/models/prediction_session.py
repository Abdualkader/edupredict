"""PredictionSession Database Model"""

from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base_class import Base


class PredictionSession(Base):
    __tablename__ = "prediction_sessions"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    file_name = Column(String(255), nullable=False)
    model_name = Column(String(100), nullable=False)
    target_name = Column(String(100), nullable=False, default="Exam_Score")
    risk_threshold = Column(Float, nullable=False)
    total_students = Column(Integer, nullable=False, default=0)
    at_risk_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    user = relationship("User", back_populates="prediction_sessions")
    student_records = relationship("StudentRecord", back_populates="session", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<PredictionSession id={self.id} file={self.file_name} model={self.model_name}>"
