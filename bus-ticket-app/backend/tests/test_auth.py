"""Kayıt, giriş, yanlış şifre, süresi dolmuş token, giriş deneme sınırı."""
from datetime import timedelta

from app.services.auth_service import create_access_token

from .conftest import auth, unique_email, random_password


async def test_register_creates_passenger(client):
    email = unique_email()
    r = await client.post("/register", json={"email": email, "password": random_password()})
    assert r.status_code == 200
    body = r.json()
    assert body["email"] == email
    assert body["is_admin"] is False
    assert "password" not in body and "password_hash" not in body


async def test_register_duplicate_email_rejected(client, passenger):
    r = await client.post("/register", json={"email": passenger["email"], "password": random_password()})
    assert r.status_code == 400


async def test_register_invalid_email_rejected(client):
    r = await client.post("/register", json={"email": "not-an-email", "password": random_password()})
    assert r.status_code == 422


async def test_login_returns_token(client, passenger):
    r = await client.post("/login", json={"email": passenger["email"], "password": passenger["password"]})
    assert r.status_code == 200
    body = r.json()
    assert body["token_type"] == "bearer" and body["access_token"]
    assert body["is_admin"] is False


async def test_login_wrong_password(client, passenger):
    r = await client.post("/login", json={"email": passenger["email"], "password": random_password()})
    assert r.status_code == 401
    # hangi alanın yanlış olduğunu söylememeli
    assert r.json()["detail"] == "Incorrect email or password"


async def test_login_unknown_email_same_message(client):
    r = await client.post("/login", json={"email": unique_email(), "password": random_password()})
    assert r.status_code == 401
    assert r.json()["detail"] == "Incorrect email or password"


async def test_expired_token_rejected(client, passenger):
    expired = create_access_token({"sub": passenger["email"]}, expires_delta=timedelta(minutes=-1))
    r = await client.post("/payment", headers=auth(expired),
                          json={"card_number": "4111111111111111", "card_name": "T", "expiry": "12/30", "cvv": "123", "amount": 1})
    assert r.status_code == 401


async def test_tampered_token_rejected(client, passenger):
    bad = passenger["token"][:-3] + ("aaa" if not passenger["token"].endswith("aaa") else "bbb")
    r = await client.post("/payment", headers=auth(bad),
                          json={"card_number": "4111111111111111", "card_name": "T", "expiry": "12/30", "cvv": "123", "amount": 1})
    assert r.status_code == 401


async def test_login_attempts_are_rate_limited(client, passenger):
    """Aynı hesaba art arda yanlış şifre denemeleri bir noktada 429 ile durdurulmalı."""
    codes = []
    for _ in range(20):
        r = await client.post("/login", json={"email": passenger["email"], "password": random_password()})
        codes.append(r.status_code)
    assert 429 in codes, f"20 yanlış denemede sınır yok, dönen kodlar: {sorted(set(codes))}"
