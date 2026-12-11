"""System Settings and Global Configuration Endpoints"""

from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_user_optional
from app.core.config import settings as app_settings
from app.models.system_setting import SystemSetting
from app.models.user import User, UserRole
from app.schemas.setting import SettingsResponse, SettingItem, SettingsUpdateRequest

router = APIRouter()


@router.get("", response_model=SettingsResponse, summary="Get All System Settings")
def get_system_settings(db: Session = Depends(get_db)):
    """
    Returns current system configurations (risk threshold, target variable, default model).
    """
    db_settings = db.query(SystemSetting).all()
    settings_dict: Dict[str, str] = {s.key: s.value for s in db_settings}

    # Ensure baseline defaults exist
    if "risk_threshold" not in settings_dict:
        settings_dict["risk_threshold"] = str(app_settings.DEFAULT_RISK_THRESHOLD)
    if "target_variable" not in settings_dict:
        settings_dict["target_variable"] = app_settings.TARGET_VARIABLE
    if "default_model" not in settings_dict:
        settings_dict["default_model"] = "linear_regression"

    items = [
        SettingItem(
            key=s.key,
            value=s.value,
            description=s.description,
        )
        for s in db_settings
    ]

    return SettingsResponse(settings=settings_dict, items=items)


@router.put("", response_model=SettingsResponse, summary="Update System Configurations")
def update_system_settings(
    payload: SettingsUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional),
):
    """
    Updates system configurations (Admin authorized, with dev fallback).
    """
    if current_user and current_user.role != UserRole.ADMIN.value:
        # If authenticated but not admin
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only administrators are authorized to update system settings.",
        )

    updates = {}
    if payload.risk_threshold is not None:
        updates["risk_threshold"] = str(payload.risk_threshold)
    if payload.default_model is not None:
        updates["default_model"] = payload.default_model
    if payload.target_variable is not None:
        updates["target_variable"] = payload.target_variable
    if payload.allow_self_registration is not None:
        updates["allow_self_registration"] = "true" if payload.allow_self_registration else "false"

    for k, v in updates.items():
        existing = db.query(SystemSetting).filter(SystemSetting.key == k).first()
        if existing:
            existing.value = v
        else:
            new_setting = SystemSetting(key=k, value=v, description=f"System setting for {k}")
            db.add(new_setting)

    db.commit()

    # Re-fetch
    return get_system_settings(db=db)
