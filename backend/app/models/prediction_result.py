"""PredictionResult Database Model"""

from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.base_class import Base


class PredictionResult(Base):
    __tablename__ = "prediction_results"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_record_id = Column(Integer, ForeignKey("student_records.id", ondelete="CASCADE"), nullable=False, index=True)
    model_name = Column(String(100), nullable=False)
    predicted_score = Column(Float, nullable=False)
    actual_score = Column(Float, nullable=True)
    absolute_error = Column(Float, nullable=True)
    is_at_risk = Column(Boolean, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    student_record = relationship("StudentRecord", back_populates="prediction_results")

    def __repr__(self):
        return f"<PredictionResult id={self.id} score={self.predicted_score} at_risk={self.is_at_risk}>"
