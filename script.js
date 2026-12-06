// ============================================================
// Cloudy site — real download counter + button + cursor light
// ============================================================

const OWNER = 'mrbeinz';
const REPO  = 'Cloudy';

// Public, free, atomic counter service — no auth, no backend to run.
// Every call to /hit/<ns>/<key> atomically +1's and returns the new value.
// We also sum GitHub asset download_count as a "real downloads" floor,
// so the shown number can never go DOWN even if we clear the namespace.
const COUNTER_NS  = 'cloudy-web-mrbeinz';
const COUNTER_KEY = 'downloads';
const COUNTER_GET = `https://abacus.jasoncameron.dev/get/${COUNTER_NS}/${COUNTER_KEY}`;
const COUNTER_HIT = `https://abacus.jasoncameron.dev/hit/${COUNTER_NS}/${COUNTER_KEY}`;

const cntEl = document.getElementById('dl-count');
const btn   = document.getElementById('download-btn');

// ------------------------------------------------------------
// Resolve the current download URL from GitHub releases
// ------------------------------------------------------------
async function resolveDownloadUrl() {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`,
      { headers: { 'Accept': 'application/vnd.github+json' } }
    );
    if (!res.ok) return null;
    const j = await res.json();
    const zip = (j.assets || []).find(a => /\.zip$/i.test(a.name));
    const exe = (j.assets || []).find(a => /\.exe$/i.test(a.name));
    const chosen = zip || exe;
    return chosen ? chosen.browser_download_url : null;
  } catch (_) { return null; }
}

// ------------------------------------------------------------
// GitHub lifetime asset download count (real downloads from GH CDN)
// ------------------------------------------------------------
async function githubLifetimeCount() {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=100`,
      { headers: { 'Accept': 'application/vnd.github+json' } }
    );
    if (!res.ok) return 0;
    const releases = await res.json();
    let total = 0;
    for (const rel of releases) {
      for (const a of (rel.assets || [])) total += (a.download_count || 0);
    }
    return total;
  } catch (_) { return 0; }
}

// ------------------------------------------------------------
// Abacus click counter (public free counter — atomic +1 per call)
// ------------------------------------------------------------
async function abacusGet() {
  try {
    const r = await fetch(COUNTER_GET);
    if (!r.ok) return 0;
    const j = await r.json();
    return j && typeof j.value === 'number' ? j.value : 0;
  } catch (_) { return 0; }
}

async function abacusHit() {
  try {
    const r = await fetch(COUNTER_HIT, { method: 'GET', keepalive: true });
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j.value === 'number' ? j.value : null;
  } catch (_) { return null; }
}

// ------------------------------------------------------------
// Page load: resolve URL + show the higher of (abacus, github)
// ------------------------------------------------------------
async function init() {
  // Resolve the real download URL; if it fails, keep the fallback href
  const url = await resolveDownloadUrl();
  if (url && btn) btn.href = url;

  // Fetch both counts in parallel; show the larger (never goes down)
  const [abacus, github] = await Promise.all([abacusGet(), githubLifetimeCount()]);
  const total = Math.max(abacus, github);
  animateCount(cntEl, total);
}

// ------------------------------------------------------------
// Button click: fire the counter, then let the browser navigate.
// We DON'T preventDefault — the download still happens as normal.
// The counter increment is fire-and-forget (keepalive handles tab-leave).
// We also optimistically bump the display so the user sees +1 immediately.
// ------------------------------------------------------------
if (btn) {
  btn.addEventListener('click', () => {
    // Optimistic UI bump
    const current = parseCurrentCount(cntEl);
    if (current !== null) cntEl.textContent = fmt(current + 1);

    // Fire real increment (returns a promise; we don't await it)
    abacusHit().then(newVal => {
      if (newVal != null) {
        const shown = parseCurrentCount(cntEl) || 0;
        // If abacus is ahead of our optimistic bump, sync up
        if (newVal > shown) cntEl.textContent = fmt(newVal);
      }
    });
  });
}

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------
function animateCount(el, target) {
  if (!el) return;
  if (!target) { el.textContent = '0'; return; }
  const dur = 1700;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const v = Math.floor(target * eased);
    el.textContent = fmt(v);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = fmt(target);
  };
  requestAnimationFrame(step);
}

function parseCurrentCount(el) {
  if (!el) return null;
  const txt = (el.textContent || '').trim();
  // Only safe to bump if currently a plain integer (no K/M suffix animation)
  if (/^\d[\d,]*$/.test(txt)) return parseInt(txt.replace(/,/g, ''), 10);
  return null;
}

function fmt(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 10_000)    return (Math.floor(n / 100) / 10).toFixed(1) + 'K';
  if (n >= 1_000)     return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString();
}

init();

// ------------------------------------------------------------
// Cursor-following highlight (desktop only)
// ------------------------------------------------------------
(() => {
  const light = document.querySelector('.cursor-light');
  if (!light || matchMedia('(hover: none)').matches) return;

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;
  let tx = x, ty = y;

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    light.style.opacity = '1';
  }, { passive: true });

  window.addEventListener('mouseleave', () => { light.style.opacity = '0'; });

  const loop = () => {
    x += (tx - x) * 0.13;
    y += (ty - y) * 0.13;
    light.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();

// ------------------------------------------------------------
// Download button — cursor-tracking glow highlight
// ------------------------------------------------------------
(() => {
  if (!btn) return;
  btn.addEventListener('mousemove', (e) => {
    const r = btn.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width)  * 100;
    const my = ((e.clientY - r.top)  / r.height) * 100;
    btn.style.setProperty('--mx', mx + '%');
    btn.style.setProperty('--my', my + '%');
  });
})();
