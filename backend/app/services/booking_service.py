"""Core business logic for slot calculation, double-booking prevention, pricing, and notifications."""

from datetime import date, datetime, time, timedelta
from decimal import Decimal, ROUND_HALF_UP
import secrets
from typing import List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.entities import (
    Appointment,
    Availability,
    Beautician,
    Notification,
    Offer,
    Review,
    Service,
    TimeSlot,
)


def time_to_minutes(t: time) -> int:
    return t.hour * 60 + t.minute


def minutes_to_time(total_minutes: int) -> time:
    total_minutes = max(0, min(total_minutes, 23 * 60 + 59))
    return time(hour=total_minutes // 60, minute=total_minutes % 60)


def fmt_time(t: time) -> str:
    return t.strftime("%H:%M")


def generate_booking_code(db: Session) -> str:
    """Generate a unique human-friendly booking code like LUM-2026-4821."""
    year = datetime.now().year
    for _ in range(25):
        rand_part = secrets.randbelow(9000) + 1000
        code = f"LUM-{year}-{rand_part}"
        exists = db.query(Appointment.id).filter(Appointment.booking_code == code).first()
        if not exists:
            return code
    return f"LUM-{year}-{secrets.token_hex(3).upper()}"


def generate_transaction_ref() -> str:
    """Generate a unique payment transaction reference."""
    ts = datetime.now().strftime("%Y%m%d%H%M")
    return f"TXN-{ts}-{secrets.token_hex(3).upper()}"


def calculate_offer_discount(
    db: Session, code: Optional[str], amount: Decimal
) -> Tuple[Optional[Offer], Decimal, str]:
    """Validate promo code and return (offer_or_none, discount_amount, message)."""
    if not code or not code.strip():
        return None, Decimal("0.00"), "No promo code applied."

    normalized = code.strip().upper()
    offer = db.query(Offer).filter(Offer.code == normalized).first()
    if not offer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Promo code '{normalized}' not found.",
        )

    today = date.today()
    if not offer.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo code '{normalized}' is currently inactive.",
        )
    if today < offer.valid_from or today > offer.valid_until:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo code '{normalized}' is expired or not yet active.",
        )
    if offer.usage_limit is not None and offer.used_count >= offer.usage_limit:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Promo code '{normalized}' has reached its usage limit.",
        )
    if amount < Decimal(offer.min_order_amount):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Minimum booking amount of ₹{offer.min_order_amount:.0f} required for '{normalized}'.",
        )

    if offer.discount_type == "percentage":
        discount = (amount * Decimal(offer.discount_value) / Decimal("100")).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        if offer.max_discount_amount is not None:
            discount = min(discount, Decimal(offer.max_discount_amount))
    else:
        discount = min(Decimal(offer.discount_value), amount)

    return offer, discount, f"Applied {offer.title} (-₹{discount:.2f})"


def get_beautician_working_window(
    db: Session, beautician_id: int, target_date: date
) -> Tuple[bool, Optional[time], Optional[time], Optional[str]]:
    """Determine if a beautician is working on target_date and return (is_working, start, end, note)."""
    beautician = db.query(Beautician).filter(Beautician.id == beautician_id).first()
    if not beautician or not beautician.is_available:
        return False, None, None, "Beautician is currently unavailable"

    # Specific date override takes precedence over weekly schedule
    override = (
        db.query(Availability)
        .filter(
            Availability.beautician_id == beautician_id,
            Availability.specific_date == target_date,
        )
        .order_by(Availability.id.desc())
        .first()
    )
    if override:
        if not override.is_working:
            return False, None, None, override.notes or "On leave"
        return True, override.start_time, override.end_time, override.notes

    # Weekly schedule (0=Monday .. 6=Sunday)
    weekday = target_date.weekday()
    weekly = (
        db.query(Availability)
        .filter(
            Availability.beautician_id == beautician_id,
            Availability.specific_date.is_(None),
            Availability.day_of_week == weekday,
        )
        .first()
    )
    if weekly:
        if not weekly.is_working:
            return False, None, None, weekly.notes or "Day off"
        return True, weekly.start_time, weekly.end_time, weekly.notes

    # Default salon hours if no explicit schedule row exists
    return True, time(9, 0), time(20, 0), None


def has_booking_conflict(
    db: Session,
    beautician_id: int,
    target_date: date,
    start_t: time,
    end_t: time,
    exclude_appointment_id: Optional[int] = None,
) -> bool:
    """Check if any active (non-cancelled) appointment overlaps [start_t, end_t)."""
    query = db.query(Appointment).filter(
        Appointment.beautician_id == beautician_id,
        Appointment.appointment_date == target_date,
        Appointment.status != "cancelled",
        Appointment.start_time < end_t,
        Appointment.end_time > start_t,
    )
    if exclude_appointment_id is not None:
        query = query.filter(Appointment.id != exclude_appointment_id)
    return query.first() is not None


def compute_available_slots(
    db: Session,
    beautician_id: int,
    service_id: int,
    target_date: date,
    exclude_appointment_id: Optional[int] = None,
) -> List[dict]:
    """Compute real-time available time slots from database records."""
    service = db.query(Service).filter(Service.id == service_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found.")

    duration = int(service.duration_minutes)
    slots = (
        db.query(TimeSlot)
        .filter(TimeSlot.is_active.is_(True))
        .order_by(TimeSlot.display_order.asc(), TimeSlot.start_time.asc())
        .all()
    )

    is_working, work_start, work_end, off_reason = get_beautician_working_window(
        db, beautician_id, target_date
    )

    existing_appointments = (
        db.query(Appointment)
        .filter(
            Appointment.beautician_id == beautician_id,
            Appointment.appointment_date == target_date,
            Appointment.status != "cancelled",
        )
        .all()
    )
    if exclude_appointment_id is not None:
        existing_appointments = [
            a for a in existing_appointments if a.id != exclude_appointment_id
        ]

    today = date.today()
    now_minutes = datetime.now().hour * 60 + datetime.now().minute + 30
    results: List[dict] = []

    for slot in slots:
        slot_start_min = time_to_minutes(slot.start_time)
        slot_end_min = slot_start_min + duration
        slot_end_time = minutes_to_time(slot_end_min)

        available = True
        reason: Optional[str] = None

        if target_date < today:
            available = False
            reason = "Past date"
        elif target_date == today and slot_start_min <= now_minutes:
            available = False
            reason = "Time passed"
        elif not is_working:
            available = False
            reason = off_reason or "Beautician unavailable"
        elif work_start and work_end:
            if slot.start_time < work_start or slot_end_min > time_to_minutes(work_end):
                available = False
                reason = "Outside working hours"

        if available:
            for appt in existing_appointments:
                appt_start = time_to_minutes(appt.start_time)
                appt_end = time_to_minutes(appt.end_time)
                if slot_start_min < appt_end and slot_end_min > appt_start:
                    available = False
                    reason = "Already booked"
                    break

        results.append(
            {
                "time_slot_id": slot.id,
                "slot_label": slot.slot_label,
                "start_time": fmt_time(slot.start_time),
                "end_time": fmt_time(slot_end_time),
                "available": available,
                "reason": reason,
            }
        )

    return results


def create_notification(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "system",
    link_url: Optional[str] = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notif_type,
        link_url=link_url,
    )
    db.add(notif)
    return notif


def refresh_beautician_rating(db: Session, beautician_id: int) -> None:
    """Recalculate average rating and published review count for a beautician."""
    agg = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(
            Review.beautician_id == beautician_id,
            Review.is_published.is_(True),
        )
        .first()
    )
    avg_rating, count = agg if agg else (None, 0)
    beautician = db.query(Beautician).filter(Beautician.id == beautician_id).first()
    if beautician:
        beautician.rating = Decimal(str(round(float(avg_rating or 5.0), 2)))
        beautician.total_reviews = int(count or 0)


def serialize_appointment(appt: Appointment) -> dict:
    """Serialize an Appointment ORM object with nested display fields."""
    return {
        "id": appt.id,
        "booking_code": appt.booking_code,
        "customer_id": appt.customer_id,
        "customer_name": appt.customer.user.full_name if appt.customer and appt.customer.user else "Guest",
        "customer_email": appt.customer.user.email if appt.customer and appt.customer.user else "",
        "customer_phone": appt.customer.user.phone if appt.customer and appt.customer.user else None,
        "beautician_id": appt.beautician_id,
        "beautician_name": appt.beautician.user.full_name if appt.beautician and appt.beautician.user else "Stylist",
        "beautician_specialty": appt.beautician.specialty if appt.beautician else "",
        "beautician_avatar": appt.beautician.avatar_url if appt.beautician else None,
        "service_id": appt.service_id,
        "service_name": appt.service.name if appt.service else "Service",
        "service_duration": appt.service.duration_minutes if appt.service else 60,
        "service_image": appt.service.image_url if appt.service else None,
        "category_name": (
            appt.service.category.name
            if appt.service and appt.service.category
            else None
        ),
        "time_slot_id": appt.time_slot_id,
        "slot_label": appt.time_slot.slot_label if appt.time_slot else fmt_time(appt.start_time),
        "appointment_date": appt.appointment_date,
        "start_time": fmt_time(appt.start_time),
        "end_time": fmt_time(appt.end_time),
        "status": appt.status,
        "base_price": appt.base_price,
        "discount_amount": appt.discount_amount,
        "total_price": appt.total_price,
        "offer_code": appt.offer.code if appt.offer else None,
        "notes": appt.notes,
        "beautician_notes": appt.beautician_notes,
        "cancellation_reason": appt.cancellation_reason,
        "payment": appt.payment,
        "review": appt.review,
        "created_at": appt.created_at,
        "updated_at": appt.updated_at,
    }
