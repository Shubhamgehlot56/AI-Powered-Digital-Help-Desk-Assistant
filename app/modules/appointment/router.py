from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.modules.appointment.schemas import RepeatType, DayEnum

from app.database import get_db
from app.model import User
from app.modules.auth.routes import get_current_user
from app.core.security import get_admin_user
from app.modules.appointment.model import Appointment, AdminAvailability
from app.modules.appointment.schemas import (
    AppointmentCreate,
    AppointmentResponse,
    RescheduleRequest
)
from sqlalchemy.exc import IntegrityError


router = APIRouter(prefix="/appointments")


# ========================
# 🔧 HELPER FUNCTION
# ========================
def generate_slots(start_time, end_time, duration):
    slots = []
    current = datetime.combine(datetime.today(), start_time)
    end = datetime.combine(datetime.today(), end_time)
    slot_delta = timedelta(minutes=duration)

    while current + slot_delta <= end:
        slots.append(current.strftime("%I:%M %p").lstrip("0"))
        current += slot_delta

    return slots


def ensure_regular_user(user):
    if not isinstance(user, User):
        raise HTTPException(403, "Only users can access this endpoint")


def validate_slot_time(availability: AdminAvailability, slot_time):
    start = datetime.combine(datetime.today(), availability.start_time)
    selected = datetime.combine(datetime.today(), slot_time)
    end = datetime.combine(datetime.today(), availability.end_time)
    slot_delta = timedelta(minutes=availability.slot_duration)

    if selected < start or selected + slot_delta > end:
        raise HTTPException(400, "Outside working hours")

    minutes_from_start = int((selected - start).total_seconds() // 60)
    if minutes_from_start % availability.slot_duration != 0:
        raise HTTPException(400, "Invalid slot time")


def slot_is_past(selected_date, slot):
    slot_time = datetime.strptime(slot, "%I:%M %p").time()
    return datetime.combine(selected_date, slot_time) <= datetime.now()


def availability_date_filter(selected_date):
    return or_(
        AdminAvailability.specific_date == selected_date,
        and_(
            AdminAvailability.specific_date.is_(None),
            AdminAvailability.day_of_week == selected_date.weekday()
        )
    )


# ========================
# 👤 USER APIs
# ========================

@router.post("/")
def book_appointment(
    data: AppointmentCreate,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ensure_regular_user(user)

    appointment_datetime = datetime.combine(
        data.appointment_date,
        data.appointment_time
    )

    if appointment_datetime <= datetime.now():
        raise HTTPException(400, "Cannot book past time")

    # ✅ CHANGE: weekday based availability
    availability = db.query(AdminAvailability).filter(
        AdminAvailability.admin_id == data.admin_id,
        availability_date_filter(data.appointment_date),
        AdminAvailability.start_time <= data.appointment_time,
        AdminAvailability.end_time > data.appointment_time
    ).first()

    if not availability:
        raise HTTPException(400, "Outside working hours")

    # 🔥 SLOT VALIDATION
    validate_slot_time(availability, data.appointment_time)

    

    # conflict check
    existing = db.query(Appointment).filter(
        Appointment.admin_id == data.admin_id,
        Appointment.appointment_date == data.appointment_date,
        Appointment.appointment_time == data.appointment_time,
        Appointment.status == "CONFIRMED"
    ).first()

    if existing:
        raise HTTPException(400, "Slot already booked")

    appt = Appointment(
        admin_id=data.admin_id,
        user_id=user.id,
        appointment_date=data.appointment_date,
        appointment_time=data.appointment_time,
        reason=data.reason
    )
    try:
        db.add(appt)
        db.commit()
        db.refresh(appt)
    except IntegrityError:
        db.rollback()
        raise HTTPException(400, "Slot already booked")
    
    return {
        "message": "Appointment requested",
        "appointment_id": appt.id,
        "status": appt.status
    }


@router.get("/my", response_model=list[AppointmentResponse])
def my_appointments(user=Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_regular_user(user)

    return db.query(Appointment).filter(
        Appointment.user_id == user.id
    ).order_by(Appointment.id.desc()).all()


@router.put("/{id}/cancel")
def cancel_my_appointment(
    id: int,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ensure_regular_user(user)

    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.user_id == user.id
    ).first()

    if not appt:
        raise HTTPException(404, "Not found")

    # ✅ only block if already cancelled
    if appt.status == "CANCELLED":
        raise HTTPException(400, "Already cancelled")

    appt.status = "CANCELLED"
    db.commit()

    return {"message": "Cancelled successfully"}


@router.put("/{id}/reschedule")
def reschedule_appointment(
    id: int,
    data: RescheduleRequest,
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ensure_regular_user(user)

    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.user_id == user.id
    ).first()

    if not appt:
        raise HTTPException(404, "Not found")

    # ❌ block past datetime
    if appt.status == "CANCELLED":
        raise HTTPException(400, "Cannot reschedule a cancelled appointment")

    new_datetime = datetime.combine(
        data.appointment_date,
        data.appointment_time
    )

    if new_datetime <= datetime.now():
        raise HTTPException(400, "Cannot select past time")

    availability = db.query(AdminAvailability).filter(
        AdminAvailability.admin_id == appt.admin_id,
        availability_date_filter(data.appointment_date),
        AdminAvailability.start_time <= data.appointment_time,
        AdminAvailability.end_time > data.appointment_time
    ).first()

    if not availability:
        raise HTTPException(400, "Outside working hours")
    
    validate_slot_time(availability, data.appointment_time)

    # 🔥 conflict check
    conflict = db.query(Appointment).filter(
        Appointment.admin_id == appt.admin_id,
        Appointment.appointment_date == data.appointment_date,
        Appointment.appointment_time == data.appointment_time,
        Appointment.status == "CONFIRMED",
        Appointment.id != id
    ).first()

    if conflict:
        raise HTTPException(400, "Slot already booked")

    appt.appointment_date = data.appointment_date
    appt.appointment_time = data.appointment_time
    appt.status = "PENDING"

    db.commit()

    return {"message": "Rescheduled, waiting for approval"}


# ========================
# 👨‍💼 ADMIN APIs
# ========================


@router.get("/admin/appointments", response_model=list[AppointmentResponse])
def get_all_appointments(
    status: str = None,
    date: str = None,
    user_id: int = None,
    db: Session = Depends(get_db),
    admin = Depends(get_admin_user)
):
    query = db.query(Appointment).filter(
        Appointment.admin_id == admin.id
    )

    # 🔹 filter by status
    if status:
        query = query.filter(Appointment.status == status)

    # 🔹 filter by date
    if date:
        try:
            parsed_date = datetime.strptime(date, "%Y-%m-%d").date()
            query = query.filter(Appointment.appointment_date == parsed_date)
        except ValueError:
            raise HTTPException(400, "Invalid date format")

    # 🔹 filter by user
    if user_id:
        query = query.filter(Appointment.user_id == user_id)

    return query.order_by(Appointment.id.desc()).all()



# ========================
# 👨‍💼 ADMIN - SET AVAILABILITY (NEW)
# ========================

@router.post("/admin/availability")
def set_availability(
    start_time: str,
    end_time: str,
    slot_duration: int,
    repeat_type: RepeatType,
    days: list[DayEnum] = Query(None),
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    try:
        start = datetime.strptime(start_time, "%H:%M").time()
        end = datetime.strptime(end_time, "%H:%M").time()
    except ValueError:
        raise HTTPException(400, "Invalid time format")

    if start >= end:
        raise HTTPException(400, "Start must be before end")

    if slot_duration <= 0:
        raise HTTPException(400, "Slot duration must be greater than 0")

    day_map = {
        "monday": 0,
        "tuesday": 1,
        "wednesday": 2,
        "thursday": 3,
        "friday": 4,
        "saturday": 5,
        "sunday": 6
    }

    # 🔥 repeat logic
    if repeat_type == "daily":
        selected_days = [0,1,2,3,4,5,6]

    elif repeat_type == "weekdays":
        selected_days = [0,1,2,3,4]

    elif repeat_type == "custom":
        if not days:
            raise HTTPException(400, "Days required")

        selected_days = [day_map[d.value] for d in days]

    else:
        raise HTTPException(400, "Invalid repeat_type")

    added = []

    for day in selected_days:

        existing = db.query(AdminAvailability).filter(
            AdminAvailability.admin_id == admin.id,
            AdminAvailability.day_of_week == day,
            AdminAvailability.specific_date.is_(None)
        ).all()

        # 🔥 overlap check (INSIDE loop)
        for ex in existing:
            if not (end <= ex.start_time or start >= ex.end_time):
                raise HTTPException(400, f"Time overlap on day {day}")

        # ✅ insert (INSIDE loop)
        availability = AdminAvailability(
            admin_id=admin.id, 
            day_of_week=day,
            specific_date=None,
            start_time=start,
            end_time=end,
            slot_duration=slot_duration
        )

        db.add(availability)
        added.append(day)

    db.commit()

    return {
        "message": "Availability set",
        "days": added
    }


@router.put("/admin/{id}/confirm")
def confirm_appointment(id: int, db: Session = Depends(get_db), admin=Depends(get_admin_user)):
    
    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.admin_id == admin.id
    ).first()

    if not appt:
        raise HTTPException(404, "Not found")

    if appt.status == "CANCELLED":
        raise HTTPException(400, "Cannot confirm a cancelled appointment")

    conflict = db.query(Appointment).filter(
        Appointment.admin_id == appt.admin_id,
        Appointment.appointment_date == appt.appointment_date,
        Appointment.appointment_time == appt.appointment_time,
        Appointment.status == "CONFIRMED",
        Appointment.id != id
    ).first()

    if conflict:
        raise HTTPException(400, "Slot already taken")

    appt.status = "CONFIRMED"
    db.commit()

    return {"message": "Confirmed"}


@router.put("/admin/{id}/cancel")
def admin_cancel_appointment(
    id: int,
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.admin_id == admin.id
    ).first()

    if not appt:
        raise HTTPException(404, "Appointment not found")

    # ❌ already cancelled
    if appt.status == "CANCELLED":
        raise HTTPException(400, "Already cancelled")

    appt.status = "CANCELLED"
    db.commit()

    return {
        "message": "Appointment cancelled by admin",
        "appointment_id": id
    }


# ========================
# 📅 GET SLOTS (UPDATED)
# ========================

@router.get("/slots")
def get_available_slots(
    admin_id: int = Query(...),
    date: str = Query(...),
    user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        selected_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(400, "Invalid date format")

    # ✅ CHANGE: weekday logic
    availabilities = db.query(AdminAvailability).filter(
        AdminAvailability.admin_id == admin_id,   # 🔥 REQUIRED
        availability_date_filter(selected_date)
    ).all()

    if not availabilities:
        return {"date": selected_date, "slots": []}

    all_slots = []

    for a in availabilities:
        slots = generate_slots(a.start_time, a.end_time, a.slot_duration)
        all_slots.extend(slots)

    all_slots = sorted(set(all_slots), key=lambda x: datetime.strptime(x, "%I:%M %p").time())

    booked = db.query(Appointment).filter(
        Appointment.admin_id == admin_id,
        Appointment.appointment_date == selected_date,
        Appointment.status == "CONFIRMED"
    ).all()

    booked_slots = {
        b.appointment_time.strftime("%I:%M %p").lstrip("0") for b in booked
    }

    result = []

    for slot in all_slots:
        result.append({
            "time": slot,
            "available": slot not in booked_slots and not slot_is_past(selected_date, slot)
        })

    return {
        "date": selected_date,
        "slots": result
    }

# @router.get("/slots")
# def get_available_slots(
#     date: str = Query(...),
#     user=Depends(get_current_user),
#     db: Session = Depends(get_db)
# ):
#     try:
#         selected_date = datetime.strptime(date, "%Y-%m-%d").date()
#     except ValueError:
#         raise HTTPException(400, "Invalid date format")

#     # ✅ weekday based availability
#     availabilities = db.query(AdminAvailability).filter(
#         AdminAvailability.day_of_week == selected_date.weekday()
#     ).all()

#     if not availabilities:
#         return {"date": selected_date, "slots": []}

#     all_slots = []

#     # 🔥 include availability_id
#     for a in availabilities:
#         slots = generate_slots(a.start_time, a.end_time, a.slot_duration)

#         for slot in slots:
#             all_slots.append({
#                 "time": slot,
#                 "availability_id": a.id   # ✅ IMPORTANT
#             })

#     # remove duplicates + sort
#     unique_slots = {
#         (s["time"], s["availability_id"]) for s in all_slots
#     }

#     all_slots = sorted(
#         [{"time": t, "availability_id": aid} for t, aid in unique_slots],
#         key=lambda x: datetime.strptime(x["time"], "%I:%M %p").time()
#     )

#     # booked slots
#     booked = db.query(Appointment).filter(
#         Appointment.appointment_date == selected_date,
#         Appointment.status == "CONFIRMED"
#     ).all()

#     booked_slots = {
#         b.appointment_time.strftime("%I:%M %p").lstrip("0") for b in booked
#     }

#     result = []

#     for slot in all_slots:
#         result.append({
#             "time": slot["time"],
#             "availability_id": slot["availability_id"],  # ✅ send to frontend
#             "available": slot["time"] not in booked_slots
#         })

#     return {
#         "date": selected_date,
#         "slots": result
#     }

@router.put("/admin/{id}/reschedule")
def admin_reschedule(
    id: int,
    data: RescheduleRequest,
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    appt = db.query(Appointment).filter(
        Appointment.id == id,
        Appointment.admin_id == admin.id
    ).first()

    if not appt:
        raise HTTPException(404, "Appointment not found")

    if appt.status == "CANCELLED":
        raise HTTPException(400, "Cannot reschedule a cancelled appointment")

    new_datetime = datetime.combine(
        data.appointment_date,
        data.appointment_time
    )

    if new_datetime <= datetime.now():
        raise HTTPException(400, "Cannot select past time")

    # ✅ DATE BASED availability
    availability = db.query(AdminAvailability).filter(
        AdminAvailability.admin_id == admin.id,
        availability_date_filter(data.appointment_date),
        AdminAvailability.start_time <= data.appointment_time,
        AdminAvailability.end_time > data.appointment_time
    ).first()

    if not availability:
        raise HTTPException(400, "Outside working hours")
    
    validate_slot_time(availability, data.appointment_time)


    # if not (availability.start_time <= data.appointment_time < availability.end_time):
    #     raise HTTPException(400, "Outside working hours")

    # conflict check
    conflict = db.query(Appointment).filter(
        Appointment.admin_id == appt.admin_id,
        Appointment.appointment_date == data.appointment_date,
        Appointment.appointment_time == data.appointment_time,
        Appointment.status == "CONFIRMED",
        Appointment.id != id
    ).first()

    if conflict:
        raise HTTPException(400, "Slot already taken")

    appt.appointment_date = data.appointment_date
    appt.appointment_time = data.appointment_time
    appt.status = "CONFIRMED"

    db.commit()

    return {"message": "Rescheduled & confirmed"}


@router.get("/admin/stats")
def get_admin_stats(
    date: str = None,
    db: Session = Depends(get_db),
    admin = Depends(get_admin_user)
):
    query = db.query(Appointment).filter(
        Appointment.admin_id == admin.id
    )

    # 🔹 optional date filter
    if date:
        try:
            parsed_date = datetime.strptime(date, "%Y-%m-%d").date()
            query = query.filter(Appointment.appointment_date == parsed_date)
        except ValueError:
            raise HTTPException(400, "Invalid date format (YYYY-MM-DD)")

    # 🔹 counts
    total = query.count()

    confirmed = query.filter(Appointment.status == "CONFIRMED").count()
    pending = query.filter(Appointment.status == "PENDING").count()
    cancelled = query.filter(Appointment.status == "CANCELLED").count()

    return {
        "total": total,
        "confirmed": confirmed,
        "pending": pending,
        "cancelled": cancelled
    }

# ========================
# 📊 SLOT STATUS
# ========================

@router.get("/slots/status")
def get_slot_status(
    date: str = Query(...),
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    # ✅ HANDLE INVALID DATE
    try:
        selected_date = datetime.strptime(date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(400, "Invalid date format (YYYY-MM-DD)")

    availabilities = db.query(AdminAvailability).filter(
        AdminAvailability.admin_id == admin.id,   # 🔥 REQUIRED
        availability_date_filter(selected_date)
    ).all()

    all_slots = []
    for a in availabilities:
        all_slots.extend(generate_slots(a.start_time, a.end_time, a.slot_duration))

    all_slots = sorted(
        set(all_slots),
        key=lambda x: datetime.strptime(x, "%I:%M %p").time()
    )

    booked = db.query(Appointment).filter(
        Appointment.appointment_date == selected_date,
        Appointment.status.in_(["PENDING", "CONFIRMED"]),
        Appointment.admin_id == admin.id,
    ).all()

    confirmed_slots = [
        b.appointment_time.strftime("%I:%M %p").lstrip("0")
        for b in booked
        if b.status == "CONFIRMED"
    ]

    booked_slots = [
        b.appointment_time.strftime("%I:%M %p").lstrip("0")
        for b in booked
        if b.status == "CONFIRMED"
    ]

    pending_slots = [
        b.appointment_time.strftime("%I:%M %p").lstrip("0")
        for b in booked
        if b.status == "PENDING"
    ]

    available_slots = [
        s for s in all_slots
        if s not in confirmed_slots and not slot_is_past(selected_date, s)
    ]

    return {
        "date": selected_date,
        "booked_slots": booked_slots,
        "pending_slots": pending_slots,
        "available_slots": available_slots
    }



@router.delete("/admin/availability")
def delete_availability(
    day: DayEnum = None,
    date: str = None,
    confirm: bool = Query(False),
    admin=Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    day_map = {
        "monday": 0,
        "tuesday": 1,
        "wednesday": 2,
        "thursday": 3,
        "friday": 4,
        "saturday": 5,
        "sunday": 6
    }

    # ❌ validation
    if not day and not date:
        raise HTTPException(400, "Provide day or date")

    if day and date:
        raise HTTPException(400, "Provide only one: day OR date")

    # =========================
    # 🔥 DELETE BY DAY
    # =========================
    if day:
        day_value = day_map[day.value]

        records = db.query(AdminAvailability).filter(
            AdminAvailability.day_of_week == day_value,
            AdminAvailability.specific_date.is_(None),
            AdminAvailability.admin_id == admin.id
        ).all()

        if not records:
            raise HTTPException(404, "No availability found")

        if len(records) > 1 and not confirm:
            raise HTTPException(
                409,
                f"This will delete {len(records)} recurring availability records for {day.value}. Pass confirm=true to delete."
            )

        for r in records:
            db.delete(r)

        db.commit()

        return {
            "message": f"Availability deleted for {day.value}",
            "deleted_count": len(records)
        }

    # =========================
    # 🔥 DELETE BY DATE
    # =========================
    if date:
        try:
            parsed_date = datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(400, "Invalid date format (YYYY-MM-DD)")

        records = db.query(AdminAvailability).filter(
            AdminAvailability.specific_date == parsed_date,
            AdminAvailability.admin_id == admin.id
        ).all()

        if not records:
            raise HTTPException(404, "No availability found")

        if len(records) > 1 and not confirm:
            raise HTTPException(
                409,
                f"This will delete {len(records)} availability records for date {parsed_date}. Pass confirm=true to delete."
            )

        for r in records:
            db.delete(r)

        db.commit()

        return {
            "message": f"Availability deleted for date {parsed_date}",
            "deleted_count": len(records)
        }
