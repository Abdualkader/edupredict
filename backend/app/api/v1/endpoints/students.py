"""At-Risk Students and Academic Early Warning Endpoints"""

import io
import pandas as pd
from typing import Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user
from app.models.user import User, UserRole
from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.core.config import settings
from sqlalchemy import desc
from app.schemas.at_risk import PaginatedAtRiskResponse
from app.services.at_risk_service import AtRiskService

router = APIRouter()


@router.get(
    "/at-risk",
    response_model=PaginatedAtRiskResponse,
    summary="Get Registry of At-Risk Students with Risk Drivers & Interventions",
)
def get_at_risk_students(
    session_id: Optional[int] = Query(None, description="Filter by specific prediction session ID"),
    severity: Optional[str] = Query("all", description="Filter by severity: 'critical', 'moderate', or 'all'"),
    search: Optional[str] = Query(None, description="Search by Student ID"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
):
    """
    Returns an academic early warning registry of all students falling below the risk threshold,
    including automated diagnosis of primary risk factors and recommended interventions.
    """
    return AtRiskService.get_at_risk_students_paginated(
        db=db,
        session_id=session_id,
        severity_filter=severity,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/at-risk/export", summary="Export At-Risk Registry to CSV")
def export_at_risk_students_csv(
    session_id: Optional[int] = Query(None, description="Filter by session ID"),
    severity: Optional[str] = Query("all", description="Filter by severity"),
    db: Session = Depends(get_db),
):
    """
    Generates and streams a downloadable CSV of all at-risk students with their
    diagnosed risk factors and tailored academic interventions.
    """
    res = AtRiskService.get_at_risk_students_paginated(
        db=db,
        session_id=session_id,
        severity_filter=severity,
        search=None,
        page=1,
        page_size=10000,
    )

    rows = []
    for s in res.students:
        rows.append({
            "StudentID": s.external_student_id,
            "Session_ID": s.session_id,
            "File_Name": s.file_name,
            "Predicted_Score": s.predicted_score,
            "Risk_Threshold": s.risk_threshold,
            "Severity": s.severity_label,
            "Attendance_Pct": s.input_features.get("Attendance", ""),
            "Study_Hours_Weekly": s.input_features.get("Hours_Studied", ""),
            "Previous_Scores": s.input_features.get("Previous_Scores", ""),
            "Primary_Risk_Factors": " | ".join(s.risk_factors),
            "Recommended_Interventions": " | ".join(s.recommended_interventions),
            "Date_Recorded": s.created_at.strftime("%Y-%m-%d %H:%M"),
        })

    if rows:
        df = pd.DataFrame(rows)
    else:
        df = pd.DataFrame(columns=[
            "StudentID", "External_ID", "Predicted_Score", "Actual_Score",
            "Risk_Threshold", "Severity", "Attendance_Pct", "Study_Hours_Weekly",
            "Previous_Scores", "Primary_Risk_Factors", "Recommended_Interventions", "Date_Recorded"
        ])
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    csv_bytes = stream.getvalue().encode("utf-8-sig")

    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=EduPredict_At_Risk_Registry.csv"
        },
    )


@router.get("/my-academic-standing", summary="Get Authenticated Student Academic Standing & Risk Diagnosis")
def get_my_academic_standing(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Returns personalized prediction results, academic habits, risk diagnosis,
    and instructor advisor contacts for the authenticated student.
    """
    lookup_id = current_user.student_id or "STU1002"

    # Search for matching student record in the database
    rec = (
        db.query(StudentRecord)
        .filter(StudentRecord.external_student_id == lookup_id)
        .order_by(desc(StudentRecord.created_at))
        .first()
    )

    threshold = settings.DEFAULT_RISK_THRESHOLD

    if rec and rec.prediction_results:
        latest_pred = rec.prediction_results[0]
        predicted_score = round(float(latest_pred.predicted_score), 1)
        actual_score = round(float(latest_pred.actual_score), 1) if latest_pred.actual_score is not None else None
        features = rec.input_features or {}
        is_at_risk = latest_pred.is_at_risk
        severity, severity_label, risk_factors, interventions = AtRiskService.diagnose_risk(
            features=features,
            predicted_score=predicted_score,
            risk_threshold=threshold,
        )
    else:
        # Realistic profile for student demo account
        features = {
            "Hours_Studied": 12,
            "Attendance": 65,
            "Sleep_Hours": 6,
            "Previous_Scores": 58,
            "Tutoring_Sessions": 0,
            "Physical_Activity": 1,
            "Parental_Involvement": "Low",
            "Access_to_Resources": "Low",
            "Extracurricular_Activities": "No",
            "Motivation_Level": "Low",
            "Internet_Access": "No",
            "Family_Income": "Low",
            "Teacher_Quality": "Medium",
            "School_Type": "Public",
            "Peer_Influence": "Negative",
            "Learning_Disabilities": "Yes",
            "Parental_Education_Level": "High School",
            "Distance_from_Home": "Far",
            "Gender": "Male",
        }
        predicted_score = 58.5
        actual_score = 60.0
        is_at_risk = True
        severity, severity_label, risk_factors, interventions = AtRiskService.diagnose_risk(
            features=features,
            predicted_score=predicted_score,
            risk_threshold=threshold,
        )

    # Find the primary instructor to contact
    instructor = (
        db.query(User)
        .filter(User.role == UserRole.INSTRUCTOR.value, User.is_active == True)
        .first()
    )
    if not instructor:
        instructor = (
            db.query(User)
            .filter(User.role == UserRole.ADVISOR.value, User.is_active == True)
            .first()
        )

    return {
        "student_id": lookup_id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "predicted_score": predicted_score,
        "actual_score": actual_score,
        "risk_threshold": threshold,
        "is_at_risk": is_at_risk,
        "severity": severity,
        "severity_label": severity_label,
        "features": features,
        "risk_factors": risk_factors,
        "recommended_interventions": interventions,
        "primary_instructor": {
            "id": instructor.id if instructor else None,
            "full_name": instructor.full_name if instructor else "أستاذ المقرر",
            "email": instructor.email if instructor else "instructor@edupredict.edu",
            "role": instructor.role if instructor else "INSTRUCTOR",
        } if instructor else None,
    }

