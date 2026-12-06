// ============================================================
// Cloudy site — download data + reviews + scroll animations
// ============================================================

import { firebaseConfig, firebaseReady } from './firebase-config.js';

const OWNER = 'mrbeinz';
const REPO  = 'Cloudy';

// ------------------------------------------------------------
// Scroll reveal
// ------------------------------------------------------------
(() => {
  const els = document.querySelectorAll('[data-anim]');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        const delay = e.target.dataset.delay || 0;
        setTimeout(() => e.target.classList.add('in'), delay);
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => io.observe(el));
})();

// ------------------------------------------------------------
// GitHub release data (download button href, version, counter)
// ------------------------------------------------------------
async function loadReleaseData() {
  const btn      = document.getElementById('download-btn');
  const verTag   = document.getElementById('version-tag');
  const statDl   = document.getElementById('stat-dl');
  const statVer  = document.getElementById('stat-ver');

  try {
    const latestRes = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/releases/latest`,
      { headers: { 'Accept': 'application/vnd.github+json' } }
    );
    if (latestRes.ok) {
      const latest = await latestRes.json();
      const zip = (latest.assets || []).find(a => /\.zip$/i.test(a.name));
      const exe = (latest.assets || []).find(a => /\.exe$/i.test(a.name));
      const chosen = zip || exe;
      if (chosen) btn.href = chosen.browser_download_url;
      if (verTag)  verTag.textContent = latest.tag_name + ' · live';
      if (statVer) statVer.textContent = latest.tag_name;
    }
  } catch (_) { /* button falls back to /releases/latest */ }

  try {
    const allRes = await fetch(
      `https://api.github.com/repos/${OWNER}/${REPO}/releases?per_page=100`,
      { headers: { 'Accept': 'application/vnd.github+json' } }
    );
    if (allRes.ok) {
      const releases = await allRes.json();
      let total = 0;
      for (const rel of releases) {
        for (const a of (rel.assets || [])) total += (a.download_count || 0);
      }
      animateCount(statDl, total);
    }
  } catch (_) {}
}

function animateCount(el, target) {
  if (!el || !target) return;
  const dur = 1400;
  const start = performance.now();
  const from = 0;
  const step = (now) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const v = Math.floor(from + (target - from) * eased);
    el.textContent = fmt(v);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = fmt(target);
  };
  requestAnimationFrame(step);
}
function fmt(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

loadReleaseData();

// ------------------------------------------------------------
// Reviews — Firestore if configured, localStorage fallback
// ------------------------------------------------------------
let fbDb = null;
let fbCollection = null;
let fbModule = null;

async function initFirebase() {
  if (!firebaseReady) return false;
  try {
    const { initializeApp } = await import('https://www.gstatic.com/firebasejs/10.12.4/firebase-app.js');
    fbModule = await import('https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js');
    const app = initializeApp(firebaseConfig);
    fbDb = fbModule.getFirestore(app);
    fbCollection = fbModule.collection(fbDb, 'reviews');
    return true;
  } catch (e) {
    console.warn('Firebase init failed:', e);
    return false;
  }
}

function localKey() { return 'cloudy_reviews_v1'; }

async function fetchReviews() {
  if (fbDb && fbModule) {
    try {
      const q = fbModule.query(
        fbCollection,
        fbModule.orderBy('ts', 'desc'),
        fbModule.limit(50)
      );
      const snap = await fbModule.getDocs(q);
      return snap.docs.map(d => d.data());
    } catch (e) {
      console.warn('Firestore read failed:', e);
    }
  }
  const raw = localStorage.getItem(localKey());
  return raw ? JSON.parse(raw) : [];
}

async function submitReview(r) {
  if (fbDb && fbModule) {
    try {
      await fbModule.addDoc(fbCollection, { ...r, ts: Date.now() });
      return { ok: true };
    } catch (e) {
      return { ok: false, err: e.message };
    }
  }
  const list = JSON.parse(localStorage.getItem(localKey()) || '[]');
  list.unshift({ ...r, ts: Date.now() });
  localStorage.setItem(localKey(), JSON.stringify(list.slice(0, 50)));
  return { ok: true, localOnly: true };
}

function initials(name) {
  const parts = (name || '').trim().split(/\s+/).slice(0, 2);
  return parts.map(p => p[0] || '').join('').toUpperCase() || 'U';
}

function starsHtml(n) {
  n = Math.max(0, Math.min(5, Math.round(n)));
  let s = '';
  for (let i = 1; i <= 5; i++)
    s += (i <= n) ? '★' : '<span class="off">★</span>';
  return s;
}

async function renderReviews() {
  const list = document.getElementById('reviews-list');
  const statStars = document.getElementById('stat-stars');
  if (!list) return;

  const reviews = await fetchReviews();
  if (!reviews.length) {
    list.innerHTML = '<div class="review-empty">No reviews yet. Be the first — tap "Write a review" above.</div>';
    if (statStars) statStars.textContent = '— —';
    return;
  }

  // compute avg star rating
  const avg = reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length;
  if (statStars) statStars.textContent = '★ ' + avg.toFixed(1);

  list.innerHTML = reviews.map(r => `
    <div class="review">
      <div class="stars">${starsHtml(r.rating || 5)}</div>
      <p class="review-text">${escapeHtml(r.text || '').slice(0, 400)}</p>
      <div class="review-who">
        <div class="av">${escapeHtml(initials(r.name))}</div>
        <div>
          <strong>${escapeHtml((r.name || 'Anon').slice(0, 32))}</strong>
          <span>${timeAgo(r.ts)}</span>
        </div>
      </div>
    </div>
  `).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}
function timeAgo(ts) {
  if (!ts) return '';
  const d = Date.now() - ts;
  const s = Math.floor(d / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60); if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60); if (h < 24) return h + 'h ago';
  const dd = Math.floor(h / 24); if (dd < 30) return dd + 'd ago';
  const mo = Math.floor(dd / 30); if (mo < 12) return mo + 'mo ago';
  return Math.floor(mo / 12) + 'y ago';
}

// ------------------------------------------------------------
// Modal + form wiring
// ------------------------------------------------------------
(() => {
  const openBtn = document.getElementById('open-write');
  const modal   = document.getElementById('write-modal');
  const form    = document.getElementById('review-form');
  const starsEl = document.getElementById('stars-input');
  const submitBtn = document.getElementById('submit-review');
  const note    = document.getElementById('form-note');
  let rating = 0;

  const close = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    note.textContent = ''; note.className = 'modal-note';
  };
  const open = () => {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  };

  openBtn?.addEventListener('click', open);
  modal?.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  starsEl?.querySelectorAll('span').forEach(s => {
    s.addEventListener('click', () => {
      rating = parseInt(s.dataset.v, 10);
      starsEl.querySelectorAll('span').forEach(x => {
        x.classList.toggle('filled', parseInt(x.dataset.v, 10) <= rating);
      });
    });
    s.addEventListener('mouseenter', () => {
      const v = parseInt(s.dataset.v, 10);
      starsEl.querySelectorAll('span').forEach(x => {
        x.classList.toggle('filled', parseInt(x.dataset.v, 10) <= v);
      });
    });
  });
  starsEl?.addEventListener('mouseleave', () => {
    starsEl.querySelectorAll('span').forEach(x => {
      x.classList.toggle('filled', parseInt(x.dataset.v, 10) <= rating);
    });
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = (fd.get('name') || '').toString().trim();
    const text = (fd.get('text') || '').toString().trim();
    if (!rating) { note.textContent = 'Pick a star rating.'; note.className = 'modal-note err'; return; }
    if (!name || !text) { note.textContent = 'Fill all fields.'; note.className = 'modal-note err'; return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Posting…';
    const res = await submitReview({ name, text, rating });
    if (res.ok) {
      note.textContent = res.localOnly
        ? 'Thanks! (Saved locally — ask mrbeinz to wire Firebase to publish it.)'
        : 'Thanks — your review is live.';
      note.className = 'modal-note ok';
      form.reset();
      rating = 0;
      starsEl.querySelectorAll('span').forEach(x => x.classList.remove('filled'));
      renderReviews();
      setTimeout(close, 1400);
    } else {
      note.textContent = 'Submit failed: ' + (res.err || 'unknown');
      note.className = 'modal-note err';
    }
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit';
  });
})();

// Init
(async () => {
  await initFirebase();
  renderReviews();
})();
