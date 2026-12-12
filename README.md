# Eraser Fight Arena — GitHub Pages Edition

Free online multiplayer eraser-flicking game, **100% static, hosted exclusively on GitHub Pages**. No backend, no databases, no paid services, no Node.js production server.

## The pitch

Two players on different computers flick erasers across a classroom desk in a turn-based physics match. Multiplayer is **Peer-to-Peer (WebRTC DataChannel)** — browsers talk directly once connected. The initial connection is established by manually exchanging copy/paste **connection codes** (offer/answer), so no external signaling server is required.

## Tech stack

| Component | Technology |
|---|---|
| Frontend | React + TypeScript |
| Build system | Vite |
| UI | Material UI (theme overridden) + custom penfight.css design system |
| Game rendering | HTML5 Canvas |
| Physics | Matter.js |
| Multiplayer | WebRTC DataChannel |
| State management | Zustand |
| Persistence | LocalStorage |
| Deployment | GitHub Pages |
| Automation | GitHub Actions |

## Visual design

The UI is inspired by **penfight.xyz**: a warm dark desk background (`#565049`), cream ruled-paper notebook (`#e9e2cf`), ink-blue (`#24428f`) and red (`#bf3b2b`) accents, Patrick Hand + Anton fonts, slight hand-drawn rotations, ruled-paper texture, and a screen vignette. Menus render inside a notebook/diary card; gameplay uses a full-screen canvas with minimal slip-style turn cues.

## How multiplayer works (no server)

1. **Player A** selects *Create Match*. The browser generates a WebRTC offer and displays a **connection code**.
2. Player A copies and sends the code to Player B (any messaging app).
3. **Player B** selects *Join Match*, pastes the code, and the browser generates an **answer code**.
4. Player B sends the answer code back; Player A pastes it.
5. The browsers connect directly and synchronize eraser positions, flicks, turns, rounds, and results.

One player acts as the match host and runs the authoritative Matter.js physics simulation; the other receives synchronized state.

> ⚠️ Limitations: some restrictive networks (symmetric NAT) may not connect without a TURN relay. There is no global leaderboard or central accounts — progression is saved in LocalStorage only.

## Ten progressive arenas

1. Classroom Desk (Easy) · 2. Notebook Cover (Easy) · 3. Wooden Desk (Normal)
4. Polished Desk (Normal) · 5. Narrow Desk (Hard) · 6. Worn-out Desk (Hard)
7. Laboratory Table (Expert) · 8. Library Desk (Expert) · 9. Principal's Desk (Master)
10. Championship Arena (Final)

Each arena has different dimensions, surface friction, and obstacles. Progression and unlocks are stored locally.

## Project structure

```
eraser-fight-arena/
├── public/                 # Static assets (erasers, arenas, textures, audio)
├── src/
│   ├── components/         # Menu, Lobby, GameHUD, LevelSelector, Results, GameScreen
│   ├── game/               # Physics engine, canvas renderer, flick controls, arenas
│   ├── multiplayer/        # WebRTC peer, signaling (codes), protocol, synchronization
│   ├── store/              # Zustand state + LocalStorage persistence
│   ├── theme/              # Material UI theme
│   ├── types/              # Game & multiplayer types
│   ├── App.tsx
│   └── main.tsx
├── .github/workflows/deploy.yml
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Develop locally

```bash
cd eraser-fight-arena
npm install
npm run dev      # http://localhost:5173
npm run build    # static output to dist/
npm run preview  # preview production build
```

## Deploy to GitHub Pages

1. Push this repository to GitHub (main branch).
2. Enable GitHub Pages in repo settings (source: GitHub Actions).
3. The `.github/workflows/deploy.yml` builds with Vite and deploys `dist/` on every push to `main`.
4. For a **project site** (served at `https://<user>.github.io/<repo>/`), set `VITE_BASE_URL: /<repo-name>/` in the workflow (already set to `/eraser-fight-arena/`).

## License

MIT — free to host, free to play, no backend required.
