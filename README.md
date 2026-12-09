# Pairdesk - 1-on-1 Mentor-Student Platform (Python stack)

Next.js frontend + FastAPI backend. Mentor and student share a **live code editor**, **chat** and **video call** in one room.

## Folder structure

```
mentor-platform/
├── backend/                     FastAPI (Python)
│   ├── requirements.txt
│   ├── .env.example             copy to .env
│   ├── app/
│   │   ├── main.py              app entry: CORS, creates tables, mounts routers
│   │   ├── config.py            reads .env settings
│   │   ├── database.py          SQLAlchemy engine + session
│   │   ├── models.py            tables: profiles, sessions, messages, code_snapshots
│   │   ├── schemas.py           request/response shapes (pydantic)
│   │   ├── security.py          password hashing + JWT tokens
│   │   ├── deps.py              "middleware": verify token, require role
│   │   ├── ws_manager.py        room-based WebSocket manager
│   │   └── routers/
│   │       ├── auth.py          register / login / me
│   │       ├── sessions.py      create / join / end / get / list / messages
│   │       └── ws.py            WebSocket: code + chat + WebRTC signaling
│   └── tests/live_test.py       end-to-end test against a running server
└── frontend/                    Next.js 14 + TypeScript + Tailwind
    ├── app/                     pages: login, register, dashboard, session/[id]
    ├── components/              CodeEditor (Monaco), ChatPanel, VideoPanel, Header
    ├── hooks/                   useSessionSocket (WebSocket), useWebRTC (video)
    └── lib/                     api.ts (fetch wrapper), auth.tsx (login state), config.ts
```

## Run it

**1. Backend** (Python 3.10+)
```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows   (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env           # Mac/Linux: cp .env.example .env
uvicorn app.main:app --reload
```
Check http://localhost:8000/api/health -> `{"status":"ok","db":"connected"}`.
API docs (try every route): http://localhost:8000/docs

**2. Frontend** (Node 18+), in a second terminal
```bash
cd frontend
npm install
copy .env.local.example .env.local   # Mac/Linux: cp
npm run dev
```
Open http://localhost:3000

**3. Try it**: register a **mentor** in one browser and a **student** in another browser (or a private window).
Mentor: *New session* -> copy the ID. Student: paste the ID -> *Join*. Both are now in the room.
Camera/mic work on `localhost`; on a deployed site they need https.

## How it was built (follows your 2-week plan)

| Plan step | Where in the code |
|---|---|
| Day 1-2 Setup, DB connected | `database.py`, `models.py`, `main.py` (`/api/health`) |
| Day 2-3 Auth + roles | `security.py`, `deps.py`, `routers/auth.py`, `lib/auth.tsx` |
| Day 3-5 Session APIs | `routers/sessions.py`, `app/dashboard/page.tsx` |
| Day 5-7 Shared editor (WebSockets) | `routers/ws.py` (`code`), `components/CodeEditor.tsx` |
| Day 8-9 Chat + persistence | `routers/ws.py` (`chat`), `components/ChatPanel.tsx` |
| Day 9-11 WebRTC signaling | `routers/ws.py` (offer/answer/ice), `hooks/useWebRTC.ts` |
| Day 11-14 Integration, deploy | `app/session/[id]/page.tsx` ties everything together |

### WebSocket messages (`/ws/session/{id}?token=JWT`)
| type | direction | meaning |
|---|---|---|
| `init` | server -> you | current code, chat history, number of peers |
| `code` | both | editor text (last-write-wins, throttled 300 ms in frontend) |
| `chat` | both | chat message (saved in DB, sent to both people) |
| `offer` / `answer` / `ice` | relayed | WebRTC signaling |
| `peer-joined` / `peer-left` | server -> you | other person arrived / left |
| `end` / `session-ended` | both | end the session |

## Using PostgreSQL / Supabase instead of SQLite
In `backend/.env` set `DATABASE_URL=postgresql://user:password@host:5432/dbname`. Nothing else changes.

## Deploy (as in your plan)
- Frontend -> Vercel (set `NEXT_PUBLIC_API_URL` to your backend URL)
- Backend -> Railway / Render: start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`; set `DATABASE_URL`, `SECRET_KEY`, `FRONTEND_ORIGINS` (your Vercel URL)

## Known limits (good next steps)
- Code sync is last-write-wins: if both type at the same moment, one edit can overwrite the other. For true co-editing look at Yjs.
- Video uses a free STUN server only. Some strict networks need a TURN server.
- Tables are created automatically; for schema changes later, add Alembic migrations.
- Auth is FastAPI JWT (Option 2 in your plan). Supabase Auth (Option 1) would replace `routers/auth.py` and `security.py`.
