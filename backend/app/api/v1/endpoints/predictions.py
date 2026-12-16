"""Prediction Inference, Batch Upload, and Session Management Endpoints"""

import io
import math
import re
from urllib.parse import quote
from typing import List, Optional, Any
from fastapi import APIRouter, Depends, UploadFile, File, Form, Query, HTTPException, status
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc, insert

from app.api.deps import get_db, get_current_user_optional, RoleChecker
from app.core.config import settings
from app.core.errors import NotFoundError, ValidationError, EduPredictException
from app.models.user import User, UserRole
from app.models.prediction_session import PredictionSession
from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.schemas.prediction import (
    SinglePredictionRequest,
    SinglePredictionResponse,
    MultiModelComparisonRequest,
    MultiModelComparisonResponse,
    CSVValidationResponse,
    PredictionSessionSummary,
    StudentRecordResultItem,
    PaginatedSessionResults,
    BatchPredictionUploadResponse,
)
from app.ml.predictor import predictor_service
from app.services.csv_validator import CSVValidator

router = APIRouter()


@router.get("/template", summary="Download CSV Template for Bulk Upload")
def download_csv_template(sample: bool = Query(True, description="Include sample student rows")):
    """
    Returns a downloadable CSV template with all 19 feature columns, StudentID, and Exam_Score.
    """
    csv_content = CSVValidator.generate_csv_template(include_sample_rows=sample)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=EduPredict_Student_Template.csv"
        },
    )


@router.post("/validate-csv", response_model=CSVValidationResponse, summary="Pre-Flight Validation for CSV Dataset")
async def validate_csv_file(
    file: UploadFile = File(..., description="Student dataset CSV file to validate"),
):
    """
    Analyzes an uploaded CSV file without running predictions.
    Validates column headers, data types, value ranges, and returns a preview and errors/warnings.
    """
    content = await file.read()
    result = CSVValidator.parse_and_validate(content, file_name=file.filename or "upload.csv")
    return result.to_dict()


@router.post(
    "/upload",
    response_model=BatchPredictionUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload CSV Dataset, Run Batch Prediction & Persist Session",
)
async def upload_and_run_batch_prediction(
    file: UploadFile = File(..., description="CSV file with student records"),
    model_name: str = Form("linear_regression", description="Selected ML model name"),
    risk_threshold: Optional[float] = Form(None, description="Custom risk score threshold override"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
):
    """
    Validates CSV, generates batch predictions, calculates at-risk metrics,
    and stores the session and student results in the database.
    """
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User identification required to persist prediction session.",
        )

    content = await file.read()
    val_result = CSVValidator.parse_and_validate(content, file_name=file.filename or "uploaded.csv")

    if not val_result.is_valid or val_result.cleaned_df is None:
        raise ValidationError(
            f"CSV file validation failed: {'; '.join(val_result.errors[:5])}"
        )

    threshold = (
        risk_threshold
        if risk_threshold is not None
        else settings.DEFAULT_RISK_THRESHOLD
    )

    # Run batch inference
    batch_output = predictor_service.predict_batch(
        df=val_result.cleaned_df,
        model_name=model_name,
        risk_threshold=threshold,
        student_id_column=val_result.student_id_column,
        actual_score_column=val_result.actual_score_column,
    )

    # Persist session
    session = PredictionSession(
        user_id=current_user.id,
        file_name=file.filename or "dataset.csv",
        model_name=model_name,
        target_name=settings.TARGET_VARIABLE,
        risk_threshold=threshold,
        total_students=batch_output["total_students"],
        at_risk_count=batch_output["at_risk_count"],
    )
    db.add(session)
    db.flush()  # Populates session.id

    # Bulk create StudentRecord and PredictionResult entries
    items = batch_output["items"]
    dialect_name = db.get_bind().dialect.name if db.get_bind() is not None else ""
    chunk_size = 1000

    if dialect_name == "postgresql":
        # PostgreSQL supports INSERT ... RETURNING id, reducing 6,600+ rows to a few roundtrips over Neon
        for start in range(0, len(items), chunk_size):
            chunk = items[start : start + chunk_size]
            rec_rows = [
                {
                    "prediction_session_id": session.id,
                    "external_student_id": item["external_student_id"],
                    "input_features": item["input_features"],
                }
                for item in chunk
            ]
            inserted_ids = db.execute(
                insert(StudentRecord).returning(StudentRecord.id),
                rec_rows,
            ).scalars().all()

            pred_rows = [
                {
                    "student_record_id": rec_id,
                    "model_name": model_name,
                    "predicted_score": item["predicted_score"],
                    "actual_score": item["actual_score"],
                    "absolute_error": item["absolute_error"],
                    "is_at_risk": item["is_at_risk"],
                }
                for rec_id, item in zip(inserted_ids, chunk)
            ]
            db.execute(insert(PredictionResult), pred_rows)
    else:
        for start in range(0, len(items), chunk_size):
            chunk = items[start : start + chunk_size]
            student_records = [
                StudentRecord(
                    prediction_session_id=session.id,
                    external_student_id=item["external_student_id"],
                    input_features=item["input_features"],
                )
                for item in chunk
            ]
            db.add_all(student_records)
            db.flush()

            prediction_results = [
                PredictionResult(
                    student_record_id=student_rec.id,
                    model_name=model_name,
                    predicted_score=item["predicted_score"],
                    actual_score=item["actual_score"],
                    absolute_error=item["absolute_error"],
                    is_at_risk=item["is_at_risk"],
                )
                for student_rec, item in zip(student_records, chunk)
            ]
            db.add_all(prediction_results)

    db.commit()
    db.refresh(session)

    safe_count = session.total_students - session.at_risk_count
    at_risk_pct = round((session.at_risk_count / session.total_students) * 100, 1) if session.total_students > 0 else 0.0

    session_summary = PredictionSessionSummary(
        id=session.id,
        file_name=session.file_name,
        model_name=session.model_name,
        target_name=session.target_name,
        risk_threshold=session.risk_threshold,
        total_students=session.total_students,
        at_risk_count=session.at_risk_count,
        safe_count=safe_count,
        at_risk_percentage=at_risk_pct,
        created_at=session.created_at,
        user_id=session.user_id,
        user_name=current_user.full_name if current_user else None,
    )

    return BatchPredictionUploadResponse(
        success=True,
        message=f"Session #{session.id} generated successfully for {session.total_students} students.",
        session=session_summary,
    )


@router.get("/sessions", response_model=List[PredictionSessionSummary], summary="List Historical Prediction Sessions")
def list_prediction_sessions(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """
    Returns an audit log of past prediction sessions with summary statistics.
    """
    sessions = (
        db.query(PredictionSession)
        .order_by(desc(PredictionSession.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )

    summaries = []
    for s in sessions:
        safe_count = s.total_students - s.at_risk_count
        pct = round((s.at_risk_count / s.total_students) * 100, 1) if s.total_students > 0 else 0.0
        summaries.append(
            PredictionSessionSummary(
                id=s.id,
                file_name=s.file_name,
                model_name=s.model_name,
                target_name=s.target_name,
                risk_threshold=s.risk_threshold,
                total_students=s.total_students,
                at_risk_count=s.at_risk_count,
                safe_count=safe_count,
                at_risk_percentage=pct,
                created_at=s.created_at,
                user_id=s.user_id,
                user_name=s.user.full_name if s.user else None,
            )
        )
    return summaries


@router.get("/sessions/{session_id}", response_model=PredictionSessionSummary, summary="Get Prediction Session Details")
def get_prediction_session(session_id: int, db: Session = Depends(get_db)):
    """
    Retrieves summary metadata for a specific prediction session.
    """
    s = db.query(PredictionSession).filter(PredictionSession.id == session_id).first()
    if not s:
        raise NotFoundError(f"Prediction session #{session_id} not found.")

    safe_count = s.total_students - s.at_risk_count
    pct = round((s.at_risk_count / s.total_students) * 100, 1) if s.total_students > 0 else 0.0
    return PredictionSessionSummary(
        id=s.id,
        file_name=s.file_name,
        model_name=s.model_name,
        target_name=s.target_name,
        risk_threshold=s.risk_threshold,
        total_students=s.total_students,
        at_risk_count=s.at_risk_count,
        safe_count=safe_count,
        at_risk_percentage=pct,
        created_at=s.created_at,
        user_id=s.user_id,
        user_name=s.user.full_name if s.user else None,
    )


@router.get(
    "/sessions/{session_id}/results",
    response_model=PaginatedSessionResults,
    summary="Get Paginated & Filterable Student Results for a Session",
)
def get_session_results(
    session_id: int,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(None, description="Search by Student ID"),
    risk_status: Optional[str] = Query(None, description="Filter by: 'at_risk', 'safe', or 'all'"),
    sort_by: Optional[str] = Query("id", description="Sort by: 'id', 'score', 'error'"),
    sort_order: Optional[str] = Query("asc", description="Sort order: 'asc' or 'desc'"),
    db: Session = Depends(get_db),
):
    """
    Returns paginated student records and their prediction outputs for a given session.
    """
    s = db.query(PredictionSession).filter(PredictionSession.id == session_id).first()
    if not s:
        raise NotFoundError(f"Prediction session #{session_id} not found.")

    query = (
        db.query(StudentRecord, PredictionResult)
        .join(PredictionResult, PredictionResult.student_record_id == StudentRecord.id)
        .filter(StudentRecord.prediction_session_id == session_id)
    )

    # Search filter
    if search:
        search_term = f"%{search.strip()}%"
        query = query.filter(StudentRecord.external_student_id.ilike(search_term))

    # Risk status filter
    if risk_status:
        if risk_status.lower() == "at_risk":
            query = query.filter(PredictionResult.is_at_risk == True)
        elif risk_status.lower() == "safe":
            query = query.filter(PredictionResult.is_at_risk == False)

    # Sorting
    sort_col = StudentRecord.id
    if sort_by == "score":
        sort_col = PredictionResult.predicted_score
    elif sort_by == "error":
        sort_col = PredictionResult.absolute_error

    if sort_order and sort_order.lower() == "desc":
        query = query.order_by(desc(sort_col))
    else:
        query = query.order_by(asc(sort_col))

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size
    records = query.offset(offset).limit(page_size).all()

    result_items = []
    for rec, res in records:
        result_items.append(
            StudentRecordResultItem(
                id=rec.id,
                external_student_id=rec.external_student_id,
                input_features=rec.input_features,
                predicted_score=res.predicted_score,
                actual_score=res.actual_score,
                absolute_error=res.absolute_error,
                is_at_risk=res.is_at_risk,
                status="At Risk" if res.is_at_risk else "Safe",
                created_at=res.created_at,
            )
        )

    safe_count = s.total_students - s.at_risk_count
    pct = round((s.at_risk_count / s.total_students) * 100, 1) if s.total_students > 0 else 0.0
    summary = PredictionSessionSummary(
        id=s.id,
        file_name=s.file_name,
        model_name=s.model_name,
        target_name=s.target_name,
        risk_threshold=s.risk_threshold,
        total_students=s.total_students,
        at_risk_count=s.at_risk_count,
        safe_count=safe_count,
        at_risk_percentage=pct,
        created_at=s.created_at,
        user_id=s.user_id,
        user_name=s.user.full_name if s.user else None,
    )

    return PaginatedSessionResults(
        session=summary,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        results=result_items,
    )


@router.get("/sessions/{session_id}/export", summary="Export Prediction Session Results to CSV")
def export_session_results_csv(session_id: int, db: Session = Depends(get_db)):
    """
    Generates and streams a CSV file containing all student inputs, predicted scores,
    and risk statuses for a specific prediction session.
    """
    s = db.query(PredictionSession).filter(PredictionSession.id == session_id).first()
    if not s:
        raise NotFoundError(f"Prediction session #{session_id} not found.")

    records = (
        db.query(StudentRecord, PredictionResult)
        .join(PredictionResult, PredictionResult.student_record_id == StudentRecord.id)
        .filter(StudentRecord.prediction_session_id == session_id)
        .order_by(asc(StudentRecord.id))
        .all()
    )

    rows = []
    for rec, res in records:
        row_dict = {"StudentID": rec.external_student_id or f"STU-{rec.id}"}
        # Unpack input features
        if isinstance(rec.input_features, dict):
            row_dict.update(rec.input_features)
        # Append prediction outputs
        row_dict["Predicted_Exam_Score"] = res.predicted_score
        row_dict["Risk_Status"] = "At Risk" if res.is_at_risk else "Safe"
        row_dict["Actual_Exam_Score"] = res.actual_score if res.actual_score is not None else ""
        row_dict["Absolute_Error"] = res.absolute_error if res.absolute_error is not None else ""
        rows.append(row_dict)

    import pandas as pd
    export_df = pd.DataFrame(rows)
    csv_stream = io.StringIO()
    export_df.to_csv(csv_stream, index=False)
    csv_bytes = csv_stream.getvalue().encode("utf-8-sig")

    clean_filename = s.file_name.rsplit(".", 1)[0]
    ascii_filename = re.sub(r"[^A-Za-z0-9._-]+", "_", clean_filename).strip("_") or "dataset"
    utf8_filename = quote(f"EduPredict_Session_{session_id}_{clean_filename}_Results.csv")
    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={
            "Content-Disposition": (
                f"attachment; filename=EduPredict_Session_{session_id}_{ascii_filename}_Results.csv; "
                f"filename*=UTF-8''{utf8_filename}"
            )
        },
    )


@router.delete("/sessions/{session_id}", summary="Delete a Prediction Session")
def delete_prediction_session(session_id: int, db: Session = Depends(get_db)):
    """
    Deletes a prediction session and cascades deletion to all associated student records.
    """
    s = db.query(PredictionSession).filter(PredictionSession.id == session_id).first()
    if not s:
        raise NotFoundError(f"Prediction session #{session_id} not found.")

    db.delete(s)
    db.commit()
    return {"success": True, "message": f"Session #{session_id} deleted successfully."}


@router.post("/single", response_model=SinglePredictionResponse, summary="Predict Student Grade (Single Model)")
async def predict_single_student(payload: SinglePredictionRequest):
    """
    Generates a predicted grade and risk status for a single student using the specified model.
    """
    result = predictor_service.predict_single(
        student_dict=payload.student.model_dump(),
        model_name=payload.model_name or "linear_regression",
        risk_threshold=payload.risk_threshold,
    )
    return result


@router.post("/compare", response_model=MultiModelComparisonResponse, summary="Compare Student Across All 3 Models")
async def compare_student_models(payload: MultiModelComparisonRequest):
    """
    Sends the same student input to Linear Regression, Decision Tree, and Random Forest,
    returning side-by-side predictions and absolute errors (if actual grade is provided).
    """
    result = predictor_service.compare_models(
        student_dict=payload.student.model_dump(),
        actual_score=payload.actual_score,
        risk_threshold=payload.risk_threshold,
    )
    return result
