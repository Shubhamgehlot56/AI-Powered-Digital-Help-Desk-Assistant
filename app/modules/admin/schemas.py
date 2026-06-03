from pydantic import BaseModel
from typing import Optional

class QuestionResponse(BaseModel):
    id: int
    question: str
    status: str
    is_public: bool

    class Config:
        from_attributes = True

class AdminQuestionDetail(BaseModel):
    id: int
    user_id: Optional[int] = None
    question: str
    ai_answer: Optional[str]
    human_answer: Optional[str]
    status: str
    is_public: bool

    class Config:
        from_attributes = True

class HumanAnswerRequest(BaseModel):
    answer: str

class AdminResponse(BaseModel):
    id: int
    name: str
    email: str

    class Config:
        from_attributes = True