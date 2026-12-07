# Captures Étape 04

Les captures d'écran aux tailles 320×568 / 360×640 / 412×915 **n'ont pas pu être
produites** : l'environnement de correction (sandbox) ne contient **aucun
navigateur** (les tentatives d'installation Playwright/Chromium échouent).

La disposition V4 est définie par :

- `docs/maquettes/REFERENCE_ECRAN_V4.png` — l'image de référence fournie par le
  client ;
- `src/ui/disposition.ts` — la description en données des zones et boutons
  (source unique, testable sans rendu React).

Pour vérifier l'affichage, lancer `npm run dev` et ouvrir l'application en
fenêtre de 320×568, 360×640 et 412×915.
