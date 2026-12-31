import {
  CULTURES, FIGURES, betterElsewhere, conceptsFor, pickName, randomCulture, relatedness, relatednessLabel,
  slugify, uniquenessScore, uniquenessLabel,
} from './engine.js';

const $ = (sel) => document.querySelector(sel);
const CIRC = 2 * Math.PI * 50;
const CACHE_HOURS = 24;

const els = {
  form: $('#name-form'),
  prompt: $('#prompt'),
  hint: $('#concept-hint'),
  chips: $('#culture-chips'),
  randomBtn: $('#random-btn'),
  empty: $('#empty-state'),
  emptyCta: $('#empty-cta'),
  result: $('#result'),
  name: $('#result-name'),
  slug: $('#result-slug'),
  culture: $('#result-culture'),
  desc: $('#result-desc'),
  uniq: $('#uniq-score'),
  rel: $('#rel-score'),
  elsewhere: $('#elsewhere'),
  again: $('#again-btn'),
  save: $('#save-btn'),
  copy: $('#copy-btn'),
  shortlistWrap: $('#shortlist-wrap'),
  shortlist: $('#shortlist'),
  historyWrap: $('#history-wrap'),
  history: $('#history'),
};

const state = {
  culture: CULTURES[0].id,
  lastMode: null,          // { prompt, culture|null }
  shown: new Set(),        // names shown for the current prompt
  shownFor: null,
  current: null,           // { figure, prompt, relatedness }
  history: [],
  shortlist: loadShortlist(),
  uniqToken: 0,
};

const cultureLabel = (id) => CULTURES.find(c => c.id === id)?.label ?? id;

/* ---------- culture chips ---------- */
function renderChips() {
  els.chips.setAttribute('role', 'radiogroup');
  els.chips.setAttribute('aria-label', 'Mythology');
  els.chips.innerHTML = '';
  for (const c of CULTURES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = c.label;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(c.id === state.culture));
    b.tabIndex = c.id === state.culture ? 0 : -1;
    b.dataset.id = c.id;
    els.chips.appendChild(b);
  }
}

els.chips.addEventListener('click', (e) => {
  const b = e.target.closest('.chip');
  if (!b) return;
  selectCulture(b.dataset.id, true);
});

els.chips.addEventListener('keydown', (e) => {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const i = CULTURES.findIndex(c => c.id === state.culture);
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
  const next = CULTURES[(i + step + CULTURES.length) % CULTURES.length];
  selectCulture(next.id, true);
});

function selectCulture(id, focus) {
  state.culture = id;
  for (const b of els.chips.children) {
    const on = b.dataset.id === id;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  }
}

/* ---------- live concept hint ---------- */
let hintTimer;
els.prompt.addEventListener('input', () => {
  clearTimeout(hintTimer);
  els.hint.classList.remove('warn');
  hintTimer = setTimeout(updateHint, 200);
});

function updateHint() {
  const text = els.prompt.value.trim();
  if (!text) { els.hint.textContent = ''; return; }
  const { weights } = conceptsFor(text);
  const top = Object.entries(weights).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t]) => t);
  if (!top.length) {
    els.hint.textContent = 'No themes spotted yet. Try words like cache, auth, search, payments or deploy.';
    return;
  }
  els.hint.innerHTML = 'Themes: ' + top.map(t => `<span class="concept">${t}</span>`).join(' ');
}

/* ---------- generation ---------- */
els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const prompt = els.prompt.value.trim();
  if (!prompt) {
    els.prompt.classList.remove('shake');
    void els.prompt.offsetWidth;
    els.prompt.classList.add('shake');
    els.hint.classList.add('warn');
    els.hint.textContent = 'Tell ren what you’re naming first, or hit “Surprise me”.';
    els.prompt.focus();
    return;
  }
  generate({ prompt, culture: state.culture });
});

els.randomBtn.addEventListener('click', () => {
  generate({ prompt: els.prompt.value.trim(), culture: null });
});

els.again.addEventListener('click', () => {
  if (state.lastMode) generate(state.lastMode);
});

els.emptyCta.addEventListener('click', () => {
  els.prompt.focus();
  els.prompt.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

function generate(mode) {
  if (els.hint.classList.contains('warn')) { els.hint.classList.remove('warn'); updateHint(); }
  const key = `${mode.prompt}::${mode.culture ?? '*'}`;
  if (state.shownFor !== key) { state.shown = new Set(); state.shownFor = key; }
  state.lastMode = mode;

  // "Surprise me" skips the selector: roll a culture, but if a prompt is given,
  // search every culture so the pick still fits.
  const culture = mode.culture ?? (mode.prompt ? null : randomCulture());
  const pick = pickName({ prompt: mode.prompt, culture, exclude: state.shown });
  state.shown.add(pick.figure.n);

  const entry = { figure: pick.figure, prompt: mode.prompt, relatedness: pick.relatedness };
  if (mode.culture && mode.prompt) {
    entry.elsewhere = betterElsewhere(mode.prompt, {
      culture: mode.culture, score: pick.relatedness.score, exclude: state.shown,
    });
  }
  show(entry);
  state.history.unshift(entry);
  state.history = state.history.slice(0, 12);
  renderHistory();
}

function show(entry) {
  state.current = entry;
  const { figure: f, relatedness: r, prompt } = entry;
  const slug = slugify(f.n);

  els.empty.hidden = true;
  els.result.hidden = false;
  els.result.classList.remove('pop');
  void els.result.offsetWidth;
  els.result.classList.add('pop');

  els.culture.textContent = cultureLabel(f.c);
  els.name.textContent = f.n;
  els.name.classList.toggle('long', f.n.length > 9 && f.n.length <= 12);
  els.name.classList.toggle('xlong', f.n.length > 12);
  els.slug.textContent = slug;
  els.desc.textContent = f.d;
  els.copy.querySelector('.copy-label').textContent = 'Copy';

  // relatedness
  let detail;
  if (!prompt) {
    detail = 'Add a description to see how well it fits.';
  } else if (r.score === null) {
    detail = 'We couldn’t spot themes in your description, so this one’s on instinct.';
  } else if (r.matched.length || r.story?.length) {
    const chips = (xs) => xs.map(t => `<span class="concept">${escapeHtml(t)}</span>`).join(' ');
    const bits = [];
    if (r.matched.length) bits.push('Shares: ' + chips(r.matched.slice(0, 4)));
    if (r.story?.length) bits.push('Its story mentions: ' + chips(r.story.slice(0, 3)));
    detail = bits.join('<br>');
  } else {
    detail = 'No shared themes, but sometimes contrast is the point.';
  }
  setScore(els.rel, r.score, relatednessLabel(r.score), detail);
  renderElsewhere(entry);

  updateSaveBtn();
  checkUniqueness(slug);

  if (window.matchMedia('(max-width: 880px)').matches) {
    els.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function setScore(el, score, label, detailHtml) {
  el.classList.remove('loading');
  const fill = el.querySelector('.fill');
  const value = el.querySelector('.gauge-value');
  if (score === null || score === undefined) {
    fill.style.strokeDashoffset = CIRC;
    fill.style.opacity = '0';
    value.textContent = '–';
    el.dataset.tier = '';
  } else {
    fill.style.opacity = '1';
    fill.style.strokeDashoffset = CIRC * (1 - score / 100);
    value.textContent = score;
    el.dataset.tier = score >= 60 ? 'high' : score >= 30 ? 'mid' : 'low';
  }
  el.querySelector('.score-label').textContent = label;
  el.querySelector('.score-detail').innerHTML = detailHtml;
}

// When the chosen mythology only has a loose fit, point to a closer one.
function renderElsewhere(entry) {
  const alt = entry.elsewhere;
  els.elsewhere.hidden = !alt;
  els.elsewhere.innerHTML = '';
  if (!alt) return;
  const p = document.createElement('p');
  p.textContent = `${cultureLabel(entry.figure.c)} doesn’t have a close match. Closer fit in ${cultureLabel(alt.f.c)}:`;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.innerHTML = `${escapeHtml(alt.f.n)} <small>${alt.r.score}% related</small>`;
  b.addEventListener('click', () => {
    selectCulture(alt.f.c, false);
    const mode = { prompt: entry.prompt, culture: alt.f.c };
    state.lastMode = mode;
    state.shownFor = `${mode.prompt}::${mode.culture}`;
    state.shown = new Set([alt.f.n]);
    const next = { figure: alt.f, prompt: entry.prompt, relatedness: alt.r };
    show(next);
    state.history.unshift(next);
    state.history = state.history.slice(0, 12);
    renderHistory();
  });
  els.elsewhere.append(p, b);
}

/* ---------- uniqueness (GitHub + npm) ---------- */
async function checkUniqueness(slug) {
  const token = ++state.uniqToken;
  els.uniq.classList.add('loading');
  els.uniq.dataset.tier = '';
  els.uniq.querySelector('.fill').style.opacity = '1';
  els.uniq.querySelector('.gauge-value').textContent = '';
  els.uniq.querySelector('.score-label').textContent = 'Checking…';
  els.uniq.querySelector('.score-detail').textContent = 'Counting GitHub repos and npm packages';

  const counts = await getCounts(slug);
  if (token !== state.uniqToken) return; // a newer name is on screen

  const score = uniquenessScore(counts);
  const fmt = (n) => n.toLocaleString();
  const parts = [];
  const ghUrl = `https://github.com/search?type=repositories&q=${encodeURIComponent(slug + ' in:name')}`;
  if (counts.github !== null) parts.push(`<a href="${ghUrl}" target="_blank" rel="noopener">${fmt(counts.github)} GitHub repos</a>`);
  else parts.push('GitHub busy (rate limit), try again in a minute');
  if (counts.npm !== null) parts.push(`${fmt(counts.npm)} npm packages`);
  else parts.push('npm unreachable');
  if (counts.npmExact) parts.push(`<code>${slug}</code> is taken on npm`);
  else if (counts.npmExact === false) parts.push(`<code>${slug}</code> is free on npm`);

  setScore(els.uniq, score, uniquenessLabel(score), parts.join(' · '));
}

async function getCounts(slug) {
  const cacheKey = `ren:u:${slug}`;
  try {
    const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
    if (cached && Date.now() - cached.t < CACHE_HOURS * 3600e3 && cached.d.github !== null && cached.d.npm !== null) {
      return cached.d;
    }
  } catch { /* ignore */ }

  const [github, npm] = await Promise.all([githubCount(slug), npmCount(slug)]);
  const d = { github, npm: npm?.total ?? null, npmExact: npm?.exact ?? null };
  try { localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), d })); } catch { /* ignore */ }
  return d;
}

async function githubCount(slug) {
  try {
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(slug)}+in:name&per_page=1`;
    const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
    if (!res.ok) return null;
    const json = await res.json();
    return typeof json.total_count === 'number' ? json.total_count : null;
  } catch { return null; }
}

async function npmCount(slug) {
  try {
    const res = await fetch(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(slug)}&size=20`);
    if (!res.ok) return null;
    const json = await res.json();
    const exact = (json.objects || []).some(o => o.package?.name === slug);
    return { total: json.total ?? 0, exact };
  } catch { return null; }
}

/* ---------- copy, shortlist, history ---------- */
els.copy.addEventListener('click', async () => {
  if (!state.current) return;
  const label = els.copy.querySelector('.copy-label');
  try {
    await navigator.clipboard.writeText(state.current.figure.n);
    label.textContent = 'Copied!';
  } catch {
    label.textContent = 'Press ⌘C';
  }
  setTimeout(() => { label.textContent = 'Copy'; }, 1600);
});

els.save.addEventListener('click', () => {
  if (!state.current) return;
  const f = state.current.figure;
  const i = state.shortlist.findIndex(s => s.n === f.n);
  if (i >= 0) state.shortlist.splice(i, 1);
  else state.shortlist.push({ n: f.n, prompt: state.current.prompt });
  saveShortlist();
  renderShortlist();
  updateSaveBtn();
});

function updateSaveBtn() {
  const on = !!state.current && state.shortlist.some(s => s.n === state.current.figure.n);
  els.save.setAttribute('aria-pressed', String(on));
  els.save.textContent = on ? '★ On your shortlist' : 'Add to shortlist';
}

function loadShortlist() {
  try { return JSON.parse(localStorage.getItem('ren:shortlist') || '[]'); } catch { return []; }
}
function saveShortlist() {
  try { localStorage.setItem('ren:shortlist', JSON.stringify(state.shortlist)); } catch { /* ignore */ }
}

function restore(name, prompt) {
  const figure = FIGURES.find(f => f.n === name);
  if (!figure) return;
  show({ figure, prompt, relatedness: relatedness(figure, conceptsFor(prompt)) });
}

function chipFor(name, prompt, extra = '') {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip';
  b.innerHTML = `${escapeHtml(name)}${extra}`;
  b.addEventListener('click', () => restore(name, prompt));
  li.appendChild(b);
  return li;
}

function renderShortlist() {
  els.shortlist.innerHTML = '';
  for (const s of state.shortlist) els.shortlist.appendChild(chipFor(s.n, s.prompt));
  els.shortlistWrap.hidden = state.shortlist.length === 0;
}

function renderHistory() {
  els.history.innerHTML = '';
  for (const h of state.history.slice(1)) {
    els.history.appendChild(chipFor(h.figure.n, h.prompt, `<small>${escapeHtml(cultureLabel(h.figure.c))}</small>`));
  }
  els.historyWrap.hidden = state.history.length < 2;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- init ---------- */
renderChips();
renderShortlist();
