# Architecture et périmètre de validation

Mise à jour : 8 décembre 2026.

LITE Studio est un site statique (HTML, CSS, JavaScript sans framework) publié chez LWS, et la source du catalogue et de la vue Rendu de l'appli Android [LITE-Studio-Android](https://github.com/rangornrar/LITE-Studio-Android). Aucun serveur applicatif, aucune base de données, aucune donnée collectée : tout l'état vit dans le navigateur.

## Vue d'ensemble

```text
app.html ──► js/studio-locales.js      textes de l'appli (5 langues)
         ──► js/light-field.js         modèle de lumière partagé (window.LiteLightField)
         ──► js/studio-models.js       modèles 3D, personnages, éclairage des faces (vue 3D)
         ──► js/simple-studio.js       contrôleur : plateau, interactions, plan, presets, mesures,
                                        aperçu Éclairage, courbes IL, partage, feuille A4
         ··► js/light-preview.js       vue Rendu (three.js), import dynamique à l'ouverture
                └► assets/render/      tête 3D, occlusion, tables des lumières rectangulaires
         ··► js/photo-lab-*.mjs        Labo photo (modules ES)

Pages publiques (index, guide, presets, faq, SEO, presets/<id>, mentions légales, confidentialité)
  ◄── scripts/generate-static-locales.mjs (js/site-copy-*.js, scripts/legal-copy.mjs)
```

## Application

- **Scripts classiques différés** (`studio-locales`, `light-field`, `studio-models`, `simple-studio`) : le plan s'ouvre même depuis un fichier local. Les objets partagés sont `window.LiteStudioLocales`, `window.LiteLightField` et `window.LiteStudio` (API de test et de capture : catalogue, presets, `renderScene()`).
- **Modules ES** (`js/light-preview.js`, `js/photo-lab-*.mjs`) : chargés à la demande, ils exigent un serveur (`npm run serve`). Depuis un fichier ouvert par double-clic, la vue Rendu et le Labo photo ne s'ouvrent pas.
- **Contrôleur** : `js/simple-studio.js` (≈ 8 500 lignes) porte encore l'essentiel de la logique ; son découpage (géométrie, persistance, rendu du plan) est prévu au sprint 5 de `docs/projet/sprints.md`.
- **Lecture de l'adresse** : `getLaunchOptions()` lit `?lang`, `?preset`, `?project`, `?view` au démarrage ; tout ce qu'elle utilise (dont `PRESET_ALIASES`) doit être défini avant son appel (test `tests/launch-options.test.cjs`).

## Modèle de lumière (`js/light-field.js`)

Un seul modèle sert au plan, à la vue 3D, à la vue Rendu et, porté en Kotlin (`domain/LightField.kt`), à l'appli Android.

- `computeLights(scène)` transforme les éléments du plan en sources : position, hauteur, visée, intensité, faisceau (snoot, grilles), taille et forme de la surface lumineuse (`shape`), couleur (gélatines, tungstène). Les réflecteurs deviennent des sources secondaires ; drapeaux et cadres de diffusion sont des obstacles ou des diffuseurs.
- `createField()` donne l'éclairement en tout point (ombres douces par échantillonnage de la source) ; `faceIlluminance()` sert d'exposition « posemètre ».
- Aperçu Éclairage : carte de lumière lissée, tonalité sur la luminance qui garde la teinte, faisceaux, courbes d'égale lumière (1 IL) mesurées à hauteur du visage vers l'appareil.

## Vue Rendu (`src/light-preview/`)

Construite par `npm run build:render` (esbuild) vers `js/light-preview.js` et `assets/render/`.

- three.js 0.187 ; grandes sources en lumières rectangulaires qui reprennent l'ombre du spot placé au même endroit (shaders modifiés), éclairage d'un seul côté ; reflets par un environnement construit depuis le plan ; lumière renvoyée par la pièce (sonde d'harmoniques sphériques calculée depuis le plan) ; fond papier courbe ; tonalité Neutral (AgX écarté : il délave les gélatines).
- Tête neutre MakeHuman (CC0) en mètres, origine entre les yeux (`scripts/convert-makehuman-head.mjs`), occlusion précalculée (`scripts/bake-head-ao.mjs`). Plâtre par défaut, six teintes de peau, comparaison de trois teintes.
- `src/light-preview/android.html` : page hôte de l'appli Android (pont `window.LiteRender`).

## Pages publiques

`scripts/generate-static-locales.mjs` (`npm run build:locales`) produit les pages en cinq langues à partir de `js/site-copy-*.js` (contenus), `scripts/preset-gallery.json` (galerie, `npm run build:presets`) et `scripts/legal-copy.mjs` (mentions légales, confidentialité), ainsi que `sitemap.xml` daté du jour de génération.

## Publication

`npm run build:site` copie dans `a-mettre-en-ligne/` uniquement les fichiers publics (dont `.htaccess` : compression, cache, en-têtes de sécurité) et vérifie que chaque fichier appelé existe. Ce dossier est copié tel quel chez LWS. Branche publiée : `main`.

## Vérification

```bash
npm run lint          # node --check sur tous les scripts
npm test              # 16 tests : langues, modèle de lumière, liens partagés, Labo photo
npm run test:visual   # contrôle visuel de mise en page avec Playwright (hors CI)
```

La CI GitHub (`.github/workflows/tests.yml`) lance `lint` et `test` à chaque envoi. Elle ne vérifie ni le rendu Canvas, ni la vue Rendu, ni les parcours ; ceux-ci ont été contrôlés par captures Playwright pendant le développement (presets Rembrandt, papillon, teal et orange, verre fond noir). Des parcours automatisés sont prévus au sprint 5.

Après une modification interactive : ouvrir `app.html` par `npm run serve`, charger un preset par `?preset=`, déplacer un élément, ouvrir le Rendu et l'aperçu Éclairage, sauvegarder / recharger, exporter PNG / PDF, vérifier les cinq langues. Cette liste décrit des essais à faire, pas des essais déjà réussis.
