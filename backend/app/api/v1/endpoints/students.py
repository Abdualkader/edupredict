"""At-Risk Students and Academic Early Warning Endpoints"""

import io
import pandas as pd
from typing import Optional
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user, RoleChecker
from app.models.user import User, UserRole
from app.models.prediction_session import PredictionSession
from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.core.config import settings
from sqlalchemy import desc
from app.ml.predictor import predictor_service
from app.schemas.at_risk import PaginatedAtRiskResponse
from app.schemas.student import StudentEvaluationUpdate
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


def _default_safe_features() -> dict:
    return {
        "Hours_Studied": 21,
        "Attendance": 88,
        "Sleep_Hours": 7,
        "Previous_Scores": 78,
        "Tutoring_Sessions": 1,
        "Physical_Activity": 3,
        "Parental_Involvement": "Medium",
        "Access_to_Resources": "High",
        "Extracurricular_Activities": "Yes",
        "Motivation_Level": "High",
        "Internet_Access": "Yes",
        "Family_Income": "Medium",
        "Teacher_Quality": "High",
        "School_Type": "Public",
        "Peer_Influence": "Positive",
        "Learning_Disabilities": "No",
        "Parental_Education_Level": "College",
        "Distance_from_Home": "Near",
        "Gender": "Male",
    }


def _preset_features(preset: str) -> dict:
    p = (preset or "safe").lower().strip()
    if p == "critical":
        return {
            "Hours_Studied": 10,
            "Attendance": 62,
            "Sleep_Hours": 5,
            "Previous_Scores": 54,
            "Tutoring_Sessions": 0,
            "Physical_Activity": 1,
            "Parental_Involvement": "Low",
            "Access_to_Resources": "Low",
            "Extracurricular_Activities": "No",
            "Motivation_Level": "Low",
            "Internet_Access": "No",
            "Family_Income": "Low",
            "Teacher_Quality": "Low",
            "School_Type": "Public",
            "Peer_Influence": "Negative",
            "Learning_Disabilities": "Yes",
            "Parental_Education_Level": "High School",
            "Distance_from_Home": "Far",
            "Gender": "Male",
        }
    if p == "moderate":
        return {
            "Hours_Studied": 15,
            "Attendance": 74,
            "Sleep_Hours": 6,
            "Previous_Scores": 64,
            "Tutoring_Sessions": 0,
            "Physical_Activity": 2,
            "Parental_Involvement": "Medium",
            "Access_to_Resources": "Low",
            "Extracurricular_Activities": "No",
            "Motivation_Level": "Medium",
            "Internet_Access": "Yes",
            "Family_Income": "Medium",
            "Teacher_Quality": "Medium",
            "School_Type": "Public",
            "Peer_Influence": "Neutral",
            "Learning_Disabilities": "No",
            "Parental_Education_Level": "High School",
            "Distance_from_Home": "Moderate",
            "Gender": "Male",
        }
    return _default_safe_features()


def _build_standing_payload(
    student_id: str,
    full_name: str,
    email: str,
    db: Session,
) -> dict:
    rec = (
        db.query(StudentRecord)
        .filter(StudentRecord.external_student_id == student_id)
        .order_by(desc(StudentRecord.created_at))
        .first()
    )

    threshold = settings.DEFAULT_RISK_THRESHOLD

    if rec and rec.prediction_results:
        latest_pred = rec.prediction_results[0]
        predicted_score = round(float(latest_pred.predicted_score), 1)
        actual_score = round(float(latest_pred.actual_score), 1) if latest_pred.actual_score is not None else None
        features = rec.input_features or {}
        is_at_risk = bool(latest_pred.is_at_risk)
        if is_at_risk:
            severity, severity_label, risk_factors, interventions = AtRiskService.diagnose_risk(
                features=features,
                predicted_score=predicted_score,
                risk_threshold=threshold,
            )
        else:
            severity = "safe"
            severity_label = "وضع أكاديمي آمن (مستقر)"
            risk_factors = ["لا توجد مؤشرات تعثر أكاديمي مرصودة حالياً"]
            interventions = [
                "الاستمرار على نفس مستوى الحضور والالتزام بساعات الاستذكار الأسبوعية",
                "الاستفادة من الموارد الإثرائية للحفاظ على التفوق الأكاديمي",
            ]
    elif student_id == "STU1002":
        # Realistic profile for legacy demo at-risk student account
        features = _preset_features("critical")
        features.update({"Hours_Studied": 12, "Attendance": 65, "Sleep_Hours": 6, "Previous_Scores": 58})
        predicted_score = 58.5
        actual_score = 60.0
        is_at_risk = True
        severity, severity_label, risk_factors, interventions = AtRiskService.diagnose_risk(
            features=features,
            predicted_score=predicted_score,
            risk_threshold=threshold,
        )
    else:
        # Newly created student accounts without a prior evaluation default to Safe/Stable instead of Critical
        features = _default_safe_features()
        predicted_score = 76.0
        actual_score = None
        is_at_risk = False
        severity = "safe"
        severity_label = "وضع أكاديمي آمن (مستقر)"
        risk_factors = ["لا توجد مؤشرات تعثر مرصودة — حالة افتراضية لحساب جديد"]
        interventions = [
            "الاستمرار بالانتظام في المحاضرات ومتابعة الأداء الأكاديمي",
            "يمكن للأستاذ أو المسؤول تحديث التقييم الفعلي في أي وقت",
        ]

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
        "student_id": student_id,
        "full_name": full_name,
        "email": email,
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
    return _build_standing_payload(
        student_id=lookup_id,
        full_name=current_user.full_name,
        email=current_user.email,
        db=db,
    )


@router.get("/{student_id}/standing", summary="Get Any Student Academic Standing (Staff Only)")
def get_student_standing_by_id(
    student_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.ADVISOR])),
):
    """Allows Admin/Instructor/Advisor to inspect a student's current academic standing and features."""
    user_rec = db.query(User).filter(User.student_id == student_id).first()
    return _build_standing_payload(
        student_id=student_id,
        full_name=user_rec.full_name if user_rec else student_id,
        email=user_rec.email if user_rec else "",
        db=db,
    )


@router.post("/{student_id}/evaluate", summary="Create or Update Student Academic Status (Staff Only)")
def evaluate_and_update_student_status(
    student_id: str,
    payload: StudentEvaluationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN, UserRole.INSTRUCTOR, UserRole.ADVISOR])),
):
    """
    Updates a student's academic indicators (or applies a safe/moderate/critical preset),
    runs the trained ML model to compute the new predicted score and risk classification,
    and saves/updates the StudentRecord & PredictionResult so Student Portal and At-Risk Center stay in sync.
    """
    clean_sid = student_id.strip()
    existing_rec = (
        db.query(StudentRecord)
        .filter(StudentRecord.external_student_id == clean_sid)
        .order_by(desc(StudentRecord.created_at))
        .first()
    )

    if payload.status_preset:
        features = _preset_features(payload.status_preset)
    elif existing_rec and isinstance(existing_rec.input_features, dict):
        features = dict(existing_rec.input_features)
    else:
        features = _default_safe_features()

    override_fields = (
        "Hours_Studied",
        "Attendance",
        "Previous_Scores",
        "Tutoring_Sessions",
        "Sleep_Hours",
        "Motivation_Level",
        "Access_to_Resources",
        "Learning_Disabilities",
    )
    for field in override_fields:
        val = getattr(payload, field)
        if val is not None:
            features[field] = val

    threshold = payload.risk_threshold if payload.risk_threshold is not None else settings.DEFAULT_RISK_THRESHOLD
    pred_out = predictor_service.predict_single(
        student_dict=features,
        model_name="linear_regression",
        risk_threshold=threshold,
    )

    predicted_score = float(pred_out["predicted_score"])
    is_at_risk = bool(pred_out["is_at_risk"])

    if existing_rec:
        existing_rec.input_features = features
        if existing_rec.prediction_results:
            pred_row = existing_rec.prediction_results[0]
            pred_row.predicted_score = predicted_score
            pred_row.is_at_risk = is_at_risk
            pred_row.model_name = "linear_regression"
        else:
            db.add(
                PredictionResult(
                    student_record_id=existing_rec.id,
                    model_name="linear_regression",
                    predicted_score=predicted_score,
                    is_at_risk=is_at_risk,
                )
            )
        db.flush()

        # Recompute parent session at_risk_count accurately
        parent_sess = (
            db.query(PredictionSession)
            .filter(PredictionSession.id == existing_rec.prediction_session_id)
            .first()
        )
        if parent_sess:
            sess_at_risk = (
                db.query(PredictionResult)
                .join(StudentRecord, PredictionResult.student_record_id == StudentRecord.id)
                .filter(
                    StudentRecord.prediction_session_id == parent_sess.id,
                    PredictionResult.is_at_risk == True,
                )
                .count()
            )
            parent_sess.at_risk_count = sess_at_risk
    else:
        manual_sess = (
            db.query(PredictionSession)
            .filter(PredictionSession.file_name == "Manual_Student_Evaluations.csv")
            .order_by(desc(PredictionSession.created_at))
            .first()
        )
        if not manual_sess:
            manual_sess = PredictionSession(
                user_id=current_user.id,
                file_name="Manual_Student_Evaluations.csv",
                model_name="linear_regression",
                target_name=settings.TARGET_VARIABLE,
                risk_threshold=threshold,
                total_students=0,
                at_risk_count=0,
            )
            db.add(manual_sess)
            db.flush()

        new_rec = StudentRecord(
            prediction_session_id=manual_sess.id,
            external_student_id=clean_sid,
            input_features=features,
        )
        db.add(new_rec)
        db.flush()

        db.add(
            PredictionResult(
                student_record_id=new_rec.id,
                model_name="linear_regression",
                predicted_score=predicted_score,
                is_at_risk=is_at_risk,
            )
        )
        manual_sess.total_students += 1
        if is_at_risk:
            manual_sess.at_risk_count += 1

    db.commit()

    user_rec = db.query(User).filter(User.student_id == clean_sid).first()
    return _build_standing_payload(
        student_id=clean_sid,
        full_name=user_rec.full_name if user_rec else clean_sid,
        email=user_rec.email if user_rec else "",
        db=db,
    )

