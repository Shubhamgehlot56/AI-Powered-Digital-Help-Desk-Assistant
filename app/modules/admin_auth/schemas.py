from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class AdminCreate(BaseModel):
    name: str
    email: str
    password: str
    secret_key: str

class AdminLogin(BaseModel):
    email: str
    password: str

class AdminResponse(BaseModel):
    id: int
    name: str
    email: str
    plan: str
    created_at: datetime
    custom_prompt: Optional[str]

    class Config:
        from_attributes = True

class AdminLoginResponse(BaseModel):
    access_token: str
    token_type: str
    admin: AdminResponse