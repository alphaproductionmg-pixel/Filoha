# 📝 Journal de développement — Filoha

Chaque étape terminée est notée ici par l'agent IA (voir `AGENTS.md`, section 4).

---

## Étape 00 — Préparation du dépôt — 2026-12-04
- Fait : vérification de la présence des fichiers de base (README.md, AGENTS.md, docs/cahier_des_charges.md, JOURNAL.md) ; remise des documents à la racine du dépôt conformément à l'architecture prévue (ils se trouvaient dans le sous-dossier « filoha/ » à cause d'un envoi par glisser-déposer sur GitHub) ; conservation de la version la plus complète du README (feuille de route 00 → 19) ; création du `.gitignore` (node_modules, dist, .env, android/app/build, *.keystore…).
- Fichiers principaux : `.gitignore`, `README.md`, `AGENTS.md`, `JOURNAL.md`, `docs/cahier_des_charges.md`
- Points à surveiller : rien pour l'instant ; le code du jeu sera ajouté à l'étape 01.

## Étape 01 — Création du projet + mise en ligne automatique — 2026-12-04
- Fait : création du projet Vite + React 18 + TypeScript strict avec Tailwind CSS (thème bleu nuit `#0b1a33` et doré `#d4af37`), Zustand, i18next, lucide-react et Vitest ; mise en place de toute l'architecture de dossiers (`src/data`, `src/i18n`, `src/engine`, `src/store`, `src/screens`, `src/components`, `src/hooks`, `src/utils`, `src/assets`) ; i18n FR/EN avec détection automatique de la langue et choix enregistré dans le navigateur ; écran Menu principal (logo « FILOHA », sous-titre, boutons Nouvelle partie / Continuer grisé sans sauvegarde / Paramètres) ; écran Paramètres minimal (choix de la langue) ; workflows GitHub Actions `ci.yml` (build + tests à chaque envoi et pull request) et `deploy.yml` (publication GitHub Pages à chaque envoi sur `main`) ; `base: '/Filoha/'` configuré ; 13 tests Vitest (traductions FR/EN, menu, paramètres).
- Fichiers principaux : `package.json`, `vite.config.ts`, `tailwind.config.js`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/i18n/i18n.ts`, `src/i18n/fr.json`, `src/i18n/en.json`, `src/store/settingsStore.ts`, `src/utils/storage.ts`, `src/components/Button.tsx`, `src/components/Card.tsx`, `src/screens/MainMenu.tsx`, `src/screens/Settings.tsx`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`
- Points à surveiller : la publication GitHub Pages exige que la source soit réglée sur « GitHub Actions » dans les réglages du dépôt ; le bouton « Continuer » reste grisé jusqu'à la sauvegarde (étape 06) ; la navigation entre écrans est un simple état local, à faire évoluer si le nombre d'écrans augmente.
- Confirmation : le 2026-12-04, après réglage de la source Pages sur « GitHub Actions » par le propriétaire, le jeu est en ligne sur https://alphaproductionmg-pixel.github.io/Filoha/ (déploiement réussi, vérifié par l'API GitHub). Les prochaines mises en ligne se feront désormais toutes seules à chaque envoi sur `main`.
