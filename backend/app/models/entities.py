"""SQLAlchemy ORM models for all 13 MySQL tables."""

from datetime import datetime
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    Time,
    func,
)
from sqlalchemy.orm import relationship

from app.database.connection import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String(191), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=True)
    role = Column(
        Enum("customer", "beautician", "admin", name="user_role"),
        nullable=False,
        default="customer",
        index=True,
    )
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    avatar_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    customer_profile = relationship(
        "Customer", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    beautician_profile = relationship(
        "Beautician", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    notifications = relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan"
    )


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE", onupdate="CASCADE"),
        unique=True, nullable=False,
    )
    date_of_birth = Column(Date, nullable=True)
    gender = Column(
        Enum("female", "male", "other", "prefer_not_to_say", name="customer_gender"),
        nullable=False,
        default="female",
    )
    address = Column(String(500), nullable=True)
    skin_type = Column(String(80), nullable=True)
    hair_type = Column(String(80), nullable=True)
    preferences = Column(Text, nullable=True)
    loyalty_points = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    user = relationship("User", back_populates="customer_profile")
    appointments = relationship("Appointment", back_populates="customer")
    payments = relationship("Payment", back_populates="customer")
    reviews = relationship("Review", back_populates="customer")


class Beautician(Base):
    __tablename__ = "beauticians"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE", onupdate="CASCADE"),
        unique=True, nullable=False,
    )
    specialty = Column(String(200), nullable=False)
    bio = Column(Text, nullable=True)
    experience_years = Column(Integer, nullable=False, default=1)
    rating = Column(Numeric(3, 2), nullable=False, default=5.00)
    total_reviews = Column(Integer, nullable=False, default=0)
    avatar_url = Column(String(500), nullable=True)
    is_available = Column(Boolean, nullable=False, default=True, index=True)
    commission_rate = Column(Numeric(5, 2), nullable=False, default=25.00)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    user = relationship("User", back_populates="beautician_profile")
    availabilities = relationship(
        "Availability", back_populates="beautician", cascade="all, delete-orphan"
    )
    appointments = relationship("Appointment", back_populates="beautician")
    reviews = relationship("Review", back_populates="beautician")


class ServiceCategory(Base):
    __tablename__ = "service_categories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(120), unique=True, nullable=False)
    description = Column(String(500), nullable=True)
    image_url = Column(String(500), nullable=True)
    display_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    services = relationship("Service", back_populates="category")


class Service(Base):
    __tablename__ = "services"

    id = Column(Integer, primary_key=True, autoincrement=True)
    category_id = Column(
        Integer,
        ForeignKey("service_categories.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    name = Column(String(150), nullable=False)
    slug = Column(String(170), unique=True, nullable=False)
    short_description = Column(String(300), nullable=True)
    description = Column(Text, nullable=False)
    price = Column(Numeric(10, 2), nullable=False)
    duration_minutes = Column(Integer, nullable=False, default=60)
    image_url = Column(String(500), nullable=True)
    benefits = Column(Text, nullable=True)
    is_available = Column(Boolean, nullable=False, default=True, index=True)
    is_featured = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    category = relationship("ServiceCategory", back_populates="services")
    appointments = relationship("Appointment", back_populates="service")
    reviews = relationship("Review", back_populates="service")


class TimeSlot(Base):
    __tablename__ = "time_slots"

    id = Column(Integer, primary_key=True, autoincrement=True)
    slot_label = Column(String(30), nullable=False)
    start_time = Column(Time, unique=True, nullable=False)
    end_time = Column(Time, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True, index=True)
    display_order = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    appointments = relationship("Appointment", back_populates="time_slot")


class Availability(Base):
    __tablename__ = "availability"

    id = Column(Integer, primary_key=True, autoincrement=True)
    beautician_id = Column(
        Integer,
        ForeignKey("beauticians.id", ondelete="CASCADE", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    day_of_week = Column(SmallInteger, nullable=True, index=True)
    specific_date = Column(Date, nullable=True, index=True)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    is_working = Column(Boolean, nullable=False, default=True)
    notes = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    beautician = relationship("Beautician", back_populates="availabilities")


class Offer(Base):
    __tablename__ = "offers"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), unique=True, nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    discount_type = Column(
        Enum("percentage", "fixed", name="offer_discount_type"),
        nullable=False,
        default="percentage",
    )
    discount_value = Column(Numeric(10, 2), nullable=False)
    min_order_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    max_discount_amount = Column(Numeric(10, 2), nullable=True)
    valid_from = Column(Date, nullable=False)
    valid_until = Column(Date, nullable=False)
    usage_limit = Column(Integer, nullable=True)
    used_count = Column(Integer, nullable=False, default=0)
    image_url = Column(String(500), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    appointments = relationship("Appointment", back_populates="offer")


class Appointment(Base):
    __tablename__ = "appointments"
    __table_args__ = (
        Index("idx_appointments_beautician_date", "beautician_id", "appointment_date", "start_time"),
        Index("idx_appointments_date_status", "appointment_date", "status"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    booking_code = Column(String(32), unique=True, nullable=False)
    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    beautician_id = Column(
        Integer,
        ForeignKey("beauticians.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
    )
    service_id = Column(
        Integer,
        ForeignKey("services.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    time_slot_id = Column(
        Integer,
        ForeignKey("time_slots.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    offer_id = Column(
        Integer,
        ForeignKey("offers.id", ondelete="SET NULL", onupdate="CASCADE"),
        nullable=True,
        index=True,
    )
    appointment_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    status = Column(
        Enum(
            "pending", "confirmed", "in_progress", "completed", "cancelled",
            name="appointment_status",
        ),
        nullable=False,
        default="pending",
    )
    base_price = Column(Numeric(10, 2), nullable=False)
    discount_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    total_price = Column(Numeric(10, 2), nullable=False)
    notes = Column(Text, nullable=True)
    beautician_notes = Column(Text, nullable=True)
    cancellation_reason = Column(String(500), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    customer = relationship("Customer", back_populates="appointments")
    beautician = relationship("Beautician", back_populates="appointments")
    service = relationship("Service", back_populates="appointments")
    time_slot = relationship("TimeSlot", back_populates="appointments")
    offer = relationship("Offer", back_populates="appointments")
    payment = relationship(
        "Payment", back_populates="appointment", uselist=False, cascade="all, delete-orphan"
    )
    review = relationship(
        "Review", back_populates="appointment", uselist=False, cascade="all, delete-orphan"
    )


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, autoincrement=True)
    appointment_id = Column(
        Integer,
        ForeignKey("appointments.id", ondelete="CASCADE", onupdate="CASCADE"),
        unique=True,
        nullable=False,
    )
    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    transaction_ref = Column(String(80), unique=True, nullable=False)
    payment_method = Column(
        Enum(
            "cash", "online_upi", "online_card_gateway", "online_netbanking",
            name="payment_method_enum",
        ),
        nullable=False,
        default="cash",
    )
    payment_status = Column(
        Enum("pending", "paid", "failed", "refunded", name="payment_status_enum"),
        nullable=False,
        default="pending",
        index=True,
    )
    subtotal_amount = Column(Numeric(10, 2), nullable=False)
    discount_amount = Column(Numeric(10, 2), nullable=False, default=0.00)
    total_amount = Column(Numeric(10, 2), nullable=False)
    gateway_provider = Column(String(60), nullable=True)
    gateway_order_id = Column(String(120), nullable=True)
    paid_at = Column(DateTime, nullable=True)
    notes = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    appointment = relationship("Appointment", back_populates="payment")
    customer = relationship("Customer", back_populates="payments")


class Review(Base):
    __tablename__ = "reviews"
    __table_args__ = (CheckConstraint("rating BETWEEN 1 AND 5", name="chk_reviews_rating"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    appointment_id = Column(
        Integer,
        ForeignKey("appointments.id", ondelete="CASCADE", onupdate="CASCADE"),
        unique=True,
        nullable=False,
    )
    customer_id = Column(
        Integer,
        ForeignKey("customers.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    service_id = Column(
        Integer,
        ForeignKey("services.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    beautician_id = Column(
        Integer,
        ForeignKey("beauticians.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=False,
        index=True,
    )
    rating = Column(SmallInteger, nullable=False)
    comment = Column(Text, nullable=True)
    is_published = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    appointment = relationship("Appointment", back_populates="review")
    customer = relationship("Customer", back_populates="reviews")
    service = relationship("Service", back_populates="reviews")
    beautician = relationship("Beautician", back_populates="reviews")


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (Index("idx_notifications_user_read", "user_id", "is_read"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE", onupdate="CASCADE"),
        nullable=False,
    )
    title = Column(String(150), nullable=False)
    message = Column(String(500), nullable=False)
    type = Column(
        Enum("booking", "reminder", "offer", "system", "review", name="notification_type"),
        nullable=False,
        default="system",
    )
    is_read = Column(Boolean, nullable=False, default=False)
    link_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now(), index=True)

    user = relationship("User", back_populates="notifications")


class SalonSetting(Base):
    __tablename__ = "salon_settings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    salon_name = Column(String(150), nullable=False)
    tagline = Column(String(255), nullable=True)
    email = Column(String(191), nullable=False)
    phone = Column(String(40), nullable=False)
    address = Column(String(500), nullable=False)
    city = Column(String(100), nullable=False)
    opening_time = Column(Time, nullable=False)
    closing_time = Column(Time, nullable=False)
    working_days = Column(String(120), nullable=False, default="Monday - Sunday")
    currency_symbol = Column(String(10), nullable=False, default="₹")
    instagram_url = Column(String(255), nullable=True)
    facebook_url = Column(String(255), nullable=True)
    cancellation_policy = Column(Text, nullable=True)
    about_story = Column(Text, nullable=True)
    updated_at = Column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )
