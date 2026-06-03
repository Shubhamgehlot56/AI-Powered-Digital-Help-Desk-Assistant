#ask/router.py
from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session
from app.modules.ask.schemas import AskRequest
from app.database import get_db
from app.modules.auth.routes import get_optional_user, get_current_user
from app.modules.ask.service import process_ask_request , regenerate_answer_service  # 👈 import service

router = APIRouter()

@router.post("/ask")
async def ask(
    request: Request,
    data: AskRequest,
    user = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    return process_ask_request(request, data, user, db)

@router.post("/regenerate/{question_id}")
def regenerate_answer(
    question_id: int,
    user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    result = regenerate_answer_service(question_id, user, db)
    return result