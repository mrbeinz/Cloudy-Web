// ============================================================
// Cloudy site — download count + button + cursor light
// ============================================================

const OWNER = 'mrbeinz';
const REPO  = 'Cloudy';

// ------------------------------------------------------------
// Live download counter + current release download URL
// ------------------------------------------------------------
async function loadRelease() {
  const btn  = document.getElementById('download-btn');
  const cnt  = document.getElementById('dl-count');

  try {
    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`,
      { headers: { 'Accept': 'application/vnd.github+json' } }
    );
    if (res.ok) {
      const j = await res.json();
      const zip = (j.assets || []).find(a => /\.zip$/i.test(a.name));
      const exe = (j.assets || []).find(a => /\.exe$/i.test(a.name));
      const chosen = zip || exe;
      if (chosen && btn) btn.href = chosen.browser_download_url;
    }
  } catch (_) { /* fallback: button links to /releases/latest */ }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=100`,
      { headers: { 'Accept': 'application/vnd.github+json' } }
    );
    if (res.ok) {
      const releases = await res.json();
      let total = 0;
      for (const rel of releases) {
        for (const a of (rel.assets || [])) total += (a.download_count || 0);
      }
      animateCount(cnt, total);
    }
  } catch (_) { if (cnt) cnt.textContent = '0'; }
}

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

function fmt(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 10_000)    return (Math.floor(n / 100) / 10).toFixed(1) + 'K';
  if (n >= 1_000)     return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString();
}

loadRelease();

// ------------------------------------------------------------
// Cursor-following highlight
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
  const btn = document.getElementById('download-btn');
  if (!btn) return;
  btn.addEventListener('mousemove', (e) => {
    const r = btn.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width)  * 100;
    const my = ((e.clientY - r.top)  / r.height) * 100;
    btn.style.setProperty('--mx', mx + '%');
    btn.style.setProperty('--my', my + '%');
  });
})();
