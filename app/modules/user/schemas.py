from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from typing import Optional, Literal

class QuestionDetailItem(BaseModel):
    id: int
    user_id: int
    question: str
    ai_answer: Optional[str]
    human_answer: Optional[str]
    status: Literal["pending", "ai_answered", "human_answered"]
    created_at: Optional[datetime]
    is_public: bool
    session_id: str

    class Config:
        from_attributes = True


class UserQuestionDetailResponse(BaseModel):
    session_id: str
    questions: list[QuestionDetailItem]

class SessionResponse(BaseModel):
    session_id: str
    last_question: str
    created_at: datetime

class PromptRequest(BaseModel):
    prompt: str