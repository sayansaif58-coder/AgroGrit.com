---
name: Gemini Integration in AgroBangla
description: How Gemini AI is wired for chat and image disease detection in this project
---

## Gemini Chat (AI Assistant)
- Route: `artifacts/api-server/src/routes/gemini.ts`
- Model: `gemini-2.5-flash` (works with @google/genai ^2.8.0)
- Streams via SSE: frontend reads `text/event-stream`, parses `data: {...}` lines
- Conversations and messages persisted in PostgreSQL (lib/db)
- System prompt: Bengali agricultural advisor persona

## Gemini Image Disease Detection
- Route: `artifacts/api-server/src/routes/disease-image.ts`
- Model: `gemini-2.5-flash` with inline image data (base64)
- Do not add `gemini-1.5-flash`; the configured API returns 404 for that retired model.
- Image detection tries `GEMINI_API_KEY` first, then `GEMINI_API_BACKUP_KEY` on auth/quota failure.
- Returns structured JSON: disease name, severity, confidence, treatment, color analysis
- In-memory history only (resets on server restart) — not in DB

**Why:** GEMINI_API_KEY must be set as Replit secret. No Replit AI proxy needed — direct @google/genai SDK.

**How to apply:** Always restart API server after route changes. SSE streaming requires `X-Accel-Buffering: no` header.
