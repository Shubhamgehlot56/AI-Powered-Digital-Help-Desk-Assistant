#admin/router.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Optional
from app.modules.admin.schemas import QuestionResponse, AdminQuestionDetail, HumanAnswerRequest, AdminResponse
from app.database import get_db
from app.model import QuestionRequest, Admin
from app.modules.rag.offline_pipeline import process_manual_text
from app.core.security import get_admin_user
from app.modules.rag.offline_pipeline import delete_by_source


router = APIRouter(prefix="/admin")


@router.get("/questions", response_model=list[QuestionResponse])
def get_all_questions(
    user_id: Optional[int] = None,
    admin = Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    query = db.query(QuestionRequest).filter(
        QuestionRequest.admin_id == admin.id   
    )

    if user_id:
        query = query.filter(QuestionRequest.user_id == user_id)

    questions = query.order_by(QuestionRequest.id.desc()).all()
    return questions


@router.get("/questions/{question_id}", response_model=AdminQuestionDetail)
def get_question_detail(
    question_id: int,
    admin = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    question = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id,
        QuestionRequest.admin_id == admin.id   
    ).first()

    if not question:
        raise HTTPException(status_code=404, detail="Not found")

    return question




@router.put("/questions/{question_id}/human-answer")
def give_human_answer(
    question_id: int,
    data: HumanAnswerRequest,
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    question = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id,
        QuestionRequest.admin_id == admin.id
    ).first()

    if not question:
        raise HTTPException(status_code=404, detail="Not found")

    # ✅ Save in DB
    question.human_answer = data.answer
    question.status = "human_answered"
    db.commit()

    # 🔥 Combine Q + A
    combined = f"Q: {question.question}\nA: {data.answer}"

    # 🔥 REMOVE OLD DATA (important)
    delete_by_source(
        source_id=str(question_id),
        admin_id=admin.id,
        source="manual"
)

    # 🔥 STORE USING NEW PIPELINE
    process_manual_text(
        text=combined,
        source_id=str(question_id),
        admin_id=admin.id   # 🔥 ADD
    )

    return {"message": "Human answer saved"}


@router.put("/questions/{question_id}/delete-ai")
def delete_ai_answer(
    question_id: int,
    admin = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    question = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id,
        QuestionRequest.admin_id == admin.id
    ).first()

    if not question:
        raise HTTPException(status_code=404, detail="Not found")

    question.ai_answer = None
    question.status = "pending"

    db.commit()

    return {"message": "AI answer deleted"}


@router.delete("/questions/{question_id}")
def delete_question(
    question_id: int,
    admin = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    question = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id,
        QuestionRequest.admin_id == admin.id
    ).first()

    if not question:
        raise HTTPException(status_code=404, detail="Not found")
    
    delete_by_source(
        source_id=str(question_id),
        admin_id=admin.id,
        source="manual"
    )
    
    db.delete(question)
    db.commit()

    return {"message": "Deleted"}

@router.get("/me", response_model=AdminResponse)
def admin_me(admin: Admin = Depends(get_admin_user)):
    return admin