"""Idempotent database initializer and rich realistic sample data seeder."""

from datetime import date, datetime, time, timedelta
from decimal import Decimal
import re

from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.connection import Base, SessionLocal, engine
from app.models.entities import (
    Appointment,
    Availability,
    Beautician,
    Customer,
    Notification,
    Offer,
    Payment,
    Review,
    SalonSetting,
    Service,
    ServiceCategory,
    TimeSlot,
    User,
)
from app.services.booking_service import refresh_beautician_rating


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def seed_database(db: Session) -> None:
    """Populate database tables if empty. Safe to run multiple times."""
    if db.query(User).count() > 0:
        return

    # 1. Salon Settings
    db.add(
        SalonSetting(
            salon_name="Lumière Atelier",
            tagline="A Sanctuary of Timeless Beauty & Bespoke Self-Care",
            email="concierge@lumiereatelier.in",
            phone="+91 98201 44550",
            address="14 Jubilee Hills, Road No. 36, Luxury Galleria",
            city="Hyderabad",
            opening_time=time(9, 0),
            closing_time=time(20, 0),
            working_days="Monday – Sunday",
            currency_symbol="₹",
            instagram_url="https://instagram.com/lumiereatelier",
            facebook_url="https://facebook.com/lumiereatelier",
            cancellation_policy=(
                "Appointments may be rescheduled or cancelled free of charge up to 4 hours "
                "before your scheduled visit. Bridal trials require 24 hours notice."
            ),
            about_story=(
                "Founded in 2019, Lumière Atelier blends Parisian botanical artistry with "
                "time-honored Indian beauty rituals. Our calm, sunlit suites are designed to "
                "feel like a quiet exhale—where every treatment is tailored to your skin, hair, "
                "and personal radiance by seasoned master stylists and aestheticians."
            ),
        )
    )

    # 2. Users (Admin, 4 Beauticians, 5 Customers)
    admin = User(
        email="admin@lumiere.com",
        password_hash=hash_password("Admin@123"),
        full_name="Meera Deshmukh",
        phone="+91 98201 10001",
        role="admin",
        avatar_url="/images/about-studio.jpg",
    )
    db.add(admin)

    beautician_specs = [
        (
            "ananya@lumiere.com",
            "Ananya Kapoor",
            "+91 98201 20001",
            "Senior Hair Stylist & Color Specialist",
            "Trained in Paris and Mumbai, Ananya specializes in bespoke layered cuts, luminous balayage, and restorative botanical hair spas tailored for humid climates.",
            9,
            "/images/service-hair.jpg",
            Decimal("28.00"),
        ),
        (
            "kavya@lumiere.com",
            "Kavya Nair",
            "+91 98201 20002",
            "Bridal & Editorial Makeup Artist",
            "With over a decade dressing modern Indian brides, Kavya creates weightless, glass-skin finishes that stay luminous from morning muhurtham to evening reception.",
            11,
            "/images/service-facial.jpg",
            Decimal("32.00"),
        ),
        (
            "priya@lumiere.com",
            "Priya Sharma",
            "+91 98201 20003",
            "Lead Aesthetician & Skin Therapist",
            "Certified dermal therapist known for sculpting lymphatic facials, organic botanical cleanups, and gentle sensitive-skin rituals.",
            8,
            "/images/service-waxing.jpg",
            Decimal("25.00"),
        ),
        (
            "divya@lumiere.com",
            "Divya Menon",
            "+91 98201 20004",
            "Nail Art, Grooming & Saree Draping Expert",
            "Precision nail technician and master saree draper crafting immaculate pleats and effortless silhouettes for weddings and gala evenings.",
            6,
            "/images/service-haircolor.jpg",
            Decimal("24.00"),
        ),
    ]

    beauticians = []
    for email, name, phone, spec, bio, exp, avatar, comm in beautician_specs:
        u = User(
            email=email,
            password_hash=hash_password("Beauty@123"),
            full_name=name,
            phone=phone,
            role="beautician",
            avatar_url=avatar,
        )
        db.add(u)
        db.flush()
        b = Beautician(
            user_id=u.id,
            specialty=spec,
            bio=bio,
            experience_years=exp,
            rating=Decimal("4.90"),
            total_reviews=0,
            avatar_url=avatar,
            is_available=True,
            commission_rate=comm,
        )
        db.add(b)
        db.flush()
        beauticians.append(b)

    customer_specs = [
        ("customer@lumiere.com", "Aarohi Reddy", "+91 98480 30001", "Combination", "Wavy", "Prefers fragrance-free facial serums and warm herbal tea.", 420),
        ("isha@example.com", "Isha Verma", "+91 98480 30002", "Dry", "Straight", "Bridal package client; prefers morning slots.", 680),
        ("riya@example.com", "Riya Malhotra", "+91 98480 30003", "Normal", "Curly", "Loves rose gold gel manicure and botanical hair spa.", 290),
        ("sneha@example.com", "Sneha Kulkarni", "+91 98480 30004", "Sensitive", "Fine", "Always uses organic honey wax for waxing sessions.", 150),
        ("tanya@example.com", "Tanya Joshi", "+91 98480 30005", "Oily", "Thick", "Monthly cleanup and threading appointment.", 210),
    ]

    customers = []
    for email, name, phone, skin, hair, pref, pts in customer_specs:
        u = User(
            email=email,
            password_hash=hash_password("Customer@123"),
            full_name=name,
            phone=phone,
            role="customer",
        )
        db.add(u)
        db.flush()
        c = Customer(
            user_id=u.id,
            gender="female",
            address="Banjara Hills, Hyderabad",
            skin_type=skin,
            hair_type=hair,
            preferences=pref,
            loyalty_points=pts,
        )
        db.add(c)
        db.flush()
        customers.append(c)

    # 3. Service Categories
    cat_specs = [
        ("Hair Care", "Precision cuts, botanical spas, and luminous color rituals.", "/images/service-hair.jpg", 1),
        ("Skin & Facials", "Restorative facials, gentle cleanups, and glow therapies.", "/images/service-facial.jpg", 2),
        ("Makeup & Bridal", "Radiant bridal transformations and effortless party glam.", "/images/hero-salon.jpg", 3),
        ("Nails & Grooming", "Spa manicures, pedicures, organic waxing, and threading.", "/images/service-waxing.jpg", 4),
        ("Traditional Styling", "Couture saree draping and festive styling services.", "/images/about-studio.jpg", 5),
    ]
    categories = {}
    for name, desc, img, order in cat_specs:
        cat = ServiceCategory(
            name=name,
            slug=_slugify(name),
            description=desc,
            image_url=img,
            display_order=order,
            is_active=True,
        )
        db.add(cat)
        db.flush()
        categories[name] = cat

    # 4. 13+ Signature Beauty Services
    service_specs = [
        (
            "Hair Care",
            "Haircut and Styling",
            "Bespoke precision cut, clarifying wash, and signature silk blowout.",
            "Begin with a personalized face-shape consultation followed by a gentle rose-infused cleanse, precision cut tailored to your natural movement, and a luminous salon blowout.",
            Decimal("1200.00"),
            60,
            "/images/service-hair.jpg",
            "Personalized style consultation|Botanical shampoo & conditioning|Heat-protected glossy finish",
            True,
        ),
        (
            "Hair Care",
            "Hair Spa",
            "Deep nourishing keratin & argan oil ritual with relaxing scalp massage.",
            "Restore softness and mirror-like shine with warm micro-mist steam, cold-pressed argan and camellia ampoules, and a tension-melting 20-minute aromatherapy head massage.",
            Decimal("2200.00"),
            75,
            "/images/service-hair.jpg",
            "Repairs dryness & frizz|Stimulates scalp circulation|Long-lasting satin softness",
            True,
        ),
        (
            "Hair Care",
            "Hair Colouring",
            "Global ammonia-free color or sun-kissed honey-caramel balayage.",
            "Hand-painted dimensional color formulated with low-ammonia conditioning pigments that respect hair integrity while delivering radiant depth and multi-tonal gloss.",
            Decimal("4800.00"),
            120,
            "/images/service-haircolor.jpg",
            "Ammonia-free gloss formula|Custom tone matching|Includes bond-repair mask",
            True,
        ),
        (
            "Skin & Facials",
            "Facial Treatments",
            "Signature Rose Gold Sculpting Facial for luminous, glass-like skin.",
            "A 75-minute indulgence combining gentle enzyme exfoliation, lymphatic sculpting massage, rose quartz cooling therapy, and a hydrating peptide sheet mask.",
            Decimal("2900.00"),
            75,
            "/images/service-facial.jpg",
            "Instant dewy luminosity|De-puffs & contours jawline|Safe for sensitive skin",
            True,
        ),
        (
            "Skin & Facials",
            "Cleanup",
            "Clarifying botanical pore cleanup with steam and soothing clay mask.",
            "A refreshing 45-minute reset that gently removes congestion, balances oil, and calms redness with chamomile mist and French pink clay.",
            Decimal("1400.00"),
            45,
            "/images/service-facial.jpg",
            "Deep pore purification|Reduces dullness & tan|Hydrating rose mist finish",
            False,
        ),
        (
            "Skin & Facials",
            "Skin Care Treatments",
            "Clinical brightening & hydro-infusion glow therapy for uneven tone.",
            "Targeted dermal infusion using niacinamide, hyaluronic acid, and botanical antioxidants to revive tired skin and refine texture ahead of special occasions.",
            Decimal("3800.00"),
            90,
            "/images/service-facial.jpg",
            "Targets pigmentation & texture|Deep multi-layer hydration|Zero downtime radiance",
            True,
        ),
        (
            "Makeup & Bridal",
            "Bridal Makeup",
            "HD & Airbrush bridal artistry crafted for timeless, glowing photographs.",
            "Our flagship bridal experience includes luxury skin prep, customized HD/airbrush complexion artistry, soft rose-gold or classic eyes, lash placement, and dupatta setting.",
            Decimal("18500.00"),
            150,
            "/images/hero-salon.jpg",
            "16-hour humidity-proof wear|Luxury skin prep & lashes|Jewelry & veil setting included",
            True,
        ),
        (
            "Makeup & Bridal",
            "Party Makeup",
            "Effortless soft-glam makeup & blowout for receptions and soirées.",
            "Luminous, skin-first makeup tailored to your outfit palette and lighting—whether sunlit brunch chic or candlelit evening elegance.",
            Decimal("4500.00"),
            90,
            "/images/about-studio.jpg",
            "Custom eye & lip artistry|Dewy photographic finish|Optional soft curls included",
            False,
        ),
        (
            "Nails & Grooming",
            "Manicure",
            "Luxury rose-petal soak, cuticle refinement, and blush gel polish.",
            "Treat your hands to warm rose-water soaking, almond-milk exfoliation, restorative massage, nail shaping, and long-wear French or sheer blush finish.",
            Decimal("950.00"),
            45,
            "/images/service-waxing.jpg",
            "Gentle cuticle care|Hydrating shea butter wrap|Chip-resistant sheer finish",
            False,
        ),
        (
            "Nails & Grooming",
            "Pedicure",
            "Aromatherapy foot spa with heel smoothing, massage, and glossy lacquer.",
            "Unwind with sea-salt and lavender foot soaking, botanical scrub, micro-smoothing care, warm towel compress, and relaxing reflexology massage.",
            Decimal("1250.00"),
            60,
            "/images/service-waxing.jpg",
            "Relieves tired feet|Deep heel softening|Warm towel aromatherapy",
            False,
        ),
        (
            "Nails & Grooming",
            "Waxing",
            "Full arms & legs organic honey & aloe gentle soothing wax.",
            "Experience silky-smooth results with temperature-controlled Italian organic honey and aloe wax formulated to minimize discomfort and redness.",
            Decimal("1500.00"),
            60,
            "/images/service-waxing.jpg",
            "Low-temp gentle formula|Reduces ingrown hairs|Aloe cooling serum finish",
            False,
        ),
        (
            "Nails & Grooming",
            "Threading",
            "Precision eyebrow architecture and upper lip cotton-thread shaping.",
            "Clean, symmetrical brow mapping and ultra-gentle organic cotton threading finished with soothing witch-hazel and rose cooling gel.",
            Decimal("350.00"),
            30,
            "/images/service-facial.jpg",
            "Face-framing brow mapping|No harsh chemicals|Cooling rose gel finish",
            False,
        ),
        (
            "Traditional Styling",
            "Saree Draping",
            "Couture pleating, pre-ironing, and secure pin-free-look saree draping.",
            "Achieve crisp, graceful pleats and effortless poise for Kanjeevaram, Banarasi, organza, or pre-pleated silhouettes—ideal for weddings and festive celebrations.",
            Decimal("1600.00"),
            45,
            "/images/about-studio.jpg",
            "Precision box & mermaid pleats|Comfort-first securing|Lasts comfortably all evening",
            True,
        ),
    ]

    services = {}
    for cat_name, name, short_d, full_d, price, dur, img, benefits, featured in service_specs:
        s = Service(
            category_id=categories[cat_name].id,
            name=name,
            slug=_slugify(name),
            short_description=short_d,
            description=full_d,
            price=price,
            duration_minutes=dur,
            image_url=img,
            benefits=benefits,
            is_available=True,
            is_featured=featured,
        )
        db.add(s)
        db.flush()
        services[name] = s

    # 5. Time Slots (09:00 AM to 07:00 PM)
    slots = []
    hour_labels = [
        (9, 0, "09:00 AM"),
        (10, 0, "10:00 AM"),
        (11, 0, "11:00 AM"),
        (12, 0, "12:00 PM"),
        (13, 0, "01:00 PM"),
        (14, 0, "02:00 PM"),
        (15, 0, "03:00 PM"),
        (16, 0, "04:00 PM"),
        (17, 0, "05:00 PM"),
        (18, 0, "06:00 PM"),
        (19, 0, "07:00 PM"),
    ]
    for order, (h, m, label) in enumerate(hour_labels, start=1):
        slot = TimeSlot(
            slot_label=label,
            start_time=time(h, m),
            end_time=time(h + 1, m),
            is_active=True,
            display_order=order,
        )
        db.add(slot)
        db.flush()
        slots.append(slot)

    # 6. Beautician Weekly Availability (Mon-Sun with realistic day offs)
    for idx, b in enumerate(beauticians):
        day_off = (idx + 1) % 7 if idx > 0 else -1
        for day in range(7):
            db.add(
                Availability(
                    beautician_id=b.id,
                    day_of_week=day,
                    start_time=time(9, 0),
                    end_time=time(20, 0),
                    is_working=(day != day_off),
                    notes="Weekly rest day" if day == day_off else "Regular shift",
                )
            )

    # 7. Offers & Discounts
    today = date.today()
    offers = [
        Offer(
            code="GLOW20",
            title="First Visit Radiance — 20% Off",
            description="Enjoy 20% off your first skincare, facial, or hair spa ritual above ₹1,500.",
            discount_type="percentage",
            discount_value=Decimal("20.00"),
            min_order_amount=Decimal("1500.00"),
            max_discount_amount=Decimal("1200.00"),
            valid_from=today - timedelta(days=30),
            valid_until=today + timedelta(days=120),
            usage_limit=200,
            used_count=18,
            image_url="/images/service-facial.jpg",
            is_active=True,
        ),
        Offer(
            code="BRIDAL2500",
            title="Bridal Suite Privilege — ₹2,500 Off",
            description="Save ₹2,500 on our signature HD/Airbrush Bridal Makeup experience.",
            discount_type="fixed",
            discount_value=Decimal("2500.00"),
            min_order_amount=Decimal("10000.00"),
            max_discount_amount=None,
            valid_from=today - timedelta(days=15),
            valid_until=today + timedelta(days=180),
            usage_limit=50,
            used_count=7,
            image_url="/images/hero-salon.jpg",
            is_active=True,
        ),
        Offer(
            code="LUMIERE500",
            title="Weekend Pamper — ₹500 Off",
            description="Flat ₹500 off any appointment of ₹2,500 or more across all categories.",
            discount_type="fixed",
            discount_value=Decimal("500.00"),
            min_order_amount=Decimal("2500.00"),
            max_discount_amount=None,
            valid_from=today - timedelta(days=10),
            valid_until=today + timedelta(days=90),
            usage_limit=100,
            used_count=12,
            image_url="/images/service-hair.jpg",
            is_active=True,
        ),
    ]
    for o in offers:
        db.add(o)
        db.flush()

    # 8. Sample Appointments, Payments & Reviews spanning past months + today + upcoming
    sample_bookings = [
        # Past completed bookings for realistic analytics charts
        ("LUM-2026-1001", customers[0], beauticians[0], services["Hair Spa"], today - timedelta(days=110), slots[1], "completed", None, Decimal("0.00"), "online_upi", "paid", 5, "The argan steam spa completely revived my dry ends. Pure luxury!"),
        ("LUM-2026-1002", customers[1], beauticians[1], services["Bridal Makeup"], today - timedelta(days=88), slots[0], "completed", offers[1], Decimal("2500.00"), "online_card_gateway", "paid", 5, "Kavya made me feel like royalty on my wedding day. Flawless natural finish!"),
        ("LUM-2026-1003", customers[2], beauticians[2], services["Facial Treatments"], today - timedelta(days=62), slots[2], "completed", offers[0], Decimal("580.00"), "online_upi", "paid", 5, "My skin literally glowed for an entire week after the rose gold facial."),
        ("LUM-2026-1004", customers[3], beauticians[0], services["Hair Colouring"], today - timedelta(days=41), slots[3], "completed", offers[2], Decimal("500.00"), "cash", "paid", 5, "Most seamless honey-caramel balayage I have ever received."),
        ("LUM-2026-1005", customers[4], beauticians[3], services["Saree Draping"], today - timedelta(days=28), slots[4], "completed", None, Decimal("0.00"), "online_upi", "paid", 4, "Crisp pleats that stayed completely intact through a 6-hour reception."),
        ("LUM-2026-1006", customers[0], beauticians[2], services["Skin Care Treatments"], today - timedelta(days=18), slots[1], "completed", offers[2], Decimal("500.00"), "online_netbanking", "paid", 5, "Gentle yet incredibly effective brightening treatment."),
        ("LUM-2026-1007", customers[2], beauticians[3], services["Manicure"], today - timedelta(days=10), slots[5], "completed", None, Decimal("0.00"), "cash", "paid", 5, "So peaceful and hygienic—love the sheer blush finish!"),
        ("LUM-2026-1008", customers[1], beauticians[0], services["Haircut and Styling"], today - timedelta(days=5), slots[2], "completed", None, Decimal("0.00"), "online_upi", "paid", 5, "Best layered haircut and blowout in the city."),
        # Today's active appointments
        ("LUM-2026-1009", customers[0], beauticians[2], services["Facial Treatments"], today, slots[2], "confirmed", offers[0], Decimal("580.00"), "online_upi", "paid", None, None),
        ("LUM-2026-1010", customers[3], beauticians[0], services["Hair Spa"], today, slots[4], "pending", None, Decimal("0.00"), "cash", "pending", None, None),
        ("LUM-2026-1011", customers[4], beauticians[3], services["Pedicure"], today, slots[6], "confirmed", None, Decimal("0.00"), "cash", "pending", None, None),
        # Upcoming appointments
        ("LUM-2026-1012", customers[0], beauticians[1], services["Party Makeup"], today + timedelta(days=2), slots[5], "confirmed", offers[2], Decimal("500.00"), "online_card_gateway", "paid", None, None),
        ("LUM-2026-1013", customers[1], beauticians[3], services["Saree Draping"], today + timedelta(days=4), slots[1], "pending", None, Decimal("0.00"), "cash", "pending", None, None),
        # Cancelled appointment example
        ("LUM-2026-1014", customers[2], beauticians[2], services["Cleanup"], today - timedelta(days=3), slots[7], "cancelled", None, Decimal("0.00"), "cash", "refunded", None, None),
    ]

    for idx, (code, cust, beau, svc, appt_date, slot, st, offer, disc, pay_method, pay_status, rating, comment) in enumerate(sample_bookings, start=1):
        start_min = slot.start_time.hour * 60 + slot.start_time.minute
        end_min = min(start_min + svc.duration_minutes, 23 * 60 + 59)
        end_t = time(end_min // 60, end_min % 60)
        base_p = Decimal(svc.price)
        total_p = max(Decimal("0.00"), base_p - disc)

        appt = Appointment(
            booking_code=code,
            customer_id=cust.id,
            beautician_id=beau.id,
            service_id=svc.id,
            time_slot_id=slot.id,
            offer_id=offer.id if offer else None,
            appointment_date=appt_date,
            start_time=slot.start_time,
            end_time=end_t,
            status=st,
            base_price=base_p,
            discount_amount=disc,
            total_price=total_p,
            notes="Looking forward to a relaxing session!" if st != "cancelled" else "Schedule conflict.",
            cancellation_reason="Travel plan changed" if st == "cancelled" else None,
        )
        db.add(appt)
        db.flush()

        db.add(
            Payment(
                appointment_id=appt.id,
                customer_id=cust.id,
                transaction_ref=f"TXN-SEED-{idx:04d}",
                payment_method=pay_method,
                payment_status=pay_status,
                subtotal_amount=base_p,
                discount_amount=disc,
                total_amount=total_p,
                gateway_provider="razorpay_sandbox" if pay_method != "cash" else "in_salon",
                gateway_order_id=f"order_seed_{idx:04d}" if pay_method != "cash" else None,
                paid_at=datetime.now() - timedelta(days=max(0, (today - appt_date).days)) if pay_status == "paid" else None,
                notes="Seeded transaction record",
            )
        )

        if rating is not None and st == "completed":
            db.add(
                Review(
                    appointment_id=appt.id,
                    customer_id=cust.id,
                    service_id=svc.id,
                    beautician_id=beau.id,
                    rating=rating,
                    comment=comment,
                    is_published=True,
                )
            )

    db.flush()
    for b in beauticians:
        refresh_beautician_rating(db, b.id)

    # 9. Notifications
    db.add_all(
        [
            Notification(
                user_id=customers[0].user_id,
                title="Appointment Confirmed",
                message="Your Facial Treatments session with Priya Sharma (LUM-2026-1009) is confirmed for today at 11:00 AM.",
                type="booking",
                is_read=False,
                link_url="/customer/appointments",
            ),
            Notification(
                user_id=customers[0].user_id,
                title="Exclusive Glow Offer",
                message="Use code LUMIERE500 for ₹500 off your next appointment above ₹2,500.",
                type="offer",
                is_read=False,
                link_url="/offers",
            ),
            Notification(
                user_id=admin.id,
                title="New Booking Request",
                message="Sneha Kulkarni requested Hair Spa (LUM-2026-1010) awaiting confirmation.",
                type="booking",
                is_read=False,
                link_url="/admin/appointments",
            ),
            Notification(
                user_id=beauticians[2].user_id,
                title="Today's Schedule Updated",
                message="You have a confirmed Facial Treatments session at 11:00 AM today.",
                type="reminder",
                is_read=False,
                link_url="/beautician/dashboard",
            ),
        ]
    )

    db.commit()


def init_db() -> None:
    """Create all tables (if missing) and seed initial sample records."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()


if __name__ == "__main__":
    init_db()
    print("Database initialized and seeded successfully.")
