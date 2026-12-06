# Cloudy website

Download landing page for [Cloudy](https://github.com/mrbeinz/Cloudy).

Pure static — HTML + CSS + vanilla JS. Fetches the latest release from the Cloudy GitHub repo at page load and wires the download button + lifetime download counter.

## Deploy to Render

**Blueprint (recommended, zero config):**

1. [render.com](https://render.com) → sign in with GitHub
2. **New +** → **Blueprint**
3. Pick `mrbeinz/Cloudy-Web`
4. Render reads `render.yaml` and sets up `cloudy-site` as a free static site
5. **Apply**

Every push to `main` auto-redeploys.

**Manual static site:**

1. **New +** → **Static Site**
2. Pick `mrbeinz/Cloudy-Web`
3. Build Command: *(leave blank)*
4. Publish Directory: `.`
5. **Create Static Site**

## Local preview

```bash
python3 -m http.server 8000
```

Open http://localhost:8000.

## Editing

- **One-line pitch:** `<p class="pitch">` in `index.html`
- **Reviews:** `<div class="review-grid">` block in `index.html`
- **Palette:** gradient and color values at the top of `style.css`
- **Icon:** replace `icon.png` (1024×1024 PNG recommended)

Live download count and release version pull from `api.github.com/repos/mrbeinz/Cloudy` automatically — no manual updates needed.
