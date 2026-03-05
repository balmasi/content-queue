# LinkedIn Queue (Convex)

Simple private kanban tool for:
- dropping a content URL + your angle
- generating LinkedIn draft text in a persistent flow
- moving cards across Inbox → Drafting → Review → Posted

## Stack
- Next.js (App Router)
- Convex (database + backend functions)

## Run
```bash
cd ~/projects/linkedin-queue
npm install
npx convex dev
# in another terminal
npm run dev
```

Open: `http://localhost:3000`

## Environment variables
Required:
```bash
CONVEX_URL=...
INTAKE_API_KEY=...
```

`CONVEX_URL` comes from your Convex deployment (`npx convex dev` / dashboard).

## Notes
- Defaults are auto-created:
  - Persona: `Default`
  - Post Template: `Default`
- Persona and Post Template are intentionally separate concepts.

## Vercel notes
Set env vars in Vercel (Production + Preview + Development):
- `CONVEX_URL`
- `INTAKE_API_KEY`

## API intake endpoint
`POST /api/intake`

### Auth
Use either header:
- `Authorization: Bearer <INTAKE_API_KEY>`
- `x-api-key: <INTAKE_API_KEY>`

### Request body
```json
{
  "url": "https://example.com/article",
  "comment": "Use this for a founder lesson post",
  "personalityName": "Default",
  "postTemplateName": "Default"
}
```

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
