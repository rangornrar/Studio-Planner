# Sprints — LITE Studio (site et appli Android)

Issus de l'audit du 8 décembre 2026 (document « Audit LITE Studio — site web et appli Android »).
Numéros entre parenthèses = constats de l'audit.

## Sprint 1 — Site à jour et en règle (1 j) — fait le 8 décembre 2026
- [x] PR vers `main` de `refonte-graphique-labo-photo` (1)
- [x] Mentions légales et confidentialité, 5 langues, pied de page et menu Fichier de l'appli (3) — éditeur : particulier non professionnel, hébergeur LWS
- [x] Image du Labo photo (404) déplacée dans `assets/photo-lab/`, dossier `Claude outputs/` supprimé (8, 16)
- [ ] Patrick : supprimer les branches GitHub `audit/nettoyage` et `v1.0.2` (déjà fusionnées ; suppression refusée depuis l'environnement de Claude) (16)
- [x] `.htaccess` : compression, cache, en-têtes de sécurité (14)
- [x] Nombre de presets (54) et date du plan du site corrigés
- [x] Documentation à jour : README (5 langues), `docs/ARCHITECTURE.md`, ce fichier ; appli Android : README, `PROJECT.md`, `docs/PLAN_RECETTE.md`
- [ ] Patrick : déployer `a-mettre-en-ligne` (avec `.htaccess`), vérifier la compression, Search Console + sitemap (9)

## Sprint 2 — Chaîne Play Store (2 j)
- [ ] Patrick : clé d'envoi sauvegardée, secret GitHub (2)
- [ ] AAB signé en CI, R8 activé (2, 5)
- [ ] Captures de fiche, 5 langues (6)
- [ ] Textes de fiche, Data Safety, classification
- [ ] Patrick : compte Play Console, test interne

## Sprint 3 — Recette sur téléphone (1 j + 14 jours de test fermé)
- [ ] Patrick : recette sur 2 téléphones (Rendu, Éclairage, RA) (4)
- [ ] Corrections, nouvelle version en test interne
- [ ] Patrick : test fermé 12 testeurs × 14 jours, demande d'accès production

## Sprint 4 — Faire voir ce qui différencie (1 j)
- [ ] Étape « Voir le résultat » dans le guide et le tutoriel (10)
- [ ] Accueil centré sur téléphone + rendu + RA + matériel
- [ ] `ARCHITECTURE.md` et `PROJECT.md` à jour (13)

## Sprint 5 — Fiabilité du code (3 j)
- [ ] 5 parcours Playwright en CI (12)
- [ ] Découpage de `js/simple-studio.js` (11)
- [ ] Déploiement automatique depuis `main` (7)
