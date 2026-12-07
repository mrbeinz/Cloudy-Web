// ============================================================
// Magma site — modal verify flow + real click counter + effects
// ============================================================

// Public, free, atomic counter service — no auth, no backend.
// Every call to /hit/<ns>/<key> atomically +1's and returns the new value.
const COUNTER_NS  = 'cloudy-web-mrbeinz';
const COUNTER_KEY = 'downloads';
const COUNTER_GET = `https://abacus.jasoncameron.dev/get/${COUNTER_NS}/${COUNTER_KEY}`;
const COUNTER_HIT = `https://abacus.jasoncameron.dev/hit/${COUNTER_NS}/${COUNTER_KEY}`;

// Magma bot API — change this if you move the bot to a different host.
const BOT_API = 'https://magma-bot.onrender.com';

const cntEl    = document.getElementById('dl-count');
const btn      = document.getElementById('download-btn');
const modal    = document.getElementById('verify-modal');
const codeInput  = document.getElementById('code-input');
const verifyBtn  = document.getElementById('verify-btn');
const codeStatus = document.getElementById('code-status');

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
// Modal — open/close + accessibility
// ------------------------------------------------------------
function openModal() {
  if (!modal) return;
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  // Focus trap: first focusable
  const first = modal.querySelector('.modal-btn, button, a[href]');
  if (first) setTimeout(() => first.focus(), 100);
}
function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (btn) btn.focus();
}

if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target.matches('[data-close], [data-close] *')) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
}

// ------------------------------------------------------------
// Download button: open the verify-to-download modal.
// We DON'T bump the counter here anymore — it fires on verified
// downloads so the number reflects real completions, not intent.
// ------------------------------------------------------------
if (btn) {
  btn.addEventListener('click', () => {
    openModal();
    // Focus the code input shortly after the open animation
    setTimeout(() => codeInput?.focus(), 150);
  });
}

// ------------------------------------------------------------
// Code input — normalize to uppercase + allowed alphabet live
// ------------------------------------------------------------
const CODE_ALPHABET = /[23456789ABCDEFGHJKMNPQRSTUVWXYZ]/g;

function normalizeCode(raw) {
  // Uppercase, strip anything outside the code alphabet, cap at 6.
  const upper = (raw || '').toUpperCase();
  const matches = upper.match(CODE_ALPHABET) || [];
  return matches.join('').slice(0, 6);
}

function setStatus(text, kind) {
  if (!codeStatus) return;
  codeStatus.textContent = text || '';
  codeStatus.classList.remove('err', 'ok');
  if (kind) codeStatus.classList.add(kind);
}

if (codeInput) {
  codeInput.addEventListener('input', () => {
    const normalized = normalizeCode(codeInput.value);
    if (normalized !== codeInput.value) {
      const cursorAtEnd = codeInput.selectionStart === codeInput.value.length;
      codeInput.value = normalized;
      if (cursorAtEnd) codeInput.setSelectionRange(normalized.length, normalized.length);
    }
    setStatus('');
  });
  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); verifyAndDownload(); }
  });
}

if (verifyBtn) {
  verifyBtn.addEventListener('click', verifyAndDownload);
}

// ------------------------------------------------------------
// Verify the code against the bot API, then stream the download
// ------------------------------------------------------------
async function verifyAndDownload() {
  const code = normalizeCode(codeInput ? codeInput.value : '');
  if (!code || code.length !== 6) {
    setStatus('Enter the 6-character code from your DM.', 'err');
    codeInput?.focus();
    return;
  }

  verifyBtn.disabled = true;
  codeInput.disabled = true;
  const verifyText = verifyBtn.querySelector('.verify-text');
  const originalText = verifyText ? verifyText.textContent : 'Verify';
  if (verifyText) verifyText.textContent = 'Checking…';
  setStatus('Checking your code…');

  let data;
  try {
    const res = await fetch(`${BOT_API}/api/check?code=${encodeURIComponent(code)}`);
    data = await res.json();
  } catch (_) {
    setStatus('Could not reach the Magma server. Try again.', 'err');
    resetVerifyBtn();
    return;
  }

  if (!data.valid) {
    const reasons = {
      not_found: 'That code isn\'t recognized. Double-check your DM.',
      used:      'This code has already been used. Run /download again.',
      expired:   'This code has expired. Run /download again.',
      missing_code: 'Enter the 6-character code from your DM.',
    };
    setStatus(reasons[data.reason] || 'Code invalid. Try again.', 'err');
    resetVerifyBtn();
    return;
  }

  // Valid — fire the download by navigating to the streaming endpoint.
  setStatus('✓ Verified — starting download…', 'ok');
  if (verifyText) verifyText.textContent = 'Downloading';

  // Bump the counter now that a real download is kicking off.
  const current = parseCurrentCount(cntEl);
  if (current !== null) cntEl.textContent = fmt(current + 1);
  abacusHit().then(newVal => {
    if (newVal != null) {
      const shown = parseCurrentCount(cntEl) || 0;
      if (newVal > shown) cntEl.textContent = fmt(newVal);
    }
  });

  // Hidden iframe trigger — lets the download start without navigating
  // away from the modal or losing the page state.
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  frame.src = `${BOT_API}/dl?code=${encodeURIComponent(code)}`;
  document.body.appendChild(frame);

  setTimeout(() => {
    setStatus('Download started! Check your browser\'s downloads.', 'ok');
    resetVerifyBtn();
    if (codeInput) codeInput.value = '';
  }, 1400);
}

function resetVerifyBtn() {
  if (verifyBtn) verifyBtn.disabled = false;
  if (codeInput) codeInput.disabled = false;
  const verifyText = verifyBtn?.querySelector('.verify-text');
  if (verifyText) verifyText.textContent = 'Verify';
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
