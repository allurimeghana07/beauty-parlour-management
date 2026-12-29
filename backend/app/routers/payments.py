"""Payments router: history, gateway confirmation, status updates (never stores card data)."""

from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db, require_roles
from app.models.entities import Appointment, Customer, Payment, User
from app.schemas.schemas import PaymentDetailResponse, PaymentUpdateRequest
from app.services.booking_service import create_notification

router = APIRouter(prefix="/payments", tags=["Payments"])


def _serialize_payment(p: Payment) -> dict:
    return {
        "id": p.id,
        "appointment_id": p.appointment_id,
        "booking_code": p.appointment.booking_code if p.appointment else "",
        "customer_id": p.customer_id,
        "customer_name": p.customer.user.full_name if p.customer and p.customer.user else "Guest",
        "service_name": p.appointment.service.name if p.appointment and p.appointment.service else "Service",
        "appointment_date": p.appointment.appointment_date if p.appointment else p.created_at.date(),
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


@router.get("", response_model=List[PaymentDetailResponse])
def list_payments(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Payment)
    if current_user.role == "customer":
        c = db.query(Customer).filter(Customer.user_id == current_user.id).first()
        if not c:
            return []
        query = query.filter(Payment.customer_id == c.id)
    elif current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins and customers can view payments.")

    if status_filter and status_filter != "all":
        query = query.filter(Payment.payment_status == status_filter)

    payments = query.order_by(Payment.created_at.desc()).all()
    return [_serialize_payment(p) for p in payments]


@router.get("/{payment_id}", response_model=PaymentDetailResponse)
def get_payment(
    payment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    p = db.query(Payment).filter(Payment.id == payment_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Payment not found.")
    if current_user.role == "customer" and p.customer.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role not in ("admin", "customer"):
        raise HTTPException(status_code=403, detail="Access denied.")
    return _serialize_payment(p)


@router.post("/pay-appointment/{appointment_id}", response_model=PaymentDetailResponse)
def pay_existing_appointment(
    appointment_id: int,
    payload: PaymentUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Prepare/complete payment for a pending booking (never stores card details)."""
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt or not appt.payment:
        raise HTTPException(status_code=404, detail="Appointment payment record not found.")
    if current_user.role == "customer" and appt.customer.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role not in ("customer", "admin"):
        raise HTTPException(status_code=403, detail="Access denied.")

    p = appt.payment
    if payload.payment_method:
        p.payment_method = payload.payment_method
    p.payment_status = payload.payment_status
    if payload.payment_status == "paid":
        p.paid_at = datetime.now()
        p.gateway_provider = "in_salon" if p.payment_method == "cash" else "razorpay_sandbox"
        if p.payment_method != "cash" and not p.gateway_order_id:
            p.gateway_order_id = f"order_{appt.booking_code.replace('-', '_')}"
        if appt.status == "pending":
            appt.status = "confirmed"
    if payload.notes:
        p.notes = payload.notes

    create_notification(
        db,
        user_id=appt.customer.user_id,
        title="Payment Status Updated",
        message=f"Payment {p.transaction_ref} for {appt.booking_code} is now {p.payment_status.upper()}.",
        notif_type="booking",
        link_url="/customer/appointments",
    )
    db.commit()
    db.refresh(p)
    return _serialize_payment(p)


@router.put("/{payment_id}", response_model=PaymentDetailResponse)
def admin_update_payment(
    payment_id: int,
    payload: PaymentUpdateRequest,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    p = db.query(Payment).filter(Payment.id == payment_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Payment not found.")
    p.payment_status = payload.payment_status
    if payload.payment_method:
        p.payment_method = payload.payment_method
    if payload.payment_status == "paid" and not p.paid_at:
        p.paid_at = datetime.now()
    if payload.notes is not None:
        p.notes = payload.notes
    db.commit()
    db.refresh(p)
    return _serialize_payment(p)
