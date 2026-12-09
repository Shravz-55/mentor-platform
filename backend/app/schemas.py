"""Pydantic schemas = the shape of request bodies and responses."""
import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class RegisterIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)
    role: Literal["mentor", "student"]  # only these two roles are allowed


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    name: str
    role: str
    model_config = {"from_attributes": True}  # allows building from ORM objects


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class JoinIn(BaseModel):
    session_id: uuid.UUID


class EndIn(BaseModel):
    session_id: uuid.UUID


class SessionOut(BaseModel):
    id: uuid.UUID
    mentor_id: uuid.UUID
    student_id: uuid.UUID | None
    status: str
    start_time: datetime
    mentor_name: str | None = None
    student_name: str | None = None


class MessageOut(BaseModel):
    id: uuid.UUID
    session_id: uuid.UUID
    sender_id: uuid.UUID
    message: str
    timestamp: datetime
    model_config = {"from_attributes": True}
