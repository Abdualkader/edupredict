"""Prediction Request and Response Schemas"""

from datetime import datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
from app.schemas.student import StudentInput


class SinglePredictionRequest(BaseModel):
    model_name: Optional[str] = Field("linear_regression", description="Selected ML model name")
    student: StudentInput
    risk_threshold: Optional[float] = Field(None, description="Custom risk threshold override")


class SinglePredictionResponse(BaseModel):
    model_name: str
    display_name: str
    target: str
    predicted_score: float
    risk_threshold: float
    is_at_risk: bool
    status: str


class ModelPredictionDetail(BaseModel):
    display_name: str
    predicted_score: float
    is_at_risk: bool
    status: str
    actual_score: Optional[float] = None
    absolute_error: Optional[float] = None


class MultiModelComparisonRequest(BaseModel):
    student: StudentInput
    actual_score: Optional[float] = Field(None, description="Optional actual exam score for error calculation")
    risk_threshold: Optional[float] = Field(None, description="Custom risk threshold override")


class MultiModelComparisonResponse(BaseModel):
    target: str
    risk_threshold: float
    actual_score: Optional[float] = None
    predictions: Dict[str, ModelPredictionDetail]
    best_model_by_evaluation: str


class CSVValidationResponse(BaseModel):
    is_valid: bool
    total_rows: int
    valid_rows: int
    errors: List[str]
    warnings: List[str]
    recognized_features: List[str]
    missing_features: List[str]
    has_student_id: bool
    student_id_column: Optional[str] = None
    has_actual_score: bool
    actual_score_column: Optional[str] = None
    preview_rows: List[Dict[str, Any]]


class PredictionSessionSummary(BaseModel):
    id: int
    file_name: str
    model_name: str
    target_name: str
    risk_threshold: float
    total_students: int
    at_risk_count: int
    safe_count: int
    at_risk_percentage: float
    created_at: datetime
    user_id: int
    user_name: Optional[str] = None

    model_config = {"from_attributes": True}


class StudentRecordResultItem(BaseModel):
    id: int
    external_student_id: Optional[str] = None
    input_features: Dict[str, Any]
    predicted_score: float
    actual_score: Optional[float] = None
    absolute_error: Optional[float] = None
    is_at_risk: bool
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class PaginatedSessionResults(BaseModel):
    session: PredictionSessionSummary
    total: int
    page: int
    page_size: int
    total_pages: int
    results: List[StudentRecordResultItem]


class BatchPredictionUploadResponse(BaseModel):
    success: bool
    message: str
    session: PredictionSessionSummary
