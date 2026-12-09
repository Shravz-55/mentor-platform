"""Central place for all configuration, read from environment variables."""
import os
from dotenv import load_dotenv

# Read the .env file (if present) into environment variables
load_dotenv()

# Database connection string (SQLite by default, PostgreSQL in production)
DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./mentor.db")

# Secret key used to sign JWT tokens - keep it private!
SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-change-me")
ALGORITHM: str = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))

# Frontend URLs allowed to call this API (CORS)
FRONTEND_ORIGINS: list[str] = [
    o.strip() for o in os.getenv("FRONTEND_ORIGINS", "http://localhost:3000").split(",")
]
