import os
from datetime import datetime, timedelta

import jwt  # PyJWT (python-jose bilinen açıklar yüzünden kaldırıldı)
from passlib.context import CryptContext

# İmza anahtarı koda yazılmaz: ortam değişkeninden gelir (yerelde kök klasördeki .env).
# Yoksa ya da çok kısaysa uygulama başlamaz; sahte bir varsayılanla sessizce çalışmaz.
SECRET_KEY = os.getenv("SECRET_KEY", "")
if len(SECRET_KEY) < 32:
    raise RuntimeError(
        "SECRET_KEY ortam değişkeni eksik ya da 32 karakterden kısa. "
        "Örnek üretim: python -c \"import secrets; print(secrets.token_urlsafe(48))\""
    )
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password, hashed_password):
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        return False


def get_password_hash(password):
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    """İmza ve süre kontrolü yapar; geçersizse jwt.PyJWTError fırlatır."""
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
