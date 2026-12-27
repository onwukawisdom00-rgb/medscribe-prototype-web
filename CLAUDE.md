# Notes for AI assistants working on medscribe-prototype-web

The phone website of the MedScribe AI pitch prototype (React, Vite, TypeScript). The backend is
`medscribe-prototype-api`. Founder: Onwuka Wisdom Egwuchukwu, not a programmer; Windows, VS Code, PowerShell.
Short numbered steps, one command per block, say which folder, say what success looks like.

- This repo is PUBLIC. Never commit a key, a `.env` or anything about a real patient. Fake data only.
- The Groq key is never in this repo or in the browser. Only the backend has it.
- Nothing from other companies loads in the page (no fonts, analytics, trackers). Ask first.
- Ask the founder before adding a dependency. Today: react, react-dom, vite, typescript and their types.
- Never invent clinical details. "Not stated" is the answer for anything missing.
- A failed call must never lose a recording: it stays in IndexedDB until the server confirms it.
- `npm run build` (it type-checks) must pass. Update the README when behaviour changes.
- Commit under the founder's own name (Onwuka Wisdom) with no AI author or co-author line.
