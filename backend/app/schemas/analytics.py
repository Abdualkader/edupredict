"""Schemas for Academic Analytics and Evaluation Benchmarks"""

from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field


class ScoreDistributionBin(BaseModel):
    bin_label: str
    min_score: float
    max_score: float
    count: int
    percentage: float


class GradeCountItem(BaseModel):
    letter: str
    description: str
    count: int
    percentage: float
    color: str


class FeatureCorrelationItem(BaseModel):
    feature_name: str
    category_or_range: str
    average_predicted_score: float
    student_count: int


class ModelBenchmarkItem(BaseModel):
    model_name: str
    display_name: str
    mae: float
    mse: float
    rmse: float
    r2_score: float
    is_best_model: bool
    rank: int


class AnalyticsOverviewResponse(BaseModel):
    total_students_evaluated: int
    total_sessions_recorded: int
    overall_at_risk_count: int
    overall_safe_count: int
    overall_at_risk_percentage: float
    average_predicted_score: float
    score_distribution: List[ScoreDistributionBin]
    grade_distribution: List[GradeCountItem]
    study_time_impact: List[FeatureCorrelationItem]
    attendance_impact: List[FeatureCorrelationItem]
    resources_impact: List[FeatureCorrelationItem]
    motivation_impact: List[FeatureCorrelationItem]
    model_benchmarks: List[ModelBenchmarkItem]

