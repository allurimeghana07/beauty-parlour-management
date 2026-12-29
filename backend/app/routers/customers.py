"""Customer module router: profile, dashboard stats, booking history, payments."""

from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.deps import get_current_customer, get_db
from app.models.entities import Appointment, Customer, Notification, Payment, Review
from app.schemas.schemas import (
    CustomerProfileUpdate,
    CustomerResponse,
    PaymentDetailResponse,
)
from app.services.booking_service import serialize_appointment

router = APIRouter(prefix="/customers", tags=["Customers"])


def _serialize_customer(customer: Customer, db: Session) -> dict:
    total_appts = (
        db.query(func.count(Appointment.id))
        .filter(Appointment.customer_id == customer.id)
        .scalar()
    )
    total_spent = (
        db.query(func.coalesce(func.sum(Payment.total_amount), 0))
        .filter(Payment.customer_id == customer.id, Payment.payment_status == "paid")
        .scalar()
    )
    return {
        "id": customer.id,
        "user_id": customer.user_id,
        "full_name": customer.user.full_name,
        "email": customer.user.email,
        "phone": customer.user.phone,
        "avatar_url": customer.user.avatar_url,
        "is_active": customer.user.is_active,
        "date_of_birth": customer.date_of_birth,
        "gender": customer.gender,
        "address": customer.address,
        "skin_type": customer.skin_type,
        "hair_type": customer.hair_type,
        "preferences": customer.preferences,
        "loyalty_points": customer.loyalty_points,
        "total_appointments": int(total_appts or 0),
        "total_spent": Decimal(str(total_spent or 0)),
        "created_at": customer.created_at,
    }


@router.get("/profile", response_model=CustomerResponse)
def get_profile(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    return _serialize_customer(customer, db)


@router.put("/profile", response_model=CustomerResponse)
def update_profile(
    payload: CustomerProfileUpdate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    data = payload.model_dump(exclude_unset=True)
    user = customer.user

    if "full_name" in data and data["full_name"]:
        user.full_name = data.pop("full_name").strip()
    if "phone" in data:
        user.phone = data.pop("phone")
    if "avatar_url" in data:
        user.avatar_url = data.pop("avatar_url")

    for k, v in data.items():
        setattr(customer, k, v)

    db.commit()
    db.refresh(customer)
    return _serialize_customer(customer, db)


@router.get("/dashboard")
def customer_dashboard(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    appts = (
        db.query(Appointment)
        .filter(Appointment.customer_id == customer.id)
        .order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc())
        .all()
    )
    upcoming = [a for a in appts if a.status in ("pending", "confirmed", "in_progress")]
    completed = [a for a in appts if a.status == "completed"]
    cancelled = [a for a in appts if a.status == "cancelled"]

    total_spent = (
        db.query(func.coalesce(func.sum(Payment.total_amount), 0))
        .filter(Payment.customer_id == customer.id, Payment.payment_status == "paid")
        .scalar()
    )
    unread_notifications = (
        db.query(func.count(Notification.id))
        .filter(Notification.user_id == customer.user_id, Notification.is_read.is_(False))
        .scalar()
    )
    reviews_count = (
        db.query(func.count(Review.id))
        .filter(Review.customer_id == customer.id)
        .scalar()
    )

    return {
        "stats": {
            "total_appointments": len(appts),
            "upcoming_appointments": len(upcoming),
            "completed_appointments": len(completed),
            "cancelled_appointments": len(cancelled),
            "total_spent": float(total_spent or 0),
            "loyalty_points": customer.loyalty_points,
            "reviews_submitted": int(reviews_count or 0),
            "unread_notifications": int(unread_notifications or 0),
        },
        "upcoming": [serialize_appointment(a) for a in upcoming[:5]],
        "recent_history": [serialize_appointment(a) for a in appts[:6]],
    }


@router.get("/payments", response_model=List[PaymentDetailResponse])
def customer_payments(
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    payments = (
        db.query(Payment)
        .filter(Payment.customer_id == customer.id)
        .order_by(Payment.created_at.desc())
        .all()
    )
    return [
        {
            "id": p.id,
            "appointment_id": p.appointment_id,
            "booking_code": p.appointment.booking_code,
            "customer_id": p.customer_id,
            "customer_name": customer.user.full_name,
            "service_name": p.appointment.service.name,
            "appointment_date": p.appointment.appointment_date,
            "transaction_ref": p.transaction_ref,
            "payment_method": p.payment_method,
            "payment_status": p.payment_status,
            "subtotal_amount": p.subtotal_amount,
            "discount_amount": p.discount_amount,
            "total_amount": p.total_amount,
            "gateway_provider": p.gateway_provider,
            "gateway_order_id": p.gateway_order_id,
            "paid_at": p.paid_at,
            "created_at": p.created_at,
        }
        for p in payments
    ]
