"""Database tables (matches the 'DATABASE TABLES' section of the plan)."""
import uuid
from datetime import datetime

from sqlalchemy import String, Text, DateTime, ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def new_uuid() -> uuid.UUID:
    """Generate a random unique id for new rows."""
    return uuid.uuid4()


class Profile(Base):
    """users / profiles: one row per person (mentor or student)."""
    __tablename__ = "profiles"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(100))
    password_hash: Mapped[str] = mapped_column(String(255))  # never store plain passwords
    role: Mapped[str] = mapped_column(String(20))  # "mentor" or "student"


class MentorSession(Base):
    """sessions: a 1-on-1 meeting between a mentor and a student.
    (Named MentorSession so it doesn't clash with SQLAlchemy's Session.)"""
    __tablename__ = "sessions"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    mentor_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("profiles.id"))
    student_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("profiles.id"), nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="waiting")  # waiting / active / ended
    start_time: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Message(Base):
    """messages: chat messages saved during a session."""
    __tablename__ = "messages"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    session_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("sessions.id"), index=True)
    sender_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("profiles.id"))
    message: Mapped[str] = mapped_column(Text)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class CodeSnapshot(Base):
    """code_snapshots: the latest saved code of a session's shared editor.
    One row per session, updated as people type (so a rejoining user sees the code)."""
    __tablename__ = "code_snapshots"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_uuid)
    session_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("sessions.id"), unique=True, index=True)
    code: Mapped[str] = mapped_column(Text, default="")
