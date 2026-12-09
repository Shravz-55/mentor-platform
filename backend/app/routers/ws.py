"""WebSocket endpoint  /ws/session/{session_id}?token=<JWT>
Handles: shared code editor, chat, and WebRTC signaling (offer/answer/ice)."""
import uuid
from datetime import datetime

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy import select

from app.database import SessionLocal
from app.models import Profile, MentorSession, Message, CodeSnapshot
from app.security import decode_token
from app.ws_manager import manager

router = APIRouter()

# Message types that are simply forwarded to the other person (WebRTC signaling)
SIGNAL_TYPES = {"offer", "answer", "ice"}


def save_code(session_id: uuid.UUID, code: str) -> None:
    """Keep only the latest code for the session (upsert)."""
    with SessionLocal() as db:
        snap = db.scalar(select(CodeSnapshot).where(CodeSnapshot.session_id == session_id))
        if snap is None:
            db.add(CodeSnapshot(session_id=session_id, code=code))
        else:
            snap.code = code
        db.commit()


def save_message(session_id: uuid.UUID, sender_id: uuid.UUID, text: str) -> Message:
    """Persist a chat message and return it."""
    with SessionLocal() as db:
        msg = Message(session_id=session_id, sender_id=sender_id, message=text)
        db.add(msg)
        db.commit()
        db.refresh(msg)
        return msg


def load_initial_state(session_id: uuid.UUID) -> dict:
    """What a user needs when they connect: the current code + past chat messages."""
    with SessionLocal() as db:
        snap = db.scalar(select(CodeSnapshot).where(CodeSnapshot.session_id == session_id))
        msgs = db.scalars(
            select(Message).where(Message.session_id == session_id).order_by(Message.timestamp)
        ).all()
        return {
            "code": snap.code if snap else "",
            "messages": [
                {"id": str(m.id), "sender_id": str(m.sender_id),
                 "message": m.message, "timestamp": m.timestamp.isoformat()}
                for m in msgs
            ],
        }


@router.websocket("/ws/session/{session_id}")
async def session_socket(websocket: WebSocket, session_id: uuid.UUID, token: str = ""):
    # ---- 1. Authenticate: token comes in the query string (browsers can't set WS headers)
    user_id = decode_token(token)
    if user_id is None:
        await websocket.close(code=4401)  # 4401 = our "unauthorized"
        return

    # ---- 2. Authorize: user must belong to this session and it must not be over
    with SessionLocal() as db:
        user = db.get(Profile, uuid.UUID(user_id))
        s = db.get(MentorSession, session_id)
        allowed = (
            user is not None and s is not None and s.status != "ended"
            and user.id in (s.mentor_id, s.student_id)
        )
    if not allowed:
        await websocket.close(code=4403)  # 4403 = our "forbidden"
        return

    sid = str(session_id)
    await manager.connect(sid, websocket, user_id)

    # ---- 3. Send the current state to the new user, tell the other person someone arrived
    await websocket.send_json({"type": "init", **load_initial_state(session_id),
                               "peers": manager.count(sid) - 1})
    await manager.broadcast(sid, {"type": "peer-joined", "user_id": user_id}, exclude=websocket)

    try:
        # ---- 4. Main loop: wait for a message, handle it by type
        while True:
            data = await websocket.receive_json()
            kind = data.get("type")

            if kind == "code":
                # Shared editor: store latest code, relay to the other user (last-write-wins)
                code = str(data.get("code", ""))
                save_code(session_id, code)
                await manager.broadcast(sid, {"type": "code", "code": code,
                                              "language": data.get("language")}, exclude=websocket)

            elif kind == "chat":
                # Chat: save, then send to EVERYONE (including sender, so they get id + timestamp)
                text = str(data.get("message", "")).strip()
                if text:
                    msg = save_message(session_id, uuid.UUID(user_id), text)
                    await manager.broadcast(sid, {
                        "type": "chat", "id": str(msg.id), "sender_id": user_id,
                        "message": msg.message, "timestamp": msg.timestamp.isoformat(),
                    })

            elif kind in SIGNAL_TYPES:
                # WebRTC: just pass the SDP / ICE data to the other person
                await manager.broadcast(sid, {**data, "from": user_id}, exclude=websocket)

            elif kind == "end":
                # Someone ended the session: mark it and tell everybody
                with SessionLocal() as db:
                    row = db.get(MentorSession, session_id)
                    if row:
                        row.status = "ended"
                        db.commit()
                await manager.broadcast(sid, {"type": "session-ended"})

    except WebSocketDisconnect:
        pass  # normal: user closed the tab
    finally:
        manager.disconnect(sid, websocket)
        await manager.broadcast(sid, {"type": "peer-left", "user_id": user_id})
