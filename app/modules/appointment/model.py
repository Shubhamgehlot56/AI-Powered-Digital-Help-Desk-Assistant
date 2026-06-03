from sqlalchemy import Column, Integer, String, Date, Time, ForeignKey, DateTime, Enum
from app.database import Base
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship



class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("admins.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"))

    appointment_date = Column(Date, nullable=False, index=True)
    appointment_time = Column(Time, nullable=False, index=True)

    status = Column(
        Enum("PENDING", "CONFIRMED", "CANCELLED", name="status_enum"),
        default="PENDING",
        nullable=False
    )

    reason = Column(String, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    admin = relationship("Admin")

class AdminAvailability(Base):
    __tablename__ = "admin_availability"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, ForeignKey("admins.id"), nullable=False)
    
    day_of_week = Column(Integer, nullable=True, index=True)  # 0=Mon ... 6=Sun
    specific_date = Column(Date, nullable=True, index=True)

    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    slot_duration = Column(Integer, nullable=False)

    admin = relationship("Admin")
