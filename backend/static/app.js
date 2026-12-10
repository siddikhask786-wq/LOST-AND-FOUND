/* LOST & FOUND DETECTIVE — frontend logic (plain JavaScript) */

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

let ME = null;          // logged-in user (or null)
let AUTH_MODE = 'login';
let CLAIM_PAIR = null;  // {lost, found} for the open claim modal

/* ------------------------------ tab routing ------------------------------
   Navigation between sections is done with REAL links (<a href="/...">)
   handled by Flask routes, so it works even if JavaScript fails. This
   function only reveals the starting panel chosen by the server. */
function show(tabName) {
  $$('.panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${tabName}`));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('#year').textContent = new Date().getFullYear();

/* --------------------------- honesty banner ------------------------------ */
async function loadBanner() {
  const res = await fetch('/api/stats');
  const stats = await res.json();
  $('#ml-banner').hidden = false;
  $('#ml-banner-text').textContent =
    (stats.mode === 'supabase'
      ? 'Connected to Supabase (database + auth + storage). '
      : 'Supabase is not configured, so data is stored locally in the browser server. ')
    + (stats.ml_active
      ? 'Matching uses scikit-learn TF-IDF text similarity plus attribute rules. No image AI is claimed.'
      : 'scikit-learn is not active; matching uses word-overlap. No image AI is claimed.');
  renderStats(stats);
}

function renderStats(s) {
  const engine = s.mode === 'supabase' ? 'Supabase' : (s.ml_active ? 'ML' : 'Demo');
  $('#stats').innerHTML = `
    ${statCard(s.lost, 'Lost reports', '#38bdf8')}
    ${statCard(s.found, 'Found items', '#a78bfa')}
    ${statCard(s.returned, 'Returned home', '#34d399')}
    ${statCard(engine, 'Backend', '#fbbf24')}`;
}
function statCard(n, label, tint) {
  return `<div class="glass stat"><div class="n" style="color:${tint}">${n}</div><div class="l">${label}</div></div>`;
}

/* ------------------------------- session --------------------------------- */
async function loadSession() {
  const res = await fetch('/api/auth/me');
  const out = await res.json();
  ME = out.user;
  renderAccount();
  if (ME) loadMyClaims();
}

function renderAccount() {
  const box = $('#account');
  if (ME) {
    const first = ME.full_name.split(' ')[0];
    box.innerHTML = `
      <span class="chip violet" title="${esc(ME.email)}">👤 ${esc(first)}</span>
      <button class="btn ghost sm" onclick="doLogout()">Sign out</button>`;
  } else {
    box.innerHTML = `<button class="btn sm" onclick="openAuth('login')">Sign in</button>`;
  }
}

function openAuth(mode) {
  AUTH_MODE = mode || 'login';
  const isSignup = AUTH_MODE === 'signup';
  $('#auth-title').textContent = isSignup ? 'Create account' : 'Sign in';
  $('#auth-icon').textContent = isSignup ? '🆕' : '👤';
  $('#auth-name-wrap').style.display = isSignup ? '' : 'none';
  $('#auth-submit').textContent = isSignup ? 'Create account' : 'Sign in';
  $('#auth-switch').textContent = isSignup ? 'I already have an account' : 'Create an account instead';
  $('#auth-error').textContent = '';
  $('#auth-modal').hidden = false;
}
function switchAuth() { openAuth(AUTH_MODE === 'login' ? 'signup' : 'login'); }

async function submitAuth() {
  const email = $('#auth-email').value.trim();
  const password = $('#auth-password').value;
  const name = $('#auth-name').value.trim();
  const isSignup = AUTH_MODE === 'signup';
  if (isSignup && !name) return authError('Please enter your name.');
  if (!email.includes('@')) return authError('Please enter a valid email.');
  if (password.length < 6) return authError('Password needs at least 6 characters.');
  $('#auth-submit').disabled = true;
  try {
    const res = await fetch(`/api/auth/${isSignup ? 'signup' : 'login'}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isSignup ? { name, email, password } : { email, password }),
    });
    const out = await res.json();
    if (!res.ok) return authError(out.error || 'Something went wrong.');
    $('#auth-modal').hidden = true;
    ME = out.user;
    renderAccount();
    loadItems(currentFilter);
    loadMatches();
    showModal(isSignup ? 'Welcome!' : 'Welcome back!', `Signed in as <b>${esc(ME.full_name)}</b>. You can now file reports and verify ownership.`, '👋');
  } catch {
    authError('Could not reach the server.');
  } finally {
    $('#auth-submit').disabled = false;
  }
}
function authError(msg) { $('#auth-error').textContent = msg; }

async function doLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  ME = null;
  renderAccount();
  $('#claims-block').hidden = true;
  loadItems(currentFilter);
  loadMatches();
}

/* ------------------------------- forms ----------------------------------- */
function handleForm(formId, url, successTitle, successText) {
  const form = $(formId);
  const submitBtn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    const data = new FormData(form);
    try {
      const res = await fetch(url, { method: 'POST', body: data });
      const out = await res.json();
      if (!res.ok) {
        if (res.status === 401 && out.login_required) {
          openAuth('login');
          showModal('Sign in required', 'In database mode, reports are tied to real accounts. Please sign in, then submit again.', '🔐');
        } else if (res.status === 409) {
          showModal('Already filed', out.error, '🗂️');
        } else {
          showModal('Something is missing', out.error || 'Please fill the required fields.', '⚠️');
        }
        return;
      }
      form.reset();
      showModal(successTitle, `${successText}<br><br><span class="chip violet">Report ID: ${out.id}</span>
        <span class="chip green">Status: ${out.status}</span>`, '✅');
      loadItems(currentFilter);
      loadMatches();
    } catch {
      showModal('Network error', 'Could not reach the server. Is it still running?', '⚠️');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = submitBtn.id === 'btn-lost' ? 'Submit Lost Report' : 'Submit Found Report';
    }
  });
}

handleForm('#form-lost', '/api/lost', 'Lost report submitted',
  'Your item is now <b>Searching</b>. Check the AI Matches tab for possible matches.');
handleForm('#form-found', '/api/found', 'Found report submitted',
  'The item is now <b>Waiting for Possible Match</b>. The owner will verify through private clues.');

/* ------------------------------ item cards ------------------------------- */
let currentFilter = 'all';

async function loadItems(filter = 'all') {
  currentFilter = filter;
  let url = '/api/items';
  if (filter === 'lost' || filter === 'found') url += `?type=${filter}`;
  const res = await fetch(url);
  const { items } = await res.json();
  const box = $('#items');
  if (!items.length) {
    box.innerHTML = '<div class="empty">No reports yet — be the first to file one!</div>';
    return;
  }
  box.innerHTML = items.map(card).join('');
}

function setFilter(f) {
  currentFilter = f;
  $('#search-q').value = '';
  loadItems(f);
  const names = { all: 'all reports', lost: 'lost reports only', found: 'found items only' };
  $('#filter-label').textContent = `Showing ${names[f]}`;
}

async function doSearch() {
  const q = $('#search-q').value.trim();
  if (!q) { loadItems('all'); return; }
  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
  const { items } = await res.json();
  const box = $('#items');
  box.innerHTML = items.length
    ? items.map(card).join('')
    : '<div class="empty">Nothing matches your search. Try another word.</div>';
}

function card(r) {
  const photo = r.photo
    ? `<img src="${esc(r.photo)}" alt="${esc(r.item_name)}" />`
    : `<img src="https://placehold.co/400x260/141a3a/6b759c?text=No+photo" alt="no photo" />`;
  const dt = r.date_time ? r.date_time.replace('T', ' ') : '—';
  return `<div class="glass card">
    ${photo}
    <div class="between">
      <span class="chip ${r.type === 'lost' ? 'blue' : 'violet'}">${r.type === 'lost' ? '🔍 Lost' : '📷 Found'}</span>
      <span class="chip">${r.id}</span>
    </div>
    <h3>${esc(r.item_name)}</h3>
    <div class="meta">
      <span class="chip">${esc(r.category)}</span>
      <span class="chip">${esc(r.colour)}</span>
      ${r.brand ? `<span class="chip blue">${esc(r.brand)}</span>` : ''}
      ${r.mine ? '<span class="chip green">mine</span>' : ''}
    </div>
    <p>${esc(r.description)}</p>
    <div class="where">📍 ${esc(r.location)}</div>
    <div class="where">🕒 ${dt}</div>
    <div class="between">
      <span class="chip green">${r.status}</span>
      <span class="small dim">contact kept private</span>
    </div>
  </div>`;
}

/* ------------------------------- matches --------------------------------- */
async function loadMatches() {
  const res = await fetch('/api/matches');
  const { matches, ml_active } = await res.json();
  const box = $('#matches');
  if (!matches.length) {
    box.innerHTML = '<div class="empty">No match candidates yet. File at least one lost AND one found report.</div>';
    return;
  }
  box.innerHTML = matches.map((m) => matchCard(m, ml_active)).join('');
}

function matchCard(m, mlActive) {
  const color = m.score >= 65 ? '#34d399' : m.score >= 45 ? '#a78bfa' : '#6b759c';
  const circumference = 2 * Math.PI * 38;
  const dash = circumference - (circumference * m.score) / 100;
  const icons = { ok: '✅', partial: '🟡', bad: '❌' };
  const lostPhoto = m.lost.photo
    ? esc(m.lost.photo)
    : 'https://placehold.co/300x200/8b5cf6/ffffff?text=Lost';
  const foundPhoto = m.found.photo
    ? esc(m.found.photo)
    : 'https://placehold.co/300x200/38bdf8/ffffff?text=Found';
  return `<article class="glass match">
    <div class="match-photos">
      <div class="ph"><img src="${lostPhoto}" alt="lost" /><span class="tag">Lost · ${m.lost.id}</span></div>
      <div class="ph"><img src="${foundPhoto}" alt="found" /><span class="tag blue">Found · ${m.found.id}</span></div>
    </div>
    <div class="match-body">
      <div class="between">
        <div>
          <h3 style="margin:0">${esc(m.lost.item_name)} ↔ ${esc(m.found.item_name)}</h3>
          <div class="small dim">${esc(m.lost.location)} · ${esc(m.found.location)}</div>
        </div>
        <span class="chip ${m.score >= 65 ? 'green' : 'violet'}">${m.score}% match</span>
      </div>
      <div class="row">
        <div class="score-ring">
          <svg width="86" height="86" viewBox="0 0 90 90">
            <circle cx="45" cy="45" r="38" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="7" />
            <circle cx="45" cy="45" r="38" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"
              stroke-dasharray="${circumference}" stroke-dashoffset="${dash}" />
          </svg>
          <div class="v">${m.score}</div>
        </div>
        <div class="small dim">
          <b>${mlActive ? 'Demo Matching (TF-IDF + rules)' : 'Demo Matching (word overlap)'}</b><br />
          ${esc(m.method)}. No image AI is configured — photos are for human comparison.
        </div>
      </div>
      <div class="reasons">
        ${m.reasons.map((r) => `<div class="reason"><span class="ic">${icons[r.ok]}</span>
          <span><b>${esc(r.label)}:</b> ${esc(r.detail)}</span></div>`).join('')}
      </div>
      <div>
        <button class="btn sm primary" onclick='openClaim(${JSON.stringify({ lost: m.lost.id, found: m.found.id })})'>
          🔐 Claim / verify ownership
        </button>
      </div>
    </div>
  </article>`;
}

/* ---------------------- auto-refresh matching results -------------------- */
setInterval(() => {
  const matchesVisible = $('#panel-matches').classList.contains('active');
  if (matchesVisible) {
    loadMatches();
    loadMyClaims();
  }
}, 15000);

/* ------------------------------- claims ---------------------------------- */
async function openClaim(pair) {
  if (!ME) {
    openAuth('login');
    showModal('Sign in required', 'Ownership claims are tied to your account so the owner knows who is claiming.', '🔐');
    return;
  }
  CLAIM_PAIR = pair;
  const res = await fetch(`/api/claims/questions?lost_id=${encodeURIComponent(pair.lost)}`);
  const out = await res.json();
  if (!res.ok) { showModal('Error', out.error || 'Could not load questions.', '⚠️'); return; }
  $('#claim-questions').innerHTML = (out.questions || []).map((q, i) => `
    <div class="f" style="margin-bottom:10px">
      <label>${i + 1}. ${esc(q)}</label>
      <input id="claim-a${i}" data-q="${esc(q)}" placeholder="Your answer…" />
    </div>`).join('');
  $('#claim-error').textContent = '';
  $('#claim-modal').hidden = false;
}
function closeClaim() { $('#claim-modal').hidden = true; }

async function submitClaim() {
  if (!CLAIM_PAIR) return;
  const answers = {};
  $$('#claim-questions input').forEach((inp) => { answers[inp.dataset.q] = inp.value; });
  const res = await fetch('/api/claims', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lost_id: CLAIM_PAIR.lost, found_id: CLAIM_PAIR.found, answers }),
  });
  const out = await res.json();
  if (!res.ok) {
    if (res.status === 401 && out.login_required) { closeClaim(); openAuth('login'); return; }
    $('#claim-error').textContent = out.error || 'Could not submit the claim.';
    return;
  }
  closeClaim();
  const results = (out.results || []).map((r) =>
    `${r.passed ? '✅' : '❌'} ${esc(r.question)}`).join('<br>');
  showModal('Claim submitted', `${esc(out.message)}<br><br>${results}`, out.all_passed ? '🎉' : '🟡');
  loadMyClaims();
}

async function loadMyClaims() {
  if (!ME) { $('#claims-block').hidden = true; return; }
  const res = await fetch('/api/claims/mine');
  const { claims } = await res.json();
  const block = $('#claims-block');
  const list = $('#claims-list');
  if (!claims.length) { block.hidden = true; return; }
  block.hidden = false;
  list.innerHTML = claims.map((c) => claimRow(c)).join('');
}

function claimRow(c) {
  const answers = (c.answers || []).map((a) =>
    `<span class="small">${a.passed ? '✅' : '❌'} ${esc(a.question || '')}</span>`).join('<br>');
  const status = c.status === 'Verified' ? 'green' : c.status === 'Rejected' ? 'red' : 'amber';
  const mineField = c.status === 'Under Review' ? `
    <div class="row mt">
      <button class="btn sm success" onclick="reviewClaim('${c.id}', true)">Approve (verified owner)</button>
      <button class="btn sm danger" onclick="reviewClaim('${c.id}', false)">Reject</button>
    </div>` : '';
  return `<div class="glass" style="text-align:left">
    <div class="between">
      <b>Claim by ${esc(c.claimant_name)}</b>
      <span class="chip ${status}">${esc(c.status)}</span>
    </div>
    <div class="small dim mt8">on report ${esc(c.lost_id)} · vs found ${esc(c.found_id)}</div>
    <div class="mt8">${answers}</div>
    ${mineField}
  </div>`;
}

async function reviewClaim(id, approved) {
  const res = await fetch(`/api/claims/${id}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approved }),
  });
  const out = await res.json();
  if (!res.ok) { showModal('Not allowed', out.error || 'You can only review claims on your own items.', '⚠️'); return; }
  showModal(approved ? 'Claim approved' : 'Claim rejected',
    approved ? 'This claimant is now the verified owner. Arrange a safe public handover.' : 'The claim was rejected. The item stays waiting.', approved ? '✅' : '🚫');
  loadMyClaims();
}

/* -------------------------------- modal ----------------------------------- */
function showModal(title, textHtml, icon = '✅') {
  $('#modal-title').textContent = title;
  $('#modal-text').innerHTML = textHtml;
  $('.big-check').textContent = icon;
  $('#modal').hidden = false;
}
function closeModal() { $('#modal').hidden = true; }

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeModal(); closeClaim(); $('#auth-modal').hidden = true; }
});
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
$('#claim-modal').addEventListener('click', (e) => { if (e.target.id === 'claim-modal') closeClaim(); });
$('#auth-modal').addEventListener('click', (e) => { if (e.target.id === 'auth-modal') ($('#auth-modal').hidden = true); });

/* -------------------------------- misc ------------------------------------ */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/* initial load — reveal the panel the server picked for this route */
show(document.body.dataset.tab || 'home');
loadBanner();
loadSession();
loadItems('all');
loadMatches();
if ((document.body.dataset.tab || 'home') === 'matches') loadMyClaims();
