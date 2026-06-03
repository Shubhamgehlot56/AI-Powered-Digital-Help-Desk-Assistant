from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings
import chromadb

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


#**********************************************------------

# 🔥 persistent storage path
client = chromadb.PersistentClient(path="chroma_db")

# 🔥 collection create
def get_collection(admin_id: int):
    return client.get_or_create_collection(
        name=f"rag_admin_{admin_id}"
    )

