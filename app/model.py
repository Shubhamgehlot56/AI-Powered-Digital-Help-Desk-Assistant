#Database models (SQLAlchemy): Ye table banata hai.
from sqlalchemy import Column, Integer, String, Boolean, Text, ForeignKey, DateTime, Date, Time, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime
from sqlalchemy.sql import func


class Admin(Base):
    __tablename__ = "admins"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password = Column(String, nullable=False)
    plan = Column(String, default="free")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    custom_prompt = Column(Text, nullable=True)



class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    
    hashed_password = Column(String, nullable=True)
    
    google_id = Column(String, unique=True, nullable=True, index=True)
    picture = Column(String, nullable=True)
    
    auth_provider = Column(String, default="local")  # local / google
    
    custom_prompt = Column(Text, nullable=True)
    
    

    created_at = Column(DateTime, default=datetime.utcnow)

class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("admins.id"), nullable=False, index=True)
    filename = Column(String, nullable=False)
    filepath = Column(String, nullable=False)
    is_enabled = Column(Boolean, default=True) 
    
    admin = relationship("Admin")

#QuestionRequest model

class QuestionRequest(Base):
    __tablename__ = "question_requests"

    id = Column(Integer, primary_key=True, index=True)
    
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    admin_id = Column(Integer, ForeignKey("admins.id"), nullable=False, index=True)
    session_id = Column(String, index=True)
    question = Column(Text)
    ai_answer = Column(Text, nullable=True)
    human_answer = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="pending")
    is_public =Column(Boolean, default=False)
    
    
    # requested_admin_review = Column(Boolean, default=False)
    # pending
    # ai_answered
    # human_answered

