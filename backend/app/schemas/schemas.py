"""Pydantic v2 request and response schemas."""

from datetime import date, datetime, time
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ---------------------------------------------------------------------------
# Auth & User Schemas
# ---------------------------------------------------------------------------
class UserBase(BaseModel):
    email: str = Field(..., min_length=5, max_length=191)
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)

    @field_validator("email")
    @classmethod
    def validate_email_simple(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Please provide a valid email address.")
        return v


class RegisterRequest(UserBase):
    password: str = Field(..., min_length=6, max_length=128)
    gender: Optional[Literal["female", "male", "other", "prefer_not_to_say"]] = "female"
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)


class LoginRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=1)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    avatar_url: Optional[str] = None
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
    customer_id: Optional[int] = None
    beautician_id: Optional[int] = None


# ---------------------------------------------------------------------------
# Customer Schemas
# ---------------------------------------------------------------------------
class CustomerProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["female", "male", "other", "prefer_not_to_say"]] = None
    address: Optional[str] = Field(default=None, max_length=500)
    skin_type: Optional[str] = Field(default=None, max_length=80)
    hair_type: Optional[str] = Field(default=None, max_length=80)
    preferences: Optional[str] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool = True
    date_of_birth: Optional[date] = None
    gender: str = "female"
    address: Optional[str] = None
    skin_type: Optional[str] = None
    hair_type: Optional[str] = None
    preferences: Optional[str] = None
    loyalty_points: int = 0
    total_appointments: int = 0
    total_spent: Decimal = Decimal("0.00")
    created_at: datetime


# ---------------------------------------------------------------------------
# Beautician & Availability Schemas
# ---------------------------------------------------------------------------
class AvailabilityCreate(BaseModel):
    day_of_week: Optional[int] = Field(default=None, ge=0, le=6)
    specific_date: Optional[date] = None
    start_time: time
    end_time: time
    is_working: bool = True
    notes: Optional[str] = Field(default=None, max_length=255)


class AvailabilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    beautician_id: int
    day_of_week: Optional[int] = None
    specific_date: Optional[date] = None
    start_time: time
    end_time: time
    is_working: bool
    notes: Optional[str] = None


class BeauticianCreate(BaseModel):
    email: str
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = None
    password: str = Field(default="Beauty@123", min_length=6)
    specialty: str = Field(..., min_length=2, max_length=200)
    bio: Optional[str] = None
    experience_years: int = Field(default=2, ge=0, le=60)
    avatar_url: Optional[str] = None
    is_available: bool = True
    commission_rate: Decimal = Field(default=Decimal("25.00"), ge=0, le=100)


class BeauticianUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = None
    specialty: Optional[str] = Field(default=None, min_length=2, max_length=200)
    bio: Optional[str] = None
    experience_years: Optional[int] = Field(default=None, ge=0, le=60)
    avatar_url: Optional[str] = None
    is_available: Optional[bool] = None
    commission_rate: Optional[Decimal] = Field(default=None, ge=0, le=100)
    is_active: Optional[bool] = None


class BeauticianResponse(BaseModel):
    id: int
    user_id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    specialty: str
    bio: Optional[str] = None
    experience_years: int
    rating: Decimal
    total_reviews: int
    avatar_url: Optional[str] = None
    is_available: bool
    commission_rate: Decimal
    is_active: bool = True
    completed_appointments: int = 0
    availabilities: List[AvailabilityResponse] = []


# ---------------------------------------------------------------------------
# Service Category & Service Schemas
# ---------------------------------------------------------------------------
class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    image_url: Optional[str] = None
    display_order: int = 0
    is_active: bool = True


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int
    is_active: bool
    service_count: int = 0


class ServiceCreate(BaseModel):
    category_id: int
    name: str = Field(..., min_length=2, max_length=150)
    short_description: Optional[str] = Field(default=None, max_length=300)
    description: str = Field(..., min_length=5)
    price: Decimal = Field(..., gt=0)
    duration_minutes: int = Field(..., ge=10, le=480)
    image_url: Optional[str] = None
    benefits: Optional[str] = None
    is_available: bool = True
    is_featured: bool = False


class ServiceUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    short_description: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, min_length=5)
    price: Optional[Decimal] = Field(default=None, gt=0)
    duration_minutes: Optional[int] = Field(default=None, ge=10, le=480)
    image_url: Optional[str] = None
    benefits: Optional[str] = None
    is_available: Optional[bool] = None
    is_featured: Optional[bool] = None


class ServiceResponse(BaseModel):
    id: int
    category_id: int
    category_name: Optional[str] = None
    name: str
    slug: str
    short_description: Optional[str] = None
    description: str
    price: Decimal
    duration_minutes: int
    image_url: Optional[str] = None
    benefits: Optional[str] = None
    is_available: bool
    is_featured: bool
    average_rating: Decimal = Decimal("0.00")
    review_count: int = 0
    created_at: datetime


# ---------------------------------------------------------------------------
# Time Slot Schemas
# ---------------------------------------------------------------------------
class TimeSlotCreate(BaseModel):
    slot_label: str = Field(..., min_length=3, max_length=30)
    start_time: time
    end_time: time
    is_active: bool = True
    display_order: int = 0


class TimeSlotUpdate(BaseModel):
    slot_label: Optional[str] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    is_active: Optional[bool] = None
    display_order: Optional[int] = None


class TimeSlotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slot_label: str
    start_time: time
    end_time: time
    is_active: bool
    display_order: int


class AvailableSlotItem(BaseModel):
    time_slot_id: int
    slot_label: str
    start_time: str
    end_time: str
    available: bool
    reason: Optional[str] = None


# ---------------------------------------------------------------------------
# Offer Schemas
# ---------------------------------------------------------------------------
class OfferCreate(BaseModel):
    code: str = Field(..., min_length=2, max_length=50)
    title: str = Field(..., min_length=3, max_length=150)
    description: Optional[str] = None
    discount_type: Literal["percentage", "fixed"] = "percentage"
    discount_value: Decimal = Field(..., gt=0)
    min_order_amount: Decimal = Field(default=Decimal("0.00"), ge=0)
    max_discount_amount: Optional[Decimal] = Field(default=None, ge=0)
    valid_from: date
    valid_until: date
    usage_limit: Optional[int] = Field(default=None, ge=1)
    image_url: Optional[str] = None
    is_active: bool = True

    @field_validator("code")
    @classmethod
    def uppercase_code(cls, v: str) -> str:
        return v.strip().upper()


class OfferUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    discount_type: Optional[Literal["percentage", "fixed"]] = None
    discount_value: Optional[Decimal] = Field(default=None, gt=0)
    min_order_amount: Optional[Decimal] = Field(default=None, ge=0)
    max_discount_amount: Optional[Decimal] = Field(default=None, ge=0)
    valid_from: Optional[date] = None
    valid_until: Optional[date] = None
    usage_limit: Optional[int] = Field(default=None, ge=1)
    image_url: Optional[str] = None
    is_active: Optional[bool] = None


class OfferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    title: str
    description: Optional[str] = None
    discount_type: str
    discount_value: Decimal
    min_order_amount: Decimal
    max_discount_amount: Optional[Decimal] = None
    valid_from: date
    valid_until: date
    usage_limit: Optional[int] = None
    used_count: int
    image_url: Optional[str] = None
    is_active: bool


class OfferValidateRequest(BaseModel):
    code: str
    amount: Decimal = Field(..., gt=0)


class OfferValidateResponse(BaseModel):
    valid: bool
    code: str
    title: Optional[str] = None
    discount_amount: Decimal = Decimal("0.00")
    final_amount: Decimal
    message: str


# ---------------------------------------------------------------------------
# Appointment Schemas
# ---------------------------------------------------------------------------
class AppointmentCreate(BaseModel):
    service_id: int
    beautician_id: int
    appointment_date: date
    time_slot_id: int
    offer_code: Optional[str] = None
    payment_method: Literal[
        "cash", "online_upi", "online_card_gateway", "online_netbanking"
    ] = "cash"
    notes: Optional[str] = Field(default=None, max_length=1000)


class AppointmentReschedule(BaseModel):
    appointment_date: date
    time_slot_id: int
    beautician_id: Optional[int] = None
    notes: Optional[str] = None


class AppointmentCancel(BaseModel):
    reason: Optional[str] = Field(default="Cancelled by user", max_length=500)


class AppointmentStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "in_progress", "completed", "cancelled"]
    beautician_notes: Optional[str] = None
    cancellation_reason: Optional[str] = None


class PaymentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    transaction_ref: str
    payment_method: str
    payment_status: str
    subtotal_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    gateway_provider: Optional[str] = None
    gateway_order_id: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime


class ReviewSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    rating: int
    comment: Optional[str] = None
    is_published: bool
    created_at: datetime


class AppointmentResponse(BaseModel):
    id: int
    booking_code: str
    customer_id: int
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = None
    beautician_id: int
    beautician_name: str
    beautician_specialty: str
    beautician_avatar: Optional[str] = None
    service_id: int
    service_name: str
    service_duration: int
    service_image: Optional[str] = None
    category_name: Optional[str] = None
    time_slot_id: int
    slot_label: str
    appointment_date: date
    start_time: str
    end_time: str
    status: str
    base_price: Decimal
    discount_amount: Decimal
    total_price: Decimal
    offer_code: Optional[str] = None
    notes: Optional[str] = None
    beautician_notes: Optional[str] = None
    cancellation_reason: Optional[str] = None
    payment: Optional[PaymentSummary] = None
    review: Optional[ReviewSummary] = None
    created_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# Payment Schemas
# ---------------------------------------------------------------------------
class PaymentUpdateRequest(BaseModel):
    payment_status: Literal["pending", "paid", "failed", "refunded"]
    payment_method: Optional[
        Literal["cash", "online_upi", "online_card_gateway", "online_netbanking"]
    ] = None
    notes: Optional[str] = None


class PaymentDetailResponse(PaymentSummary):
    appointment_id: int
    booking_code: str
    customer_id: int
    customer_name: str
    service_name: str
    appointment_date: date


# ---------------------------------------------------------------------------
# Review Schemas
# ---------------------------------------------------------------------------
class ReviewCreate(BaseModel):
    appointment_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=1500)


class ReviewResponse(BaseModel):
    id: int
    appointment_id: int
    booking_code: str
    customer_id: int
    customer_name: str
    service_id: int
    service_name: str
    beautician_id: int
    beautician_name: str
    rating: int
    comment: Optional[str] = None
    is_published: bool
    created_at: datetime


# ---------------------------------------------------------------------------
# Notification Schemas
# ---------------------------------------------------------------------------
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    message: str
    type: str
    is_read: bool
    link_url: Optional[str] = None
    created_at: datetime


# ---------------------------------------------------------------------------
# Salon Settings & Contact Schemas
# ---------------------------------------------------------------------------
class SalonSettingsUpdate(BaseModel):
    salon_name: Optional[str] = None
    tagline: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    opening_time: Optional[time] = None
    closing_time: Optional[time] = None
    working_days: Optional[str] = None
    currency_symbol: Optional[str] = None
    instagram_url: Optional[str] = None
    facebook_url: Optional[str] = None
    cancellation_policy: Optional[str] = None
    about_story: Optional[str] = None


class SalonSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    salon_name: str
    tagline: Optional[str] = None
    email: str
    phone: str
    address: str
    city: str
    opening_time: time
    closing_time: time
    working_days: str
    currency_symbol: str
    instagram_url: Optional[str] = None
    facebook_url: Optional[str] = None
    cancellation_policy: Optional[str] = None
    about_story: Optional[str] = None


class ContactMessageRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    email: str
    phone: Optional[str] = Field(default=None, max_length=30)
    subject: str = Field(..., min_length=2, max_length=150)
    message: str = Field(..., min_length=10, max_length=2000)
