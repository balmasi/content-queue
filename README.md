# LinkedIn Queue (Local-First)

Simple private kanban tool for:
- dropping a content URL + your angle
- generating LinkedIn draft text in a persistent flow
- moving cards across Inbox → Drafting → Review → Posted

## Stack
- Next.js (App Router)
- SQLite
- Prisma ORM

## Run
```bash
cd ~/projects/linkedin-queue
npm install
npx prisma migrate dev --name init
npm run dev
```

Open: `http://localhost:3000`

## Notes
- DB file: `prisma/dev.db`
- Default personality is auto-created on first item creation.
- Current generation is a local template function (`src/lib/generateDraft.ts`) so we can quickly swap in your Codex/OpenAI token flow next.

## Remote private access
Since you already have Tailscale, access it over your tailnet by exposing the local port (or via `tailscale serve`).
