import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status
from ..database import AsyncSessionLocal
from ..services.deps import user_from_token
from ..websocket.manager import manager

router = APIRouter(prefix="/ws", tags=["websocket"])

AUTH_TIMEOUT_SECONDS = 5


@router.websocket("/trips/{trip_id}")
async def websocket_endpoint(websocket: WebSocket, trip_id: int):
    # Herkese açık: yalnızca koltuk durumu ve cinsiyet yayınlanır, kişisel bilgi yok
    await manager.connect(websocket, trip_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, trip_id)


@router.websocket("/admin")
async def admin_websocket_endpoint(websocket: WebSocket):
    # Token adres satırına (URL) yazılmaz, çünkü URL'ler loglara düşer.
    # Bağlantı açılınca ilk mesaj {"type": "auth", "token": "..."} olmalı; admin değilse kapatılır.
    await websocket.accept()
    try:
        first = await asyncio.wait_for(websocket.receive_text(), timeout=AUTH_TIMEOUT_SECONDS)
        token = json.loads(first).get("token", "")
    except (asyncio.TimeoutError, ValueError, AttributeError, WebSocketDisconnect):
        token = ""
    user = None
    if isinstance(token, str) and token:
        async with AsyncSessionLocal() as db:
            user = await user_from_token(token, db)
    if user is None or not user.is_admin:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    manager.active_connections.setdefault("admin", []).append(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, 0)
