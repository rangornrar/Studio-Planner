[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/D1D21VSKW5)

Langues : [Français](README.md) · [English](README.en.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [العربية](README.ar.md)

# LITE Studio

LITE Studio prépare un plan d'éclairage de studio photo ou vidéo dans le navigateur, sur ordinateur et sur téléphone : matériel à taille réelle, distances, rendu de la lumière sur un visage, aperçu de l'éclairage du plateau, presets et fiche de plateau. Gratuit, sans compte, sans publicité, sans collecte de données.

En ligne : [lumierestudio.archi-it.fr](https://lumierestudio.archi-it.fr/) · Appli Android : [LITE-Studio-Android](https://github.com/rangornrar/LITE-Studio-Android)

## Captures d'écran

![Vue principale, preset portrait](docs/screenshots/studio-portrait.png)

![Preset boudoir](docs/screenshots/studio-boudoir.png)

![Preset interview vidéo](docs/screenshots/studio-video.png)

## Fonctionnalités

Direction visuelle « Lumière de plateau » : un studio dans le noir et une seule lumière chaude (#f2a65a), commune au site et à l'appli ; titres en Bricolage Grotesque, texte en Inter (polices embarquées, OFL).

**Plan et matériel**
- Vue de dessus avec zoom (molette, pincement) et vue 3D isométrique ; éléments dessinés en 3D à leurs vraies dimensions.
- Bibliothèque avec noms visibles : boîtes, octas, strips, paraboliques, beauty dish, ring light, flashes cobra, accessoires de flash (snoots, grilles, volets, gélatines), lumière continue (COB, tungstène, panneaux et tubes LED), réflecteurs, drapeaux, fonds, mobilier et objets du quotidien.
- Mesures automatiques (sujet, appareil, fond, sources) et mesure manuelle ; hauteur, orientation, puissance et lecture estimée à ISO 100.
- 54 presets (classiques, portrait, beauté, boudoir, mode, produit, vidéo, petit budget), presets personnels, annuler / rétablir.

**Voir la lumière**
- **Rendu sur le sujet** : un visage (ou une nature morte) éclairé par les lumières du plan, vu depuis l'appareil. Grandes sources éclairant à leur taille avec ombres douces, reflets des boîtes, lumière renvoyée par le sol, le fond et les murs, fond papier courbe. Plâtre ou six teintes de peau, comparaison de trois teintes côte à côte, exposition mesurée comme un posemètre avec correction ±2 IL.
- **Aperçu « Éclairage »** du plan et de la vue 3D : la pièce dans la pénombre, la lumière reçue par le sol et le fond, le faisceau de chaque source, des couleurs qui se mélangent sans saturer.
- **Courbes IL** : lignes d'égale lumière tous les 1 IL, lues comme un posemètre à hauteur du visage tourné vers l'appareil, et écart du fond en IL.

**Partager et préparer**
- Mes plateaux (plusieurs plateaux enregistrés dans le navigateur), lien qui contient tout le plateau, fichier projet `.json`.
- Feuille de plateau A4 (vue de dessus, vue 3D, matériel, notes), export PNG / PDF, impression, liste du matériel.
- Une page publique par preset (`presets/<id>.html` et traductions) avec vues et matériel.
- Labo photo : effet de l'ISO, de l'ouverture et de la focale sur une photo.
- Application installable (manifeste), cinq langues : français, anglais, espagnol, allemand, arabe.

## Démarrage rapide

```bash
npm install
npm run serve        # http://127.0.0.1:4177/app.html
```

Le plan s'ouvre aussi par double-clic sur `app.html`, mais la vue Rendu et le Labo photo sont des modules JavaScript, que les navigateurs refusent de charger depuis un fichier local : utilisez `npm run serve` (Node.js 18 ou plus).

## Structure du projet

| Chemin | Rôle |
| --- | --- |
| `index.html`, `guide.html`, `presets.html`, `faq.html`, pages SEO | pages publiques (générées en 5 langues) |
| `mentions-legales.html`, `confidentialite.html` | pages légales (générées depuis `scripts/legal-copy.mjs`) |
| `app.html` | l'application |
| `js/simple-studio.js` | contrôleur : plateau, interactions, rendu du plan, presets, mesures |
| `js/studio-models.js` | modèles 3D des éléments, personnages, éclairage des faces en vue 3D |
| `js/studio-locales.js` | textes de l'application (5 langues) |
| `js/light-field.js` | modèle de lumière partagé (plan, vue 3D, rendu, appli Android) |
| `src/light-preview/` → `js/light-preview.js` + `assets/render/` | vue Rendu (three.js), construite par `npm run build:render` |
| `js/photo-lab-*.mjs`, `css/photo-lab.css` | Labo photo |
| `js/site-copy-*.js`, `js/site-i18n.js`, `js/site-nav.js`, `js/site-extras.js` | contenus et scripts des pages publiques |
| `scripts/` | génération (pages, galerie, catalogue Android, rendu, tête 3D, site à publier) |
| `tests/` | tests unitaires (`npm test`) et contrôle visuel (`npm run test:visual`) |
| `docs/` | architecture, sprints, captures |

## Commandes

| Commande | Effet |
| --- | --- |
| `npm run lint` | vérifie la syntaxe de tous les scripts |
| `npm test` | tests unitaires : langues, modèle de lumière, liens partagés, Labo photo |
| `npm run build:presets` | vignettes, vues de dessus et aperçus des presets (après un changement de preset, avant `build:locales`) |
| `npm run build:locales` | pages publiques traduites, pages légales, plan du site |
| `npm run build:shots` | captures de la page d'accueil |
| `npm run build:render` | vue Rendu (`js/light-preview.js`, `assets/render/`) |
| `npm run build:catalog -- <dossier>` | catalogue de l'appli Android |
| `npm run build:android-render -- <dossier>` | vue Rendu pour l'appli Android |
| `npm run build:site` | dossier `a-mettre-en-ligne/` à publier, avec vérification des liens |

## Rendu sur le sujet

Le code est dans `src/light-preview/` (three.js) ; `npm run build:render` produit `js/light-preview.js` (licence MIT de three.js recopiée en tête) et `assets/render/` (tête, occlusion, tables des lumières rectangulaires `ltc.bin`), chargés seulement à l'ouverture du rendu.

Tête 3D : tête neutre tirée du maillage de base de MakeHuman (CC0, domaine public ; ce n'est le visage d'aucune personne réelle), produite par `scripts/convert-makehuman-head.mjs` à partir de `makehuman/data/3dobjs/base.obj`, puis `scripts/bake-head-ao.mjs` pour l'occlusion. Provenance et licences : `src/light-preview/assets/LICENCE.txt`.

## Mise en ligne

Le site est hébergé chez LWS. Seul le dossier `a-mettre-en-ligne/` part sur l'hébergement.

```bash
git pull
npm run build:locales   # si les textes ont changé
npm run build:site      # remplit a-mettre-en-ligne/ et vérifie que chaque fichier appelé existe
```

Copier ensuite tout le contenu de `a-mettre-en-ligne/` (fichier `.htaccess` compris : compression, cache, en-têtes de sécurité) à la racine de lumierestudio.archi-it.fr, en remplaçant l'ancien contenu. Le dossier est régénéré à chaque fois et n'est pas versionné. La branche publiée est `main`.

## Synchronisation avec l'appli Android

Le site est la source du catalogue (matériel, presets, objets du quotidien `obj-*`) et de la vue Rendu de l'appli [LITE-Studio-Android](https://github.com/rangornrar/LITE-Studio-Android) :

```bash
npm run build:catalog -- ../LITE-Studio-Android/shared/src/commonMain/composeResources/files/catalog
npm run build:android-render -- ../LITE-Studio-Android/androidApp/src/main/assets/render
```

La version de `package.json` et le commit sont inscrits dans le catalogue ; l'appli les affiche dans « À propos ». Les liens `#scene=z.…` et les fichiers `.json` ont le même format des deux côtés.

## Paramètres d'adresse

- `?lang=fr|en|es|de|ar` : langue
- `?preset=<id>` : ouvre un preset (par exemple `portrait-soft-45`, `rembrandt-classic`, `interview-led`) ; les anciens identifiants `erotique-*` mènent aux presets `boudoir-*`
- `?project=<id>` : rouvre un plateau de « Mes plateaux » (carte « Reprendre »)
- `?view=projects` : ouvre directement « Mes plateaux »
- `#scene=z.…` : plateau complet partagé par lien

## Confidentialité et licences

Aucune donnée collectée : tout reste dans le navigateur ([confidentialite.html](confidentialite.html)). Éditeur, hébergeur et licences : [mentions-legales.html](mentions-legales.html). Code sous licence MIT ([LICENSE](LICENSE)) ; three.js (MIT) ; tête 3D MakeHuman (CC0) ; polices Inter et Bricolage Grotesque (OFL).

## Documentation

- [Architecture et validation](docs/ARCHITECTURE.md)
- [Sprints](docs/projet/sprints.md)

## Soutien

Si cet outil vous est utile, vous pouvez soutenir son évolution sur [Ko-fi](https://ko-fi.com/D1D21VSKW5).
