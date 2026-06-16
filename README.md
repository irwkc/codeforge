# CodeForge

Build apps by chatting with AI. CodeForge turns a single sentence into a real,
running web app — with a live preview, editable code, and one-click export.
A Lovable-style AI app builder with an Apple-inspired, fully responsive UI.

![CodeForge](https://img.shields.io/badge/Next.js-16-black) ![DeepSeek](https://img.shields.io/badge/AI-DeepSeek%20Free-34d399)

## Features

- **Chat to build** — describe an app in plain language and watch it appear.
- **Live preview** — generated HTML/CSS/JS renders instantly in a sandboxed iframe (desktop + mobile views).
- **Iterate naturally** — ask for follow-up changes; the current app is sent back as context.
- **Multi-file projects** — real `index.html`, `css/`, `js/` structure with file tree and zip export.
- **OpenClaude agent** — real file tools (Write, Edit, Read, Grep) in a sandboxed workspace.
- **Apple-style landing page** — smooth scroll reveals, count-up stats, and glass navbar.
- **Persistence** — your last session is saved to `localStorage`.

## Tech stack

- [Next.js 16](https://nextjs.org/) (App Router) + React 19 + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/) + [Framer Motion](https://www.framer.com/motion/)
- [OpenClaude](https://github.com/Gitlawb/openclaude) agent SDK
- **DeepSeek Free** via [deepseek-free-api](https://github.com/Ametist298/deepseek-free-api) (default, no API key) or Google Gemini

## Getting started

### 1. Install CodeForge

```bash
npm install
cp .env.local.example .env.local
```

### 2. DeepSeek Free (recommended — no API key)

Uses a local OpenAI-compatible proxy that reuses your DeepSeek chat session.

```bash
# One-time: clone proxy + install Playwright/Chromium
npm run deepseek:setup

# One-time: log in to chat.deepseek.com (opens browser window)
npm run deepseek:login

# In a separate terminal — keep running while you build
npm run deepseek:proxy
```

`.env.local` defaults:

```env
AI_PROVIDER=deepseek
DEEPSEEK_PROXY_URL=http://localhost:18632/v1
AI_MODEL=deepseek-chat
OPENAI_API_KEY=sk-dummy
```

### 3. Run CodeForge

```bash
npm run dev
```

Open http://localhost:3000 → **Start building** → describe your app.

If the proxy is down or you haven't logged in, `/build` shows a clear error with the fix.

### Alternative: Google Gemini

Set `AI_PROVIDER=gemini` and add `GEMINI_API_KEY` from https://aistudio.google.com/apikey.
Use `GEMINI_MODEL=gemini-2.5-flash` (2.0-flash has zero free quota on many projects).

## How it works

```
Landing page  ──prompt──►  /build  ──POST──►  /api/generate
                              ▲                    │
                              │            OpenClaude SDK agent
                              │            (Write / Edit / Read / Grep)
                              │                    │
                              │         .codeforge/workspaces/{session}/
                              └──── NDJSON stream (files + tool events) ──┘
                                          │
                       live preview iframe + file tree + zip export
```

DeepSeek requests go through the local proxy on port **18632**. The agent writes files into a per-session workspace; CodeForge streams updates to the browser.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start CodeForge dev server |
| `npm run build` | Production build |
| `npm run deepseek:setup` | Clone and install deepseek-free-api |
| `npm run deepseek:login` | Log in to DeepSeek (save session) |
| `npm run deepseek:proxy` | Start DeepSeek proxy on :18632 |

## License

MIT — the code you generate is yours.
