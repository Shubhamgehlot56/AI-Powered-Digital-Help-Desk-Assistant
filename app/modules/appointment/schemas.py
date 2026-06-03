from pydantic import BaseModel, field_validator
from datetime import date, time, datetime
from enum import Enum


class StatusEnum(str, Enum):
    PENDING = "PENDING"
    CONFIRMED = "CONFIRMED"
    CANCELLED = "CANCELLED"


class AppointmentCreate(BaseModel):
    admin_id: int 
    appointment_date: date
    appointment_time: time
    reason: str

    @field_validator("appointment_date")
    def validate_date(cls, v):
        if v < datetime.today().date():
            raise ValueError("Cannot book past date")
        return v


class AppointmentResponse(BaseModel):
    id: int
    appointment_date: date
    appointment_time: time
    status: StatusEnum
    reason: str | None

    class Config:
        from_attributes = True


class RescheduleRequest(BaseModel):
    appointment_date: date
    appointment_time: time

    @field_validator("appointment_date")
    def validate_date(cls, v):
        if v < datetime.today().date():
            raise ValueError("Cannot select past date")
        return v
    
class RepeatType(str, Enum):
    daily = "daily"
    weekdays = "weekdays"
    custom = "custom"


class DayEnum(str, Enum):
    monday = "monday"
    tuesday = "tuesday"
    wednesday = "wednesday"
    thursday = "thursday"
    friday = "friday"
    saturday = "saturday"
    sunday = "sunday"