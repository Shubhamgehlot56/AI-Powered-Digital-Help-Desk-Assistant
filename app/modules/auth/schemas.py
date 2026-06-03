from pydantic import BaseModel
from typing import Optional
from datetime import datetime

# 🔹 Base (common fields)
class UserBase(BaseModel):
    username: str
    email: str


# 🔹 Create (register input)
class UserCreate(UserBase):
    password: str


# 🔹 Response (output)
class UserResponse(UserBase):
    id: int
    picture: Optional[str] = None
    google_id: Optional[str] = None
    auth_provider: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class GoogleToken(BaseModel):
    token: str