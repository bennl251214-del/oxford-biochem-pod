# Oxford Biochem Pod

A clean, dark-mode-first static web app for Oxford University Biochemistry students to revise using AI-generated NotebookLM podcasts.

Built with **React**, **Vite**, and **Tailwind CSS**.

## Features

- **28 Biochemistry modules** across the 4 core themes:
  - **MP** — Molecular Processes (indigo)
  - **TS** — The Cell in Time and Space (emerald)
  - **IT** — Information Transfer (violet)
  - **CC** — Cellular Chemistry (amber)
- **Progress tracking**: mark episodes as revised (persisted in `localStorage` — no account required) with a segmented progress bar showing overall and per-theme completion.
- **Search & filter**: filter by theme pill or search live by module code (`CC2`, `TS10`) or topic keyword (`PMF`, `viruses`, `cancer`). Press `/` to focus search.
- **Grid & list views**: toggle between card grid and compact revision list.
- **Persistent bottom audio player**: play/pause, seek scrubber, ±15s skip buttons, playback speed (`1x`, `1.25x`, `1.5x`, `2x`), and mute/volume controls. Keyboard shortcuts while playing: `Space` (play/pause), `←` / `→` (±15s), `M` (mute).
- **Graceful missing-audio handling**: episodes without an uploaded MP3 show a subtle **Audio coming soon** state instead of breaking the player. (SPA `text/html` fallback responses are detected and treated as missing.)

## Adding Audio Files

### Option 1: Local / bundled static files

Drop your `.mp3` files into `public/audio/` matching each episode's exact `id`:

```text
public/audio/
  MP1.mp3
  MP2.mp3
  MP3.mp3
  ...
  TS10.mp3
  ...
  IT10.mp3
  ...
  CC9.mp3
```

Because `src/data/episodes.json` references `/audio/{id}.mp3`, Vite automatically copies `public/audio/` into `dist/audio/` during the build, and `resolveAudioUrl` handles both root domains and subpath hosting (like GitHub Pages).

### Option 2: External CDN (e.g., Cloudflare R2, S3, BunnyCDN)

For larger audio collections or faster static deployments (and to avoid GitHub repo size limits), host the `.mp3` files on an external bucket such as **Cloudflare R2** and update the `audioUrl` values in `src/data/episodes.json`:

```json
{
  "id": "MP1",
  "theme": "MP",
  "title": "How do chemicals move across membranes?",
  "audioUrl": "https://pub-your-bucket-id.r2.dev/MP1.mp3",
  "duration": "14:32",
  "notes": "Key concepts: passive diffusion, active transport, channels."
}
```

Optionally fill in `duration` (e.g. `"14:32"`) to display episode lengths before audio loads; otherwise durations are populated automatically once a track's metadata loads.

> **Tip for Cloudflare R2**: enable CORS on your bucket if you want upfront availability checks via `HEAD` requests. Even without CORS, playback works directly through the `<audio>` element.

### Option 3: One-line CDN switch via environment variable

Instead of editing every entry in `src/data/episodes.json`, you can host your `public/audio/` or `public/notes/` files on Cloudflare R2 (or any CDN) and set environment variables (in `.env` locally, or in Vercel/Netlify project settings):

```bash
VITE_AUDIO_BASE_URL=https://pub-your-bucket-id.r2.dev
VITE_NOTES_BASE_URL=https://pub-your-notes-bucket.r2.dev
```

Any local `/audio/{id}.m4a` or `/notes/{id}.pdf` path will automatically resolve to that base URL!

## Adding Lecture Notes (PDF)

Each episode supports an optional lecture notes PDF (`notesUrl` in `src/data/episodes.json` defaults to `/notes/{id}.pdf`):

1. Export each Word document (`.docx`) to **PDF** (`File → Save As… → File Format: PDF` in Microsoft Word).
2. Save the PDF into `public/notes/` named by module code (e.g., `CC6.pdf`, `MP1.pdf`, `TS10.pdf`).
3. Refresh the site — a **Notes** button automatically appears on every episode with a matching PDF (episodes without a PDF stay uncluttered).
4. Clicking **Notes** opens an in-app PDF viewer modal with **Play audio**, **Open in new tab**, and **Download** controls. You can keep listening to the podcast while reading!

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Deployment

This app builds to a static `dist/` folder with `base: './'` in `vite.config.js`, so it deploys cleanly to:

- **Vercel**: import the repo, keep the Vite preset (`npm run build`, output `dist`).
- **Netlify**: build command `npm run build`, publish directory `dist`.
- **GitHub Pages**: build with `npm run build` and publish `dist/` (e.g., via `actions/deploy-pages`).

## Disclaimer

Unofficial student-made revision resource for Oxford Biochemistry. Audio overviews are AI-generated using Google NotebookLM.
