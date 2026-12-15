"""Authentication & User Profile Endpoints"""

from typing import Any, List
from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_active_user, RoleChecker
from app.core.security import verify_password, hash_password, create_access_token
from app.core.errors import AuthenticationError, EduPredictException, NotFoundError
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


@router.get("/users", response_model=List[UserResponse], summary="List All Users (Admin Only)")
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN])),
) -> Any:
    """Returns all registered user accounts (students, instructors, advisors, admins)."""
    return db.query(User).order_by(User.id.asc()).all()


@router.post(
    "/users",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create New Student or Faculty Account (Admin Only)",
)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN])),
) -> Any:
    """
    Creates a new user account (typically a STUDENT with student_id, or faculty/advisor)
    so they can sign in via the Login Page.
    """
    normalized_email = payload.email.lower().strip()
    existing_email = db.query(User).filter(User.email == normalized_email).first()
    if existing_email:
        raise EduPredictException(
            "البريد الإلكتروني مسجل مسبقاً في النظام.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    clean_student_id = payload.student_id.strip() if payload.student_id and payload.student_id.strip() else None
    if clean_student_id:
        existing_sid = db.query(User).filter(User.student_id == clean_student_id).first()
        if existing_sid:
            raise EduPredictException(
                f"الرقم الجامعي ({clean_student_id}) مرتبط بحساب آخر بالفعل.",
                status_code=status.HTTP_400_BAD_REQUEST,
            )

    new_user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        student_id=clean_student_id,
        password_hash=hash_password(payload.password),
        role=payload.role.value,
        is_active=payload.is_active,
    )
    db.add(new_user)
    db.flush()

    # Ensure every newly created STUDENT gets a unique student_id if none was specified
    if payload.role == UserRole.STUDENT and not new_user.student_id:
        candidate_num = 1000 + new_user.id
        candidate_id = f"STU{candidate_num}"
        while db.query(User).filter(User.student_id == candidate_id).first():
            candidate_num += 1
            candidate_id = f"STU{candidate_num}"
        new_user.student_id = candidate_id

    db.commit()
    db.refresh(new_user)
    return new_user


@router.patch(
    "/users/{user_id}/toggle-active",
    response_model=UserResponse,
    summary="Activate or Deactivate a User Account (Admin Only)",
)
def toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(RoleChecker([UserRole.ADMIN])),
) -> Any:
    """Toggles is_active status for a user account (cannot deactivate own admin account)."""
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise NotFoundError("المستخدم المطلوب غير موجود.")
    if target_user.id == current_user.id:
        raise EduPredictException(
            "لا يمكنك تعطيل حسابك الإداري النشط حالياً.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    target_user.is_active = not target_user.is_active
    db.commit()
    db.refresh(target_user)
    return target_user
