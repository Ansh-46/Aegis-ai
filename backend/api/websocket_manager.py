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
        for connection in self.active_connections:
            try:
                await connection.send_text(json.dumps(message))
            except Exception:
                # If a client disconnects unexpectedly
                pass
                
    def broadcast_sync(self, message: dict):
        """Helper to fire-and-forget an async broadcast from synchronous route handlers."""
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(self.broadcast_scan(message))
        except RuntimeError:
            # Event loop not found, ignore
            pass

manager = ConnectionManager()
