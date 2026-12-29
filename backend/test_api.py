"""Comprehensive automated API test suite for Lumière Atelier backend."""

import datetime
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
TEST_DB = "/tmp/lumiere_api_test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB}"
if os.path.exists(TEST_DB):
    os.remove(TEST_DB)

from fastapi.testclient import TestClient  # noqa: E402
from app.database.seed import init_db  # noqa: E402
from main import app  # noqa: E402

init_db()
client = TestClient(app)


def check(cond: bool, msg: str) -> None:
    assert cond, f"FAILED: {msg}"
    print(f"  ✓ {msg}")


def run_tests() -> None:
    print("=== RUNNING FULL API TEST SUITE ===")

    # 1. Public & Health
    check(client.get("/api/health").status_code == 200, "Health endpoint OK")
    check(client.get("/api/salon-info").status_code == 200, "Salon info endpoint OK")
    hs = client.get("/api/home-summary")
    check(hs.status_code == 200 and len(hs.json()["featured_services"]) > 0, "Home summary returns featured services")

    # 2. Services & Categories
    cats = client.get("/api/categories").json()
    check(len(cats) >= 5, f"Loaded {len(cats)} service categories")
    svcs = client.get("/api/services").json()
    check(len(svcs) >= 13, f"Loaded {len(svcs)} beauty services")
    filtered = client.get("/api/services?search=bridal").json()
    check(any("Bridal" in s["name"] for s in filtered), "Service search works")

    # 3. Registration & Duplicate Check
    reg_payload = {
        "full_name": "Neha Test",
        "email": "neha.test@example.com",
        "phone": "+91 90000 11111",
        "password": "Password@123",
        "gender": "female",
    }
    r = client.post("/api/auth/register", json=reg_payload)
    check(r.status_code == 201, "Customer registration succeeded (201)")
    cust_token = r.json()["access_token"]
    cust_headers = {"Authorization": f"Bearer {cust_token}"}
    check(client.post("/api/auth/register", json=reg_payload).status_code == 409, "Duplicate email blocked (409)")

    # 4. Login tests
    check(client.post("/api/auth/login", json={"email": "admin@lumiere.com", "password": "wrong"}).status_code == 401, "Invalid login rejected (401)")
    admin_login = client.post("/api/auth/login", json={"email": "admin@lumiere.com", "password": "Admin@123"})
    check(admin_login.status_code == 200, "Admin login succeeded")
    admin_token = admin_login.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    beau_login = client.post("/api/auth/login", json={"email": "ananya@lumiere.com", "password": "Beauty@123"})
    check(beau_login.status_code == 200, "Beautician login succeeded")
    beau_token = beau_login.json()["access_token"]
    beau_headers = {"Authorization": f"Bearer {beau_token}"}

    # 5. RBAC enforcement
    check(client.get("/api/admin/dashboard", headers=cust_headers).status_code == 403, "Customer blocked from admin dashboard (403)")
    check(client.get("/api/admin/dashboard", headers=beau_headers).status_code == 403, "Beautician blocked from admin dashboard (403)")
    check(client.get("/api/admin/dashboard").status_code == 401, "Unauthenticated blocked from admin dashboard (401)")

    # 6. Offer Validation
    ov = client.post("/api/offers/validate", json={"code": "GLOW20", "amount": 2500}).json()
    check(ov["valid"] is True and float(ov["discount_amount"]) == 500.0, "Promo GLOW20 calculated correctly (-₹500)")

    # 7. Real-time Slot Availability & Booking
    target_date = (datetime.date.today() + datetime.timedelta(days=10)).isoformat()
    svc_id = svcs[1]["id"]
    beau_id = client.get("/api/beauticians").json()[0]["id"]
    slots = client.get(
        f"/api/appointments/available-slots?service_id={svc_id}&beautician_id={beau_id}&appointment_date={target_date}"
    ).json()
    avail_slots = [s for s in slots if s["available"]]
    check(len(avail_slots) >= 5, f"Found {len(avail_slots)} available slots for {target_date}")

    chosen = avail_slots[1]
    book_res = client.post(
        "/api/appointments",
        headers=cust_headers,
        json={
            "service_id": svc_id,
            "beautician_id": beau_id,
            "appointment_date": target_date,
            "time_slot_id": chosen["time_slot_id"],
            "offer_code": "GLOW20",
            "payment_method": "cash",
            "notes": "Test note",
        },
    )
    check(book_res.status_code == 201, f"Appointment created: {book_res.json().get('booking_code')}")
    appt = book_res.json()
    appt_id = appt["id"]
    check(float(appt["discount_amount"]) > 0, f"Discount applied: ₹{appt['discount_amount']}")

    # 8. Double-booking Prevention
    dup_res = client.post(
        "/api/appointments",
        headers=cust_headers,
        json={
            "service_id": svc_id,
            "beautician_id": beau_id,
            "appointment_date": target_date,
            "time_slot_id": chosen["time_slot_id"],
            "payment_method": "cash",
        },
    )
    check(dup_res.status_code == 409, "Exact double-booking prevented (409)")

    # 9. Admin Confirm -> Beautician Complete -> Customer Review
    check(client.put(f"/api/appointments/{appt_id}/status", headers=admin_headers, json={"status": "confirmed"}).status_code == 200, "Admin confirmed booking")
    check(client.put(f"/api/appointments/{appt_id}/status", headers=beau_headers, json={"status": "completed", "beautician_notes": "Great session"}).status_code == 200, "Beautician completed booking")
    rev_res = client.post("/api/reviews", headers=cust_headers, json={"appointment_id": appt_id, "rating": 5, "comment": "Absolutely lovely!"})
    check(rev_res.status_code == 201, "Customer review submitted")

    # 10. Reschedule & Cancel frees slot
    chosen2 = avail_slots[5]
    chosen3 = avail_slots[6]
    b2 = client.post(
        "/api/appointments",
        headers=cust_headers,
        json={
            "service_id": svc_id,
            "beautician_id": beau_id,
            "appointment_date": target_date,
            "time_slot_id": chosen2["time_slot_id"],
            "payment_method": "online_upi",
        },
    )
    check(b2.status_code == 201 and b2.json()["status"] == "confirmed", "Online payment auto-confirms booking")
    b2_id = b2.json()["id"]
    check(
        client.put(
            f"/api/appointments/{b2_id}/reschedule",
            headers=cust_headers,
            json={"appointment_date": target_date, "time_slot_id": chosen3["time_slot_id"]},
        ).status_code == 200,
        "Appointment rescheduled cleanly",
    )
    check(
        client.put(f"/api/appointments/{b2_id}/cancel", headers=cust_headers, json={"reason": "Testing cancel"}).status_code == 200,
        "Customer cancelled booking",
    )
    slots_after = client.get(
        f"/api/appointments/available-slots?service_id={svc_id}&beautician_id={beau_id}&appointment_date={target_date}"
    ).json()
    reopened = next(s for s in slots_after if s["time_slot_id"] == chosen3["time_slot_id"])
    check(reopened["available"] is True, "Cancelled slot is immediately available again")

    # 11. Admin Dashboard, Reports, CSV Export, Service CRUD
    dash = client.get("/api/admin/dashboard", headers=admin_headers)
    check(dash.status_code == 200 and dash.json()["kpis"]["total_revenue"] > 0, "Admin dashboard KPIs & revenue returned")
    rep = client.get("/api/admin/reports", headers=admin_headers)
    check(rep.status_code == 200, "Admin reports endpoint OK")
    csv_res = client.get("/api/admin/reports/export-csv", headers=admin_headers)
    check(csv_res.status_code == 200 and "Booking Code" in csv_res.text, "Admin CSV report export OK")

    ns = client.post(
        "/api/services",
        headers=admin_headers,
        json={
            "category_id": cats[0]["id"],
            "name": "Botanical Scalp Detox",
            "description": "Purifying herbal scalp treatment.",
            "price": 1800,
            "duration_minutes": 45,
        },
    )
    check(ns.status_code == 201, "Admin created new service")
    ns_id = ns.json()["id"]
    check(client.put(f"/api/services/{ns_id}", headers=admin_headers, json={"price": 1950}).status_code == 200, "Admin updated service")
    check(client.delete(f"/api/services/{ns_id}", headers=admin_headers).status_code == 200, "Admin deleted service")

    # 12. Beautician Dashboard & Availability
    bd = client.get("/api/beauticians/dashboard/me", headers=beau_headers)
    check(bd.status_code == 200 and "today_schedule" in bd.json(), "Beautician dashboard OK")

    # 13. Contact Form + Notification
    check(
        client.post(
            "/api/contact",
            json={
                "name": "Mira",
                "email": "mira@example.com",
                "subject": "Bridal",
                "message": "Inquiring about December bridal packages.",
            },
        ).status_code == 200,
        "Contact form submitted",
    )
    check(client.get("/api/notifications", headers=admin_headers).status_code == 200, "Admin notifications fetched")

    print("=== ALL 25 API TESTS PASSED SUCCESSFULLY! ===")


if __name__ == "__main__":
    run_tests()
