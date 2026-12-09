"""App entry point. Run with:  uvicorn app.main:app --reload"""
from fastapi import FastAPI, APIRouter, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import FRONTEND_ORIGINS
from app.database import Base, engine, get_db
from app import models  # noqa: F401  (import so the tables are registered)
from app.routers import auth, sessions, ws

app = FastAPI(title="1-on-1 Mentor-Student Platform")

# CORS: lets the Next.js frontend call this API from the browser
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables on startup if they don't exist yet.
# (For a bigger project, replace with Alembic migrations.)
Base.metadata.create_all(bind=engine)

# All REST routes live under /api
api = APIRouter(prefix="/api")


@api.get("/health")
def health(db: Session = Depends(get_db)):
    """Checks the server is up AND the database is reachable."""
    db.execute(text("SELECT 1"))
    return {"status": "ok", "db": "connected"}


api.include_router(auth.router)
api.include_router(sessions.router)

app.include_router(api)
app.include_router(ws.router)  # WebSocket lives at /ws/session/{id}
