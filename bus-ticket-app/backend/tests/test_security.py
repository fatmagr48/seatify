"""Gizli bilgi sızıntısı ve yetki açıkları için testler."""
import importlib
import logging
import os

import httpx
import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine, AsyncSession
from sqlalchemy.pool import NullPool
from starlette.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.main import app
from .conftest import auth, booking_payload, random_password, unique_email

FORBIDDEN_KEYS = {"password", "password_hash", "hashed_password"}


def keys_deep(obj):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield k
            yield from keys_deep(v)
    elif isinstance(obj, list):
        for v in obj:
            yield from keys_deep(v)


# --- Kayıtta yetki yükseltme -------------------------------------------------

@pytest.mark.parametrize("extra", [{"is_admin": True}, {"role": "admin"}, {"is_admin": "true", "role": "admin"}])
async def test_register_cannot_create_admin(client, extra):
    email, password = unique_email(), random_password()
    r = await client.post("/register", json={"email": email, "password": password, **extra})
    assert r.status_code == 200
    assert r.json()["is_admin"] is False
    r = await client.post("/login", json={"email": email, "password": password})
    assert r.json()["is_admin"] is False
    token = r.json()["access_token"]
    r = await client.get("/admin/bookings", headers=auth(token))
    assert r.status_code == 403


# --- Cevaplarda şifre hash'i ve gereksiz kişisel bilgi -------------------------

async def test_register_and_login_never_return_password(client):
    email, password = unique_email(), random_password()
    r = await client.post("/register", json={"email": email, "password": password})
    assert not FORBIDDEN_KEYS & set(keys_deep(r.json()))
    assert password not in r.text and "$2b$" not in r.text
    r = await client.post("/login", json={"email": email, "password": password})
    assert not FORBIDDEN_KEYS & set(keys_deep(r.json()))
    assert password not in r.text and "$2b$" not in r.text


async def test_booking_response_has_no_identity_or_phone(client, passenger, trip):
    p = booking_payload(trip, "13C", seed=13)
    r = await client.post("/book", headers=auth(passenger["token"]), json=p)
    assert r.status_code == 200, r.text
    body = r.json()
    for key in ("identity_number", "phone", "user_id", "age"):
        assert key not in body
    assert p["identity_number"] not in r.text and p["phone"] not in r.text


async def test_admin_list_masks_phone_and_identity(client, passenger, admin, trip):
    p = booking_payload(trip, "14C", seed=14)
    r = await client.post("/book", headers=auth(passenger["token"]), json=p)
    assert r.status_code == 200, r.text
    r = await client.get("/admin/bookings", headers=auth(admin["token"]))
    assert r.status_code == 200
    row = next(b for b in r.json() if b["seat_number"] == "14C" and b["first_name"].startswith("Test"))
    assert p["identity_number"] not in r.text and p["phone"] not in r.text
    assert row["phone"].startswith(p["phone"][:3]) and row["phone"].endswith(p["phone"][-4:]) and "*" in row["phone"]
    assert row["identity"].startswith(p["identity_number"][:3]) and "*" in row["identity"]
    assert not FORBIDDEN_KEYS & set(keys_deep(r.json()))


# --- Hata mesajları -----------------------------------------------------------

async def test_validation_error_does_not_echo_input(client):
    secret = random_password()
    # e-posta hatalı: varsayılan FastAPI cevabı girilen değeri geri yazar
    r = await client.post("/login", json={"email": "not-an-email", "password": secret})
    assert r.status_code == 422
    # e-posta eksik: varsayılan cevap bütün gövdeyi (şifre dahil) geri yazar
    r2 = await client.post("/login", json={"password": secret})
    assert r2.status_code == 422
    for resp in (r, r2):
        assert secret not in resp.text
        assert all("input" not in e and e.get("msg") for e in resp.json()["detail"])


async def test_payment_validation_does_not_echo_card(client, passenger):
    card = "4111111111111111"
    r = await client.post("/payment", headers=auth(passenger["token"]),
                          json={"card_number": card, "card_name": "X", "expiry": "12/30", "cvv": "123"})
    assert r.status_code == 422  # amount eksik
    assert card not in r.text


async def test_unexpected_error_is_generic_and_not_logged(client, caplog):
    secret = "postgresql://user:" + random_password() + "@db/x"

    async def boom():
        raise RuntimeError(f"connection failed {secret}")

    app.add_api_route("/__test_boom", boom, methods=["GET"])
    try:
        with caplog.at_level(logging.ERROR):
            r = await client.get("/__test_boom")
    finally:
        app.router.routes = [rt for rt in app.router.routes if getattr(rt, "path", "") != "/__test_boom"]
    assert r.status_code == 500
    assert secret not in r.text and "RuntimeError" not in r.text
    assert "RuntimeError" in caplog.text
    assert secret not in caplog.text


# --- CORS ve /docs ayarı --------------------------------------------------------

async def test_cors_allows_only_frontend(client):
    pre = {"Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "Authorization"}
    r = await client.options("/trips", headers={"Origin": "https://evil.example", **pre})
    assert "access-control-allow-origin" not in r.headers
    r = await client.options("/trips", headers={"Origin": "http://localhost:5173", **pre})
    assert r.headers.get("access-control-allow-origin") == "http://localhost:5173"


def _reload_main(monkeypatch, **env):
    import app.main as main
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    try:
        return importlib.reload(main).app
    finally:
        for k in env:
            monkeypatch.delenv(k, raising=False)


async def test_docs_can_be_disabled(monkeypatch):
    try:
        closed = _reload_main(monkeypatch, DOCS_ENABLED="false")
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=closed), base_url="http://test") as c:
            for path in ("/docs", "/redoc", "/openapi.json"):
                assert (await c.get(path)).status_code == 404
        opened = _reload_main(monkeypatch, DOCS_ENABLED="true")
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=opened), base_url="http://test") as c:
            assert (await c.get("/openapi.json")).status_code == 200
    finally:
        import app.main as main
        importlib.reload(main)


def test_cors_wildcard_refused(monkeypatch):
    with pytest.raises(RuntimeError):
        _reload_main(monkeypatch, CORS_ORIGINS="*")
    import app.main as main
    importlib.reload(main)


# --- WebSocket: admin akışı yalnızca admin'e ----------------------------------

@pytest.fixture
def ws_client(monkeypatch):
    # TestClient uygulamayı ayrı bir olay döngüsünde çalıştırır: havuzsuz bağlantı kullanılır
    from app.routes import ws
    eng = create_async_engine(os.environ["DATABASE_URL"], poolclass=NullPool)
    monkeypatch.setattr(ws, "AsyncSessionLocal", async_sessionmaker(bind=eng, class_=AsyncSession))
    # "with" kullanılmaz: startup olayı (admin oluşturma, simülasyon) testte çalışmamalı
    yield TestClient(app)


def _admin_ws_accepts(client, token):
    with client.websocket_connect("/ws/admin") as s:
        s.send_json({"type": "auth", "token": token})
        try:
            s.receive_text()  # kapatılırsa WebSocketDisconnect
        except WebSocketDisconnect as e:
            return e.code
    return "open"


def test_admin_ws_rejects_anonymous_and_bad_token(ws_client):
    assert _admin_ws_accepts(ws_client, "") == 1008
    assert _admin_ws_accepts(ws_client, "not-a-token") == 1008


def test_admin_ws_rejects_passenger(ws_client, passenger):
    assert _admin_ws_accepts(ws_client, passenger["token"]) == 1008


def test_admin_ws_accepts_admin(ws_client, admin):
    from app.websocket.manager import manager
    before = len(manager.active_connections.get("admin", []))
    with ws_client.websocket_connect("/ws/admin") as s:
        s.send_json({"type": "auth", "token": admin["token"]})
        s.send_text("ping")  # bağlantı açık kalmalı
        import time
        for _ in range(50):
            if len(manager.active_connections.get("admin", [])) > before:
                break
            time.sleep(0.05)
        assert len(manager.active_connections.get("admin", [])) == before + 1
