"""Standardized Application Error Architecture and Exception Handlers"""

from typing import Any, Dict, Optional
from fastapi import Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.core.logging import logger


class EduPredictException(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = status.HTTP_400_BAD_REQUEST,
        details: Optional[Any] = None,
        error_type: Optional[str] = None
    ):
        self.message = message
        self.status_code = status_code
        self.details = details
        self.error_type = error_type or self.__class__.__name__
        super().__init__(message)


class AuthenticationError(EduPredictException):
    def __init__(self, message: str = "Invalid credentials or missing authentication token.", details: Optional[Any] = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details,
            error_type="AuthenticationError"
        )


class ForbiddenError(EduPredictException):
    def __init__(self, message: str = "You do not have permission to access this resource.", details: Optional[Any] = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_403_FORBIDDEN,
            details=details,
            error_type="ForbiddenError"
        )


class NotFoundError(EduPredictException):
    def __init__(self, message: str = "The requested resource was not found.", details: Optional[Any] = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_404_NOT_FOUND,
            details=details,
            error_type="NotFoundError"
        )


class ModelNotFoundError(NotFoundError):
    def __init__(self, model_name: str):
        super().__init__(
            message=f"Model '{model_name}' not found or not trained yet."
        )


class DataValidationError(EduPredictException):
    def __init__(self, message: str = "Data validation error.", details: Optional[Any] = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details=details,
            error_type="ValidationError"
        )


ValidationError = DataValidationError


async def edupredict_exception_handler(request: Request, exc: EduPredictException) -> JSONResponse:
    logger.warning(f"[{exc.error_type}] {request.method} {request.url.path} (Status {exc.status_code}): {exc.message}")
    content: Dict[str, Any] = {
        "success": False,
        "error": {
            "type": exc.error_type,
            "message": exc.message,
            "status_code": exc.status_code,
        }
    }
    if exc.details is not None:
        content["error"]["details"] = exc.details
    return JSONResponse(status_code=exc.status_code, content=content)


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    logger.warning(f"[ValidationError] {request.method} {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "success": False,
            "error": {
                "type": "ValidationError",
                "message": "Input validation failed. Please inspect the provided fields.",
                "status_code": 422,
                "details": exc.errors(),
            }
        }
    )


async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error(f"[InternalServerError] Unhandled Exception on {request.method} {request.url.path}: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": {
                "type": "InternalServerError",
                "message": "An unexpected internal server error occurred.",
                "status_code": 500
            }
        }
    )
