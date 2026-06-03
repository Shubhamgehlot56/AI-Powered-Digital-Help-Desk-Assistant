from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.model import QuestionRequest, User
from app.modules.user.schemas import (
    QuestionDetailItem,
    UserQuestionDetailResponse,
    SessionResponse,
    PromptRequest
)
from app.modules.auth.routes import get_current_user

router = APIRouter(prefix="/user")


# ✅ 1. All questions (flat list)
@router.get("/questions", response_model=list[QuestionDetailItem])
def get_user_questions(
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    questions = db.query(QuestionRequest).filter(
        QuestionRequest.user_id == user.id
    ).order_by(QuestionRequest.id.desc()).all()

    return questions


# ✅ 2. Session list (like chat sidebar)
@router.get("/sessions", response_model=list[SessionResponse])
def get_user_sessions(
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sessions = (
        db.query(
            QuestionRequest.session_id,
            QuestionRequest.question,
            QuestionRequest.created_at
        )
        .filter(QuestionRequest.user_id == user.id)
        .order_by(QuestionRequest.id.desc())
        .all()
    )

    seen = set()
    result = []

    for s in sessions:
        if s.session_id not in seen:
            seen.add(s.session_id)
            result.append({
                "session_id": s.session_id,
                "last_question": s.question,
                "created_at": s.created_at
            })

    return result


# ✅ 3. Get all questions of a session
@router.get("/sessions/{session_id}", response_model=UserQuestionDetailResponse)
def get_user_session_detail(
    session_id: str,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session_questions = db.query(QuestionRequest).filter(
        QuestionRequest.session_id == session_id,
        QuestionRequest.user_id == user.id
    ).order_by(QuestionRequest.id.asc()).all()

    if not session_questions:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "session_id": session_id,
        "questions": [
            QuestionDetailItem.model_validate(q)
            for q in session_questions
        ]
    }


# ✅ 4. Send to admin
@router.put("/questions/{question_id}/ask-admin")
def send_to_admin(
    question_id: int,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    question = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id,
        QuestionRequest.user_id == user.id
    ).first()

    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    if question.status != "ai_answered":
        raise HTTPException(
            status_code=400,
            detail="Only AI answered questions can be sent to admin"
        )

    if not question.ai_answer or question.ai_answer.strip() == "":
        raise HTTPException(
            status_code=400,
            detail="No AI answer available"
        )

    question.status = "pending"
    db.commit()

    return {"message": "Sent to admin for review"}


# ✅ 5. Pending questions
@router.get("/pending-questions", response_model=list[QuestionDetailItem])
def get_pending_questions(
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    questions = db.query(QuestionRequest).filter(
        QuestionRequest.user_id == user.id,
        QuestionRequest.status == "pending"
    ).order_by(QuestionRequest.id.desc()).all()

    return questions


# ✅ 6. Delete full session
@router.delete("/sessions/{session_id}")
def delete_user_session(
    session_id: str,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(QuestionRequest).filter(
        QuestionRequest.session_id == session_id,
        QuestionRequest.user_id == user.id
    )

    if not query.first():
        raise HTTPException(status_code=404, detail="Session not found")

    query.delete(synchronize_session=False)
    db.commit()

    return {
        "message": "Session deleted successfully",
        "session_id": session_id
    }


# ✅ 7. Set custom prompt
@router.post("/prompt")
def set_user_prompt(
    data: PromptRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # ❗ validate first
    if not data.prompt or not data.prompt.strip():
        raise HTTPException(400, "Prompt cannot be empty")

    # ✅ update directly (no extra DB query needed)
    user.custom_prompt = data.prompt.strip()
    db.commit()

    return {"message": "Custom prompt saved"}


# ✅ 8. Reset prompt
@router.delete("/prompt")
def reset_prompt(
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # ✅ directly update
    user.custom_prompt = None
    db.commit()

    return {"message": "Prompt reset"}


# ✅ 9. Get prompt
@router.get("/prompt")
def get_user_prompt(
    user=Depends(get_current_user)
):
    return {
        "custom_prompt": user.custom_prompt,
        "is_default": user.custom_prompt is None
    }