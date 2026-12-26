"""Admin şifresini terminalden gizli girerek değiştirir (ya da admin yoksa oluşturur).

Çalıştırma (proje kök klasöründe, kendi terminalinizde):

    docker compose exec backend python set_admin_password.py

- Şifre getpass ile sorulur: ekranda görünmez, komut geçmişine ve loglara yazılmaz.
- Şifre bu dosyaya, .env'e ya da başka bir yere kaydedilmez; veritabanına yalnızca bcrypt hash'i yazılır.
- Diğer kullanıcılara ve verilere dokunmaz.
"""
import asyncio
import getpass
import os
import sys

from sqlalchemy.future import select

from app.database import AsyncSessionLocal
from app.models.user import User
from app.services.auth_service import get_password_hash

MIN_LENGTH = 10


async def main():
    async with AsyncSessionLocal() as db:
        admins = (await db.execute(select(User).where(User.is_admin.is_(True)).order_by(User.id))).scalars().all()

        if admins:
            print("Veritabanındaki admin hesapları:")
            for a in admins:
                print(f"  {a.email}")
        else:
            print("Veritabanında admin hesabı yok; girdiğiniz e-postayla yeni bir admin oluşturulacak.")

        default = os.getenv("ADMIN_EMAIL", "").strip() or (admins[0].email if len(admins) == 1 else "")
        prompt = f"Admin e-postası [{default}]: " if default else "Admin e-postası: "
        email = input(prompt).strip() or default
        if not email or "@" not in email:
            sys.exit("Geçerli bir e-posta girilmedi. Hiçbir şey değişmedi.")

        user = (await db.execute(select(User).where(User.email == email))).scalars().first()
        if user and not user.is_admin:
            sys.exit(f"{email} bir yolcu hesabı, admin değil. Hiçbir şey değişmedi.")

        password = getpass.getpass(f"Yeni şifre (en az {MIN_LENGTH} karakter, ekranda görünmez): ")
        if len(password) < MIN_LENGTH:
            sys.exit(f"Şifre {MIN_LENGTH} karakterden kısa. Hiçbir şey değişmedi.")
        if getpass.getpass("Yeni şifre (tekrar): ") != password:
            sys.exit("Şifreler aynı değil. Hiçbir şey değişmedi.")

        if user:
            user.password_hash = get_password_hash(password)
            action = "şifresi değiştirildi"
        else:
            db.add(User(email=email, password_hash=get_password_hash(password), is_admin=True))
            action = "admin olarak oluşturuldu"
        await db.commit()
        print(f"Tamam: {email} {action}. Yeni şifreyle /admin-login sayfasından giriş yapabilirsiniz.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, EOFError):
        sys.exit("\nİptal edildi. Hiçbir şey değişmedi.")
