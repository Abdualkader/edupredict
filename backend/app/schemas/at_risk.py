"""Schemas for At-Risk Students Registry and Early Warning Center"""

from datetime import datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class RiskFactorMetric(BaseModel):
    factor_key: str
    factor_label: str
    student_count: int
    percentage: float


class AtRiskStudentItem(BaseModel):
    id: int
    session_id: int
    file_name: str
    external_student_id: str
    predicted_score: float
    risk_threshold: float
    severity: str  # "critical" or "moderate"
    severity_label: str
    risk_factors: List[str]
    recommended_interventions: List[str]
    input_features: Dict[str, Any]
    created_at: datetime


class AtRiskSummary(BaseModel):
    total_at_risk: int
    critical_count: int
    moderate_count: int
    average_score: float
    top_risk_factors: List[RiskFactorMetric]


class PaginatedAtRiskResponse(BaseModel):
    summary: AtRiskSummary
    total: int
    page: int
    page_size: int
    total_pages: int
    students: List[AtRiskStudentItem]

