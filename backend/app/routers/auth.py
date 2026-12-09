"""Auth routes: register, login, and 'who am I'."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Profile
from app.schemas import RegisterIn, LoginIn, TokenOut, UserOut
from app.security import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenOut, status_code=201)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    """Create an account (with a role) and log the user in straight away."""
    email = body.email.lower()
    if db.scalar(select(Profile).where(Profile.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    user = Profile(
        email=email, name=body.name, role=body.role,
        password_hash=hash_password(body.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenOut(access_token=create_access_token(str(user.id)), user=user)


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn, db: Session = Depends(get_db)):
    """Check email + password and return a token."""
    user = db.scalar(select(Profile).where(Profile.email == body.email.lower()))
    if user is None or not verify_password(body.password, user.password_hash):
        # Same message for both cases so attackers can't tell which emails exist
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password")
    return TokenOut(access_token=create_access_token(str(user.id)), user=user)


@router.get("/me", response_model=UserOut)
def me(user: Profile = Depends(get_current_user)):
    """Return the currently logged-in user (used by the frontend on page load)."""
    return user
