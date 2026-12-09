"""Reusable FastAPI dependencies (the 'middleware' that verifies tokens)."""
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Profile
from app.security import decode_token

# Reads the "Authorization: Bearer <token>" header
bearer = HTTPBearer(auto_error=False)


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> Profile:
    """Verify token -> return the logged-in user. Add to any route to protect it."""
    if creds is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not logged in")
    user_id = decode_token(creds.credentials)
    if user_id is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    user = db.get(Profile, uuid.UUID(user_id))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User not found")
    return user


def require_role(role: str):
    """Build a dependency that only lets users with a given role through."""
    def checker(user: Profile = Depends(get_current_user)) -> Profile:
        if user.role != role:
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"Only a {role} can do this")
        return user
    return checker
