# Cloudy website

Minimal download page for [Cloudy](https://github.com/mrbeinz/Cloudy).

Pure static — HTML + CSS + vanilla JS. Fetches the latest release from the Cloudy repo at page load and animates the lifetime download counter.

## Deploy to Render

1. [render.com](https://render.com) → sign in with GitHub
2. **New +** → **Blueprint** → pick `mrbeinz/Cloudy-Web`
3. Render reads `render.yaml` → static site at `cloudy-site-xxxx.onrender.com`

Every push to `main` auto-redeploys.

## Local preview

```
python3 -m http.server 8000
```

Open http://localhost:8000.

## Editing

- Tagline: `<p class="tag">` in `index.html`
- Palette: CSS custom properties at the top of `style.css`
- Icon: swap `icon.png`
