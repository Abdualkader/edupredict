"""Student Input and Feature Schemas"""

from typing import Optional
from pydantic import BaseModel, Field


class StudentInput(BaseModel):
    Hours_Studied: int = Field(..., ge=0, le=100, description="Number of hours studied per week")
    Attendance: int = Field(..., ge=0, le=100, description="Attendance percentage (0-100)")
    Parental_Involvement: str = Field(..., description="Level of parental involvement (Low, Medium, High)")
    Access_to_Resources: str = Field(..., description="Access to learning resources (Low, Medium, High)")
    Extracurricular_Activities: str = Field(..., description="Participation in extracurriculars (Yes, No)")
    Sleep_Hours: int = Field(..., ge=0, le=24, description="Average sleep hours per night")
    Previous_Scores: int = Field(..., ge=0, le=100, description="Previous exam scores")
    Motivation_Level: str = Field(..., description="Student motivation level (Low, Medium, High)")
    Internet_Access: str = Field(..., description="Internet access at home (Yes, No)")
    Tutoring_Sessions: int = Field(..., ge=0, le=20, description="Tutoring sessions per month")
    Family_Income: str = Field(..., description="Family income bracket (Low, Medium, High)")
    Teacher_Quality: Optional[str] = Field("Medium", description="Teacher quality (Low, Medium, High)")
    School_Type: str = Field(..., description="School type (Public, Private)")
    Peer_Influence: str = Field(..., description="Peer influence (Positive, Neutral, Negative)")
    Physical_Activity: int = Field(..., ge=0, le=20, description="Physical activity hours per week")
    Learning_Disabilities: str = Field(..., description="Learning disabilities presence (Yes, No)")
    Parental_Education_Level: Optional[str] = Field("High School", description="Parental education (High School, College, Postgraduate)")
    Distance_from_Home: Optional[str] = Field("Near", description="Distance from home (Near, Moderate, Far)")
    Gender: str = Field(..., description="Student gender (Male, Female)")

    model_config = {
        "json_schema_extra": {
            "example": {
                "Hours_Studied": 23,
                "Attendance": 84,
                "Parental_Involvement": "Low",
                "Access_to_Resources": "High",
                "Extracurricular_Activities": "No",
                "Sleep_Hours": 7,
                "Previous_Scores": 73,
                "Motivation_Level": "Low",
                "Internet_Access": "Yes",
                "Tutoring_Sessions": 0,
                "Family_Income": "Low",
                "Teacher_Quality": "Medium",
                "School_Type": "Public",
                "Peer_Influence": "Positive",
                "Physical_Activity": 3,
                "Learning_Disabilities": "No",
                "Parental_Education_Level": "High School",
                "Distance_from_Home": "Near",
                "Gender": "Male"
            }
        }
    }


class StudentEvaluationUpdate(BaseModel):
    status_preset: Optional[str] = Field(
        None,
        description="Optional quick preset: 'safe', 'moderate', or 'critical'",
    )
    Hours_Studied: Optional[int] = Field(None, ge=0, le=100)
    Attendance: Optional[int] = Field(None, ge=0, le=100)
    Previous_Scores: Optional[int] = Field(None, ge=0, le=100)
    Tutoring_Sessions: Optional[int] = Field(None, ge=0, le=20)
    Sleep_Hours: Optional[int] = Field(None, ge=0, le=24)
    Motivation_Level: Optional[str] = None
    Access_to_Resources: Optional[str] = None
    Learning_Disabilities: Optional[str] = None
    risk_threshold: Optional[float] = Field(None, ge=0.0, le=100.0)
