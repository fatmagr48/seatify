"""Bilet alma: normal akış, dolu koltuk, aynı koltuğa aynı anda iki istek."""
import asyncio

from .conftest import auth, booking_payload, count_bookings, register_and_login


async def test_book_seat(client, passenger, trip):
    r = await client.post("/book", headers=auth(passenger["token"]), json=booking_payload(trip, "1C", seed=11))
    assert r.status_code == 200, r.text
    assert r.json()["seat_number"] == "1C"
    # user_id cevapta dönmez; bilet veritabanında doğru kullanıcıya yazılmış olmalı
    from sqlalchemy import select
    from app.database import AsyncSessionLocal
    from app.models.booking import Booking
    async with AsyncSessionLocal() as db:
        b = (await db.execute(select(Booking).where(Booking.id == r.json()["id"]))).scalars().one()
    assert b.user_id == passenger["id"]


async def test_book_requires_login(client, trip):
    r = await client.post("/book", json=booking_payload(trip, "2C", seed=12))
    assert r.status_code == 401


async def test_book_taken_seat_rejected(client, passenger, other_passenger, trip):
    r = await client.post("/book", headers=auth(passenger["token"]), json=booking_payload(trip, "3C", seed=13))
    assert r.status_code == 200
    r = await client.post("/book", headers=auth(other_passenger["token"]), json=booking_payload(trip, "3C", seed=14))
    assert r.status_code == 400
    assert await count_bookings(trip, "3C") == 1


async def test_invalid_tc_rejected(client, passenger, trip):
    p = booking_payload(trip, "4C", seed=15)
    p["identity_number"] = "12345678901"
    r = await client.post("/book", headers=auth(passenger["token"]), json=p)
    assert r.status_code == 400


async def test_same_seat_two_concurrent_requests(client, trip):
    """Aynı koltuğa aynı anda iki istek: tam olarak biri kazanır, diğeri anlamlı bir hata (4xx) alır,
    veritabanında tek bilet olur. Sunucu hatası (500) kabul edilmez."""
    results = []
    for i, seat in enumerate(["8C", "9C", "10C", "11C", "12C"]):
        a = await register_and_login(client)
        b = await register_and_login(client)
        ra, rb = await asyncio.gather(
            client.post("/book", headers=auth(a["token"]), json=booking_payload(trip, seat, seed=100 + i)),
            client.post("/book", headers=auth(b["token"]), json=booking_payload(trip, seat, seed=200 + i)),
        )
        results.append((seat, sorted([ra.status_code, rb.status_code]), await count_bookings(trip, seat)))
    # veri bütünlüğü: her koltukta tek bilet
    assert all(n == 1 for _, _, n in results), results
    # tam olarak biri başarılı, diğeri 4xx (500 değil)
    assert all(codes[0] == 200 and 400 <= codes[1] < 500 for _, codes, _ in results), results
