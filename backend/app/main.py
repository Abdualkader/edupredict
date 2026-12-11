from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError

from app.core.config import settings
from app.core.logging import setup_logging, logger
from app.db.init_db import ensure_db_initialized_and_seeded
from app.core.errors import (
    EduPredictException,
    edupredict_exception_handler,
    validation_exception_handler,
    global_exception_handler,
)
from app.api.v1.api import api_router
from app.api.v1.endpoints import auth, predictions, students, analytics, settings as settings_endpoint, models, messages


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup tasks
    setup_logging()
    db_uri_str = str(settings.SQLALCHEMY_DATABASE_URI)
    db_scheme = db_uri_str.split("://", 1)[0] if "://" in db_uri_str else "unknown"
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION} (DB driver: {db_scheme})...")
    try:
        ensure_db_initialized_and_seeded()
    except Exception as e:
        logger.warning(f"Could not auto-initialize database tables/seed: {e}")
    yield
    # Shutdown tasks
    logger.info(f"Shutting down {settings.APP_NAME}...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="EduPredict: Student Grade Prediction & Early Warning System API",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Standardized Exception Handlers (Week 2 API Error Standard)
app.add_exception_handler(EduPredictException, edupredict_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, global_exception_handler)

# Top-level Health Endpoint
@app.get("/api/health", tags=["Health"], summary="Root Health Check")
async def root_health_check():
    return {
        "status": "healthy"
    }

# Top-level Auth routes to satisfy exact /api/auth/login and /api/auth/me specifications
app.include_router(auth.router, prefix="/api/auth", tags=["Auth Root"])

# Top-level Prediction routes to satisfy exact /api/predictions specifications
app.include_router(predictions.router, prefix="/api/predictions", tags=["Predictions Root"])

# Top-level Students routes to satisfy /api/students/at-risk specifications
app.include_router(students.router, prefix="/api/students", tags=["Students Root"])

# Top-level Analytics routes to satisfy /api/analytics/overview specifications
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics Root"])

# Top-level Settings routes to satisfy /api/settings specifications
app.include_router(settings_endpoint.router, prefix="/api/settings", tags=["Settings Root"])

# Top-level Messages routes to satisfy /api/messages specifications
app.include_router(messages.router, prefix="/api/messages", tags=["Messages Root"])

# Top-level ML and Model routes
app.include_router(models.router, prefix="/api/ml", tags=["ML Root"])

# Versioned API Router (/api/v1/...)
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/", tags=["Root"])
async def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "online",
        "docs_url": f"{settings.API_V1_STR}/docs"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.BACKEND_HOST,
        port=settings.BACKEND_PORT,
        reload=settings.DEBUG
    )
