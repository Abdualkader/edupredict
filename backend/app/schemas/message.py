"""Message Pydantic Schemas for Academic Guidance & Messaging"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class MessageCreate(BaseModel):
    recipient_id: int = Field(..., description="Target recipient User ID")
    content: str = Field(..., min_length=1, max_length=2000, description="Message text content")
    subject: Optional[str] = Field(None, max_length=200, description="Optional academic topic or subject")
    student_record_id: Optional[int] = Field(None, description="Optional linked student record ID for context")


class MessageResponse(BaseModel):
    id: int
    sender_id: int
    recipient_id: int
    student_record_id: Optional[int] = None
    subject: Optional[str] = None
    content: str
    is_read: bool
    created_at: datetime

    # Denormalized sender/recipient display info
    sender_name: Optional[str] = None
    sender_role: Optional[str] = None
    recipient_name: Optional[str] = None
    recipient_role: Optional[str] = None

    model_config = {"from_attributes": True}


class ConversationSummary(BaseModel):
    other_user_id: int
    other_user_name: str
    other_user_role: str
    other_user_email: str
    student_id: Optional[str] = None
    last_message: str
    last_message_at: datetime
    last_sender_id: int
    unread_count: int
    predicted_score: Optional[float] = None
    is_at_risk: Optional[bool] = None
    severity: Optional[str] = None


class UnreadCountResponse(BaseModel):
    unread_count: int
