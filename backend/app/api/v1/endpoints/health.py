from typing import Dict
from fastapi import APIRouter
from app.core.config import settings

router = APIRouter()


@router.get("/health", response_model=Dict[str, str], summary="Health Check")
async def health_check() -> Dict[str, str]:
    """
    Returns the health status of the EduPredict backend API.
    """
    return {
        "status": "healthy"
    }


@router.get("/health/details", summary="Detailed Health Check")
async def detailed_health_check():
    """
    Returns extended diagnostic information about the application state.
    """
    return {
        "status": "healthy",
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "target_variable": settings.TARGET_VARIABLE,
        "default_risk_threshold": settings.DEFAULT_RISK_THRESHOLD,
    }
