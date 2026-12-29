"""Appointments router: real-time slot availability, booking with double-booking prevention, rescheduling, cancellation, status management."""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_customer, get_current_user, get_db, require_roles
from app.models.entities import (
    Appointment,
    Beautician,
    Customer,
    Payment,
    Service,
    TimeSlot,
    User,
)
from app.schemas.schemas import (
    AppointmentCancel,
    AppointmentCreate,
    AppointmentReschedule,
    AppointmentResponse,
    AppointmentStatusUpdate,
    AvailableSlotItem,
)
from app.services.booking_service import (
    calculate_offer_discount,
    compute_available_slots,
    create_notification,
    generate_booking_code,
    generate_transaction_ref,
    get_beautician_working_window,
    has_booking_conflict,
    minutes_to_time,
    serialize_appointment,
    time_to_minutes,
)

router = APIRouter(prefix="/appointments", tags=["Appointments"])


@router.get("/available-slots", response_model=List[AvailableSlotItem])
def get_available_slots(
    beautician_id: int = Query(...),
    service_id: int = Query(...),
    appointment_date: date = Query(...),
    exclude_appointment_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
):
    return compute_available_slots(
        db=db,
        beautician_id=beautician_id,
        service_id=service_id,
        target_date=appointment_date,
        exclude_appointment_id=exclude_appointment_id,
    )


@router.get("", response_model=List[AppointmentResponse])
def list_appointments(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    date_filter: Optional[date] = Query(default=None, alias="date"),
    beautician_id: Optional[int] = Query(default=None),
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Appointment)

    if current_user.role == "customer":
        customer = db.query(Customer).filter(Customer.user_id == current_user.id).first()
        if not customer:
            return []
        query = query.filter(Appointment.customer_id == customer.id)
    elif current_user.role == "beautician":
        beautician = db.query(Beautician).filter(Beautician.user_id == current_user.id).first()
        if not beautician:
            return []
        query = query.filter(Appointment.beautician_id == beautician.id)
    elif beautician_id is not None:
        query = query.filter(Appointment.beautician_id == beautician_id)

    if status_filter and status_filter != "all":
        query = query.filter(Appointment.status == status_filter)
    if date_filter:
        query = query.filter(Appointment.appointment_date == date_filter)

    appointments = (
        query.order_by(Appointment.appointment_date.desc(), Appointment.start_time.desc()).all()
    )
    results = [serialize_appointment(a) for a in appointments]
    if search and search.strip():
        q = search.strip().lower()
        results = [
            r
            for r in results
            if q in r["booking_code"].lower()
            or q in r["customer_name"].lower()
            or q in r["service_name"].lower()
            or q in r["beautician_name"].lower()
        ]
    return results


@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    payload: AppointmentCreate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    if payload.appointment_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book an appointment in the past.",
        )

    service = (
        db.query(Service)
        .filter(Service.id == payload.service_id, Service.is_available.is_(True))
        .first()
    )
    if not service:
        raise HTTPException(status_code=404, detail="Selected service is unavailable.")

    # Row-level lock on beautician prevents concurrent double-booking race conditions in MySQL
    beautician_query = db.query(Beautician).filter(Beautician.id == payload.beautician_id)
    if db.bind and db.bind.dialect.name != "sqlite":
        beautician_query = beautician_query.with_for_update()
    beautician = beautician_query.first()
    if not beautician or not beautician.is_available:
        raise HTTPException(status_code=404, detail="Selected beautician is unavailable.")

    slot = (
        db.query(TimeSlot)
        .filter(TimeSlot.id == payload.time_slot_id, TimeSlot.is_active.is_(True))
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Selected time slot is unavailable.")

    start_t = slot.start_time
    end_min = time_to_minutes(start_t) + int(service.duration_minutes)
    end_t = minutes_to_time(end_min)

    if payload.appointment_date == date.today():
        now_min = datetime.now().hour * 60 + datetime.now().minute + 30
        if time_to_minutes(start_t) <= now_min:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This time slot has already passed for today.",
            )

    is_working, work_start, work_end, off_reason = get_beautician_working_window(
        db, beautician.id, payload.appointment_date
    )
    if not is_working:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Beautician is unavailable on this date ({off_reason or 'Day off'}).",
        )
    if work_start and work_end and (start_t < work_start or end_min > time_to_minutes(work_end)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected slot plus service duration falls outside the beautician's working hours.",
        )

    # Strict double-booking prevention
    if has_booking_conflict(db, beautician.id, payload.appointment_date, start_t, end_t):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This time slot is already booked for the selected beautician. Please choose another slot.",
        )

    base_price = Decimal(service.price)
    offer, discount_amount, _ = calculate_offer_discount(db, payload.offer_code, base_price)
    total_price = max(Decimal("0.00"), base_price - discount_amount)

    booking_code = generate_booking_code(db)
    is_online = payload.payment_method != "cash"

    appt = Appointment(
        booking_code=booking_code,
        customer_id=customer.id,
        beautician_id=beautician.id,
        service_id=service.id,
        time_slot_id=slot.id,
        offer_id=offer.id if offer else None,
        appointment_date=payload.appointment_date,
        start_time=start_t,
        end_time=end_t,
        status="confirmed" if is_online else "pending",
        base_price=base_price,
        discount_amount=discount_amount,
        total_price=total_price,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(appt)
    db.flush()

    if offer:
        offer.used_count = (offer.used_count or 0) + 1

    # Create payment record (never stores card details)
    payment = Payment(
        appointment_id=appt.id,
        customer_id=customer.id,
        transaction_ref=generate_transaction_ref(),
        payment_method=payload.payment_method,
        payment_status="paid" if is_online else "pending",
        subtotal_amount=base_price,
        discount_amount=discount_amount,
        total_amount=total_price,
        gateway_provider="razorpay_sandbox" if is_online else "in_salon",
        gateway_order_id=f"order_{booking_code.replace('-', '_')}" if is_online else None,
        paid_at=datetime.now() if is_online else None,
        notes="Online gateway checkout completed (no card details stored)." if is_online else "Pay at salon upon arrival.",
    )
    db.add(payment)

    # Reward loyalty points
    customer.loyalty_points = (customer.loyalty_points or 0) + int(float(total_price) // 50)

    # Notifications for customer, beautician, and admins
    create_notification(
        db,
        user_id=customer.user_id,
        title="Appointment Booked",
        message=f"Your booking {booking_code} for {service.name} with {beautician.user.full_name} on {payload.appointment_date} at {slot.slot_label} is {appt.status}.",
        notif_type="booking",
        link_url="/customer/appointments",
    )
    create_notification(
        db,
        user_id=beautician.user_id,
        title="New Assigned Appointment",
        message=f"{customer.user.full_name} booked {service.name} ({booking_code}) on {payload.appointment_date} at {slot.slot_label}.",
        notif_type="booking",
        link_url="/beautician/dashboard",
    )
    for admin_user in db.query(User).filter(User.role == "admin", User.is_active.is_(True)).all():
        create_notification(
            db,
            user_id=admin_user.id,
            title="New Appointment Created",
            message=f"Booking {booking_code}: {customer.user.full_name} — {service.name} (₹{total_price:.0f}).",
            notif_type="booking",
            link_url="/admin/appointments",
        )

    db.commit()
    db.refresh(appt)
    return serialize_appointment(appt)


@router.get("/code/{booking_code}", response_model=AppointmentResponse)
def get_appointment_by_code(
    booking_code: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = (
        db.query(Appointment)
        .filter(Appointment.booking_code == booking_code.strip().upper())
        .first()
    )
    if not appt:
        raise HTTPException(status_code=404, detail="Booking not found.")
    _authorize_appointment_access(appt, current_user)
    return serialize_appointment(appt)


@router.get("/{appointment_id}", response_model=AppointmentResponse)
def get_appointment(
    appointment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    _authorize_appointment_access(appt, current_user)
    return serialize_appointment(appt)


def _authorize_appointment_access(appt: Appointment, user: User) -> None:
    if user.role == "admin":
        return
    if user.role == "customer" and appt.customer.user_id == user.id:
        return
    if user.role == "beautician" and appt.beautician.user_id == user.id:
        return
    raise HTTPException(status_code=403, detail="Access denied for this appointment.")


@router.put("/{appointment_id}/reschedule", response_model=AppointmentResponse)
def reschedule_appointment(
    appointment_id: int,
    payload: AppointmentReschedule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    _authorize_appointment_access(appt, current_user)

    if appt.status in ("completed", "cancelled"):
        raise HTTPException(
            status_code=400,
            detail="Completed or cancelled appointments cannot be rescheduled.",
        )
    if payload.appointment_date < date.today():
        raise HTTPException(status_code=400, detail="Cannot reschedule to a past date.")

    new_beautician_id = payload.beautician_id or appt.beautician_id
    beautician = db.query(Beautician).filter(Beautician.id == new_beautician_id).first()
    if not beautician or not beautician.is_available:
        raise HTTPException(status_code=404, detail="Selected beautician is unavailable.")

    slot = (
        db.query(TimeSlot)
        .filter(TimeSlot.id == payload.time_slot_id, TimeSlot.is_active.is_(True))
        .first()
    )
    if not slot:
        raise HTTPException(status_code=404, detail="Selected time slot is unavailable.")

    start_t = slot.start_time
    end_min = time_to_minutes(start_t) + int(appt.service.duration_minutes)
    end_t = minutes_to_time(end_min)

    is_working, work_start, work_end, off_reason = get_beautician_working_window(
        db, beautician.id, payload.appointment_date
    )
    if not is_working:
        raise HTTPException(
            status_code=409,
            detail=f"Beautician is unavailable on this date ({off_reason or 'Day off'}).",
        )
    if work_start and work_end and (start_t < work_start or end_min > time_to_minutes(work_end)):
        raise HTTPException(status_code=400, detail="Selected slot is outside working hours.")

    if has_booking_conflict(
        db, beautician.id, payload.appointment_date, start_t, end_t, exclude_appointment_id=appt.id
    ):
        raise HTTPException(
            status_code=409,
            detail="The requested slot is already booked. Please choose another time.",
        )

    appt.beautician_id = beautician.id
    appt.appointment_date = payload.appointment_date
    appt.time_slot_id = slot.id
    appt.start_time = start_t
    appt.end_time = end_t
    if payload.notes is not None:
        appt.notes = payload.notes
    if current_user.role == "customer":
        appt.status = "pending"

    create_notification(
        db,
        user_id=appt.customer.user_id,
        title="Appointment Rescheduled",
        message=f"Booking {appt.booking_code} has been moved to {payload.appointment_date} at {slot.slot_label}.",
        notif_type="booking",
        link_url="/customer/appointments",
    )
    create_notification(
        db,
        user_id=beautician.user_id,
        title="Appointment Rescheduled",
        message=f"Booking {appt.booking_code} ({appt.service.name}) is now on {payload.appointment_date} at {slot.slot_label}.",
        notif_type="booking",
        link_url="/beautician/dashboard",
    )

    db.commit()
    db.refresh(appt)
    return serialize_appointment(appt)


@router.put("/{appointment_id}/cancel", response_model=AppointmentResponse)
def cancel_appointment(
    appointment_id: int,
    payload: AppointmentCancel,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    _authorize_appointment_access(appt, current_user)

    if appt.status == "cancelled":
        raise HTTPException(status_code=400, detail="Appointment is already cancelled.")
    if appt.status == "completed":
        raise HTTPException(status_code=400, detail="Completed appointments cannot be cancelled.")

    appt.status = "cancelled"
    appt.cancellation_reason = payload.reason or "Cancelled by user"

    if appt.payment:
        if appt.payment.payment_status == "paid":
            appt.payment.payment_status = "refunded"
            appt.payment.notes = "Marked refunded upon appointment cancellation."
        elif appt.payment.payment_status == "pending":
            appt.payment.payment_status = "failed"
            appt.payment.notes = "Cancelled before payment."

    create_notification(
        db,
        user_id=appt.customer.user_id,
        title="Appointment Cancelled",
        message=f"Your booking {appt.booking_code} for {appt.service.name} has been cancelled.",
        notif_type="booking",
        link_url="/customer/appointments",
    )
    create_notification(
        db,
        user_id=appt.beautician.user_id,
        title="Appointment Cancelled",
        message=f"Booking {appt.booking_code} on {appt.appointment_date} at {appt.time_slot.slot_label} was cancelled.",
        notif_type="booking",
        link_url="/beautician/dashboard",
    )

    db.commit()
    db.refresh(appt)
    return serialize_appointment(appt)


@router.put("/{appointment_id}/status", response_model=AppointmentResponse)
def update_appointment_status(
    appointment_id: int,
    payload: AppointmentStatusUpdate,
    current_user: User = Depends(require_roles("admin", "beautician")),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    if current_user.role == "beautician" and appt.beautician.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your assigned appointments.")

    appt.status = payload.status
    if payload.beautician_notes is not None:
        appt.beautician_notes = payload.beautician_notes
    if payload.status == "cancelled" and payload.cancellation_reason:
        appt.cancellation_reason = payload.cancellation_reason

    if payload.status == "completed" and appt.payment and appt.payment.payment_status == "pending":
        appt.payment.payment_status = "paid"
        appt.payment.paid_at = datetime.now()
        appt.payment.notes = "Marked paid upon service completion."

    if payload.status == "cancelled" and appt.payment and appt.payment.payment_status == "paid":
        appt.payment.payment_status = "refunded"

    create_notification(
        db,
        user_id=appt.customer.user_id,
        title=f"Appointment {payload.status.replace('_', ' ').title()}",
        message=f"Your booking {appt.booking_code} ({appt.service.name}) status is now {payload.status.replace('_', ' ').title()}.",
        notif_type="booking",
        link_url="/customer/appointments",
    )

    db.commit()
    db.refresh(appt)
    return serialize_appointment(appt)
