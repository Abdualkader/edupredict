"""EduPredict Machine Learning Feature Definitions and Constants"""

NUMERICAL_FEATURES = [
    "Hours_Studied",
    "Attendance",
    "Sleep_Hours",
    "Previous_Scores",
    "Tutoring_Sessions",
    "Physical_Activity",
]

CATEGORICAL_FEATURES = [
    "Parental_Involvement",
    "Access_to_Resources",
    "Extracurricular_Activities",
    "Motivation_Level",
    "Internet_Access",
    "Family_Income",
    "Teacher_Quality",
    "School_Type",
    "Peer_Influence",
    "Learning_Disabilities",
    "Parental_Education_Level",
    "Distance_from_Home",
    "Gender",
]

ALL_FEATURES = NUMERICAL_FEATURES + CATEGORICAL_FEATURES

DEFAULT_TARGET = "Exam_Score"
DEFAULT_RANDOM_STATE = 42
DEFAULT_RISK_THRESHOLD = 65.0

MODEL_NAMES = [
    "linear_regression",
    "decision_tree",
    "random_forest",
]

MODEL_DISPLAY_NAMES = {
    "linear_regression": "Linear Regression",
    "decision_tree": "Decision Tree Regressor",
    "random_forest": "Random Forest Regressor",
}
