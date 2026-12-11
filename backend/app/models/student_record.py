"""StudentRecord Database Model"""

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base_class import Base


class StudentRecord(Base):
    __tablename__ = "student_records"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    prediction_session_id = Column(Integer, ForeignKey("prediction_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    external_student_id = Column(String(100), nullable=True, index=True)
    input_features = Column(JSON, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    session = relationship("PredictionSession", back_populates="student_records")
    prediction_results = relationship("PredictionResult", back_populates="student_record", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<StudentRecord id={self.id} session_id={self.prediction_session_id} ext_id={self.external_student_id}>"
