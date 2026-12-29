"""Public salon settings, contact inquiry, and health endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_db
from app.models.entities import Beautician, Review, SalonSetting, Service, User
from app.schemas.schemas import ContactMessageRequest, SalonSettingsResponse
from app.services.booking_service import create_notification

router = APIRouter(tags=["Public & Contact"])


@router.get("/health")
def health_check():
    return {"status": "ok", "service": "Lumière Atelier API"}


@router.get("/salon-info", response_model=SalonSettingsResponse)
def get_salon_info(db: Session = Depends(get_db)):
    info = db.query(SalonSetting).first()
    if not info:
        raise HTTPException(status_code=404, detail="Salon settings not found.")
    return info


@router.get("/home-summary")
def get_home_summary(db: Session = Depends(get_db)):
    featured_services = (
        db.query(Service)
        .filter(Service.is_available.is_(True), Service.is_featured.is_(True))
        .limit(6)
        .all()
    )
    beauticians = db.query(Beautician).filter(Beautician.is_available.is_(True)).limit(4).all()
    reviews = (
        db.query(Review)
        .filter(Review.is_published.is_(True))
        .order_by(Review.rating.desc(), Review.created_at.desc())
        .limit(4)
        .all()
    )
    return {
        "stats": {
            "total_services": db.query(Service).filter(Service.is_available.is_(True)).count(),
            "master_stylists": db.query(Beautician).filter(Beautician.is_available.is_(True)).count(),
            "happy_clients": "4,800+",
            "average_rating": "4.9",
        },
        "featured_services": [
            {
                "id": s.id,
                "name": s.name,
                "category_name": s.category.name if s.category else "",
                "short_description": s.short_description,
                "price": float(s.price),
                "duration_minutes": s.duration_minutes,
                "image_url": s.image_url or "/images/service-facial.jpg",
            }
            for s in featured_services
        ],
        "beauticians": [
            {
                "id": b.id,
                "full_name": b.user.full_name,
                "specialty": b.specialty,
                "experience_years": b.experience_years,
                "rating": float(b.rating),
                "total_reviews": b.total_reviews,
                "avatar_url": b.avatar_url or "/images/service-hair.jpg",
            }
            for b in beauticians
        ],
        "reviews": [
            {
                "id": r.id,
                "customer_name": r.customer.user.full_name if r.customer and r.customer.user else "Guest",
                "service_name": r.service.name if r.service else "",
                "rating": r.rating,
                "comment": r.comment,
            }
            for r in reviews
        ],
    }


@router.post("/contact")
def submit_contact_message(payload: ContactMessageRequest, db: Session = Depends(get_db)):
    admins = db.query(User).filter(User.role == "admin", User.is_active.is_(True)).all()
    for admin in admins:
        create_notification(
            db,
            user_id=admin.id,
            title=f"Contact Inquiry: {payload.subject}",
            message=f"From {payload.name} ({payload.email}{', ' + payload.phone if payload.phone else ''}): {payload.message[:260]}",
            notif_type="system",
            link_url="/admin/dashboard",
        )
    db.commit()
    return {
        "message": "Thank you for reaching out! Our concierge team will respond within 24 hours."
    }
