from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import uuid
import re

from app.core.security import get_admin_user
from app.database import get_db
from app.modules.session.models import Session as SessionModel, KnowledgeBase
from app.modules.session.moderation import analyze_text, refine_text
from app.modules.session.schemas import (
    SessionCreate,
    SessionRename,
    DraftUpdate,
    ConfirmRequest,
    SessionResponse,
    SessionListResponse,
    TextRequest
)

from app.modules.rag.offline_pipeline import (
    process_manual_text,
    delete_by_source
)

router = APIRouter(prefix="/session")


def clean_text(text: str):
    if not text:
        return ""

    text = text.strip()
    text = text.replace("\r\n", "\n")
    text = re.sub(r"\n+", "\n", text)

    return text


@router.get("/", response_model=list[SessionListResponse])
def get_sessions(admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    return db.query(SessionModel).filter(
        SessionModel.admin_id == admin.id
    ).order_by(SessionModel.created_at.desc()).all()


@router.post("/", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
def create_session(data: SessionCreate, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = SessionModel(
        id=str(uuid.uuid4()),
        name=data.name,
        draft="",
        admin_id=admin.id
    )

    db.add(session)
    db.commit()
    db.refresh(session)

    return session


@router.put("/{session_id}/rename")
def rename_session(session_id: str, data: SessionRename, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.name = data.name
    db.commit()

    return {"message": "Session renamed successfully"}


@router.get("/{session_id}", response_model=SessionResponse)
def get_session(session_id: str, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return session


@router.put("/{session_id}")
def update_draft(session_id: str, data: DraftUpdate, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    cleaned_draft = clean_text(data.draft)

    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    was_enabled = session.is_enabled
    session.draft = cleaned_draft

    if was_enabled and not cleaned_draft.strip():
        session.is_enabled = False

    db.commit()

    if not was_enabled:
        return {"message": "Draft updated successfully"}

    try:
        delete_by_source(
            source_id=session_id,
            admin_id=admin.id,
            source="manual"   # 🔥 ADD
        )

        if cleaned_draft.strip():
            process_manual_text(
                text=cleaned_draft,
                source_id=session_id,
                admin_id=admin.id
            )
    except Exception as exc:
        session.is_enabled = False
        db.commit()
        delete_by_source(
            source_id=session_id,
            admin_id=admin.id,
            source="manual"
        )
        raise HTTPException(
            status_code=500,
            detail="Draft updated, but re-indexing failed. Session has been disabled."
        ) from exc

    return {"message": "Draft updated successfully"}


@router.delete("/{session_id}")
def delete_session(session_id: str, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")


    delete_by_source(
        source_id=session_id,
        admin_id=admin.id,
        source="manual"
    )

    db.delete(session)
    db.commit()

    return {"message": "Session deleted successfully"}


@router.post("/confirm")
def confirm_knowledge(data: ConfirmRequest, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == data.session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(404, "Session not found")

    kb = KnowledgeBase(
        id=str(uuid.uuid4()),
        session_id=data.session_id,
        text=data.text,
        admin_id=admin.id
    )

    db.add(kb)
    db.commit()

    return {"message": "Knowledge saved successfully"}


@router.put("/{session_id}/disable")
def disable_session(session_id: str, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    delete_by_source(
        source_id=session_id,
        admin_id=admin.id,
        source="manual"   # 🔥 ADD
    )

    session.is_enabled = False
    db.commit()

    

    return {"message": "Session disabled successfully"}


@router.put("/{session_id}/enable")
def enable_session(session_id: str, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    session = db.query(SessionModel).filter(
        SessionModel.id == session_id,
        SessionModel.admin_id == admin.id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.draft or not session.draft.strip():
        raise HTTPException(status_code=400, detail="Cannot enable empty session")

    if session.is_enabled:
        raise HTTPException(status_code=400, detail="Session is already enabled")

    try:
        delete_by_source(
            source_id=session_id,
            admin_id=admin.id,
            source="manual"
        )

        process_manual_text(
            text=session.draft,
            source_id=session_id,
            admin_id=admin.id
        )
    except Exception as exc:
        delete_by_source(
            source_id=session_id,
            admin_id=admin.id,
            source="manual"   # 🔥 ADD
        )
        raise HTTPException(
            status_code=500,
            detail="Failed to enable session because indexing did not complete."
        ) from exc

    session.is_enabled = True
    db.commit()

    return {"message": "Session enabled successfully"}


@router.post("/analyze")
def analyze_api(data: TextRequest, admin=Depends(get_admin_user)):
    text = clean_text(data.text)
    return {"issues": analyze_text(text)}


@router.post("/refine")
def refine_api(data: TextRequest, admin=Depends(get_admin_user)):
    text = clean_text(data.text)
    return {"refined_text": refine_text(text)}
