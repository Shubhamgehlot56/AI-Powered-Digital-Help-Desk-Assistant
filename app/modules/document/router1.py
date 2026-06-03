from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session
from app.database import get_db
from app.model import Document
from app.modules.auth.routes import get_current_user
from fastapi.responses import FileResponse

from PyPDF2 import PdfReader, PdfWriter
import os
import tempfile

router = APIRouter(prefix="/user")


# =========================
# 🔥 FULL PDF DOWNLOAD (USER)
# =========================
@router.get("/documents/{doc_id}")
def user_download_full(
    doc_id: int,
    admin_id: int = Query(...),   # 🔥 required query param
    user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    doc = db.query(Document).filter(
        Document.id == doc_id,
        Document.admin_id == admin_id
    ).first()

    if not doc or not doc.is_enabled:
        raise HTTPException(404, "Document not found")

    if not os.path.exists(doc.filepath):
        raise HTTPException(404, "File not found on server")

    return FileResponse(
        path=doc.filepath,
        filename=doc.filename,
        media_type="application/octet-stream"
    )


# =========================
# 🔥 TEMP FILE DELETE
# =========================
def delete_temp_file(path: str):
    if os.path.exists(path):
        os.remove(path)


# =========================
# 🔥 MULTIPLE PAGE DOWNLOAD (USER)
# =========================
# @router.get("/documents/{doc_id}/pages")
# def user_download_multiple_pages(
#     doc_id: int,
#     pages: str,
#     admin_id: int = Query(...),
#     background_tasks: BackgroundTasks = None,
#     user=Depends(get_current_user),
#     db: Session = Depends(get_db)
# ):
#     if not pages:
#         raise HTTPException(400, "Pages parameter required")

#     doc = db.query(Document).filter(
#         Document.id == doc_id,
#         Document.admin_id == admin_id
#     ).first()

#     if not doc:
#         raise HTTPException(404, "Document not found")

#     if not os.path.exists(doc.filepath):
#         raise HTTPException(404, "File not found")

#     if not doc.filename.lower().endswith(".pdf"):
#         raise HTTPException(400, "Only PDF supported")

#     try:
#         page_numbers = sorted(set(int(p.strip()) for p in pages.split(",")))
#     except:
#         raise HTTPException(400, "Invalid page format")

#     reader = PdfReader(doc.filepath)
#     writer = PdfWriter()

#     for p in page_numbers:
#         if 1 <= p <= len(reader.pages):
#             writer.add_page(reader.pages[p - 1])

#     if len(writer.pages) == 0:
#         raise HTTPException(400, "No valid pages")

#     temp_fd, temp_path = tempfile.mkstemp(suffix=".pdf")

#     with os.fdopen(temp_fd, "wb") as f:
#         writer.write(f)

#     if background_tasks:
#         background_tasks.add_task(delete_temp_file, temp_path)

#     return FileResponse(
#         temp_path,
#         filename=f"{doc.filename}_pages.pdf",
#         media_type="application/pdf"
#     )
# @router.get("/documents/{doc_id}/page/{page}")#ye page  download karega, but only requested page
# def download_page(
#     doc_id: int,
#     page: int,
#     background_tasks: BackgroundTasks,
#     admin=Depends(get_admin_user),
#     db: Session = Depends(get_db)
# ):
#     doc = db.query(Document).filter(
#         Document.id == doc_id,
#         Document.admin_id == admin.id
#     ).first()

#     if not doc:
#         raise HTTPException(404, "Document not found")

#     if not os.path.exists(doc.filepath):
#         raise HTTPException(status_code=404, detail="File not found on server")

#     if not doc.filename.lower().endswith(".pdf"):
#         raise HTTPException(400, "Page extraction only for PDF")

#     reader = PdfReader(doc.filepath)

#     if page < 1 or page > len(reader.pages):
#         raise HTTPException(400, "Invalid page number")

#     writer = PdfWriter()
#     writer.add_page(reader.pages[page - 1])

#     temp_file = tempfile.NamedTemporaryFile(
#         delete=False,
#         suffix=".pdf",
#         prefix=f"doc_{doc_id}_page_{page}_"
#     )
#     temp_path = temp_file.name

#     with temp_file as f:
#         writer.write(f)

#     background_tasks.add_task(delete_temp_file, temp_path)

#     return FileResponse(
#         temp_path,
#         filename=f"{os.path.splitext(doc.filename)[0]}_page_{page}.pdf",
#         media_type="application/pdf"
#     )


