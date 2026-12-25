import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import asyncio
from contextlib import asynccontextmanager
from sqlalchemy.future import select

from .database import engine, Base, wait_for_db, AsyncSessionLocal
from .routes import auth, trips, seats, bookings, admin, ws, payments
from .websocket.manager import manager
from .simulation.task import simulation_worker
from datetime import datetime, timedelta
from .models.user import User
from .models.trip import Trip
from .services.auth_service import get_password_hash
from .messaging_utils import messaging_producer, MessagingConsumer

app = FastAPI(title="Bus Ticket Simulation System")

@app.on_event("startup")
async def startup_event():
    await wait_for_db()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    async with AsyncSessionLocal() as db:
        # İlk admin: yalnızca ADMIN_EMAIL ve ADMIN_PASSWORD verilmişse ve bu e-postayla
        # kullanıcı yoksa oluşturulur. Var olan hesabın şifresi değiştirilmez, şifre loga yazılmaz.
        admin_email = os.getenv("ADMIN_EMAIL", "").strip()
        admin_password = os.getenv("ADMIN_PASSWORD", "")
        if admin_email and admin_password:
            result = await db.execute(select(User).where(User.email == admin_email))
            if not result.scalars().first():
                db.add(User(email=admin_email, password_hash=get_password_hash(admin_password), is_admin=True))
                await db.commit()
                print(f"INFO:  Admin user created: {admin_email}")
        else:
            result = await db.execute(select(User).where(User.is_admin.is_(True)))
            if not result.scalars().first():
                # Varsayılan şifreyle hesap AÇILMAZ
                print("WARNING: Hiç admin hesabı yok ve .env'de ADMIN_EMAIL / ADMIN_PASSWORD boş. "
                      "Admin oluşturulmadı: yönetim paneline girilemez, simülasyon bilet eklemez. "
                      "İkisini .env'e yazıp backend'i yeniden başlatın ya da "
                      "'docker compose exec backend python set_admin_password.py' çalıştırın.")

        # Auto-Seed Trips if empty
        result = await db.execute(select(Trip))
        if not result.scalars().first():
            print("INFO:  Database empty. Auto-seeding trips...")
            today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
            target_trips = [
                ("Istanbul", "Ankara", 0, 8), ("Istanbul", "Ankara", 0, 18),
                ("Ankara", "Izmir", 0, 12), ("Izmir", "Istanbul", 0, 20),
                ("Istanbul", "Ankara", 1, 8), ("Istanbul", "Ankara", 1, 18),
                ("Ankara", "Izmir", 1, 12), ("Izmir", "Istanbul", 1, 20),
            ]
            for origin, dest, offset, hour in target_trips:
                trip_date = (today + timedelta(days=offset)).replace(hour=hour)
                db.add(Trip(origin=origin, destination=dest, date=trip_date))
            await db.commit()
            print(f"INFO:  Successfully seeded {len(target_trips)} trips.")

    # Graceful initialization of simulation and Messaging
    try:
        app.state.simulation_task = asyncio.create_task(simulation_worker())
        manager.start_listener()
        
        # Messaging initialization (Redis)
        await messaging_producer.start()
        consumer = MessagingConsumer(manager)
        await consumer.start()
        app.state.messaging_consumer = consumer
        print("INFO:  Messaging services (Redis) started successfully.")
    except Exception as e:
        print(f"WARNING:  Failed to start Messaging or Simulation services: {e}")
        print("INFO:  Application will continue running without Messaging/Simulation.")

# İzinli adresler CORS_ORIGINS'ten (virgülle ayrılır). Token Authorization başlığıyla gider,
# cookie kullanılmaz; bu yüzden allow_credentials kapalı.
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth.router)
app.include_router(trips.router)
app.include_router(seats.router)
app.include_router(bookings.router)
app.include_router(admin.router)
app.include_router(ws.router)
app.include_router(payments.router)

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Backend is running"}
