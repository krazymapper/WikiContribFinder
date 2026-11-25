# WikiContrib Finder

Liste les pages **créées** par un compte sur un projet Wikimedia et sépare les **créations directes** des **traductions** faites avec l’outil de traduction de contenu (Content Translation).

Appli 100 % statique : tout se passe dans le navigateur, sans serveur ni base de données, et aucune recherche n’est enregistrée. Hébergement gratuit sur GitHub Pages.

## Utilisation

1. Saisir un nom d’utilisateur et choisir un projet (Wikipédia FR/EN/yoruba/fon/haoussa…, Wikidata, Commons).
2. Lire les compteurs : pages créées, créations directes, traductions (et leur part), pages devenues des redirections.
3. Filtrer, trier, exporter en CSV (`;`, UTF-8 avec BOM, compatible Excel/LibreOffice) ou copier le lien de la recherche (`?user=…&project=…`).

## Méthode

| Élément | Règle | Source / vérification |
|---|---|---|
| Créations | API Action `list=usercontribs`, `ucshow=new`, espace de noms 0 par défaut (6 pour Commons) | [API:Usercontribs](https://www.mediawiki.org/wiki/API:Usercontribs) |
| Traductions | balises `contenttranslation`, `contenttranslation-v2`, `sectiontranslation` | `list=tags` sur en.wikipedia.org, `checked_on` 2026-11-25 |
| Redirections | `prop=info` par lots de 50 pageids, comptées à part | — |
| Pagination | toutes les pages de résultats, plafond 100 × 500 ; un dépassement est **signalé** | — |
| Politesse API | en-tête `Api-User-Agent`, requêtes séquentielles, nouvel essai sur 429/503 en respectant `Retry-After` | [User-Agent policy](https://foundation.wikimedia.org/wiki/Policy:User-Agent_policy) |

### Limites connues

- Une traduction faite hors de l’outil (copier-coller, traduction manuelle) n’est pas détectable.
- Les pages supprimées n’apparaissent pas ; une page renommée apparaît sous son titre actuel.
- Pour un très gros compte (plus de 18 000 créations testées), la vérification des redirections prend environ 2 minutes.

## Développement

```bash
npm test              # tests unitaires (Node ≥ 20, aucune dépendance)
npm run serve         # http://localhost:8000
```

Structure :

```
index.html          interface
assets/core.js      logique pure (requêtes, classement, CSV) — testée
assets/app.js       rendu et interactions
assets/style.css    thème clair/sombre, mobile, impression
shared/config.js    source de vérité : projets, liste blanche, balises, textes
tests/              node:test
docs/               brief d’origine
```

## Déploiement

Le workflow `.github/workflows/pages.yml` publie le site à chaque push sur `main` après les tests. Activer une fois : *Settings → Pages → Source : GitHub Actions*.

## Historique

La v1 (générée sous Replit) utilisait un serveur Express + PostgreSQL. Elle a été remplacée parce qu’elle :
- permettait à n’importe qui de faire interroger un hôte arbitraire par le serveur (paramètre `project` non filtré, faille SSRF) ;
- affichait publiquement l’historique des comptes recherchés ;
- comptait pages utilisateur, brouillons et redirections comme des articles ;
- cherchait une balise `cx` qui n’existe pas et en ignorait deux qui existent.

## Licence

MIT. Données : contributeurs Wikimedia, CC BY-SA.
