from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel
from app.shared.whisper import transcribe
from app.modules.session.moderation import analyze_text
# from app.shared.ollama import generate, embed
# from app.shared.chunker import chunk
# from app.vectors.mongo import vectors
# from app.core.config import settings
import os , re
import ffmpeg
from app.core.security import get_admin_user

router = APIRouter(prefix="/admin", tags=["Ingestion"])

class PreprocessRequest(BaseModel):
    text: str

class PreprocessResponse(BaseModel):
    original: str
    # refined: str

class ConfirmRequest(BaseModel):
    text: str

@router.post("/preprocess", response_model=PreprocessResponse)
async def preprocess(admin = Depends(get_admin_user),file: UploadFile = File(...)):
    """Preprocess uploaded audio/pdf file"""
    try:
        # Save file
        upload_dir = "uploads_audio"
        os.makedirs(upload_dir, exist_ok=True)
        file_path = os.path.join(upload_dir, file.filename)

        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        # Transcribe or extract text
        if file.filename.endswith(('.mp3', '.wav', '.m4a')):
            raw_text = transcribe(file_path)
        else:
            raw_text = content.decode('utf-8')

        # Refine text
        # refined_text = generate(f"Clean and improve this text:\n{raw_text}")

        return {
            "original": raw_text
            # "refined": refined_text
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    


def clean_text(text: str):
    text = text.replace("\r", " ").replace("\n", " ")
    text = re.sub(r"\s+", " ", text)  # multiple spaces → single
    return text.strip()




def convert_mp4_to_wav(input_path, output_path):
    (
        ffmpeg
        .input(input_path)
        .output(output_path, format='wav')
        .run(overwrite_output=True, quiet=True)
    )

# =========================
# 🔥 PROCESS ENDPOINT
# =========================
@router.post("/process-file")
async def process_file(
    admin=Depends(get_admin_user),
    file: UploadFile = File(...)
):
    try:
        upload_dir = "uploads_audio"
        os.makedirs(upload_dir, exist_ok=True)

        file_path = os.path.join(upload_dir, file.filename)

        content = await file.read()
        with open(file_path, "wb") as f:
            f.write(content)

        # 🔥 FILE TYPE CHECK
        if file.filename.endswith(('.mp3', '.wav', '.m4a')):
            raw_text = transcribe(file_path)

        elif file.filename.endswith('.mp4'):
            wav_path = file_path + ".wav"
            convert_mp4_to_wav(file_path, wav_path)
            raw_text = transcribe(wav_path)

        elif file.filename.endswith('.txt'):
            raw_text = content.decode('utf-8', errors="ignore")

        else:
            raise HTTPException(status_code=400, detail="Unsupported file type")

        if not raw_text or not raw_text.strip():
            raise HTTPException(status_code=400, detail="No text found")

        # 🔥 printable check
        if sum(c.isprintable() for c in raw_text) / len(raw_text) < 0.6:
            raise HTTPException(status_code=400, detail="Invalid text content")

        raw_text = clean_text(raw_text)

        issues = analyze_text(raw_text)

        return {
            "original": raw_text,
            "issues": issues
        }

    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))



# @router.post("/save to databse")
# def confirm(request: ConfirmRequest):
#     """Confirm and store refined text as vectors"""
#     try:
#         chunks = chunk(request.text)
#         stored_count = 0

#         for c in chunks:
#             embedding = embed(c)
#             if embedding:
#                 vectors.insert_one({
#                     "content": c,
#                     "embedding": embedding
#                 })
#                 stored_count += 1

#         return {
#             "status": "stored",
#             "chunks_stored": stored_count
#         }
#     except Exception as e:
#         raise HTTPException(status_code=400, detail=str(e))

#  @router.post("/save to knowledgebase")
# def confirm(request: ConfirmRequest):
#     """Confirm and store refined text as vectors"""
#     try:
#         chunks = chunk(request.text)
#         stored_count = 0

#         for c in chunks:
#             embedding = embed(c)
#             if embedding:
#                 vectors.insert_one({
#                     "content": c,
#                     "embedding": embedding
#                 })
#                 stored_count += 1

#         return {
#             "status": "stored",
#             "chunks_stored": stored_count
#         }
#     except Exception as e:
#         raise HTTPException(status_code=400, detail=str(e))