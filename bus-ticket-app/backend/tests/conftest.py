"""
Test ortamı.

- AYRI test veritabanı: TEST_DATABASE_URL (varsayılan .../busticket_test). Adı "_test" ile
  bitmeyen bir veritabanında çalışmayı reddeder; asıl veritabanına dokunulmaz.
- Uygulama import edilmeden önce DATABASE_URL test veritabanına çevrilir.
- Redis yayınları (koltuk güncellemesi, admin günlüğü) sahte bir kayıtçıyla değiştirilir:
  testler çalışan uygulamanın WebSocket istemcilerine mesaj göndermez.
- Uygulamanın startup olayı (admin oluşturma, simülasyon, Redis dinleyici) ÇALIŞMAZ;
  gereken kullanıcılar burada oluşturulur.
"""
import os
import uuid

import pytest

TEST_DB = os.getenv("TEST_DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5433/busticket_test")
if not TEST_DB.rsplit("/", 1)[-1].endswith("_test"):
    raise RuntimeError(f"Testler yalnızca adı _test ile biten veritabanında çalışır: {TEST_DB}")
os.environ["DATABASE_URL"] = TEST_DB
os.environ.setdefault("REDIS_URL", "redis://127.0.0.1:1")  # bağlanılmaz: yayınlar aşağıda sahte
os.environ.setdefault("SECRET_KEY", __import__("secrets").token_urlsafe(48))  # testlere özel, her çalıştırmada yeni

import httpx  # noqa: E402
from sqlalchemy import select  # noqa: E402

from app.database import Base, engine, AsyncSessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models.trip import Trip  # noqa: E402
from app.models.user import User  # noqa: E402
from app.services.auth_service import get_password_hash  # noqa: E402
from app.websocket.manager import manager  # noqa: E402
from app.messaging_utils import messaging_producer  # noqa: E402

PUBLISHED = []


class FakeRedis:
    async def publish(self, channel, message):
        PUBLISHED.append((channel, message))


async def _fake_event(event):
    PUBLISHED.append(("bookings_channel", event))


@pytest.fixture(scope="session", autouse=True)
async def database():
    manager.redis = FakeRedis()
    messaging_producer.send_booking_event = _fake_event
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


@pytest.fixture
async def client():
    # raise_app_exceptions=False: yakalanmamış sunucu hatası gerçek istemcideki gibi 500 döner
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


def unique_email(prefix="user"):
    return f"{prefix}-{uuid.uuid4().hex[:10]}@example.com"


async def register_and_login(client, email=None, password="Passw0rd!"):
    email = email or unique_email()
    r = await client.post("/register", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    r = await client.post("/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"email": email, "password": password, "token": r.json()["access_token"], "id": r.json()["user_id"]}


def auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def passenger(client):
    return await register_and_login(client)


@pytest.fixture
async def other_passenger(client):
    return await register_and_login(client)


@pytest.fixture
async def admin(client):
    email = unique_email("admin")
    async with AsyncSessionLocal() as db:
        db.add(User(email=email, password_hash=get_password_hash("AdminPass1!"), is_admin=True))
        await db.commit()
    r = await client.post("/login", json={"email": email, "password": "AdminPass1!"})
    assert r.status_code == 200
    return {"email": email, "token": r.json()["access_token"]}


@pytest.fixture
async def trip():
    from datetime import datetime, timedelta
    async with AsyncSessionLocal() as db:
        t = Trip(origin="Istanbul", destination="Ankara", date=datetime.utcnow() + timedelta(days=3))
        db.add(t)
        await db.commit()
        await db.refresh(t)
        return t.id


def valid_tc(seed: int) -> str:
    """Algoritmaya uyan (gerçek kişiye ait olmayan) bir T.C. kimlik numarası üretir."""
    d = [int(x) for x in f"{(seed % 900000000) + 100000000:09d}"]
    d10 = ((sum(d[0:9:2]) * 7) - sum(d[1:8:2])) % 10
    d11 = (sum(d) + d10) % 10
    return "".join(map(str, d + [d10, d11]))


def booking_payload(trip_id, seat="5C", gender="female", seed=1):
    return {
        "trip_id": trip_id, "seat_number": seat, "first_name": "Test", "last_name": "Yolcu",
        "gender": gender, "age": 30, "phone": "05001234567", "identity_number": valid_tc(seed),
    }


async def count_bookings(trip_id, seat):
    from app.models.booking import Booking
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Booking).where(Booking.trip_id == trip_id, Booking.seat_number == seat))
        return len(res.scalars().all())
