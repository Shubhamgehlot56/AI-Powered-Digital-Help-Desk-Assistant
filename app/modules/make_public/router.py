from fastapi import APIRouter, Depends, HTTPException, status
from app.modules.auth.routes import  get_current_user
from app.core.security import get_admin_user
from app.model import QuestionRequest
from app.database import get_db
from app.modules.session.models import Session 
from app.modules.make_public.schemas import PublicQuestionResponse

router = APIRouter()

@router.put("/questions/{question_id}/make-public")
def make_question_public(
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

    # ❗ At least one answer required
    if not question.human_answer and not question.ai_answer:
        raise HTTPException(
            status_code=400,
            detail="Cannot make public without answer"
        )

    # ✅ Mark as public
    question.is_public = True

    db.commit()

    return {"message": "Question is now public"}



@router.get("/public-questions", response_model=list[PublicQuestionResponse])
def get_public_questions(
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
    ):
    
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Login required to view public questions"
        )
    
    questions = db.query(QuestionRequest).filter(
        QuestionRequest.is_public == True
    ).order_by(QuestionRequest.id.desc()).all()

    
    
    result = []

    for q in questions:
        # ✅ HUMAN > AI
        answer = q.human_answer or q.ai_answer

        result.append({
            "id": q.id,
            "question": q.question,
            "answer": answer,
            "is_public": q.is_public
        })

    return result



@router.get("/public-questions/{question_id}", response_model=PublicQuestionResponse)
def get_public_question_detail(
    question_id: int,
    db: Session = Depends(get_db),
    user = Depends(get_current_user)
    ):

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Login required to view public questions"
        )
        
    q = db.query(QuestionRequest).filter(
        QuestionRequest.id == question_id,
        QuestionRequest.is_public == True
    ).first()

    

    if not q:
        raise HTTPException(status_code=404, detail="Not found")

    # ✅ HUMAN > AI
    answer = q.human_answer or q.ai_answer

    return {
        "id": q.id,
        "question": q.question,
        "answer": answer,
        "is_public": q.is_public,
        
    }


@router.put("/questions/{question_id}/make-private")
def make_question_private(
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

    question.is_public = False
    db.commit()

    return {"message": "Question is now private"}