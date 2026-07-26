ClearLetter — Gemma 4 demo

Overview

This is a small demo web app that shows a simple flow for taking a photo or screenshot of a letter and getting a short, clear summary from Gemma 4 in four structured cards:

- What this letter means
- What you need to do
- Deadline
- What happens if you do nothing

It also demonstrates extracting a phone number and showing suggested nearby resources.

How it works

- Frontend: static HTML/JS in /public — image upload and rendering cards.
- Backend: Express server (server.js) accepts the image and sends a single request to the OpenAI Responses API using model "gemma-4".

Prerequisites

- Node.js 18+ (the package.json specifies engines >=18)
- Install dependencies: npm install
- To enable live Gemma calls, set OPENAI_API_KEY in your environment. If not provided the server returns a simulated response for demo purposes.

Run (development)

1. npm install
2. OPENAI_API_KEY=sk-... npm start
3. Open http://localhost:3000

Notes on the Gemma call

This demo sends a single Responses API request with the uploaded image encoded as a data URL and a concise instruction asking for parseable JSON. The exact Responses API shape for multimodal inputs may change — adjust server.js accordingly for the real integration.

Security and privacy

- Do not commit your OPENAI_API_KEY. Keep it in environment variables.
- Uploaded images are kept in memory only and not saved to disk in this simple demo.

Files of interest

- server.js — backend image handling and API integration
- public/index.html — UI
- public/app.js — client logic
- public/styles.css — lightweight styles

License: MIT
