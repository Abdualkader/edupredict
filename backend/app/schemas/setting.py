"""Schemas for System Settings and Configuration Management"""

from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field


class SettingItem(BaseModel):
    key: str
    value: str
    description: Optional[str] = None

    model_config = {"from_attributes": True}


class SettingsResponse(BaseModel):
    settings: Dict[str, str]
    items: List[SettingItem]


class SettingsUpdateRequest(BaseModel):
    risk_threshold: Optional[float] = Field(None, ge=40.0, le=90.0, description="Default risk threshold score")
    default_model: Optional[str] = Field(None, description="Default ML model name")
    target_variable: Optional[str] = Field(None, description="Active target variable name")
    allow_self_registration: Optional[bool] = Field(None, description="Allow new accounts self-registration")
