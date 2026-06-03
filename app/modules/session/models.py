from sqlalchemy import Column, String, Text, TIMESTAMP, ForeignKey, Boolean, Integer
from sqlalchemy.sql import func
from app.database import Base
import uuid
from sqlalchemy.orm import relationship

class Session(Base):

    __tablename__ = "sessions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_id = Column(Integer, ForeignKey("admins.id"), nullable=False)
    name = Column(String, nullable=False)
    draft = Column(Text, default="")
    created_at = Column(TIMESTAMP, server_default=func.now())
    is_enabled = Column(Boolean, default=False)

class KnowledgeBase(Base):

    __tablename__ = "knowledgebase"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_id = Column(Integer, ForeignKey("admins.id"), nullable=False)
    session_id = Column(String, ForeignKey("sessions.id", ondelete="CASCADE"))
    text = Column(Text, nullable=False)
    created_at = Column(TIMESTAMP, server_default=func.now())

    admin = relationship("Admin")