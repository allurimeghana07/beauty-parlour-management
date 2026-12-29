"""Reviews router: customer ratings & reviews, public testimonials, admin moderation."""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_customer, get_db, require_roles
from app.models.entities import Appointment, Customer, Review, User
from app.schemas.schemas import ReviewCreate, ReviewResponse
from app.services.booking_service import create_notification, refresh_beautician_rating

router = APIRouter(prefix="/reviews", tags=["Reviews"])


def _serialize_review(r: Review) -> dict:
    return {
        "id": r.id,
        "appointment_id": r.appointment_id,
        "booking_code": r.appointment.booking_code if r.appointment else "",
        "customer_id": r.customer_id,
        "customer_name": r.customer.user.full_name if r.customer and r.customer.user else "Guest",
        "service_id": r.service_id,
        "service_name": r.service.name if r.service else "Service",
        "beautician_id": r.beautician_id,
        "beautician_name": r.beautician.user.full_name if r.beautician and r.beautician.user else "Stylist",
        "rating": r.rating,
        "comment": r.comment,
        "is_published": r.is_published,
        "created_at": r.created_at,
    }


@router.get("", response_model=List[ReviewResponse])
def list_reviews(
    service_id: Optional[int] = Query(default=None),
    beautician_id: Optional[int] = Query(default=None),
    include_hidden: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    query = db.query(Review)
    if not include_hidden:
        query = query.filter(Review.is_published.is_(True))
    if service_id is not None:
        query = query.filter(Review.service_id == service_id)
    if beautician_id is not None:
        query = query.filter(Review.beautician_id == beautician_id)
    reviews = query.order_by(Review.created_at.desc()).all()
    return [_serialize_review(r) for r in reviews]


@router.post("", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def submit_review(
    payload: ReviewCreate,
    customer: Customer = Depends(get_current_customer),
    db: Session = Depends(get_db),
):
    appt = db.query(Appointment).filter(Appointment.id == payload.appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found.")
    if appt.customer_id != customer.id:
        raise HTTPException(status_code=403, detail="You can only review your own appointments.")
    if appt.status != "completed":
        raise HTTPException(
            status_code=400,
            detail="Reviews can only be submitted after an appointment is completed.",
        )
    if db.query(Review).filter(Review.appointment_id == appt.id).first():
        raise HTTPException(
            status_code=409,
            detail="A review has already been submitted for this appointment.",
        )

    review = Review(
        appointment_id=appt.id,
        customer_id=customer.id,
        service_id=appt.service_id,
        beautician_id=appt.beautician_id,
        rating=payload.rating,
        comment=payload.comment.strip() if payload.comment else None,
        is_published=True,
    )
    db.add(review)
    db.flush()
    refresh_beautician_rating(db, appt.beautician_id)

    create_notification(
        db,
        user_id=appt.beautician.user_id,
        title="New Client Review",
        message=f"{customer.user.full_name} rated your {appt.service.name} session {payload.rating}/5 stars!",
        notif_type="review",
        link_url="/beautician/dashboard",
    )

    db.commit()
    db.refresh(review)
    return _serialize_review(review)


@router.put("/{review_id}/toggle-publish", response_model=ReviewResponse)
def toggle_review_publish(
    review_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found.")
    review.is_published = not review.is_published
    db.flush()
    refresh_beautician_rating(db, review.beautician_id)
    db.commit()
    db.refresh(review)
    return _serialize_review(review)


@router.delete("/{review_id}")
def delete_review(
    review_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found.")
    b_id = review.beautician_id
    db.delete(review)
    db.flush()
    refresh_beautician_rating(db, b_id)
    db.commit()
    return {"message": "Review deleted successfully."}
