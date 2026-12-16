# Vent Crawler

8-bit first-person vent crawl. Crawl through Helio Tower's maintenance ducts, dodge hazards, and reach your trapped coworker before BREEZE the climate AI seals you in.

Inspired by the pacing and feel of [Tunnel Rats](https://github.com/ErdTheTurd/tunnel-rats) — tighter NES-era pixels, original story and setting.

## Play locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`). Click the game canvas for pointer-lock mouse look.

### Controls

| Input | Action |
|--------|--------|
| **W / A / S / D** | Crawl forward / strafe |
| **Mouse** | Look (pointer lock) |
| **E / Space** | Interact (pickups, fan breaker, exits) |
| **Enter** | Confirm menus |
| **Esc** | Pause (in-level) |

Flow: **Title → Character creator → Story intro → Levels 1–3**

Character designs are saved in **localStorage** (`vent_crawler_character_v1`).

## Build

```bash
npm run build
npm run preview
```

Static output is in `dist/`.

## Deploy to GitHub Pages

This repo uses a **relative base** (`base: './'` in `vite.config.ts`) so it works from a project subpath.

1. Push the built `dist/` contents to the `gh-pages` branch (or use a GitHub Actions workflow).
2. In the GitHub repo **Settings → Pages**, set the source to that branch.
3. If the site is served at `https://<user>.github.io/vent-crawler/`, no extra config is needed — asset paths are relative.

For a user/org root page (`https://<user>.github.io/` only), set `base` in `vite.config.ts` to your repo name (e.g. `'/vent-crawler/'`) and rebuild.

## Tech

- TypeScript + Vite
- Canvas raycasting (256×192 internal, scaled with nearest-neighbor)
- Hand-placed pixel art (character parts, font, textures) defined as glyph grids in code
- Web Audio API square-wave SFX

## License

Original work for the Vent Crawler project.