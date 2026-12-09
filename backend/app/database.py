"""Database engine, session factory and base class for models."""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.config import DATABASE_URL

# SQLite needs this flag because FastAPI uses several threads; PostgreSQL doesn't.
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

# Engine = the connection pool. pool_pre_ping checks a connection is alive before use.
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)

# Each request gets its own short-lived DB session from this factory.
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """All ORM models inherit from this so SQLAlchemy can track them."""


def get_db():
    """FastAPI dependency: opens a DB session and always closes it afterwards."""
    db = SessionLocal()
    try:
        yield db  # the route function uses this session
    finally:
        db.close()  # runs even if the route raised an error
