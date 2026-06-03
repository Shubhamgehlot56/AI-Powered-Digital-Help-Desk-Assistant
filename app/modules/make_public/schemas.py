from pydantic import BaseModel


class PublicQuestionResponse(BaseModel):
    id: int
    question: str
    answer: str
    is_public: bool