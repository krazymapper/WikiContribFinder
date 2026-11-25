// Source de vérité unique : projets, espaces de noms, balises de traduction, textes.
// Lue par l'interface (assets/app.js) et par les tests (tests/*.test.js).

export const APP = {
  name: 'WikiContrib Finder',
  version: '2.0.0',
  repo: 'https://github.com/krazymapper/wikicontribfinder',
};

// En-tête Api-User-Agent : les navigateurs interdisent de modifier User-Agent,
// la politique Wikimedia recommande alors Api-User-Agent.
// Source : https://foundation.wikimedia.org/wiki/Policy:User-Agent_policy (checked_on 2026-11-25)
export const API_USER_AGENT = `WikiContribFinder/${APP.version} (${APP.repo})`;

// Projets proposés dans la liste. N'importe quel autre hôte doit passer isAllowedHost().
export const PROJECTS = [
  { host: 'fr.wikipedia.org', label: 'Wikipédia en français', namespace: 0 },
  { host: 'en.wikipedia.org', label: 'Wikipédia en anglais', namespace: 0 },
  { host: 'yo.wikipedia.org', label: 'Wikipédia en yoruba', namespace: 0 },
  { host: 'fon.wikipedia.org', label: 'Wikipédia en fon', namespace: 0 },
  { host: 'ha.wikipedia.org', label: 'Wikipédia en haoussa', namespace: 0 },
  { host: 'es.wikipedia.org', label: 'Wikipédia en espagnol', namespace: 0 },
  { host: 'de.wikipedia.org', label: 'Wikipédia en allemand', namespace: 0 },
  { host: 'www.wikidata.org', label: 'Wikidata (éléments)', namespace: 0 },
  { host: 'commons.wikimedia.org', label: 'Wikimedia Commons (fichiers)', namespace: 6 },
];

// Liste blanche des hôtes Wikimedia (anti-SSRF côté serveur dans l'ancienne version,
// garde-fou contre les URL forgées côté navigateur dans celle-ci).
const FAMILY_RE = /^[a-z0-9]{2,12}(?:-[a-z0-9]{2,12}){0,2}\.(?:wikipedia|wiktionary|wikisource|wikivoyage|wikibooks|wikiquote|wikinews|wikiversity)\.org$/;
const EXTRA_HOSTS = new Set(['www.wikidata.org', 'commons.wikimedia.org', 'meta.wikimedia.org', 'species.wikimedia.org']);

export function isAllowedHost(host) {
  if (typeof host !== 'string') return false;
  const h = host.trim().toLowerCase();
  return EXTRA_HOSTS.has(h) || FAMILY_RE.test(h);
}

// Balises posées par l'outil de traduction de contenu (Content Translation).
// Vérifiées via action=query&list=tags sur en.wikipedia.org le 2026-11-25 :
//   contenttranslation, contenttranslation-v2, sectiontranslation (toutes actives).
// La balise « cx » utilisée par l'ancienne version n'existe pas.
export const TRANSLATION_TAGS = ['contenttranslation', 'contenttranslation-v2', 'sectiontranslation'];
export const TAGS_CHECKED_ON = '2026-11-25';

export const LIMITS = {
  perRequest: 500, // maximum de usercontribs pour un compte non-bot
  maxPages: 100,   // 100 × 500 = 50 000 créations ; au-delà, résultat signalé « tronqué »
  infoBatch: 50,   // pageids par requête prop=info
};

export const TEXTS = {
  about: `WikiContrib Finder liste les pages créées par un compte sur un projet Wikimedia et sépare les créations directes des traductions faites avec l'outil de traduction de contenu. Tout se passe dans votre navigateur : aucune recherche n'est enregistrée.`,
  method: `Méthode : API Action MediaWiki, module usercontribs avec ucshow=new, limité à un espace de noms (articles par défaut). Une page est classée « traduction » si sa première modification porte une des balises ${TRANSLATION_TAGS.join(', ')} (vérifiées le ${TAGS_CHECKED_ON}). Les pages devenues des redirections sont comptées à part.`,
  limits: `Limites : une traduction faite hors de l'outil (copier-coller, traduction manuelle) n'est pas détectable. Les pages supprimées n'apparaissent pas. Une page renommée apparaît sous son titre actuel.`,
};
