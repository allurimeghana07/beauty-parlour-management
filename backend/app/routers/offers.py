"""Offers & promo codes router."""

from datetime import date
from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_roles
from app.models.entities import Offer, User
from app.schemas.schemas import (
    OfferCreate,
    OfferResponse,
    OfferUpdate,
    OfferValidateRequest,
    OfferValidateResponse,
)
from app.services.booking_service import calculate_offer_discount

router = APIRouter(prefix="/offers", tags=["Offers"])


@router.get("", response_model=List[OfferResponse])
def list_offers(include_inactive: bool = False, db: Session = Depends(get_db)):
    query = db.query(Offer)
    if not include_inactive:
        today = date.today()
        query = query.filter(
            Offer.is_active.is_(True),
            Offer.valid_from <= today,
            Offer.valid_until >= today,
        )
    return query.order_by(Offer.created_at.desc()).all()


@router.post("/validate", response_model=OfferValidateResponse)
def validate_offer(payload: OfferValidateRequest, db: Session = Depends(get_db)):
    try:
        offer, discount, msg = calculate_offer_discount(db, payload.code, payload.amount)
        return OfferValidateResponse(
            valid=True,
            code=offer.code if offer else payload.code.upper(),
            title=offer.title if offer else None,
            discount_amount=discount,
            final_amount=max(Decimal("0.00"), payload.amount - discount),
            message=msg,
        )
    except HTTPException as exc:
        return OfferValidateResponse(
            valid=False,
            code=payload.code.strip().upper(),
            discount_amount=Decimal("0.00"),
            final_amount=payload.amount,
            message=str(exc.detail),
        )


@router.post("", response_model=OfferResponse, status_code=status.HTTP_201_CREATED)
def create_offer(
    payload: OfferCreate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if db.query(Offer).filter(Offer.code == payload.code).first():
        raise HTTPException(status_code=409, detail="An offer with this promo code already exists.")
    if payload.valid_until < payload.valid_from:
        raise HTTPException(status_code=400, detail="End date must be on or after start date.")
    offer = Offer(**payload.model_dump())
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return offer


@router.put("/{offer_id}", response_model=OfferResponse)
def update_offer(
    offer_id: int,
    payload: OfferUpdate,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(offer, k, v)
    db.commit()
    db.refresh(offer)
    return offer


@router.delete("/{offer_id}")
def delete_offer(
    offer_id: int,
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    offer = db.query(Offer).filter(Offer.id == offer_id).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found.")
    db.delete(offer)
    db.commit()
    return {"message": "Offer deleted successfully."}
