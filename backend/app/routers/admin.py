"""Admin dashboard, management, analytics, reports, time slots & salon settings router."""

from collections import defaultdict
import csv
from datetime import date, time, timedelta
from decimal import Decimal
import io
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_roles
from app.core.security import hash_password
from app.models.entities import (
    Appointment,
    Availability,
    Beautician,
    Customer,
    Payment,
    Review,
    SalonSetting,
    Service,
    TimeSlot,
    User,
)
from app.routers.beauticians import _serialize_beautician
from app.routers.customers import _serialize_customer
from app.schemas.schemas import (
    AvailabilityCreate,
    AvailabilityResponse,
    BeauticianCreate,
    BeauticianResponse,
    BeauticianUpdate,
    CustomerResponse,
    SalonSettingsResponse,
    SalonSettingsUpdate,
    TimeSlotCreate,
    TimeSlotResponse,
    TimeSlotUpdate,
)
from app.services.booking_service import serialize_appointment

router = APIRouter(prefix="/admin", tags=["Admin Dashboard & Reports"])


@router.get("/dashboard")
def get_admin_dashboard(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    today = date.today()
    total_customers = db.query(func.count(Customer.id)).scalar() or 0
    total_beauticians = db.query(func.count(Beautician.id)).scalar() or 0
    total_services = db.query(func.count(Service.id)).scalar() or 0
    total_appointments = db.query(func.count(Appointment.id)).scalar() or 0
    today_appointments = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.appointment_date == today)
        .scalar()
        or 0
    )
    pending_appointments = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.status == "pending")
        .scalar()
        or 0
    )
    confirmed_appointments = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.status == "confirmed")
        .scalar()
        or 0
    )
    completed_appointments = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.status == "completed")
        .scalar()
        or 0
    )
    cancelled_appointments = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.status == "cancelled")
        .scalar()
        or 0
    )
    total_revenue = (
        db.query(func.coalesce(func.sum(Payment.total_amount), 0))
        .filter(Payment.payment_status == "paid")
        .scalar()
        or 0
    )

    # Monthly revenue (last 6 months)
    monthly_map = defaultdict(lambda: {"revenue": 0.0, "bookings": 0})
    month_keys = []
    for i in range(5, -1, -1):
        ref = (today.replace(day=1) - timedelta(days=i * 28)).replace(day=1)
        key = ref.strftime("%Y-%m")
        if key not in month_keys:
            month_keys.append(key)
    for appt in db.query(Appointment).all():
        key = appt.appointment_date.strftime("%Y-%m")
        monthly_map[key]["bookings"] += 1
        if appt.status != "cancelled" and appt.payment and appt.payment.payment_status == "paid":
            monthly_map[key]["revenue"] += float(appt.payment.total_amount)

    monthly_revenue = []
    for key in sorted(set(month_keys) | set(monthly_map.keys()))[-6:]:
        y, m = key.split("-")
        label = date(int(y), int(m), 1).strftime("%b %Y")
        monthly_revenue.append(
            {
                "month": label,
                "revenue": round(monthly_map[key]["revenue"], 2),
                "bookings": monthly_map[key]["bookings"],
            }
        )

    # Popular services
    pop_rows = (
        db.query(
            Service.name,
            func.count(Appointment.id).label("bookings"),
            func.coalesce(func.sum(Appointment.total_price), 0).label("revenue"),
        )
        .join(Appointment, Appointment.service_id == Service.id)
        .filter(Appointment.status != "cancelled")
        .group_by(Service.id, Service.name)
        .order_by(func.count(Appointment.id).desc())
        .limit(6)
        .all()
    )
    popular_services = [
        {"name": row.name, "bookings": int(row.bookings), "revenue": float(row.revenue)}
        for row in pop_rows
    ]

    # Status distribution for pie chart
    status_breakdown = [
        {"name": "Completed", "value": int(completed_appointments), "color": "#8C6D62"},
        {"name": "Confirmed", "value": int(confirmed_appointments), "color": "#C98C8B"},
        {"name": "Pending", "value": int(pending_appointments), "color": "#E2B59A"},
        {"name": "Cancelled", "value": int(cancelled_appointments), "color": "#D9D0C7"},
    ]

    recent_appts = (
        db.query(Appointment)
        .order_by(Appointment.created_at.desc())
        .limit(8)
        .all()
    )

    return {
        "kpis": {
            "total_customers": int(total_customers),
            "total_beauticians": int(total_beauticians),
            "total_services": int(total_services),
            "total_appointments": int(total_appointments),
            "today_appointments": int(today_appointments),
            "pending_appointments": int(pending_appointments),
            "confirmed_appointments": int(confirmed_appointments),
            "completed_appointments": int(completed_appointments),
            "cancelled_appointments": int(cancelled_appointments),
            "total_revenue": float(total_revenue),
        },
        "monthly_revenue": monthly_revenue,
        "popular_services": popular_services,
        "status_breakdown": status_breakdown,
        "recent_bookings": [serialize_appointment(a) for a in recent_appts],
    }


@router.get("/reports")
def get_reports(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    payments = db.query(Payment).all()
    by_method = defaultdict(lambda: {"count": 0, "amount": 0.0})
    for p in payments:
        if p.payment_status == "paid":
            by_method[p.payment_method]["count"] += 1
            by_method[p.payment_method]["amount"] += float(p.total_amount)

    beautician_perf = []
    for b in db.query(Beautician).all():
        appts = db.query(Appointment).filter(Appointment.beautician_id == b.id).all()
        completed = [a for a in appts if a.status == "completed"]
        rev = sum(float(a.total_price) for a in completed)
        beautician_perf.append(
            {
                "id": b.id,
                "name": b.user.full_name,
                "specialty": b.specialty,
                "total_bookings": len(appts),
                "completed": len(completed),
                "revenue": round(rev, 2),
                "rating": float(b.rating),
                "reviews": b.total_reviews,
            }
        )

    cat_rows = (
        db.query(
            Service.name,
            func.count(Appointment.id).label("bookings"),
            func.coalesce(func.sum(Appointment.total_price), 0).label("revenue"),
        )
        .join(Appointment, Appointment.service_id == Service.id)
        .filter(Appointment.status != "cancelled")
        .group_by(Service.id, Service.name)
        .order_by(func.sum(Appointment.total_price).desc())
        .all()
    )

    total_rev = sum(v["amount"] for v in by_method.values())
    total_disc = sum(float(a.discount_amount) for a in db.query(Appointment).filter(Appointment.status != "cancelled").all())
    avg_rating = db.query(func.avg(Review.rating)).scalar() or 0

    return {
        "summary": {
            "gross_paid_revenue": round(total_rev, 2),
            "total_discounts_given": round(total_disc, 2),
            "average_rating": round(float(avg_rating), 2),
            "total_reviews": db.query(func.count(Review.id)).scalar() or 0,
        },
        "payment_methods": [
            {"method": k.replace("_", " ").title(), "count": v["count"], "amount": round(v["amount"], 2)}
            for k, v in by_method.items()
        ],
        "beautician_performance": sorted(beautician_perf, key=lambda x: x["revenue"], reverse=True),
        "service_revenue": [
            {"name": r.name, "bookings": int(r.bookings), "revenue": round(float(r.revenue), 2)}
            for r in cat_rows
        ],
    }


@router.get("/reports/export-csv")
def export_appointments_csv(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Booking Code",
            "Date",
            "Time",
            "Customer",
            "Email",
            "Service",
            "Beautician",
            "Status",
            "Base Price",
            "Discount",
            "Total Price",
            "Payment Method",
            "Payment Status",
        ]
    )
    for appt in db.query(Appointment).order_by(Appointment.appointment_date.desc()).all():
        writer.writerow(
            [
                appt.booking_code,
                str(appt.appointment_date),
                appt.time_slot.slot_label if appt.time_slot else str(appt.start_time),
                appt.customer.user.full_name,
                appt.customer.user.email,
                appt.service.name,
                appt.beautician.user.full_name,
                appt.status,
                f"{appt.base_price:.2f}",
                f"{appt.discount_amount:.2f}",
                f"{appt.total_price:.2f}",
                appt.payment.payment_method if appt.payment else "",
                appt.payment.payment_status if appt.payment else "",
            ]
        )
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=lumiere_appointments_report.csv"},
    )


# ---------------------------------------------------------------------------
# Customers Management
# ---------------------------------------------------------------------------
@router.get("/customers", response_model=List[CustomerResponse])
def admin_list_customers(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    customers = db.query(Customer).order_by(Customer.created_at.desc()).all()
    return [_serialize_customer(c, db) for c in customers]


@router.put("/customers/{customer_id}/toggle-active")
def admin_toggle_customer(
    customer_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found.")
    customer.user.is_active = not customer.user.is_active
    db.commit()
    return {"message": "Customer status updated.", "is_active": customer.user.is_active}


# ---------------------------------------------------------------------------
# Beauticians Management
# ---------------------------------------------------------------------------
@router.post("/beauticians", response_model=BeauticianResponse, status_code=status.HTTP_201_CREATED)
def admin_create_beautician(
    payload: BeauticianCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=409, detail="Email is already registered.")
    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="beautician",
        avatar_url=payload.avatar_url or "/images/service-hair.jpg",
        is_active=True,
    )
    db.add(user)
    db.flush()

    b = Beautician(
        user_id=user.id,
        specialty=payload.specialty.strip(),
        bio=payload.bio,
        experience_years=payload.experience_years,
        rating=Decimal("5.00"),
        total_reviews=0,
        avatar_url=payload.avatar_url or "/images/service-hair.jpg",
        is_available=payload.is_available,
        commission_rate=payload.commission_rate,
    )
    db.add(b)
    db.flush()

    for day in range(7):
        db.add(
            Availability(
                beautician_id=b.id,
                day_of_week=day,
                start_time=time(9, 0),
                end_time=time(20, 0),
                is_working=True,
                notes="Regular shift",
            )
        )
    db.commit()
    db.refresh(b)
    return _serialize_beautician(b, db)


@router.put("/beauticians/{beautician_id}", response_model=BeauticianResponse)
def admin_update_beautician(
    beautician_id: int,
    payload: BeauticianUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    b = db.query(Beautician).filter(Beautician.id == beautician_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Beautician not found.")
    data = payload.model_dump(exclude_unset=True)
    if "full_name" in data:
        b.user.full_name = data.pop("full_name")
    if "phone" in data:
        b.user.phone = data.pop("phone")
    if "is_active" in data:
        b.user.is_active = data.pop("is_active")
    if "avatar_url" in data and data["avatar_url"]:
        b.user.avatar_url = data["avatar_url"]
    for k, v in data.items():
        setattr(b, k, v)
    db.commit()
    db.refresh(b)
    return _serialize_beautician(b, db)


@router.post("/beauticians/{beautician_id}/availability", response_model=AvailabilityResponse)
def admin_set_beautician_availability(
    beautician_id: int,
    payload: AvailabilityCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    b = db.query(Beautician).filter(Beautician.id == beautician_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Beautician not found.")
    existing = None
    if payload.specific_date is not None:
        existing = (
            db.query(Availability)
            .filter(
                Availability.beautician_id == b.id,
                Availability.specific_date == payload.specific_date,
            )
            .first()
        )
    elif payload.day_of_week is not None:
        existing = (
            db.query(Availability)
            .filter(
                Availability.beautician_id == b.id,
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

    avail = Availability(beautician_id=b.id, **payload.model_dump())
    db.add(avail)
    db.commit()
    db.refresh(avail)
    return avail


# ---------------------------------------------------------------------------
# Time Slots Management
# ---------------------------------------------------------------------------
@router.get("/time-slots", response_model=List[TimeSlotResponse])
def admin_list_time_slots(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return (
        db.query(TimeSlot)
        .order_by(TimeSlot.display_order.asc(), TimeSlot.start_time.asc())
        .all()
    )


@router.post("/time-slots", response_model=TimeSlotResponse, status_code=status.HTTP_201_CREATED)
def admin_create_time_slot(
    payload: TimeSlotCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if db.query(TimeSlot).filter(TimeSlot.start_time == payload.start_time).first():
        raise HTTPException(status_code=409, detail="A slot with this start time already exists.")
    slot = TimeSlot(**payload.model_dump())
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot


@router.put("/time-slots/{slot_id}", response_model=TimeSlotResponse)
def admin_update_time_slot(
    slot_id: int,
    payload: TimeSlotUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    slot = db.query(TimeSlot).filter(TimeSlot.id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Time slot not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(slot, k, v)
    db.commit()
    db.refresh(slot)
    return slot


@router.delete("/time-slots/{slot_id}")
def admin_delete_time_slot(
    slot_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    slot = db.query(TimeSlot).filter(TimeSlot.id == slot_id).first()
    if not slot:
        raise HTTPException(status_code=404, detail="Time slot not found.")
    try:
        db.delete(slot)
        db.commit()
        return {"message": "Time slot deleted."}
    except Exception:
        db.rollback()
        slot.is_active = False
        db.commit()
        return {"message": "Slot is referenced by bookings and has been deactivated."}


# ---------------------------------------------------------------------------
# Salon Settings
# ---------------------------------------------------------------------------
@router.put("/settings", response_model=SalonSettingsResponse)
def admin_update_settings(
    payload: SalonSettingsUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    settings_row = db.query(SalonSetting).first()
    if not settings_row:
        raise HTTPException(status_code=404, detail="Salon settings not initialized.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(settings_row, k, v)
    db.commit()
    db.refresh(settings_row)
    return settings_row
