# Gridboard — Real-Time Shared Grid

A shared grid where multiple users can claim blocks live, at the same time — similar in spirit to Reddit's r/place. Built as a backend + real-time systems exercise: the interesting problem isn't the UI, it's making sure two people clicking the same block at the same instant resolves cleanly and consistently for everyone watching.

**Live demo:** [gird-app-frontend.vercel.app](https://gird-app-frontend.vercel.app/)

---

## Current status

Working end-to-end: users can pick a display name, claim blocks, and see every other connected user's claims update live without a refresh. Online user count, per-user colors, hover tooltips, and pan/zoom are all functional.

**Known limitations** (see [Trade-offs](#trade-offs) below for why):
- Auth is a lightweight dummy identity system, not real authentication
- No server-enforced cooldown/rate-limiting yet — clicking is currently unlimited
- Backend free-tier hosting sleeps after inactivity, so the first load after idle time may take 30–60 seconds to wake up

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Real-time | Socket.io (WebSockets) |
| Conflict resolution | Redis (`SET ... NX` — atomic claim check) |
| Persistence | PostgreSQL via Prisma ORM |
| Hosting | Vercel (frontend), Render (backend), Neon (Postgres), Upstash (Redis) |

---



**Flow, in words:**
1. A user clicks an unclaimed block. The client emits a `claim-block` event over an open WebSocket connection.
2. The server attempts an atomic `SET block:<id> <userId> NX` in Redis. Because Redis is single-threaded, this command is race-free — if two users click the same block within milliseconds, exactly one of them wins, deterministically, with no extra locking logic required.
3. If the claim succeeds, the server broadcasts the result to **every** connected client via `io.emit()`, so all browsers update instantly. It also writes the claim to Postgres for durability.
4. If the claim fails no broadcast, no error for anyone else.
5. On server restart, a rehydration step re-reads all claimed blocks from Postgres and repopulates Redis, since Redis is in-memory and forgets everything on restart. Postgres is treated as the permanent source of truth; Redis is the fast, disposable layer in front of it.

---

## Trade-offs

**1. Redis and Postgres are updated in two separate calls, not one transaction.**
This means there's a narrow window where a crash between the two writes could leave them disagreeing — a client could see a block turn a color that Postgres never recorded. This is resolved on restart via the rehydration step (Postgres always wins), but it's an accepted "eventual consistency" trade rather than strict transactional consistency, chosen because it keeps the real-time path fast and the code simple.

**2. Dummy auth instead of real authentication.**
Identity is just a typed username, hashed into a consistent color, and stored in `localStorage`. This was a deliberate scope decision to keep focus on the real-time/concurrency problem rather than an auth system — but it means usernames aren't actually verified or unique, and anyone can impersonate anyone by typing the same name elsewhere. A production version would need real sessions (e.g. signed JWTs) and server-side rate-limiting per authenticated identity, not just per socket.

---

## Running locally

**Backend**
```bash
cd backend
npm install
npx prisma migrate dev
npx tsx src/seed.ts
npm run dev
```

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

**Environment variables (backend `.env`)**
```
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
PORT=4000
```

**Environment variables (frontend `.env.local`)**
```
NEXT_PUBLIC_SERVER_URL=http://localhost:4000
```

---

## What I'd add with more time

- Server-side cooldown per user (currently client-only enforcement is trivially bypassable)
- Real authentication instead of dummy localStorage identity
- Rate limiting per socket connection to prevent abuse
- Horizontal scaling support via the Socket.io Redis adapter, so multiple backend instances can broadcast consistently
