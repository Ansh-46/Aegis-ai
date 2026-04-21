"""
WebSocket Connection Manager — Aegis AI Backend
Manages all active WebSocket connections and broadcasts scan events.
"""
from fastapi import WebSocket
from typing import List
import json
import asyncio


class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast_scan(self, message: dict):
        """Broadcast to all clients; silently remove dead connections."""
        dead = []
        for connection in self.active_connections:
            try:
                await connection.send_text(json.dumps(message))
            except Exception:
                dead.append(connection)
        # Clean up dead connections
        for conn in dead:
            self.disconnect(conn)

    def broadcast_sync(self, message: dict):
        """Fire-and-forget broadcast from synchronous route handlers."""
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(self.broadcast_scan(message))
        except RuntimeError:
            # No running event loop (e.g. during testing)
            pass


manager = ConnectionManager()
