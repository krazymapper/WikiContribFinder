// Logique pure, sans DOM : testée par tests/core.test.js.
import { isAllowedHost, TRANSLATION_TAGS, LIMITS, API_USER_AGENT } from '../shared/config.js';

export class UserError extends Error {}

export function normalizeUsername(raw) {
  const u = String(raw ?? '').trim().replace(/_/g, ' ').replace(/\s+/g, ' ');
  if (!u) throw new UserError("Indiquez un nom d'utilisateur.");
  if (u.length > 255 || /[|#<>[\]{}]/.test(u)) throw new UserError("Nom d'utilisateur invalide.");
  return u;
}

export function normalizeHost(raw) {
  const h = String(raw ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (h === 'wikidata.org') return 'www.wikidata.org';
  if (!isAllowedHost(h)) throw new UserError(`Projet non autorisé : « ${h || '(vide)'} ». Seuls les projets Wikimedia sont acceptés.`);
  return h;
}

export function buildContribsParams({ username, namespace, cont }) {
  const p = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    origin: '*',
    list: 'usercontribs',
    ucuser: username,
    ucshow: 'new',
    uclimit: String(LIMITS.perRequest),
    ucprop: 'ids|title|timestamp|comment|tags|sizediff',
    ucdir: 'older',
  });
  if (namespace !== null && namespace !== undefined && namespace !== '') p.set('ucnamespace', String(namespace));
  if (cont) for (const [k, v] of Object.entries(cont)) p.set(k, v);
  return p;
}

export function isTranslation(item) {
  const tags = Array.isArray(item?.tags) ? item.tags : [];
  return tags.some((t) => TRANSLATION_TAGS.includes(t));
}

export function articleUrl(host, title) {
  return `https://${host}/wiki/${encodeURIComponent(String(title).replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%3A/g, ':')}`;
}

export const RETRY = { attempts: 4, baseMs: 1500, maxMs: 20000 };
const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Délai avant nouvel essai : Retry-After (secondes) si fourni, sinon exponentiel. */
export function retryDelay(attempt, retryAfter) {
  const s = Number(retryAfter);
  const ms = Number.isFinite(s) && s > 0 ? s * 1000 : RETRY.baseMs * 2 ** attempt;
  return Math.min(ms, RETRY.maxMs);
}

async function getJson(fetchImpl, host, params, sleep = defaultSleep) {
  let res;
  for (let attempt = 0; ; attempt++) {
    res = await fetchImpl(`https://${host}/w/api.php?${params}`, {
      headers: { 'Api-User-Agent': API_USER_AGENT },
    });
    // 429 (trop de requêtes) et 503 (surcharge) : on patiente puis on réessaie.
    if ((res.status === 429 || res.status === 503) && attempt < RETRY.attempts - 1) {
      await sleep(retryDelay(attempt, res.headers?.get?.('retry-after')));
      continue;
    }
    break;
  }
  if (!res.ok) {
    throw new Error(res.status === 429
      ? "L'API Wikimedia limite le nombre de requêtes (429)."
      : `L'API Wikimedia a répondu ${res.status}.`);
  }
  const data = await res.json();
  if (data.error) {
    if (data.error.code === 'baduser_ucuser' || data.error.code === 'baduser') {
      throw new UserError("Ce nom d'utilisateur n'est pas valide sur ce projet.");
    }
    throw new Error(data.error.info || 'Erreur inconnue de l’API.');
  }
  return data;
}

/** Récupère toutes les créations, page après page. */
export async function fetchCreations({ username, host, namespace = 0, fetchImpl = fetch, onProgress, maxPages = LIMITS.maxPages, sleep = defaultSleep }) {
  const items = [];
  let cont = null;
  let pages = 0;
  do {
    const data = await getJson(fetchImpl, host, buildContribsParams({ username, namespace, cont }), sleep);
    items.push(...(data.query?.usercontribs ?? []));
    cont = data.continue ? { ...data.continue } : null;
    pages += 1;
    onProgress?.(items.length);
  } while (cont && pages < maxPages);
  return { items, truncated: Boolean(cont) };
}

/** Marque les pages devenues redirections (prop=info), par lots de 50 pageids. */
export async function fetchRedirectIds({ host, pageids, fetchImpl = fetch, sleep = defaultSleep, onProgress }) {
  const redirects = new Set();
  for (let i = 0; i < pageids.length; i += LIMITS.infoBatch) {
    const batch = pageids.slice(i, i + LIMITS.infoBatch);
    const p = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', prop: 'info', pageids: batch.join('|') });
    const data = await getJson(fetchImpl, host, p, sleep);
    for (const pg of data.query?.pages ?? []) if (pg.redirect) redirects.add(pg.pageid);
    onProgress?.(Math.min(i + LIMITS.infoBatch, pageids.length), pageids.length);
  }
  return redirects;
}

export function categorize(items, host, redirectIds = new Set()) {
  const out = { regular: [], translations: [], redirects: [] };
  const seen = new Set();
  for (const it of items) {
    if (seen.has(it.pageid)) continue; // garde-fou : une création par page
    seen.add(it.pageid);
    const c = {
      title: it.title,
      pageid: it.pageid,
      timestamp: it.timestamp,
      comment: it.comment || '',
      tags: it.tags || [],
      size: typeof it.sizediff === 'number' ? it.sizediff : null,
      isTranslation: isTranslation(it),
      url: articleUrl(host, it.title),
    };
    if (redirectIds.has(it.pageid)) out.redirects.push(c);
    else if (c.isTranslation) out.translations.push(c);
    else out.regular.push(c);
  }
  return {
    ...out,
    stats: {
      total: out.regular.length + out.translations.length,
      regular: out.regular.length,
      translations: out.translations.length,
      redirects: out.redirects.length,
    },
  };
}

// ---- Export CSV (séparateur « ; », BOM UTF-8, protection contre l'injection de formules)
export function csvCell(v) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(result) {
  const header = ['type', 'titre', 'date_creation', 'octets', 'balises', 'url'];
  const rows = [
    ...result.regular.map((c) => ['création', c]),
    ...result.translations.map((c) => ['traduction', c]),
    ...result.redirects.map((c) => ['redirection', c]),
  ].map(([t, c]) => [t, c.title, c.timestamp, c.size ?? '', c.tags.join(','), c.url]);
  return '﻿' + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n') + '\r\n';
}

// ---- Tri et filtre insensibles aux accents
export function fold(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function filterSort(list, { query = '', sort = 'date-desc' } = {}) {
  const q = fold(query.trim());
  const out = q ? list.filter((c) => fold(c.title).includes(q)) : list.slice();
  const coll = new Intl.Collator('fr', { sensitivity: 'base' });
  const cmp = {
    'date-desc': (a, b) => b.timestamp.localeCompare(a.timestamp),
    'date-asc': (a, b) => a.timestamp.localeCompare(b.timestamp),
    'title': (a, b) => coll.compare(a.title, b.title),
  }[sort] || (() => 0);
  return out.sort(cmp);
}

export function formatInt(n) {
  return new Intl.NumberFormat('fr-FR').format(n);
}
