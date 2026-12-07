# Captures Étape 04

## Les captures d'écran

Les captures d'écran aux tailles 320×568 / 360×640 / 412×915 **sont prises par
le propriétaire** dans un vrai navigateur (Chromium). L'environnement de
correction (sandbox) ne contient **aucun navigateur** : les tentatives
d'installation Playwright/Chromium échouent, donc aucune capture n'est produite
ici.

## Vérification des écrans par les tests RTL

Puisqu'il n'y a pas de navigateur, **les écrans sont vérifiés par des tests
React Testing Library** (jsdom + `@testing-library/react`, déjà installés).

Ces tests couvrent la disposition V4 et les corrections A–F :

- **A** — les panneaux s'ouvrent (Économie, Société, Trésor, Capital,
  Popularité) ; le panneau Dossiers contient le bouton « Discours à la
  nation » ; les boutons verrouillés affichent « Pas encore disponible ».
- **B** — le rendu de `EcranPrincipal` contient **exactement les 19 boutons**
  de `disposition.ts`, chacun dans sa zone ; un seul écran sans défilement.
- **C** — aucune clé i18n manquante (test sur `fr.json` / `en.json`) ; aucun
  point décimal dans le rendu français ; la barre Trésor affiche la variation
  du mois signée + unité (« +0,02 Md $ »).
- **D** — le panneau Sondage ne révèle **jamais** la vraie popularité (pas de
  prop `stats`, pas de « Écart estimé »).
- **E** — le moteur : « Limite de variation » n'apparaît que si la limite a
  vraiment joué ; « bruit » enregistré comme vraie cause ; la somme des causes
  égale la variation.

## La disposition V4

La disposition est définie par :

- `docs/maquettes/REFERENCE_ECRAN_V4.png` — l'image de référence fournie par
  le client (captures prises par le propriétaire) ;
- `src/ui/disposition.ts` — la description en données des zones et boutons
  (source unique, testable sans rendu React).

Pour vérifier le rendu à l'écran, lancer `npm run dev` et ouvrir l'application
en fenêtre de 320×568, 360×640 et 412×915. Les tests RTL s'exécutent avec
`npm test` (ou `npx vitest run src/screens/__tests__/EcranPrincipal.test.tsx`).
