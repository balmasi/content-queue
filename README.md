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
npm run db:migrate -- --name init
npm run dev
```

Open: `http://localhost:3000`

## Notes
- DB file: `prisma/dev.db`
- Defaults are auto-created:
  - Persona: `Default`
  - Post Template: `Default`
- Persona and Post Template are intentionally separate concepts.

## Dev Safety Checklist (important)
This project uses Prisma. If schema/client get out of sync, API routes can throw 500 errors.

### Golden rule
After **any** change to `prisma/schema.prisma`:
1. Run migration
2. Regenerate Prisma client
3. Restart dev server

Commands:
```bash
npm run db:migrate -- --name your_change_name
npm run db:generate
# then restart dev server
```

### Built-in guardrails
- `predev` runs `prisma generate`
- `build` runs `prisma generate && next build`
- `postinstall` runs `prisma generate`

These reduce risk, but after schema changes you should still restart the running dev server.

## Vercel notes
- Set `DATABASE_URL` in Vercel env for Production/Preview/Development.
- If Prisma errors appear in cloud builds, redeploy after env updates.

## API intake endpoint (for quick adds)
You can add queue items via:

`POST /api/intake`

### Auth
Set a secret in env:

```bash
INTAKE_API_KEY=your-long-random-key
```

Then call with either header:
- `Authorization: Bearer <INTAKE_API_KEY>`
- or `x-api-key: <INTAKE_API_KEY>`

### Request body
```json
{
  "url": "https://example.com/article",
  "comment": "Use this for a founder lesson post",
  "personalityName": "Default",
  "postTemplateName": "Default"
}
```

`personalityId` / `postTemplateId` are also supported. If omitted, defaults are used.

### Example
```bash
curl -X POST http://localhost:3000/api/intake \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $INTAKE_API_KEY" \
  -d '{
    "url":"https://example.com",
    "comment":"Turn this into a practical LinkedIn breakdown"
  }'
```

## Remote private access
Since Tailscale is available, access over tailnet instead of exposing public endpoints directly.
