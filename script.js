// ============================================================
// Magma site — public download link, click counter, visual fx
// ============================================================
// Downloads are public: the Download button just links to the
// magmaauth Worker, which 302s to the current magma.exe on
// Cloudflare Pages. No Discord gate, no verify step, no code.

// Public, free, atomic counter service — no auth, no backend.
// Every call to /hit/<ns>/<key> atomically +1's and returns the new value.
const COUNTER_NS  = 'cloudy-web-mrbeinz';
const COUNTER_KEY = 'downloads';
const COUNTER_GET = `https://abacus.jasoncameron.dev/get/${COUNTER_NS}/${COUNTER_KEY}`;
const COUNTER_HIT = `https://abacus.jasoncameron.dev/hit/${COUNTER_NS}/${COUNTER_KEY}`;

const cntEl = document.getElementById('dl-count');
const btn   = document.getElementById('download-btn');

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
// Page load: fetch the current click count and animate in
// ------------------------------------------------------------
async function init() {
  const total = await abacusGet();
  animateCount(cntEl, total);
}

// ------------------------------------------------------------
// Download button: bump the counter on click, then let the
// browser follow the link to the Worker. Counter bump uses
// keepalive so it survives the navigation/download starting.
// ------------------------------------------------------------
if (btn) {
  btn.addEventListener('click', () => {
    // Optimistically bump the visible count so the user sees
    // instant feedback even if abacus is slow.
    const current = parseCurrentCount(cntEl);
    if (current !== null) cntEl.textContent = fmt(current + 1);
    // Fire-and-forget +1 — keepalive lets it complete even if
    // the browser starts the download immediately.
    abacusHit().then(newVal => {
      if (newVal != null) {
        const shown = parseCurrentCount(cntEl) || 0;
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
