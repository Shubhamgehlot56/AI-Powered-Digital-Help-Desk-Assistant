from fastapi import Request


from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.model import Document
from app.modules.document.schemas import DocumentResponse

import os
import shutil
import tempfile
import uuid

from app.core.security import get_admin_user
from app.modules.auth.routes import get_current_user
from fastapi.responses import FileResponse
import mimetypes

from app.modules.rag.offline_pipeline import (
    process_file_text,
    delete_by_source
)

from langchain_community.document_loaders import PyMuPDFLoader, TextLoader

router = APIRouter(prefix="/admin")


@router.post("/upload")   # POST API endpoint: /upload
def upload_file(
    file: UploadFile = File(...),              # Request se uploaded file lo
    admin=Depends(get_admin_user),             # Sirf authenticated admin allow hoga
    db: Session = Depends(get_db)              # Database session inject hoga
):
    # Cleanup ke liye placeholders
    file_path = None                           # Disk par save hui file ka path
    new_doc = None                             # DB me create hua document object

    try:
        # ---------------------------------------------------
        # 1. File type validation
        # ---------------------------------------------------
        allowed_extensions = [".pdf", ".txt"]  # Sirf PDF aur TXT allow hain
        ext = os.path.splitext(file.filename)[1].lower()  # File extension nikaalo

        if ext not in allowed_extensions:
            # Agar allowed type nahi hai to request reject karo
            raise HTTPException(
                status_code=400,
                detail="Only PDF and TXT files allowed"
            )

        # ---------------------------------------------------
        # 2. File size validation
        # ---------------------------------------------------
        file.file.seek(0, 2)                   # File pointer ko end par le jao
        size = file.file.tell()                # Total file size bytes me lo
        file.file.seek(0)                      # Pointer ko wapas start par lao

        if size > 5 * 1024 * 1024:
            # Agar file 5MB se badi hai to reject karo
            raise HTTPException(
                status_code=400,
                detail="File too large (Max 5MB)"
            )

        # ---------------------------------------------------
        # 3. Upload folder create karo
        # ---------------------------------------------------
        upload_dir = "uploaded_files"          # Local folder jaha files save hongi
        os.makedirs(upload_dir, exist_ok=True) # Folder na ho to create karo

        # ---------------------------------------------------
        # 4. Safe + unique filename banao
        # ---------------------------------------------------
        safe_filename = file.filename.replace(" ", "_")  # Spaces ko _ se replace karo
        unique_name = f"{uuid.uuid4()}_{safe_filename}"  # Duplicate avoid karne ke liye UUID
        file_path = os.path.join(upload_dir, unique_name)  # Final save path

        # ---------------------------------------------------
        # 5. File ko disk par save karo
        # ---------------------------------------------------
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)  # Uploaded file stream ko local file me copy karo

        # ---------------------------------------------------
        # 6. Document metadata DB me save karo
        # ---------------------------------------------------
        new_doc = Document(
            filename=safe_filename,            # Original safe filename
            filepath=file_path,                # Local saved path
            is_enabled=True,                   # Document active rahega
            admin_id=admin.id                  # Kis admin ne upload kiya
        )

        db.add(new_doc)                        # DB session me object add karo
        db.commit()                            # DB me permanently save karo
        db.refresh(new_doc)                    # New ID aur latest values reload karo

        # ---------------------------------------------------
        # 7. File loader choose karo
        # ---------------------------------------------------
        if ext == ".pdf":
            loader = PyMuPDFLoader(file_path)  # PDF ke liye PDF loader use hoga
        else:
            loader = TextLoader(file_path, encoding="utf-8")  # TXT ke liye text loader

        # ---------------------------------------------------
        # 8. File content load karo
        # ---------------------------------------------------
        documents = loader.load()              # File se text/documents extract karo

        # ---------------------------------------------------
        # 9. RAG ingestion / offline pipeline call karo
        # ---------------------------------------------------
        result = process_file_text(
            file_name=safe_filename,           # File ka naam
            source_id=new_doc.id,              # DB document ID, source mapping ke liye
            admin_id=admin.id,                 # Admin context
            documents=documents                # Extracted content
        )
        # process_file_text() likely ye kaam karta hoga:
        # - chunking
        # - embeddings banana
        # - vector DB me save karna
        # - metadata mapping

        # ---------------------------------------------------
        # 10. Success response return karo
        # ---------------------------------------------------
        return {
            "message": "File uploaded successfully",
            "document_id": new_doc.id,
            "chunks_created": result["chunks"]
        }

    except HTTPException:
        # ---------------------------------------------------
        # 11. Known/expected errors handle karo
        #    (jaise invalid type, size issue, etc.)
        # ---------------------------------------------------
        if new_doc is not None:
            db.rollback()  # Agar transaction pending ho to rollback

            # DB se document cleanup
            existing_doc = db.query(Document).filter(Document.id == new_doc.id).first()
            if existing_doc is not None:
                db.delete(existing_doc)
                db.commit()

            # Vector DB / chunk store cleanup
            delete_by_source(
                source_id=new_doc.id,
                admin_id=admin.id,
                source="document"   # Important: source type identify karne ke liye
            )

        # Disk se uploaded file delete karo
        if file_path and os.path.exists(file_path):
            os.remove(file_path)

        raise  # Original HTTPException ko same tarah re-raise karo

    except Exception as exc:
        # ---------------------------------------------------
        # 12. Unexpected/internal errors handle karo
        # ---------------------------------------------------
        if new_doc is not None:
            db.rollback()  # Pending DB state rollback

            # DB record cleanup
            existing_doc = db.query(Document).filter(Document.id == new_doc.id).first()
            if existing_doc is not None:
                db.delete(existing_doc)
                db.commit()

            # Vector store / chunk cleanup
            delete_by_source(
                source_id=new_doc.id,
                admin_id=admin.id,
                source="document"   # Source label zaroori hai
            )

        # Local saved file cleanup
        if file_path and os.path.exists(file_path):
            os.remove(file_path)

        # Generic error response client ko bhejo
        raise HTTPException(status_code=500, detail="Upload failed") from exc


@router.get("/documents", response_model=list[DocumentResponse])
def get_document(admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    return db.query(Document).filter(
        Document.admin_id == admin.id
    ).all()


@router.get("/documents/{doc_id}")#download document by id ye full original file download karega
def get_document_by_id(
    doc_id: int,
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.admin_id == admin.id
    ).first()

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if not os.path.exists(doc.filepath):
        raise HTTPException(status_code=404, detail="File not found on server")

    mime_type, _ = mimetypes.guess_type(doc.filepath)

    return FileResponse(
        path=doc.filepath,
        filename=doc.filename,
        media_type=mime_type or "application/octet-stream"
    )




@router.put("/documents/{doc_id}/disable")
def disable_document(doc_id: int, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.admin_id == admin.id
    ).first()

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    doc.is_enabled = False
    db.commit()

    delete_by_source(
        source_id=doc.id,
        admin_id=admin.id,
        source="document"   # 🔥 ADD
    )

    return {"message": "Document disabled"}


@router.put("/documents/{doc_id}/enable")
def enable_document(doc_id: int, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.admin_id == admin.id
    ).first()

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if doc.is_enabled:
        raise HTTPException(status_code=400, detail="Document is already enabled")

    if doc.filename.endswith(".pdf"):
        loader = PyMuPDFLoader(doc.filepath)
    elif doc.filename.endswith(".txt"):
        loader = TextLoader(doc.filepath, encoding="utf-8")
    else:
        raise HTTPException(status_code=400, detail="Unsupported file")

    documents = loader.load()

    try:
        delete_by_source(
            source_id=doc.id,
            admin_id=admin.id,
            source="document"   # 🔥 ADD THIS
        )

        process_file_text(
            file_name=doc.filename,
            source_id=doc.id,
            admin_id=admin.id,
            documents=documents
        )
    except Exception as exc:
        delete_by_source(
            source_id=doc.id,
            admin_id=admin.id,
            source="document"   # 🔥 ADD
        )
        raise HTTPException(
            status_code=500,
            detail="Failed to enable document because indexing did not complete."
        ) from exc

    doc.is_enabled = True
    db.commit()

    return {"message": "Document enabled successfully"}


@router.delete("/documents/{doc_id}")
def delete_document(doc_id: int, admin=Depends(get_admin_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.admin_id == admin.id
    ).first()

    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    delete_by_source(
        source_id=doc.id,
        admin_id=admin.id,
        source="document"   # 🔥 ADD
    )

    if os.path.exists(doc.filepath):
        os.remove(doc.filepath)

    db.delete(doc)
    db.commit()

    return {"message": "Document deleted"}
