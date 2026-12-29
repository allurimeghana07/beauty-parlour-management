"""Beauty services & categories router with search, filtering, and admin CRUD."""

from decimal import Decimal
import re
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_roles
from app.models.entities import Review, Service, ServiceCategory, User
from app.schemas.schemas import (
    CategoryCreate,
    CategoryResponse,
    ServiceCreate,
    ServiceResponse,
    ServiceUpdate,
)

router = APIRouter(tags=["Services & Categories"])


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def _unique_slug(db: Session, model, base_name: str, exclude_id: Optional[int] = None) -> str:
    base = _slugify(base_name) or "item"
    slug = base
    counter = 1
    while True:
        q = db.query(model).filter(model.slug == slug)
        if exclude_id is not None:
            q = q.filter(model.id != exclude_id)
        if not q.first():
            return slug
        counter += 1
        slug = f"{base}-{counter}"


def _serialize_service(svc: Service, db: Session) -> dict:
    agg = (
        db.query(func.avg(Review.rating), func.count(Review.id))
        .filter(Review.service_id == svc.id, Review.is_published.is_(True))
        .first()
    )
    avg_rating, rev_count = agg if agg else (None, 0)
    return {
        "id": svc.id,
        "category_id": svc.category_id,
        "category_name": svc.category.name if svc.category else None,
        "name": svc.name,
        "slug": svc.slug,
        "short_description": svc.short_description,
        "description": svc.description,
        "price": svc.price,
        "duration_minutes": svc.duration_minutes,
        "image_url": svc.image_url or (svc.category.image_url if svc.category else "/images/service-facial.jpg"),
        "benefits": svc.benefits,
        "is_available": svc.is_available,
        "is_featured": svc.is_featured,
        "average_rating": Decimal(str(round(float(avg_rating or 4.9), 2))) if rev_count else Decimal("0.00"),
        "review_count": int(rev_count or 0),
        "created_at": svc.created_at,
    }


@router.get("/categories", response_model=List[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    cats = (
        db.query(ServiceCategory)
        .filter(ServiceCategory.is_active.is_(True))
        .order_by(ServiceCategory.display_order.asc(), ServiceCategory.name.asc())
        .all()
    )
    results = []
    for c in cats:
        count = (
            db.query(func.count(Service.id))
            .filter(Service.category_id == c.id, Service.is_available.is_(True))
            .scalar()
        )
        results.append(
            {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "description": c.description,
                "image_url": c.image_url,
                "display_order": c.display_order,
                "is_active": c.is_active,
                "service_count": int(count or 0),
            }
        )
    return results


@router.post("/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    slug = _unique_slug(db, ServiceCategory, payload.name)
    cat = ServiceCategory(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        image_url=payload.image_url,
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return {**cat.__dict__, "service_count": 0}


@router.get("/services", response_model=List[ServiceResponse])
def list_services(
    search: Optional[str] = Query(default=None),
    category_id: Optional[int] = Query(default=None),
    category_slug: Optional[str] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
    include_unavailable: bool = Query(default=False),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    sort: Optional[str] = Query(default="featured"),
    db: Session = Depends(get_db),
):
    query = db.query(Service)
    if not include_unavailable:
        query = query.filter(Service.is_available.is_(True))
    if category_id is not None:
        query = query.filter(Service.category_id == category_id)
    if category_slug:
        cat = db.query(ServiceCategory).filter(ServiceCategory.slug == category_slug).first()
        if cat:
            query = query.filter(Service.category_id == cat.id)
        else:
            return []
    if featured is not None:
        query = query.filter(Service.is_featured.is_(featured))
    if min_price is not None:
        query = query.filter(Service.price >= min_price)
    if max_price is not None:
        query = query.filter(Service.price <= max_price)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Service.name.ilike(term),
                Service.description.ilike(term),
                Service.short_description.ilike(term),
            )
        )

    if sort == "price_asc":
        query = query.order_by(Service.price.asc())
    elif sort == "price_desc":
        query = query.order_by(Service.price.desc())
    elif sort == "duration":
        query = query.order_by(Service.duration_minutes.asc())
    elif sort == "name":
        query = query.order_by(Service.name.asc())
    else:
        query = query.order_by(Service.is_featured.desc(), Service.id.asc())

    services = query.all()
    return [_serialize_service(s, db) for s in services]


@router.get("/services/{service_id}", response_model=ServiceResponse)
def get_service(service_id: int, db: Session = Depends(get_db)):
    svc = db.query(Service).filter(Service.id == service_id).first()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    return _serialize_service(svc, db)


@router.post("/services", response_model=ServiceResponse, status_code=status.HTTP_201_CREATED)
def create_service(
    payload: ServiceCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    category = db.query(ServiceCategory).filter(ServiceCategory.id == payload.category_id).first()
    if not category:
        raise HTTPException(status_code=404, detail="Service category not found.")

    slug = _unique_slug(db, Service, payload.name)
    svc = Service(
        category_id=payload.category_id,
        name=payload.name.strip(),
        slug=slug,
        short_description=payload.short_description,
        description=payload.description.strip(),
        price=payload.price,
        duration_minutes=payload.duration_minutes,
        image_url=payload.image_url or category.image_url or "/images/service-facial.jpg",
        benefits=payload.benefits,
        is_available=payload.is_available,
        is_featured=payload.is_featured,
    )
    db.add(svc)
    db.commit()
    db.refresh(svc)
    return _serialize_service(svc, db)


@router.put("/services/{service_id}", response_model=ServiceResponse)
def update_service(
    service_id: int,
    payload: ServiceUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    svc = db.query(Service).filter(Service.id == service_id).first()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")

    data = payload.model_dump(exclude_unset=True)
    if "category_id" in data:
        cat = db.query(ServiceCategory).filter(ServiceCategory.id == data["category_id"]).first()
        if not cat:
            raise HTTPException(status_code=404, detail="Category not found.")
    if "name" in data and data["name"]:
        svc.slug = _unique_slug(db, Service, data["name"], exclude_id=svc.id)

    for key, val in data.items():
        setattr(svc, key, val)

    db.commit()
    db.refresh(svc)
    return _serialize_service(svc, db)


@router.delete("/services/{service_id}")
def delete_service(
    service_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    svc = db.query(Service).filter(Service.id == service_id).first()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    try:
        db.delete(svc)
        db.commit()
        return {"message": "Service deleted successfully."}
    except Exception:
        db.rollback()
        # Gracefully deactivate if linked to historical appointments
        svc.is_available = False
        db.commit()
        return {
            "message": "Service is linked to existing bookings, so it has been marked unavailable instead of deleted."
        }
