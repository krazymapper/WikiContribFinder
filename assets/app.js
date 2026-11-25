// Interface : lit shared/config.js et assets/core.js, manipule le DOM.
import { APP, PROJECTS, TEXTS } from '../shared/config.js';
import {
  UserError, normalizeUsername, normalizeHost, fetchCreations, fetchRedirectIds,
  categorize, toCsv, filterSort, formatInt,
} from './core.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  for (const k of kids) n.append(k);
  return n;
};

const state = { result: null, tab: 'regular', user: '', host: '' };
const TABS = [
  { id: 'regular', label: 'Créations' },
  { id: 'translations', label: 'Traductions' },
  { id: 'redirects', label: 'Devenues redirections' },
];

const dateFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });

function init() {
  $('about').textContent = TEXTS.about;
  $('method').textContent = TEXTS.method;
  $('limits').textContent = TEXTS.limits;
  $('repo').href = APP.repo;
  for (const p of PROJECTS) $('project').append(el('option', { value: p.host, textContent: p.label }));

  $('theme').addEventListener('click', () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('wcf-theme', t); } catch { /* stockage indisponible */ }
  });
  $('search').addEventListener('submit', (e) => { e.preventDefault(); run(); });
  $('q').addEventListener('input', renderPanel);
  $('sort').addEventListener('change', renderPanel);
  $('csv').addEventListener('click', exportCsv);
  $('share').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); setStatus('Lien copié.'); }
    catch { setStatus('Copie impossible : copiez l’adresse dans la barre du navigateur.'); }
  });

  // Recherche partageable : ?user=…&project=…
  const sp = new URLSearchParams(location.search);
  if (sp.get('user')) {
    $('user').value = sp.get('user');
    if (sp.get('project')) {
      const h = sp.get('project');
      if (![...$('project').options].some((o) => o.value === h)) $('project').append(el('option', { value: h, textContent: h }));
      $('project').value = h;
    }
    if (sp.has('ns')) $('ns').value = sp.get('ns');
    run();
  }
}

function setStatus(msg, kind = '') {
  const s = $('status');
  s.className = kind;
  s.textContent = msg;
}

function namespaceFor(host) {
  const v = $('ns').value;
  if (v === 'auto') return PROJECTS.find((p) => p.host === host)?.namespace ?? 0;
  return v === '' ? null : Number(v);
}

async function run() {
  let user, host;
  try {
    user = normalizeUsername($('user').value);
    host = normalizeHost($('project').value);
  } catch (e) {
    setStatus(e.message, 'err');
    $('user').focus();
    return;
  }
  const btn = $('go');
  btn.disabled = true;
  $('resultats').hidden = true;
  setStatus('Recherche en cours…', 'busy');
  try {
    const ns = namespaceFor(host);
    const { items, truncated } = await fetchCreations({
      username: user, host, namespace: ns,
      onProgress: (n) => setStatus(`Recherche en cours… ${formatInt(n)} pages trouvées`, 'busy'),
    });
    setStatus('Vérification des redirections…', 'busy');
    const redirects = items.length ? await fetchRedirectIds({
      host, pageids: items.map((i) => i.pageid),
      onProgress: (d, t) => setStatus(`Vérification des redirections… ${formatInt(d)} / ${formatInt(t)}`, 'busy'),
    }) : new Set();
    state.result = { ...categorize(items, host, redirects), truncated };
    state.user = user;
    state.host = host;
    state.tab = 'regular';
    const sp = new URLSearchParams({ user, project: host });
    if ($('ns').value !== 'auto') sp.set('ns', $('ns').value);
    history.replaceState(null, '', `?${sp}`);
    setStatus(items.length ? '' : `Aucune page créée par « ${user} » dans cet espace de noms.`);
    renderResults();
  } catch (e) {
    setStatus(e instanceof UserError ? e.message : `Échec de la recherche : ${e.message} Réessayez dans un instant.`, 'err');
  } finally {
    btn.disabled = false;
  }
}

function renderResults() {
  const r = state.result;
  if (!r || (r.stats.total === 0 && r.stats.redirects === 0)) return;
  $('res-title').textContent = `${state.user} — ${state.host}`;
  const warn = $('warn');
  warn.hidden = !r.truncated;
  warn.textContent = r.truncated
    ? 'Résultat tronqué : la limite de pages consultées a été atteinte. Les créations les plus anciennes manquent.'
    : '';
  const stats = $('stats');
  stats.replaceChildren();
  const share = r.stats.total ? Math.round((r.stats.translations / r.stats.total) * 1000) / 10 : 0;
  for (const [k, v] of [
    ['Pages créées', formatInt(r.stats.total)],
    ['Créations directes', formatInt(r.stats.regular)],
    ['Traductions', `${formatInt(r.stats.translations)} (${String(share).replace('.', ',')} %)`],
    ['Devenues redirections', formatInt(r.stats.redirects)],
  ]) stats.append(el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })));
  renderTabs();
  renderPanel();
  $('resultats').hidden = false;
  $('resultats').focus();
}

function renderTabs() {
  const box = $('tabs');
  box.replaceChildren();
  for (const t of TABS) {
    const b = el('button', {
      type: 'button', role: 'tab', id: `tab-${t.id}`,
      textContent: `${t.label} (${formatInt(state.result[t.id].length)})`,
    });
    b.setAttribute('aria-selected', String(state.tab === t.id));
    b.tabIndex = state.tab === t.id ? 0 : -1;
    b.addEventListener('click', () => { state.tab = t.id; renderTabs(); renderPanel(); $(`tab-${t.id}`).focus(); });
    b.addEventListener('keydown', (e) => {
      const i = TABS.findIndex((x) => x.id === state.tab);
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      state.tab = TABS[(i + d + TABS.length) % TABS.length].id;
      renderTabs(); renderPanel(); $(`tab-${state.tab}`).focus();
    });
    box.append(b);
  }
  $('panel').setAttribute('aria-labelledby', `tab-${state.tab}`);
}

function renderPanel() {
  const panel = $('panel');
  if (!state.result) return;
  const list = filterSort(state.result[state.tab], { query: $('q').value, sort: $('sort').value });
  if (!list.length) {
    panel.replaceChildren(el('p', { className: 'empty', textContent: 'Aucune page dans cette catégorie.' }));
    return;
  }
  const ol = el('ol', { className: 'list' });
  for (const c of list) {
    const meta = [dateFmt.format(new Date(c.timestamp))];
    if (c.size !== null) meta.push(`${formatInt(c.size)} octets à la création`);
    ol.append(el('li', {},
      el('a', { href: c.url, target: '_blank', rel: 'noopener', textContent: c.title }),
      el('span', { className: 'meta', textContent: meta.join(' · ') }),
      c.comment ? el('span', { className: 'cmt', textContent: c.comment }) : '',
    ));
  }
  panel.replaceChildren(ol);
}

function exportCsv() {
  if (!state.result) return;
  const blob = new Blob([toCsv(state.result)], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `creations_${state.user.replace(/\W+/g, '_')}_${state.host}.csv` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

init();
