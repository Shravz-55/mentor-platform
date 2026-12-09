"""Room-based WebSocket connection manager.
A 'room' = one session. Everything sent in a room is relayed to the other people in it."""
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        # { session_id: { websocket: user_id } }
        self.rooms: dict[str, dict[WebSocket, str]] = {}

    async def connect(self, session_id: str, ws: WebSocket, user_id: str) -> None:
        """Accept the socket and put it in the session's room."""
        await ws.accept()
        self.rooms.setdefault(session_id, {})[ws] = user_id

    def disconnect(self, session_id: str, ws: WebSocket) -> None:
        """Remove the socket; delete the room when it is empty."""
        room = self.rooms.get(session_id, {})
        room.pop(ws, None)
        if not room:
            self.rooms.pop(session_id, None)

    def count(self, session_id: str) -> int:
        """How many connections are in the room."""
        return len(self.rooms.get(session_id, {}))

    async def broadcast(self, session_id: str, data: dict, exclude: WebSocket | None = None) -> None:
        """Send JSON to everyone in the room (optionally except the sender)."""
        for ws in list(self.rooms.get(session_id, {})):
            if ws is exclude:
                continue
            try:
                await ws.send_json(data)
            except Exception:
                # Dead socket - drop it quietly
                self.disconnect(session_id, ws)


# One shared manager for the whole app
manager = ConnectionManager()
