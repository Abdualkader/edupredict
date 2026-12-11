"""CSV Validation and Standardization Engine for EduPredict"""

import io
import re
from typing import Dict, Any, List, Optional, Tuple
import pandas as pd

from app.ml.constants import (
    ALL_FEATURES,
    NUMERICAL_FEATURES,
    CATEGORICAL_FEATURES,
    DEFAULT_TARGET,
)

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

NUMERICAL_BOUNDS = {
    "Hours_Studied": (0, 100),
    "Attendance": (0, 100),
    "Sleep_Hours": (0, 24),
    "Previous_Scores": (0, 100),
    "Tutoring_Sessions": (0, 25),
    "Physical_Activity": (0, 25),
}

ALLOWED_CATEGORIES = {
    "Parental_Involvement": {"low", "medium", "high"},
    "Access_to_Resources": {"low", "medium", "high"},
    "Extracurricular_Activities": {"no", "yes"},
    "Motivation_Level": {"low", "medium", "high"},
    "Internet_Access": {"no", "yes"},
    "Family_Income": {"low", "medium", "high"},
    "Teacher_Quality": {"low", "medium", "high"},
    "School_Type": {"public", "private"},
    "Peer_Influence": {"negative", "neutral", "positive"},
    "Learning_Disabilities": {"no", "yes"},
    "Parental_Education_Level": {"high school", "college", "postgraduate"},
    "Distance_from_Home": {"near", "moderate", "far"},
    "Gender": {"male", "female"},
}

CANONICAL_CATEGORIES = {
    "Parental_Involvement": {"low": "Low", "medium": "Medium", "high": "High"},
    "Access_to_Resources": {"low": "Low", "medium": "Medium", "high": "High"},
    "Extracurricular_Activities": {"no": "No", "yes": "Yes"},
    "Motivation_Level": {"low": "Low", "medium": "Medium", "high": "High"},
    "Internet_Access": {"no": "No", "yes": "Yes"},
    "Family_Income": {"low": "Low", "medium": "Medium", "high": "High"},
    "Teacher_Quality": {"low": "Low", "medium": "Medium", "high": "High"},
    "School_Type": {"public": "Public", "private": "Private"},
    "Peer_Influence": {"negative": "Negative", "neutral": "Neutral", "positive": "Positive"},
    "Learning_Disabilities": {"no": "No", "yes": "Yes"},
    "Parental_Education_Level": {
        "high school": "High School",
        "college": "College",
        "postgraduate": "Postgraduate",
    },
    "Distance_from_Home": {"near": "Near", "moderate": "Moderate", "far": "Far"},
    "Gender": {"male": "Male", "female": "Female"},
}

STUDENT_ID_ALIASES = [
    "studentid",
    "student_id",
    "external_student_id",
    "id",
    "student_number",
    "university_id",
    "رقم_الطالب",
    "الرقم_الجامعي",
]

ACTUAL_SCORE_ALIASES = [
    "exam_score",
    "actual_score",
    "actual_exam_score",
    "score",
    "final_score",
    "grade",
    "الدرجة_الفعلية",
    "درجة_الاختبار",
]


class CSVValidationResult:
    def __init__(
        self,
        is_valid: bool,
        total_rows: int,
        valid_rows: int,
        errors: List[str],
        warnings: List[str],
        recognized_features: List[str],
        missing_features: List[str],
        has_student_id: bool,
        student_id_column: Optional[str],
        has_actual_score: bool,
        actual_score_column: Optional[str],
        preview_rows: List[Dict[str, Any]],
        cleaned_df: Optional[pd.DataFrame] = None,
    ):
        self.is_valid = is_valid
        self.total_rows = total_rows
        self.valid_rows = valid_rows
        self.errors = errors
        self.warnings = warnings
        self.recognized_features = recognized_features
        self.missing_features = missing_features
        self.has_student_id = has_student_id
        self.student_id_column = student_id_column
        self.has_actual_score = has_actual_score
        self.actual_score_column = actual_score_column
        self.preview_rows = preview_rows
        self.cleaned_df = cleaned_df

    def to_dict(self) -> Dict[str, Any]:
        return {
            "is_valid": self.is_valid,
            "total_rows": self.total_rows,
            "valid_rows": self.valid_rows,
            "errors": self.errors,
            "warnings": self.warnings,
            "recognized_features": self.recognized_features,
            "missing_features": self.missing_features,
            "has_student_id": self.has_student_id,
            "student_id_column": self.student_id_column,
            "has_actual_score": self.has_actual_score,
            "actual_score_column": self.actual_score_column,
            "preview_rows": self.preview_rows,
        }


class CSVValidator:
    @staticmethod
    def _normalize_header(col_name: str) -> str:
        clean = col_name.strip()
        clean = re.sub(r"[\s\-]+", "_", clean)
        return clean

    @classmethod
    def parse_and_validate(
        cls,
        content: bytes,
        file_name: str = "uploaded_file.csv",
    ) -> CSVValidationResult:
        errors: List[str] = []
        warnings: List[str] = []

        if len(content) > MAX_FILE_SIZE_BYTES:
            errors.append(f"File size exceeds limit of {MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB.")
            return CSVValidationResult(
                is_valid=False,
                total_rows=0,
                valid_rows=0,
                errors=errors,
                warnings=warnings,
                recognized_features=[],
                missing_features=ALL_FEATURES,
                has_student_id=False,
                student_id_column=None,
                has_actual_score=False,
                actual_score_column=None,
                preview_rows=[],
            )

        # Try various encodings: utf-8-sig (handles Excel BOM), utf-8, latin-1
        df: Optional[pd.DataFrame] = None
        for enc in ["utf-8-sig", "utf-8", "latin-1", "cp1256"]:
            try:
                df = pd.read_csv(io.BytesIO(content), encoding=enc)
                break
            except Exception:
                continue

        if df is None:
            errors.append("Failed to parse file as CSV. Please ensure the file is a standard comma-separated text file.")
            return CSVValidationResult(
                is_valid=False,
                total_rows=0,
                valid_rows=0,
                errors=errors,
                warnings=warnings,
                recognized_features=[],
                missing_features=ALL_FEATURES,
                has_student_id=False,
                student_id_column=None,
                has_actual_score=False,
                actual_score_column=None,
                preview_rows=[],
            )

        if df.empty:
            errors.append("Uploaded CSV file is empty (contains no data rows).")
            return CSVValidationResult(
                is_valid=False,
                total_rows=0,
                valid_rows=0,
                errors=errors,
                warnings=warnings,
                recognized_features=[],
                missing_features=ALL_FEATURES,
                has_student_id=False,
                student_id_column=None,
                has_actual_score=False,
                actual_score_column=None,
                preview_rows=[],
            )

        # Normalize column map
        normalized_cols: Dict[str, str] = {}
        for original_col in df.columns:
            cleaned = cls._normalize_header(str(original_col))
            normalized_cols[cleaned.lower()] = original_col

        # Map to canonical ALL_FEATURES
        feature_rename_map: Dict[str, str] = {}
        recognized_features: List[str] = []
        missing_features: List[str] = []

        for canonical_feat in ALL_FEATURES:
            feat_lower = canonical_feat.lower()
            if feat_lower in normalized_cols:
                original = normalized_cols[feat_lower]
                feature_rename_map[original] = canonical_feat
                recognized_features.append(canonical_feat)
            else:
                missing_features.append(canonical_feat)

        # Detect Student ID column
        student_id_col: Optional[str] = None
        for alias in STUDENT_ID_ALIASES:
            if alias in normalized_cols:
                student_id_col = normalized_cols[alias]
                break

        # Detect Actual Score column
        actual_score_col: Optional[str] = None
        for alias in ACTUAL_SCORE_ALIASES:
            if alias in normalized_cols:
                actual_score_col = normalized_cols[alias]
                break

        if missing_features:
            errors.append(
                f"Missing required feature columns ({len(missing_features)}/{len(ALL_FEATURES)}): "
                f"{', '.join(missing_features)}"
            )

        if errors:
            return CSVValidationResult(
                is_valid=False,
                total_rows=len(df),
                valid_rows=0,
                errors=errors,
                warnings=warnings,
                recognized_features=recognized_features,
                missing_features=missing_features,
                has_student_id=student_id_col is not None,
                student_id_column=student_id_col,
                has_actual_score=actual_score_col is not None,
                actual_score_column=actual_score_col,
                preview_rows=[],
            )

        # Rename columns in working DataFrame copy
        working_df = df.copy()
        working_df = working_df.rename(columns=feature_rename_map)

        # Validate values row by row
        row_errors: List[str] = []
        clean_rows: List[int] = []

        for idx, row in working_df.iterrows():
            row_num = idx + 2  # 1-based index including CSV header
            row_valid = True

            # Check Numerical Bounds
            for num_feat in NUMERICAL_FEATURES:
                val = row[num_feat]
                if pd.isna(val):
                    # Will be imputed by pipeline, but record warning if entire batch missing
                    continue
                try:
                    num_val = float(val)
                    low, high = NUMERICAL_BOUNDS[num_feat]
                    if num_val < low or num_val > high:
                        if len(row_errors) < 15:
                            row_errors.append(
                                f"Row {row_num}: Column '{num_feat}' has value {num_val} out of allowed range [{low}, {high}]."
                            )
                        row_valid = False
                except (ValueError, TypeError):
                    if len(row_errors) < 15:
                        row_errors.append(f"Row {row_num}: Column '{num_feat}' contains non-numeric value '{val}'.")
                    row_valid = False

            # Check and Normalize Categorical
            for cat_feat in CATEGORICAL_FEATURES:
                val = row[cat_feat]
                if pd.isna(val):
                    continue
                val_str = str(val).strip().lower()
                allowed = ALLOWED_CATEGORIES[cat_feat]
                if val_str not in allowed:
                    if len(row_errors) < 15:
                        allowed_list = sorted(list(CANONICAL_CATEGORIES[cat_feat].values()))
                        row_errors.append(
                            f"Row {row_num}: Column '{cat_feat}' contains invalid value '{val}'. Allowed: {allowed_list}"
                        )
                    row_valid = False
                else:
                    # Normalize in-place to canonical casing
                    working_df.at[idx, cat_feat] = CANONICAL_CATEGORIES[cat_feat][val_str]

            if row_valid:
                clean_rows.append(idx)

        total_rows = len(working_df)
        valid_rows = len(clean_rows)

        if row_errors:
            if len(row_errors) >= 15:
                row_errors.append("Additional row validation errors omitted...")
            errors.extend(row_errors)

        is_valid = len(errors) == 0 and valid_rows > 0

        # Construct Preview Rows
        preview_sample = working_df.head(5).copy()
        # Ensure all preview fields are JSON serializable
        preview_rows = preview_sample.fillna("").to_dict(orient="records")

        return CSVValidationResult(
            is_valid=is_valid,
            total_rows=total_rows,
            valid_rows=valid_rows,
            errors=errors,
            warnings=warnings,
            recognized_features=recognized_features,
            missing_features=missing_features,
            has_student_id=student_id_col is not None,
            student_id_column=student_id_col,
            has_actual_score=actual_score_col is not None,
            actual_score_column=actual_score_col,
            preview_rows=preview_rows,
            cleaned_df=working_df if is_valid else None,
        )

    @classmethod
    def generate_csv_template(cls, include_sample_rows: bool = True) -> str:
        """
        Generates a standard CSV template string containing StudentID,
        all 19 feature columns, and optional Exam_Score.
        """
        columns = ["StudentID"] + ALL_FEATURES + [DEFAULT_TARGET]
        sample_rows = [
            {
                "StudentID": "STU1001",
                "Hours_Studied": 23,
                "Attendance": 85,
                "Parental_Involvement": "High",
                "Access_to_Resources": "High",
                "Extracurricular_Activities": "Yes",
                "Sleep_Hours": 7,
                "Previous_Scores": 80,
                "Motivation_Level": "High",
                "Internet_Access": "Yes",
                "Tutoring_Sessions": 1,
                "Family_Income": "Medium",
                "Teacher_Quality": "High",
                "School_Type": "Public",
                "Peer_Influence": "Positive",
                "Physical_Activity": 3,
                "Learning_Disabilities": "No",
                "Parental_Education_Level": "College",
                "Distance_from_Home": "Near",
                "Gender": "Male",
                "Exam_Score": 75,
            },
            {
                "StudentID": "STU1002",
                "Hours_Studied": 12,
                "Attendance": 65,
                "Parental_Involvement": "Low",
                "Access_to_Resources": "Low",
                "Extracurricular_Activities": "No",
                "Sleep_Hours": 6,
                "Previous_Scores": 58,
                "Motivation_Level": "Low",
                "Internet_Access": "No",
                "Tutoring_Sessions": 0,
                "Family_Income": "Low",
                "Teacher_Quality": "Medium",
                "School_Type": "Public",
                "Peer_Influence": "Negative",
                "Physical_Activity": 1,
                "Learning_Disabilities": "Yes",
                "Parental_Education_Level": "High School",
                "Distance_from_Home": "Far",
                "Gender": "Female",
                "Exam_Score": 60,
            },
        ]
        
        df = pd.DataFrame(sample_rows if include_sample_rows else [], columns=columns)
        return df.to_csv(index=False)

