"""At-Risk Student Diagnostic and Intervention Recommendation Engine"""

import math
from typing import Dict, Any, List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc

from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.models.prediction_session import PredictionSession
from app.schemas.at_risk import (
    AtRiskStudentItem,
    AtRiskSummary,
    PaginatedAtRiskResponse,
    RiskFactorMetric,
)


class AtRiskService:
    @staticmethod
    def diagnose_risk(
        features: Dict[str, Any],
        predicted_score: float,
        risk_threshold: float,
    ) -> Tuple[str, str, List[str], List[str]]:
        """
        Diagnoses primary risk drivers and generates personalized academic interventions.
        Returns: (severity, severity_label, risk_factors, recommended_interventions)
        """
        risk_factors: List[str] = []
        interventions: List[str] = []

        attendance = features.get("Attendance")
        hours_studied = features.get("Hours_Studied")
        previous_scores = features.get("Previous_Scores")
        tutoring_sessions = features.get("Tutoring_Sessions")
        access_to_resources = str(features.get("Access_to_Resources", "")).lower()
        motivation_level = str(features.get("Motivation_Level", "")).lower()
        learning_disabilities = str(features.get("Learning_Disabilities", "")).lower()
        sleep_hours = features.get("Sleep_Hours")

        # 1. Attendance Check
        if attendance is not None:
            att_val = float(attendance)
            if att_val < 70:
                risk_factors.append(f"نسبة حضور متدنية جداً ({att_val}%)")
                interventions.append("إصدار إنذار أكاديمي رسمي واستدعاء عاجل لمراجعة أسباب الغياب")
            elif att_val < 80:
                risk_factors.append(f"تراجع نسبة الحضور ({att_val}%)")
                interventions.append("متابعة أسبوعية لسجل الحضور وإشعار المرشد الأكاديمي")

        # 2. Hours Studied Check
        if hours_studied is not None:
            hours_val = float(hours_studied)
            if hours_val < 12:
                risk_factors.append(f"ساعات استذكار أسبوعية ضعيفة ({hours_val} س/أسبوع)")
                interventions.append("وضع خطة تنظيم وقت دراسية وجدول ملزم لا يقل عن 18 ساعة أسبوعياً")
            elif hours_val < 18:
                risk_factors.append(f"ساعات استذكار غير كافية ({hours_val} س/أسبوع)")
                interventions.append("توجيه الطالب لمهارات الاستذكار الفعال وإدارة الوقت")

        # 3. Previous Academic History
        if previous_scores is not None:
            prev_val = float(previous_scores)
            if prev_val < 60:
                risk_factors.append(f"ضعف حاد في درجات الاختبارات السابقة ({prev_val} درجة)")
                interventions.append("إلحاق الطالب بدروس تقوية إلزامية في المقررات الأساسية")
            elif prev_val < 70:
                risk_factors.append(f"تحصيل دراسي سابق متواضع ({prev_val} درجة)")
                interventions.append("توفير اختبارات تجريبية وتمارين تدريبية للمقرر")

        # 4. Learning Disabilities
        if learning_disabilities in ("yes", "نعم"):
            risk_factors.append("وجود صعوبات تعلم معلنة")
            interventions.append("توفير الدعم المساند من مركز الدعم الأكاديمي وتمديد وقت الاختبارات")

        # 5. Access to Learning Resources
        if access_to_resources in ("low", "منخفض"):
            risk_factors.append("محدودية الوصول لمصادر التعلم والمراجع")
            interventions.append("منح وصول مجاني للمكتبة الرقمية وإعارة جهاز تعليمي عبر الكلية")

        # 6. Motivation & Engagement
        if motivation_level in ("low", "منخفض"):
            risk_factors.append("انخفاض مستوى الحافز والشغف الدراسي")
            interventions.append("جلسة إرشاد وتوجيه نفسي وأكاديمي فردية لتحديد أهداف التحصيل")

        # 7. Tutoring Sessions
        if tutoring_sessions is not None and float(tutoring_sessions) == 0:
            risk_factors.append("عدم حضور أي جلسات إرشاد أو تقوية خارجية")
            interventions.append("تسجيل في برنامج الإرشاد الأقراني (Peer Tutoring)")

        # 8. Sleep Hours Irregularity
        if sleep_hours is not None:
            sleep_val = float(sleep_hours)
            if sleep_val < 5 or sleep_val > 10:
                risk_factors.append(f"اضطراب عادات النوم ({sleep_val} ساعات/يوم)")
                interventions.append("توعية الطالب بنمط الحياة الصحي وأثره على التركيز الذهني")

        if not risk_factors:
            risk_factors.append("أداء متأرجح قريب من الحد الأدنى للنجاح")
            interventions.append("متابعة الأداء في الاختبارات الدورية القادمة")

        # Determine Severity Level
        # Critical if predicted score < 60 or (score < threshold and attendance < 70)
        is_critical = predicted_score < 60.0 or (
            attendance is not None and float(attendance) < 70.0
        )

        severity = "critical" if is_critical else "moderate"
        severity_label = "حرجة جداً (تدخل فوري)" if is_critical else "متوسطة (متابعة وإرشاد)"

        return severity, severity_label, risk_factors, interventions

    @classmethod
    def get_at_risk_students_paginated(
        cls,
        db: Session,
        session_id: Optional[int] = None,
        severity_filter: Optional[str] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedAtRiskResponse:
        """
        Retrieves, evaluates, filters, and paginates at-risk students across sessions.
        """
        query = (
            db.query(StudentRecord, PredictionResult, PredictionSession)
            .join(PredictionResult, PredictionResult.student_record_id == StudentRecord.id)
            .join(PredictionSession, PredictionSession.id == StudentRecord.prediction_session_id)
            .filter(PredictionResult.is_at_risk == True)
        )

        if session_id:
            query = query.filter(StudentRecord.prediction_session_id == session_id)

        if search:
            search_term = f"%{search.strip()}%"
            query = query.filter(StudentRecord.external_student_id.ilike(search_term))

        all_records = query.order_by(asc(PredictionResult.predicted_score)).all()

        # Diagnose each student and build items
        items: List[AtRiskStudentItem] = []
        factor_counts: Dict[str, int] = {
            "attendance": 0,
            "study_hours": 0,
            "previous_scores": 0,
            "resources": 0,
            "motivation": 0,
            "tutoring": 0,
            "disabilities": 0,
        }

        critical_count = 0
        moderate_count = 0
        score_sum = 0.0

        for rec, res, sess in all_records:
            features = rec.input_features if isinstance(rec.input_features, dict) else {}
            sev, sev_lbl, factors, interventions = cls.diagnose_risk(
                features=features,
                predicted_score=res.predicted_score,
                risk_threshold=sess.risk_threshold,
            )

            # Apply severity filter if requested
            if severity_filter and severity_filter.lower() != "all":
                if sev != severity_filter.lower():
                    continue

            if sev == "critical":
                critical_count += 1
            else:
                moderate_count += 1

            score_sum += res.predicted_score

            # Tally common risk factor categories
            att = features.get("Attendance")
            if att is not None and float(att) < 75:
                factor_counts["attendance"] += 1

            hrs = features.get("Hours_Studied")
            if hrs is not None and float(hrs) < 15:
                factor_counts["study_hours"] += 1

            prev = features.get("Previous_Scores")
            if prev is not None and float(prev) < 65:
                factor_counts["previous_scores"] += 1

            if str(features.get("Access_to_Resources", "")).lower() in ("low", "منخفض"):
                factor_counts["resources"] += 1

            if str(features.get("Motivation_Level", "")).lower() in ("low", "منخفض"):
                factor_counts["motivation"] += 1

            if features.get("Tutoring_Sessions") == 0:
                factor_counts["tutoring"] += 1

            if str(features.get("Learning_Disabilities", "")).lower() in ("yes", "نعم"):
                factor_counts["disabilities"] += 1

            items.append(
                AtRiskStudentItem(
                    id=rec.id,
                    session_id=sess.id,
                    file_name=sess.file_name,
                    external_student_id=rec.external_student_id or f"STU-{rec.id}",
                    predicted_score=res.predicted_score,
                    risk_threshold=sess.risk_threshold,
                    severity=sev,
                    severity_label=sev_lbl,
                    risk_factors=factors,
                    recommended_interventions=interventions,
                    input_features=features,
                    created_at=res.created_at,
                )
            )

        total_filtered = len(items)
        avg_score = round(score_sum / total_filtered, 2) if total_filtered > 0 else 0.0

        # Build top risk factors metrics
        factor_labels = {
            "attendance": "انخفاض نسبة الحضور (<75%)",
            "study_hours": "قلة ساعات الاستذكار (<15 س/أسبوع)",
            "previous_scores": "ضعف التحصيل السابق (<65 درجة)",
            "resources": "نقص المراجع ومصادر التعلم",
            "motivation": "انخفاض الدافعية والشغف",
            "tutoring": "عدم الاستفادة من حصص التقوية",
            "disabilities": "صعوبات تعلم مشخصة",
        }

        top_factors: List[RiskFactorMetric] = []
        for f_key, count in sorted(factor_counts.items(), key=lambda x: x[1], reverse=True):
            if count > 0 and total_filtered > 0:
                pct = round((count / total_filtered) * 100, 1)
                top_factors.append(
                    RiskFactorMetric(
                        factor_key=f_key,
                        factor_label=factor_labels.get(f_key, f_key),
                        student_count=count,
                        percentage=pct,
                    )
                )

        summary = AtRiskSummary(
            total_at_risk=total_filtered,
            critical_count=critical_count,
            moderate_count=moderate_count,
            average_score=avg_score,
            top_risk_factors=top_factors[:5],
        )

        total_pages = max(1, math.ceil(total_filtered / page_size))
        start_idx = (page - 1) * page_size
        end_idx = start_idx + page_size
        paginated_students = items[start_idx:end_idx]

        return PaginatedAtRiskResponse(
            summary=summary,
            total=total_filtered,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
            students=paginated_students,
        )

