from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.model import Admin
from app.core.security import verify_password, create_access_token, get_password_hash, verify_token, create_refresh_token
from app.modules.admin_auth.schemas import AdminCreate, AdminLogin , AdminResponse, AdminLoginResponse
from fastapi import Cookie , Response
from app.core.config import settings


router = APIRouter(prefix="/admin-auth", tags=["Admin Auth"])


@router.post("/login", response_model=AdminLoginResponse)
def admin_login(
    data: AdminLogin,
    response: Response,
    db: Session = Depends(get_db)
):
    # 🔍 Find admin
    admin = db.query(Admin).filter(Admin.email == data.email).first()

    if not admin or not verify_password(data.password, admin.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    # 🔐 Create access token
    access_token = create_access_token({
        "id": admin.id,
        "role": "admin"
    })

    # 🔄 Create refresh token
    refresh_token = create_refresh_token({
        "id": admin.id,
        "role": "admin"
    })

    # 🍪 Store refresh token in cookie
    response.set_cookie(
        key="adminRefreshToken",          # 🔥 optional: "adminRefreshToken"
        value=refresh_token,
        httponly=True,
        secure=True,                 # dev me False kar sakte ho
        samesite="none",
        path="/"
    )

    # 📤 Response
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "admin": admin
    }

@router.get("/admins", response_model=list[AdminResponse])
def get_admins(db: Session = Depends(get_db)):
    return db.query(Admin).all()

@router.post("/register")
def register_admin(data: AdminCreate, db: Session = Depends(get_db)):

    if data.secret_key != settings.ADMIN_SECRET:
        raise HTTPException(403, "Not allowed")

    existing = db.query(Admin).filter(Admin.email == data.email).first()

    if existing:
        raise HTTPException(400, "Admin already exists")

    hashed_password = get_password_hash(data.password)

    admin = Admin(
        name=data.name,
        email=data.email,
        password=hashed_password
    )

    db.add(admin)
    db.commit()

    db.refresh(admin)
    return admin

@router.post("/refresh")
def admin_refresh_token(adminRefreshToken: str = Cookie(None)):

    if not adminRefreshToken:
        raise HTTPException(status_code=401, detail="No refresh token")

    payload = verify_token(adminRefreshToken)

    if not payload or payload.get("role") != "admin":
        raise HTTPException(status_code=401, detail="Invalid admin token")

    admin_id = payload.get("id")

    new_access_token = create_access_token({
        "id": admin_id,
        "role": "admin"
    })

    return {
        "access_token": new_access_token,
        "token_type": "bearer"
    }

@router.post("/logout")
def admin_logout(response: Response):
    response.delete_cookie("adminRefreshToken", path="/")
    return {"message": "Admin logged out"}