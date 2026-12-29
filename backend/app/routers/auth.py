"""Authentication router: register, login, logout, current user, change password."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.models.entities import Beautician, Customer, User
from app.schemas.schemas import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    RegisterRequest,
    UserResponse,
)
from app.services.booking_service import create_notification

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _build_auth_response(user: User, db: Session) -> AuthResponse:
    customer_id = None
    beautician_id = None
    if user.role == "customer":
        c = db.query(Customer).filter(Customer.user_id == user.id).first()
        customer_id = c.id if c else None
    elif user.role == "beautician":
        b = db.query(Beautician).filter(Beautician.user_id == user.id).first()
        beautician_id = b.id if b else None

    token = create_access_token(
        subject=user.id,
        role=user.role,
        extra_claims={
            "email": user.email,
            "name": user.full_name,
            "customer_id": customer_id,
            "beautician_id": beautician_id,
        },
    )
    return AuthResponse(
        access_token=token,
        user=UserResponse.model_validate(user),
        customer_id=customer_id,
        beautician_id=beautician_id,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_customer(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone.strip() if payload.phone else None,
        role="customer",
        is_active=True,
    )
    db.add(user)
    db.flush()

    customer = Customer(
        user_id=user.id,
        gender=payload.gender or "female",
        date_of_birth=payload.date_of_birth,
        address=payload.address,
        loyalty_points=100,  # Welcome bonus points
    )
    db.add(customer)
    create_notification(
        db,
        user_id=user.id,
        title="Welcome to Lumière Atelier",
        message="Thank you for joining us! Enjoy 100 welcome loyalty points and use code GLOW20 for 20% off your first ritual.",
        notif_type="offer",
        link_url="/offers",
    )
    db.commit()
    db.refresh(user)
    return _build_auth_response(user, db)


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact the salon.",
        )
    return _build_auth_response(user, db)


@router.post("/logout")
def logout(_: User = Depends(get_current_user)):
    # Stateless JWT logout handled by client discarding token
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=AuthResponse)
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _build_auth_response(current_user, db)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}
