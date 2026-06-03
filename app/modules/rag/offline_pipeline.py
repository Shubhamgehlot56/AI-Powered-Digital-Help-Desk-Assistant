import uuid
import re
import hashlib
import logging
from datetime import datetime
from typing import List, Dict, Optional

from langchain_ollama import OllamaEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.database import get_collection

# =========================
# 🔥 LOGGER SETUP
# =========================
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# =========================
# 🔥 GLOBAL SETUP
# =========================
embedding = OllamaEmbeddings(model="mxbai-embed-large")

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=100,
    separators=["\n\n", "\n", ".", " ", ""]
)

# =========================
# 🔥 UTIL FUNCTIONS
# =========================
def generate_hash(text: str):
    return hashlib.md5(text.encode()).hexdigest()


def clean_text(text: str) -> str:
    text = text.replace("\n", " ")
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def chunk_text(text: str) -> List[str]:
    return text_splitter.split_text(text)


# =========================
# 🔥 VALIDATE METADATA
# =========================
def validate_metadata(metadata: Dict):
    allowed_sources = ["manual", "document"]

    if metadata.get("source") not in allowed_sources:
        raise ValueError("❌ Only 'manual' or 'document' allowed")

    if metadata.get("type") != "kb":
        raise ValueError("❌ Only 'type=kb' allowed")


# =========================
# 🔥 PREPARE CHUNKS
# =========================
def prepare_chunks(text: str) -> List[str]:
    if not text or len(text.strip()) < 20:
        return []

    text = clean_text(text)
    chunks = chunk_text(text)

    return [c for c in chunks if c.strip() and len(c.strip()) > 20]


# =========================
# 🔥 SAFE EMBEDDING (WITH RETRY)
# =========================
def generate_embeddings(chunks: List[str], retries: int = 3):
    for attempt in range(retries):
        try:
            return embedding.embed_documents(chunks)
        except Exception as e:
            logger.warning(f"[Retry {attempt+1}] Embedding failed: {str(e)}")

    raise RuntimeError("Embedding failed after retries")


# =========================
# 🔥 STORE CHUNKS (OPTIMIZED)
# =========================
def store_chunks(chunks: List[str], metadatas: List[Dict], admin_id: int):

    # 🔴 STEP 8: Validate input chunks
    if not chunks:
        raise ValueError("Chunking failed")

    # 🔴 STEP 9: Validate chunks & metadata length match
    if len(chunks) != len(metadatas):
        raise ValueError("Chunks and metadata mismatch")

    # 🔴 STEP 10: Log total chunks (debugging / monitoring)
    logger.info(f"Total chunks: {len(chunks)}")

    # 🔴 STEP 11: Generate embeddings (text → vector)
    embeddings = generate_embeddings(chunks)

    # 🔴 STEP 12: Generate unique IDs for each chunk
    ids = [str(uuid.uuid4()) for _ in chunks]

    # 🔴 STEP 13: Get vector database collection
    collection = get_collection(admin_id)

    # 🔴 STEP 14: Decide batch size dynamically
    BATCH_SIZE = 100 if len(chunks) > 100 else len(chunks)

    # 🔴 STEP 15: Process chunks in batches
    for i in range(0, len(chunks), BATCH_SIZE):

        try:
            # 🔴 STEP 16: Store batch in vector DB
            collection.add(
                documents=chunks[i:i+BATCH_SIZE],        # actual text
                embeddings=embeddings[i:i+BATCH_SIZE],  # vectors
                metadatas=metadatas[i:i+BATCH_SIZE],    # extra info
                ids=ids[i:i+BATCH_SIZE]                 # unique ids
            )

        except Exception as e:
            # 🔴 STEP 17: Handle DB insert error safely
            logger.error(f"Batch insert failed: {str(e)}")


# =========================
# 🔥 MAIN STORE FUNCTION
# =========================
def store_text(text: str, metadata: Dict, admin_id: int):

    # 🔴 STEP 1: Validate metadata (security check)
    validate_metadata(metadata)

    # 🔴 STEP 2: Input validation
    if not text or len(text.strip()) < 20:
        raise ValueError("Text too small")

    # 🔴 STEP 3: Convert large text → chunks
    chunks = prepare_chunks(text)

    if not chunks:
        raise ValueError("Chunking failed")

    metadatas = []
    seen_hashes = set()  # 🔴 STEP 4: Prevent duplicate chunks

    for i, chunk in enumerate(chunks):

        # 🔴 STEP 5: Generate unique hash
        chunk_hash = generate_hash(chunk)

        if chunk_hash in seen_hashes:
            continue
        seen_hashes.add(chunk_hash)

        # 🔴 STEP 6: Metadata enrichment
        meta = metadata.copy()
        meta.update({
            "admin_id": admin_id,
            "chunk_index": i,
            "text_length": len(chunk),
            "word_count": len(chunk.split()),
            "timestamp": str(datetime.utcnow()),
            "hash": chunk_hash,
            "type": "kb"
        })

        metadatas.append(meta)

    # 🔴 STEP 7: Store everything
    store_chunks(chunks, metadatas, admin_id)

    return {
        "status": "success",
        "chunks": len(metadatas)
    }


# =========================
# 🔥 FILE PROCESSOR
# =========================
def process_file_text(
    text: Optional[str] = None,
    file_name: Optional[str] = None,
    source_id: Optional[int] = None,
    admin_id: Optional[int] = None,
    documents: Optional[List] = None
):

    if not file_name or source_id is None or admin_id is None:
        raise ValueError("Missing required params")

    base_metadata = {
        "source": "document",
        "file_name": file_name,
        "source_id": str(source_id),
        "type": "kb"
    }

    validate_metadata(base_metadata)

    # 🔥 MULTI-DOC SUPPORT
    if documents:
        all_chunks = []
        all_metadatas = []

        for doc_index, doc in enumerate(documents):

            text = getattr(doc, "page_content", "") or ""
            chunks = prepare_chunks(text)

            if not chunks:
                continue

            for chunk in chunks:
                meta = base_metadata.copy()
                meta.update({
                    "doc_index": doc_index
                })

                all_chunks.append(chunk)
                all_metadatas.append(meta)

        if not all_chunks:
            raise ValueError("No valid content")

        return store_text(" ".join(all_chunks), base_metadata, admin_id)

    # 🔥 SINGLE TEXT
    if text:
        return store_text(text, base_metadata, admin_id)

    raise ValueError("Provide text or documents")


# =========================
# 🔥 MANUAL INPUT
# =========================
def process_manual_text(text: str, source_id: str, admin_id: int):

    metadata = {
        "source": "manual",
        "type": "kb",
        "source_id": str(source_id)
    }

    return store_text(text, metadata, admin_id)


# =========================
# 🔥 DELETE
# =========================
def delete_by_source(source_id: str, admin_id: int, source: str):

    collection = get_collection(admin_id)

    collection.delete(
        where={
            "$and": [
                {"source_id": str(source_id)},
                {"admin_id": admin_id},
                {"source": source}
            ]
        }
    )

    logger.info("Delete operation completed")


# =========================
# 🔥 RETRIEVE (OPTIONAL)
# =========================
def get_by_source(source_id: str, admin_id: int):

    collection = get_collection(admin_id)

    return collection.get(
        where={
            "$and": [
                {"source_id": str(source_id)},
                {"admin_id": admin_id}
            ]
        }
    )