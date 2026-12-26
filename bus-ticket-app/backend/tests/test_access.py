"""Yetki: yolcu admin işlemlerini yapamaz, başkasının bilet bilgilerine erişemez."""
from .conftest import auth, booking_payload


async def test_admin_bookings_requires_token(client):
    r = await client.get("/admin/bookings")
    assert r.status_code == 401


async def test_passenger_cannot_list_all_bookings(client, passenger):
    r = await client.get("/admin/bookings", headers=auth(passenger["token"]))
    assert r.status_code == 403


async def test_passenger_cannot_reset_trip(client, passenger, trip):
    r = await client.post(f"/admin/trips/{trip}/reset", headers=auth(passenger["token"]))
    assert r.status_code == 403


async def test_passenger_cannot_create_trip(client, passenger):
    r = await client.post("/trips", headers=auth(passenger["token"]),
                          json={"origin": "A", "destination": "B", "date": "2030-01-01T10:00:00"})
    assert r.status_code == 403


async def test_admin_can_list_bookings(client, admin):
    r = await client.get("/admin/bookings", headers=auth(admin["token"]))
    assert r.status_code == 200


async def test_other_passenger_cannot_read_ticket_details(client, passenger, other_passenger, trip):
    """B yolcusu, A'nın biletindeki kişisel bilgileri (ad, kimlik, telefon) hiçbir yoldan okuyamamalı."""
    r = await client.post("/book", headers=auth(passenger["token"]), json=booking_payload(trip, "7C", seed=7))
    assert r.status_code == 200, r.text

    # admin listesi kapalı
    r = await client.get("/admin/bookings", headers=auth(other_passenger["token"]))
    assert r.status_code == 403

    # koltuk haritası (giriş gerekmeden herkese açık) kişisel bilgi döndürmemeli
    r = await client.get(f"/seats/{trip}")
    assert r.status_code == 200
    seat = next(s for s in r.json() if s["seat_number"] == "7C")
    assert seat["is_reserved"] is True
    leaked = {k: seat.get(k) for k in ("first_name", "last_name", "phone", "identity_number", "user_id") if seat.get(k) is not None}
    assert not leaked, f"Koltuk haritası başkasının bilet bilgisini döndürüyor: {sorted(leaked)}"
