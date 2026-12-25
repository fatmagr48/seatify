"""Giriş deneme sınırı (kaba kuvvet şifre denemelerine karşı).

Yalnızca BAŞARISIZ denemeler sayılır. Bir e-posta için pencere içinde MAX_PER_EMAIL,
bir IP adresi için MAX_PER_IP başarısız denemeden sonra istek 429 ile reddedilir.
Başarılı giriş o e-postanın sayacını sıfırlar.

Sayaç bu sürecin hafızasındadır: tek backend süreci (bu projedeki kurulum) için yeterli.
Birden fazla süreç/sunucu çalıştırılırsa sayaç Redis'e taşınmalıdır.
"""
import time
from collections import defaultdict, deque

WINDOW_SECONDS = 15 * 60
MAX_PER_EMAIL = 5
MAX_PER_IP = 20

_failures: dict[str, deque] = defaultdict(deque)


def _recent(key: str, now: float) -> deque:
    q = _failures[key]
    while q and now - q[0] > WINDOW_SECONDS:
        q.popleft()
    if not q:
        _failures.pop(key, None)
        return deque()
    return q


def retry_after(email: str, ip: str) -> int:
    """Engelliyse kaç saniye beklenmesi gerektiğini, değilse 0 döndürür."""
    now = time.monotonic()
    waits = []
    for key, limit in ((f"email:{email.lower()}", MAX_PER_EMAIL), (f"ip:{ip}", MAX_PER_IP)):
        q = _recent(key, now)
        if len(q) >= limit:
            waits.append(int(WINDOW_SECONDS - (now - q[-limit])) + 1)
    return max(waits, default=0)


def record_failure(email: str, ip: str) -> None:
    now = time.monotonic()
    _failures[f"email:{email.lower()}"].append(now)
    _failures[f"ip:{ip}"].append(now)


def record_success(email: str) -> None:
    _failures.pop(f"email:{email.lower()}", None)
