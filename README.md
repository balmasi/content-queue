# Content Queue (Convex-native)

Simple private kanban tool for:
- dropping a content URL + your angle
- generating LinkedIn draft text in a persistent flow
- moving cards across Inbox → Drafting → Review → Posted

## Stack
- Next.js (App Router)
- Convex (database + backend functions + HTTP action)

## Run
```bash
cd ~/projects/content-queue
npm install
npx convex dev
# in another terminal
npm run dev
```

Open: `http://localhost:3000`

## Environment variables
### Next.js app
Required:
```bash
NEXT_PUBLIC_CONVEX_URL=...
```

### Convex deployment (for intake auth)
Required in Convex env:
```bash
INTAKE_API_KEY=...
```

## Notes
- Defaults are auto-created:
  - Persona: `Default`
  - Post Template: `Default`
- Persona and Post Template are intentionally separate concepts.

## Vercel notes
Set this in Vercel env:
- `NEXT_PUBLIC_CONVEX_URL`

## Convex HTTP intake endpoint
`POST https://<your-convex-site>.convex.site/intake`

Example from this project:
`POST https://little-starfish-189.convex.site/intake`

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
curl -X POST https://little-starfish-189.convex.site/intake \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $INTAKE_API_KEY" \
  -d '{
    "url":"https://example.com",
    "comment":"Turn this into a practical LinkedIn breakdown"
  }'
```
