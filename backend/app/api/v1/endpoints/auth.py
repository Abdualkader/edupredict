"""Authentication & User Profile Endpoints"""

from typing import Any
from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user, RoleChecker
from app.core.security import verify_password, hash_password, create_access_token
from app.core.errors import AuthenticationError, EduPredictException
from app.models.user import User, UserRole
from app.schemas.user import UserLogin, UserCreate, UserResponse, Token

router = APIRouter()


@router.post("/login", response_model=Token, summary="User Login & JWT Token Generation")
def login(
    payload: UserLogin,
    db: Session = Depends(get_db)
) -> Any:
    """
    Authenticates user via email and password, returning a signed JWT access token.
    """
    user = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise AuthenticationError("Incorrect email or password.")
    if not user.is_active:
        raise AuthenticationError("User account is inactive.")

    access_token = create_access_token(subject=user.id, role=user.role)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user,
    }


@router.get("/me", response_model=UserResponse, summary="Get Current Authenticated User")
def get_current_user_profile(
    current_user: User = Depends(get_current_active_user)
) -> Any:
    """
    Returns full profile details for the currently authenticated user.
    """
    return current_user


@router.post("/seed-admin", response_model=UserResponse, summary="Development Endpoint to Seed Initial Admin")
def seed_initial_admin(
    payload: UserCreate,
    db: Session = Depends(get_db)
) -> Any:
    """
    Creates the first administrator account if no admin exists yet.
    """
    existing_admin = db.query(User).filter(User.role == UserRole.ADMIN.value).first()
    if existing_admin:
        raise EduPredictException(
            "An administrator account already exists. Please use admin credentials or standard user registration.",
            status_code=status.HTTP_400_BAD_REQUEST
        )

    existing_email = db.query(User).filter(User.email == payload.email.lower().strip()).first()
    if existing_email:
        raise EduPredictException("Email address is already in use.", status_code=status.HTTP_400_BAD_REQUEST)

    new_admin = User(
        full_name=payload.full_name,
        email=payload.email.lower().strip(),
        password_hash=hash_password(payload.password),
        role=UserRole.ADMIN.value,
        is_active=True,
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)
    return new_admin


@router.get("/admin-only-test", summary="Admin-guarded test endpoint for RBAC verification")
def admin_only_test(
    current_user: User = Depends(RoleChecker([UserRole.ADMIN]))
):
    return {
        "message": f"Welcome Admin {current_user.full_name}! Authorization verified.",
        "role": current_user.role,
    }
