from fastapi import APIRouter, Depends, HTTPException, Response, Cookie, Header
from sqlalchemy.orm import Session
from app.database import get_db
from app.modules.auth.schemas import UserCreate, LoginRequest, TokenResponse, UserResponse, GoogleToken
from app.model import User, Admin
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    verify_token
)

from pydantic import BaseModel
from google.oauth2 import id_token
from google.auth.transport import requests
from app.core.config import settings
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials


router = APIRouter(prefix="/auth", tags=["Auth"])

# 🔐 strict (login required)
security = HTTPBearer()

# 👤 optional (guest allowed)
optional_security = HTTPBearer(auto_error=False)


# ---------------- REGISTER ---------------- #

@router.post("/register", response_model=UserResponse)
def register(user: UserCreate, db: Session = Depends(get_db)):

    existing_user = db.query(User).filter(
        (User.username == user.username) | (User.email == user.email)
    ).first()

    if existing_user:
        raise HTTPException(status_code=400, detail="Username or Email already registered")

    hashed_password = get_password_hash(user.password)

    new_user = User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


# ---------------- LOGIN ---------------- #

@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, response: Response, db: Session = Depends(get_db)):

    user = db.query(User).filter(User.username == data.username).first()

    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = create_access_token({
    "id": user.id,
    "role": "user"
})

    refresh_token = create_refresh_token({
        "id": user.id,
        "role": "user"
    })

    # 🔥 Refresh token cookie me
    response.set_cookie(
        key="userRefreshToken",
        value=refresh_token,
        httponly=True,
        secure=False,  # production me True
        samesite="none",
        path="/"
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


# ---------------- GOOGLE LOGIN ---------------- #




@router.post("/google-login", response_model=TokenResponse)
def google_login(data: GoogleToken, response: Response, db: Session = Depends(get_db)):

    CLIENT_ID = settings.GOOGLE_CLIENT_ID

    try:
        idinfo = id_token.verify_oauth2_token(
            data.token,
            requests.Request(),
            CLIENT_ID
        )

        if idinfo["iss"] not in ["accounts.google.com", "https://accounts.google.com"]:
            raise HTTPException(status_code=400, detail="Invalid issuer")

        google_id = idinfo["sub"]
        email = idinfo["email"]
        name = idinfo.get("name")
        picture = idinfo.get("picture")

        user = db.query(User).filter(
            (User.google_id == google_id) | (User.email == email)
        ).first()

        if not user:
            user = User(
                username=name,
                email=email,
                hashed_password=None,
                google_id=google_id,
                picture=picture,
                auth_provider="google"
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        access_token = create_access_token({
            "id": user.id,
            "role": "user"
        })

        refresh_token = create_refresh_token({
            "id": user.id,
            "role": "user"
        })

        response.set_cookie(
            key="userRefreshToken",
            value=refresh_token,
            httponly=True,
            secure=False,
            samesite="none",
            path="/"
        )

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": user
        }

    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid Google token")


# ---------------- REFRESH TOKEN ---------------- #

@router.post("/refresh")
def refresh_token(refreshToken: str = Cookie(None)):

    if not refreshToken:
        raise HTTPException(status_code=401, detail="No refresh token")

    payload = verify_token(refreshToken)

    if not payload:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user_id = payload.get("id")
    role = payload.get("role")

    if not user_id or not role:
        raise HTTPException(401, "Invalid token payload")

    new_access_token = create_access_token({
        "id": user_id,
        "role": role
    })

    return {
    "access_token": new_access_token,
    "token_type": "bearer"
}


# ---------------- GET CURRENT USER ---------------- #


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),  # ✅ strict
    db: Session = Depends(get_db)
):
    token = credentials.credentials   # ✅ always present

    payload = verify_token(token)

    role = payload.get("role")

    if not payload or role not in ["user", "admin"]:
        raise HTTPException(401, "Invalid token")

    user_id = payload.get("id")

    # 🔥 dono handle karo
    if role == "user":
        user = db.query(User).filter(User.id == user_id).first()
    else:
        user = db.query(Admin).filter(Admin.id == user_id).first()

    if not user:
        raise HTTPException(404, "User/Admin not found")

    return user   # 🔥 THIS IS MISSING


def get_optional_user(
    credentials: HTTPAuthorizationCredentials = Depends(optional_security),
    db: Session = Depends(get_db)
):
    if not credentials:
        return None

    payload = verify_token(credentials.credentials)

    if not payload:
        return None

    role = payload.get("role")
    user_id = payload.get("id")

    if role == "user":
        return db.query(User).filter(User.id == user_id).first()

    elif role == "admin":
        # 🔥 admin ko bhi allow karo
        return db.query(Admin).filter(Admin.id == user_id).first()

    return None





# ---------------- ME ---------------- #


# @router.get("/me", response_model=UserResponse)
# def me(user = Depends(get_current_user)):
#     return user

@router.get("/me", response_model=UserResponse)
def me(user = Depends(get_current_user)):

    if isinstance(user, Admin):
        raise HTTPException(403, "Admins not allowed here")

    return user


# ---------------- LOGOUT ---------------- #


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("refreshToken", path="/")
    return {"message": "Logged out"}

