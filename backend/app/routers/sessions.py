"""Session routes: create / join / end / get / list / chat history."""
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_role
from app.models import Profile, MentorSession, Message
from app.schemas import SessionOut, JoinIn, EndIn, MessageOut

router = APIRouter(prefix="/sessions", tags=["sessions"])


def to_out(db: Session, s: MentorSession) -> SessionOut:
    """Convert a DB session row into the API response (adds people's names)."""
    mentor = db.get(Profile, s.mentor_id)
    student = db.get(Profile, s.student_id) if s.student_id else None
    return SessionOut(
        id=s.id, mentor_id=s.mentor_id, student_id=s.student_id,
        status=s.status, start_time=s.start_time,
        mentor_name=mentor.name if mentor else None,
        student_name=student.name if student else None,
    )


def get_session_for_member(db: Session, session_id: uuid.UUID, user: Profile) -> MentorSession:
    """Load a session and make sure this user is the mentor or the student of it."""
    s = db.get(MentorSession, session_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found")
    if user.id not in (s.mentor_id, s.student_id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You are not part of this session")
    return s


@router.post("/create", response_model=SessionOut, status_code=201)
def create_session(mentor: Profile = Depends(require_role("mentor")), db: Session = Depends(get_db)):
    """POST /sessions/create - a mentor opens a new (waiting) session."""
    s = MentorSession(mentor_id=mentor.id, status="waiting")
    db.add(s)
    db.commit()
    db.refresh(s)
    return to_out(db, s)


@router.post("/join", response_model=SessionOut)
def join_session(body: JoinIn, student: Profile = Depends(require_role("student")),
                 db: Session = Depends(get_db)):
    """POST /sessions/join - a student joins a waiting session by its id."""
    s = db.get(MentorSession, body.session_id)
    if s is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Session not found")
    if s.status == "ended":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Session already ended")
    if s.student_id and s.student_id != student.id:
        raise HTTPException(status.HTTP_409_CONFLICT, "Session already has a student (1-on-1 only)")
    s.student_id = student.id
    s.status = "active"
    db.commit()
    db.refresh(s)
    return to_out(db, s)


@router.post("/end", response_model=SessionOut)
def end_session(body: EndIn, user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    """POST /sessions/end - either participant can end the session."""
    s = get_session_for_member(db, body.session_id, user)
    s.status = "ended"
    db.commit()
    db.refresh(s)
    return to_out(db, s)


@router.get("/mine", response_model=list[SessionOut])
def my_sessions(user: Profile = Depends(get_current_user), db: Session = Depends(get_db)):
    """List every session the user takes part in (newest first)."""
    rows = db.scalars(
        select(MentorSession)
        .where(or_(MentorSession.mentor_id == user.id, MentorSession.student_id == user.id))
        .order_by(MentorSession.start_time.desc())
    ).all()
    return [to_out(db, s) for s in rows]


# NOTE: "/mine" must be declared BEFORE "/{session_id}" or FastAPI would treat "mine" as an id.
@router.get("/{session_id}", response_model=SessionOut)
def get_session(session_id: uuid.UUID, user: Profile = Depends(get_current_user),
                db: Session = Depends(get_db)):
    """GET /sessions/{id} - details of one session."""
    return to_out(db, get_session_for_member(db, session_id, user))


@router.get("/{session_id}/messages", response_model=list[MessageOut])
def session_messages(session_id: uuid.UUID, user: Profile = Depends(get_current_user),
                     db: Session = Depends(get_db)):
    """Saved chat history of a session (oldest first)."""
    get_session_for_member(db, session_id, user)
    return db.scalars(
        select(Message).where(Message.session_id == session_id).order_by(Message.timestamp)
    ).all()
