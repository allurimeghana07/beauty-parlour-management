"""Beauticians router: public showcase, beautician dashboard, daily schedule, availability management."""

from datetime import date
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_beautician, get_db
from app.models.entities import Appointment, Availability, Beautician
from app.schemas.schemas import (
    AvailabilityCreate,
    AvailabilityResponse,
    BeauticianResponse,
)
from app.services.booking_service import serialize_appointment

router = APIRouter(prefix="/beauticians", tags=["Beauticians"])


def _serialize_beautician(b: Beautician, db: Session) -> dict:
    completed = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.beautician_id == b.id, Appointment.status == "completed")
        .scalar()
    )
    avails = (
        db.query(Availability)
        .filter(Availability.beautician_id == b.id)
        .order_by(Availability.specific_date.desc(), Availability.day_of_week.asc())
        .all()
    )
    return {
        "id": b.id,
        "user_id": b.user_id,
        "full_name": b.user.full_name,
        "email": b.user.email,
        "phone": b.user.phone,
        "specialty": b.specialty,
        "bio": b.bio,
        "experience_years": b.experience_years,
        "rating": b.rating,
        "total_reviews": b.total_reviews,
        "avatar_url": b.avatar_url or "/images/service-hair.jpg",
        "is_available": b.is_available,
        "commission_rate": b.commission_rate,
        "is_active": b.user.is_active,
        "completed_appointments": int(completed or 0),
        "availabilities": avails,
    }


@router.get("", response_model=List[BeauticianResponse])
def list_beauticians(include_unavailable: bool = False, db: Session = Depends(get_db)):
    query = db.query(Beautician)
    if not include_unavailable:
        query = query.filter(Beautician.is_available.is_(True))
    beauticians = query.order_by(Beautician.rating.desc(), Beautician.id.asc()).all()
    return [_serialize_beautician(b, db) for b in beauticians]


@router.get("/dashboard/me")
def beautician_dashboard(
    beautician: Beautician = Depends(get_current_beautician),
    db: Session = Depends(get_db),
):
    today = date.today()
    appts = (
        db.query(Appointment)
        .filter(Appointment.beautician_id == beautician.id)
        .order_by(Appointment.appointment_date.asc(), Appointment.start_time.asc())
        .all()
    )
    todays = [a for a in appts if a.appointment_date == today and a.status != "cancelled"]
    upcoming = [a for a in appts if a.appointment_date >= today and a.status in ("pending", "confirmed", "in_progress")]
    completed = [a for a in appts if a.status == "completed"]
    pending = [a for a in appts if a.status == "pending"]

    total_service_value = sum(float(a.total_price) for a in completed)
    estimated_commission = round(total_service_value * (float(beautician.commission_rate) / 100.0), 2)

    return {
        "profile": _serialize_beautician(beautician, db),
        "stats": {
            "today_appointments": len(todays),
            "upcoming_appointments": len(upcoming),
            "pending_appointments": len(pending),
            "completed_appointments": len(completed),
            "average_rating": float(beautician.rating),
            "total_reviews": beautician.total_reviews,
            "estimated_earnings": estimated_commission,
        },
        "today_schedule": [serialize_appointment(a) for a in todays],
        "upcoming": [serialize_appointment(a) for a in upcoming[:8]],
        "history": [serialize_appointment(a) for a in sorted(appts, key=lambda x: (x.appointment_date, x.start_time), reverse=True)[:10]],
    }


@router.get("/me/availability", response_model=List[AvailabilityResponse])
def get_my_availability(
    beautician: Beautician = Depends(get_current_beautician),
    db: Session = Depends(get_db),
):
    return (
        db.query(Availability)
        .filter(Availability.beautician_id == beautician.id)
        .order_by(Availability.specific_date.desc(), Availability.day_of_week.asc())
        .all()
    )


@router.post("/me/availability", response_model=AvailabilityResponse, status_code=status.HTTP_201_CREATED)
def upsert_my_availability(
    payload: AvailabilityCreate,
    beautician: Beautician = Depends(get_current_beautician),
    db: Session = Depends(get_db),
):
    if payload.day_of_week is None and payload.specific_date is None:
        raise HTTPException(
            status_code=400,
            detail="Provide either day_of_week (0-6) or specific_date.",
        )

    existing = None
    if payload.specific_date is not None:
        existing = (
            db.query(Availability)
            .filter(
                Availability.beautician_id == beautician.id,
                Availability.specific_date == payload.specific_date,
            )
            .first()
        )
    elif payload.day_of_week is not None:
        existing = (
            db.query(Availability)
            .filter(
                Availability.beautician_id == beautician.id,
                Availability.specific_date.is_(None),
                Availability.day_of_week == payload.day_of_week,
            )
            .first()
        )

    if existing:
        existing.start_time = payload.start_time
        existing.end_time = payload.end_time
        existing.is_working = payload.is_working
        existing.notes = payload.notes
        db.commit()
        db.refresh(existing)
        return existing

    avail = Availability(
        beautician_id=beautician.id,
        day_of_week=payload.day_of_week if payload.specific_date is None else None,
        specific_date=payload.specific_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        is_working=payload.is_working,
        notes=payload.notes,
    )
    db.add(avail)
    db.commit()
    db.refresh(avail)
    return avail


@router.delete("/me/availability/{availability_id}")
def delete_my_availability(
    availability_id: int,
    beautician: Beautician = Depends(get_current_beautician),
    db: Session = Depends(get_db),
):
    avail = (
        db.query(Availability)
        .filter(
            Availability.id == availability_id,
            Availability.beautician_id == beautician.id,
        )
        .first()
    )
    if not avail:
        raise HTTPException(status_code=404, detail="Availability record not found.")
    db.delete(avail)
    db.commit()
    return {"message": "Availability entry removed."}


@router.get("/{beautician_id}", response_model=BeauticianResponse)
def get_beautician(beautician_id: int, db: Session = Depends(get_db)):
    b = db.query(Beautician).filter(Beautician.id == beautician_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Beautician not found.")
    return _serialize_beautician(b, db)
