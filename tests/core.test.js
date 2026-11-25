import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedHost, TRANSLATION_TAGS, LIMITS } from '../shared/config.js';
import {
  UserError, normalizeUsername, normalizeHost, buildContribsParams, isTranslation,
  categorize, toCsv, csvCell, filterSort, fetchCreations, fetchRedirectIds, articleUrl,
} from '../assets/core.js';

test('liste blanche : hôtes Wikimedia acceptés, le reste refusé (anti-SSRF)', () => {
  for (const h of ['fr.wikipedia.org', 'fon.wikipedia.org', 'zh-min-nan.wikipedia.org', 'www.wikidata.org', 'commons.wikimedia.org', 'fr.wiktionary.org']) {
    assert.ok(isAllowedHost(h), h);
  }
  for (const h of ['169.254.169.254', 'localhost', 'evil.com', 'fr.wikipedia.org.evil.com', 'fr.wikipedia.org/w', 'x@evil.com', '', null]) {
    assert.equal(isAllowedHost(h), false, String(h));
  }
});

test('normalizeHost corrige wikidata.org et rejette les URL forgées', () => {
  assert.equal(normalizeHost('wikidata.org'), 'www.wikidata.org');
  assert.equal(normalizeHost('https://FR.wikipedia.org/wiki/X'), 'fr.wikipedia.org');
  assert.throws(() => normalizeHost('169.254.169.254/latest/meta-data?x='), UserError);
});

test('normalizeUsername', () => {
  assert.equal(normalizeUsername('  Abla_Exemple  '), 'Abla Exemple');
  assert.throws(() => normalizeUsername('   '), UserError);
  assert.throws(() => normalizeUsername('a|b'), UserError);
});

test('paramètres usercontribs : créations seulement, espace de noms, continuation', () => {
  const p = buildContribsParams({ username: 'Bio Exemple', namespace: 0, cont: { uccontinue: '20200101|5', continue: '-||' } });
  assert.equal(p.get('ucshow'), 'new');
  assert.equal(p.get('ucnamespace'), '0');
  assert.equal(p.get('uclimit'), String(LIMITS.perRequest));
  assert.equal(p.get('uccontinue'), '20200101|5');
  assert.match(p.get('ucprop'), /tags/);
  assert.equal(buildContribsParams({ username: 'x', namespace: null }).has('ucnamespace'), false);
});

test('détection des traductions par balises vérifiées uniquement', () => {
  assert.deepEqual(TRANSLATION_TAGS, ['contenttranslation', 'contenttranslation-v2', 'sectiontranslation']);
  assert.ok(isTranslation({ tags: ['contenttranslation', 'mobile edit'] }));
  assert.ok(isTranslation({ tags: ['contenttranslation-v2'] }));
  assert.equal(isTranslation({ tags: ['cx'] }), false); // balise inexistante
  assert.equal(isTranslation({ tags: [], comment: 'created by translating' }), false);
  assert.equal(isTranslation({}), false);
});

const sample = [
  { pageid: 1, title: 'Ouidah', timestamp: '2024-03-01T10:00:00Z', tags: [], sizediff: 1200, comment: 'Création' },
  { pageid: 2, title: 'Écrevisse', timestamp: '2024-05-01T10:00:00Z', tags: ['contenttranslation-v2'], sizediff: 3400 },
  { pageid: 3, title: 'Abomey', timestamp: '2023-01-01T10:00:00Z', tags: ['contenttranslation'], sizediff: 900 },
  { pageid: 4, title: 'Ancien titre', timestamp: '2022-01-01T10:00:00Z', tags: [], sizediff: 40 },
  { pageid: 1, title: 'Ouidah', timestamp: '2024-03-01T10:00:00Z', tags: [] }, // doublon
];

test('categorize : comptages calculés à la main', () => {
  const r = categorize(sample, 'fr.wikipedia.org', new Set([4]));
  assert.deepEqual(r.stats, { total: 3, regular: 1, translations: 2, redirects: 1 });
  assert.equal(r.regular[0].url, 'https://fr.wikipedia.org/wiki/Ouidah');
});

test('articleUrl encode les caractères spéciaux mais garde : et /', () => {
  assert.equal(articleUrl('fr.wikipedia.org', 'Bénin/Histoire : 1960'), 'https://fr.wikipedia.org/wiki/B%C3%A9nin/Histoire_:_1960');
});

test('CSV : BOM, point-virgule, protection contre les formules', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('-2+3'), "'-2+3");
  assert.equal(csvCell('a;b'), '"a;b"');
  assert.equal(csvCell('dit "oui"'), '"dit ""oui"""');
  const csv = toCsv(categorize(sample, 'fr.wikipedia.org', new Set([4])));
  assert.ok(csv.startsWith('﻿type;titre;'));
  assert.equal(csv.trim().split('\r\n').length, 5); // en-tête + 4 pages uniques
});

test('filtre insensible aux accents et tri par titre en français', () => {
  const r = categorize(sample, 'fr.wikipedia.org');
  const all = [...r.regular, ...r.translations];
  assert.deepEqual(filterSort(all, { query: 'ecrev' }).map((c) => c.title), ['Écrevisse']);
  assert.deepEqual(filterSort(all, { sort: 'title' }).map((c) => c.title), ['Abomey', 'Ancien titre', 'Écrevisse', 'Ouidah']);
  assert.equal(filterSort(all, { sort: 'date-desc' })[0].title, 'Écrevisse');
});

function fakeFetch(pages) {
  const calls = [];
  const fn = async (url, opts) => {
    calls.push({ url: new URL(url), opts });
    const i = calls.length - 1;
    return { ok: true, json: async () => pages[i] };
  };
  fn.calls = calls;
  return fn;
}

test('pagination complète, en-tête Api-User-Agent, pas de troncature', async () => {
  const f = fakeFetch([
    { query: { usercontribs: [sample[0]] }, continue: { uccontinue: 'A', continue: '-||' } },
    { query: { usercontribs: [sample[1]] } },
  ]);
  const { items, truncated } = await fetchCreations({ username: 'x', host: 'fr.wikipedia.org', fetchImpl: f });
  assert.equal(items.length, 2);
  assert.equal(truncated, false);
  assert.equal(f.calls[1].url.searchParams.get('uccontinue'), 'A');
  assert.match(f.calls[0].opts.headers['Api-User-Agent'], /^WikiContribFinder\//);
  assert.equal(f.calls[0].url.host, 'fr.wikipedia.org');
});

test('troncature signalée quand la limite de pages est atteinte', async () => {
  const page = { query: { usercontribs: [sample[0]] }, continue: { uccontinue: 'A' } };
  const { truncated } = await fetchCreations({ username: 'x', host: 'fr.wikipedia.org', fetchImpl: fakeFetch([page, page]), maxPages: 2 });
  assert.equal(truncated, true);
});

test('erreur API : utilisateur invalide → UserError', async () => {
  const f = fakeFetch([{ error: { code: 'baduser_ucuser', info: 'Invalid' } }]);
  await assert.rejects(fetchCreations({ username: 'x', host: 'fr.wikipedia.org', fetchImpl: f }), UserError);
});

test('redirections détectées par lots de 50', async () => {
  const ids = Array.from({ length: 120 }, (_, i) => i + 1);
  const f = fakeFetch([
    { query: { pages: [{ pageid: 7, redirect: true }, { pageid: 8 }] } },
    { query: { pages: [{ pageid: 60, redirect: true }] } },
    { query: { pages: [] } },
  ]);
  const set = await fetchRedirectIds({ host: 'fr.wikipedia.org', pageids: ids, fetchImpl: f });
  assert.equal(f.calls.length, 3);
  assert.deepEqual([...set], [7, 60]);
});

test('429 : nouvel essai après Retry-After, puis succès', async () => {
  const waits = [];
  let n = 0;
  const f = async () => {
    n += 1;
    if (n === 1) return { ok: false, status: 429, headers: { get: () => '2' }, json: async () => ({}) };
    return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({ query: { usercontribs: [sample[0]] } }) };
  };
  const { items } = await fetchCreations({ username: 'x', host: 'fr.wikipedia.org', fetchImpl: f, sleep: async (ms) => waits.push(ms) });
  assert.equal(items.length, 1);
  assert.deepEqual(waits, [2000]);
});

test('429 persistant : abandon après le nombre maximal d’essais', async () => {
  const waits = [];
  const f = async () => ({ ok: false, status: 429, headers: { get: () => null }, json: async () => ({}) });
  await assert.rejects(
    fetchCreations({ username: 'x', host: 'fr.wikipedia.org', fetchImpl: f, sleep: async (ms) => waits.push(ms) }),
    /429/,
  );
  assert.deepEqual(waits, [1500, 3000, 6000]);
});
