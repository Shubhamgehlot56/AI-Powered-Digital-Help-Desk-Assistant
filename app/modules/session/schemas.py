from pydantic import BaseModel, field_validator
from datetime import datetime


class SessionListResponse(BaseModel):
    id: str
    name: str
    created_at: datetime

    class Config:
        from_attributes = True

class SessionCreate(BaseModel):
    name: str = "New Session"


class SessionRename(BaseModel):
    name: str


class DraftUpdate(BaseModel):
    draft: str


class ConfirmRequest(BaseModel):
    session_id: str
    text: str


class SessionResponse(BaseModel):
    id: str
    name: str
    draft: str
    created_at: datetime
    is_enabled: bool

    class Config:
        from_attributes = True


class TextRequest(BaseModel):
    text: str = ""