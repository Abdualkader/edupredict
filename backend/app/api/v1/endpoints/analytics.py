"""Academic Analytics and Performance Aggregation Endpoints"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.analytics import AnalyticsOverviewResponse
from app.services.analytics_service import AnalyticsService

router = APIRouter()


@router.get(
    "/overview",
    response_model=AnalyticsOverviewResponse,
    summary="Get Aggregated Academic Analytics & Benchmark Statistics",
)
def get_analytics_overview(db: Session = Depends(get_db)):
    """
    Returns aggregated metrics for dashboard charts: score distribution histogram,
    Saudi grade scale breakdown, academic habits impact (study time, attendance, resources),
    and ML model performance comparisons.
    """
    return AnalyticsService.get_overview(db=db)

