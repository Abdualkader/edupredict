"""Academic Messages and Guidance API Endpoints"""

from typing import List, Any, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc

from app.api.deps import get_db, get_current_active_user
from app.models.user import User, UserRole
from app.models.message import Message
from app.models.student_record import StudentRecord
from app.models.prediction_result import PredictionResult
from app.schemas.message import (
    MessageCreate,
    MessageResponse,
    ConversationSummary,
    UnreadCountResponse,
)

router = APIRouter()


def _format_message_response(msg: Message) -> MessageResponse:
    return MessageResponse(
        id=msg.id,
        sender_id=msg.sender_id,
        recipient_id=msg.recipient_id,
        student_record_id=msg.student_record_id,
        subject=msg.subject,
        content=msg.content,
        is_read=msg.is_read,
        created_at=msg.created_at,
        sender_name=msg.sender.full_name if msg.sender else "غير معروف",
        sender_role=msg.sender.role if msg.sender else "USER",
        recipient_name=msg.recipient.full_name if msg.recipient else "غير معروف",
        recipient_role=msg.recipient.role if msg.recipient else "USER",
    )


@router.post("", response_model=MessageResponse, status_code=status.HTTP_201_CREATED, summary="Send Academic Message")
@router.post("/", response_model=MessageResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
def send_message(
    payload: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """
    Sends an academic guidance message or student reply.
    """
    if payload.recipient_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="لا يمكن إرسال رسالة إلى نفسك.",
        )

    recipient = db.query(User).filter(User.id == payload.recipient_id, User.is_active == True).first()
    if not recipient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="المستلم غير موجود أو تم تعطيل حسابه.",
        )

    # Optional student record validation
    if payload.student_record_id:
        rec = db.query(StudentRecord).filter(StudentRecord.id == payload.student_record_id).first()
        if not rec:
            payload.student_record_id = None

    new_msg = Message(
        sender_id=current_user.id,
        recipient_id=recipient.id,
        student_record_id=payload.student_record_id,
        subject=payload.subject.strip() if payload.subject else None,
        content=payload.content.strip(),
        is_read=False,
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)

    return _format_message_response(new_msg)


@router.get("/conversations", response_model=List[ConversationSummary], summary="List Active Conversations")
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """
    Retrieves all conversation threads for the authenticated user,
    with unread counts, latest message snippet, and student at-risk status.
    """
    # 1. Collect all users that have exchanged messages with current_user
    msg_rows = (
        db.query(Message)
        .filter(or_(Message.sender_id == current_user.id, Message.recipient_id == current_user.id))
        .all()
    )

    partner_ids = set()
    for m in msg_rows:
        if m.sender_id != current_user.id:
            partner_ids.add(m.sender_id)
        if m.recipient_id != current_user.id:
            partner_ids.add(m.recipient_id)

    # If current_user is INSTRUCTOR / ADVISOR / ADMIN, ensure all registered students appear
    # so the instructor can initiate a message directly even before any prior messages exist.
    if current_user.role in [UserRole.INSTRUCTOR.value, UserRole.ADVISOR.value, UserRole.ADMIN.value]:
        student_users = db.query(User).filter(User.role == UserRole.STUDENT.value, User.is_active == True).all()
        for s in student_users:
            partner_ids.add(s.id)

    # If current_user is STUDENT, also include available instructors/advisors/admins if no thread yet
    if current_user.role == UserRole.STUDENT.value:
        instructors = db.query(User).filter(
            User.role.in_([UserRole.INSTRUCTOR.value, UserRole.ADVISOR.value, UserRole.ADMIN.value]),
            User.is_active == True
        ).all()
        for inst in instructors:
            partner_ids.add(inst.id)

    if not partner_ids:
        return []

    partners = db.query(User).filter(User.id.in_(partner_ids), User.is_active == True).all()
    conversations: List[ConversationSummary] = []

    for partner in partners:
        # Latest message in thread
        last_msg = (
            db.query(Message)
            .filter(
                or_(
                    and_(Message.sender_id == current_user.id, Message.recipient_id == partner.id),
                    and_(Message.sender_id == partner.id, Message.recipient_id == current_user.id),
                )
            )
            .order_by(desc(Message.created_at))
            .first()
        )

        unread_count = (
            db.query(Message)
            .filter(
                Message.sender_id == partner.id,
                Message.recipient_id == current_user.id,
                Message.is_read == False,
            )
            .count()
        )

        # Check student status if partner is student
        predicted_score = None
        is_at_risk = None
        severity = None

        if partner.role == UserRole.STUDENT.value or partner.student_id:
            student_id_lookup = partner.student_id or partner.email.split("@")[0]
            student_rec = (
                db.query(StudentRecord)
                .filter(StudentRecord.external_student_id == student_id_lookup)
                .order_by(desc(StudentRecord.created_at))
                .first()
            )
            if student_rec and student_rec.prediction_results:
                latest_pred = student_rec.prediction_results[0]
                predicted_score = round(float(latest_pred.predicted_score), 1)
                is_at_risk = latest_pred.is_at_risk
                if is_at_risk:
                    diff = 65.0 - predicted_score
                    severity = "critical" if (diff >= 10.0 or predicted_score < 50.0) else "moderate"

        last_text = last_msg.content if last_msg else "لا توجد رسائل سابقة. ابدأ المحادثة الآن."
        last_time = last_msg.created_at if last_msg else partner.created_at
        last_sender = last_msg.sender_id if last_msg else partner.id

        conversations.append(
            ConversationSummary(
                other_user_id=partner.id,
                other_user_name=partner.full_name,
                other_user_role=partner.role,
                other_user_email=partner.email,
                student_id=partner.student_id,
                last_message=last_text[:120],
                last_message_at=last_time,
                last_sender_id=last_sender,
                unread_count=unread_count,
                predicted_score=predicted_score,
                is_at_risk=is_at_risk,
                severity=severity,
            )
        )

    # Sort conversations: threads with recent activity or unread messages first
    conversations.sort(key=lambda c: (c.unread_count > 0, c.last_message_at), reverse=True)
    return conversations


@router.get("/conversation/{other_user_id}", response_model=List[MessageResponse], summary="Get Conversation Thread")
def get_conversation_thread(
    other_user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """
    Returns full message history between current user and other_user_id.
    Automatically marks incoming unread messages as read.
    """
    other_user = db.query(User).filter(User.id == other_user_id).first()
    if not other_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="المستخدم المطلوب غير موجود.",
        )

    messages = (
        db.query(Message)
        .filter(
            or_(
                and_(Message.sender_id == current_user.id, Message.recipient_id == other_user_id),
                and_(Message.sender_id == other_user_id, Message.recipient_id == current_user.id),
            )
        )
        .order_by(Message.created_at.asc())
        .all()
    )

    # Mark incoming messages as read
    marked_count = 0
    for m in messages:
        if m.recipient_id == current_user.id and not m.is_read:
            m.is_read = True
            marked_count += 1

    if marked_count > 0:
        db.commit()

    return [_format_message_response(m) for m in messages]


@router.put("/{message_id}/read", summary="Mark Message as Read")
def mark_message_as_read(
    message_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """
    Marks a specific received message as read.
    """
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="الرسالة غير موجودة.",
        )

    if msg.recipient_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="غير مصرح لك بتعديل حالة هذه الرسالة.",
        )

    msg.is_read = True
    db.commit()
    return {"success": True, "message_id": msg.id, "is_read": True}


@router.get("/unread-count", response_model=UnreadCountResponse, summary="Get Total Unread Messages Count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
) -> Any:
    """
    Returns total count of unread messages for the current user.
    """
    count = (
        db.query(Message)
        .filter(Message.recipient_id == current_user.id, Message.is_read == False)
        .count()
    )
    return UnreadCountResponse(unread_count=count)
