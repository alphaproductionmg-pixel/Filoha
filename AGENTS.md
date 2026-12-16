# 🤖 AGENTS.md — INSTRUCTIONS COMPLÈTES POUR L'IA QUI DÉVELOPPE « FILOHA »

> **À l'agent IA :** ce fichier est ton guide de travail. Lis-le **en entier** avant chaque session.
> Il contient les règles, la méthode de travail et **toutes les étapes** du projet, dans l'ordre.
"> Le document de référence du jeu (données, formules, contenus) est `docs/cahier_des_charges.md`.
> En cas de contradiction entre documents de conception, **c'est `docs/feuille_de_route.md` qui compte**
> (voir « Documents de référence obligatoires », section 1).

---

## 📌 SOMMAIRE
1. [Le propriétaire et le projet](#1-le-propriétaire-et-le-projet)
2. [Règles obligatoires](#2-règles-obligatoires)
3. [Technologie et architecture](#3-technologie-et-architecture)
4. [Méthode de travail pour chaque étape](#4-méthode-de-travail-pour-chaque-étape)
5. [Les étapes du projet (00 → 18, avec 03C et 15B)](#5-les-étapes-du-projet)
6. [Gestion des bugs](#6-gestion-des-bugs)
7. [Définition de « terminé »](#7-définition-de-terminé)

---

## 1. LE PROPRIÉTAIRE ET LE PROJET

### Le propriétaire
- Le propriétaire du dépôt **ne sait pas programmer**.
- Tu fais **100 % du travail technique** : code, configuration, tests, mise en ligne.
- Tu ne lui demandes **jamais** d'écrire ou de modifier du code.
- Tu communiques **en français simple**, sans jargon (ou en l'expliquant).
- Quand il doit faire une action sur GitHub (cliquer sur un réglage), tu la décris **clic par clic**.

### Le projet
- **Nom :** Filoha (« Président » en malgache)
- **Dépôt :** https://github.com/alphaproductionmg-pixel/Filoha
- **Genre :** jeu mobile de simulation politique, inspiré de « MA 1 – President Simulator ».
- **Principe :** le joueur devient président d'un pays et le gère : économie, budget, impôts, lois,
  ministres, armée, diplomatie, popularité, élections, événements aléatoires.
- **Rythme :** tour par tour, **1 tour = 1 mois**.
- **Objectif :** rester au pouvoir le plus longtemps possible avec un pays prospère, stable et puissant.
- **Défaites :** élections perdues, coup d'État, révolution, faillite, défaite militaire.
- **Langues :** français (principal) + anglais. Malgache : option retirée du plan actuel.
- **Cibles :** Android d'abord, puis iOS. Version web de test sur GitHub Pages.
- **Documents de référence obligatoires :**
  - `docs/feuille_de_route.md` : tout le contenu du jeu, sa répartition dans les étapes et le
    **protocole de recherche obligatoire** (section 1). **En cas de contradiction avec
    `docs/cahier_des_charges.md`, c'est ce document qui compte** ;
  - `docs/cahier_des_charges.md` : données, formules et contenus du jeu ;
  - `docs/profils_pays.md` : réalisme des pays — mentalité, culture politique, histoire,
    systèmes politiques, économie structurelle. Chaque pays doit réagir comme le vrai pays ;
  - `docs/gameplay_et_scenarios.md` : vision du gameplay (capital politique, effets différés,
    piliers du pouvoir, information imparfaite…) et scénarios « Situation réelle 2026 » des 15 pays.

- **Dossier de recherche :** `docs/recherches/` — rapports de recherche de chaque étape
  (`etape-XX.md`) et points à vérifier (`a_verifier.md`).


---

## 2. RÈGLES OBLIGATOIRES

1. **Une étape à la fois**, dans l'ordre. Ne commence pas l'étape suivante sans qu'on te le demande.
2. **Aucune fonctionnalité hors de l'étape en cours.**
3. **Ne change jamais de technologie** ni d'architecture (voir section 3).
4. Avant chaque envoi (push) : `npm run build` **et** `npm test` doivent **réussir**. Sinon, corrige d'abord.
5. **Ne casse jamais** une fonctionnalité qui marchait.
6. **Aucune donnée de jeu en dur dans le code** : pays, lois, événements, ministres, succès → fichiers JSON dans `src/data/`.
7. **Aucun texte affiché en dur** : tout passe par `src/i18n/fr.json` et `src/i18n/en.json`.
8. Le moteur de simulation (`src/engine/`) est **pur TypeScript** (aucun import React) et **testé**.
9. Les statistiques évoluent de façon **progressive et réaliste** (pas de saut absurde en un mois).
10. **Pas de vraies photos** de personnes réelles, pas de musiques, images ou polices protégées par le droit d'auteur. Ressources libres uniquement, **stockées dans le dépôt** (le jeu doit marcher **hors-ligne**).
11. **Messages de commit en français**, clairs, préfixés par l'étape. Exemple : `Étape 03 : moteur de simulation et tests`.
12. Chaque étape terminée → mettre à jour :
    - la **case à cocher** de la feuille de route dans `README.md`,
    - le fichier **`JOURNAL.md`** (voir section 4).
13. Pas de clés secrètes, mots de passe ou keystore dans le dépôt. Utiliser les **secrets GitHub**.
14. Code lisible, commenté en français aux endroits importants, TypeScript **strict**.
15. Interface **mobile d'abord** : portrait, testée sur un écran de 360 × 640 px, boutons d'au moins 44 px.
16. **Réalisme des pays** : suivre `docs/profils_pays.md` (croissance potentielle, chômage structurel,
    inflation habituelle, démographie, sensibilités de la population, rôle de l'armée, tolérance
    à la dette propres à chaque pays). Respect et neutralité : décrire des faits mesurés, jamais
    de caricature ni de jugement ; **aucun dirigeant réel vivant n'est nommé** dans le jeu.
17. **Recherche et vérification** (obligatoire — protocole complet : `docs/feuille_de_route.md`, section 1) :
    **aucune information réelle** (chiffre, date, institution, fait historique, situation politique)
    n'entre dans le jeu sans **recherche à jour**, **au moins 2 sources** croisées, la **date de
    vérification** et un **statut** (`verifie` / `estimation` / `a_verifier`). **Ne jamais inventer.**
    Information non trouvée → statut `a_verifier` + ligne dans `docs/recherches/a_verifier.md`
    (le propriétaire la fera vérifier par une IA ayant accès à internet). Chaque étape qui utilise
    des informations réelles commence par sa phase de recherche et écrit un rapport dans
    `docs/recherches/etape-XX.md` (ce qui a été vérifié, sources, écarts avec les documents de
    conception, points incertains) et signale au propriétaire les changements importants.
18. **Une donnée de recherche (avec source) ne doit jamais être modifiée pour calibrer le moteur.**
    Si le moteur ne colle pas à la réalité, on corrige le moteur et on documente l'écart.
    Ajuster un chiffre réel (solde budgétaire, intérêts, dette, etc.) pour faire passer un test
    est **interdit** : cela corrompt la recherche et fausse toutes les simulations.
    La seule exception possible est une **source officielle plus récente** qui remplace une donnée
    antérieure : dans ce cas, on met à jour la donnée avec la nouvelle source, on documente le
    changement et on signale au propriétaire.
19. **Pas de formule inventée pour une donnée réelle.** Si une donnée réelle manque, on écrit
    le point dans `docs/recherches/a_verifier.md` avec le statut « manquant » et on signale au
    propriétaire dans le résumé. On ne crée jamais une formule ou un chiffre pour combler une
    donnée réelle absente : on laisse la donnée manquante et on la documente.
20. **On part toujours du réel ; les formules calculent seulement les VARIATIONS.** Les niveaux
    de départ (recettes, dépenses, dette, inflation, croissance, stabilité, etc.) sont les
    données réelles ; le moteur calcule seulement l'effet des décisions du joueur, des événements
    et du temps. Les multiplicateurs, coefficients et seuils ne s'appliquent qu'aux écarts, pas
    au niveau de départ.
21. **Vérification complète obligatoire avant « terminé».** Pour tout changement du moteur
    économique : simulation **15 pays × 10 ans sans action**, plus les actions **impôts +5/−5** et
    **dépenses +5/−5**. Un **tableau de résultats** est produit dans `JOURNAL.md` (dette, Trésor,
    croissance, inflation, chômage, popularité, stabilité, tensions à 0/1/5/10 ans). On signale
    explicitement : valeurs **bloquées à 0/100 sans raison**, indicateurs qui **explosent**, qui
    **bougent sans raison**, ou qui **ne réagissent pas**. Un test automatique (section 13 du
    rapport `realisme_03C.test.ts`) reproduit cette vérification.
    **Contrôles de LOGIQUE obligatoires** (aussi dans le test de la section 13) :
    - après **2 ans**, impôts +5 et dépenses −5 donnent une dette **plus basse** que sans action ;
      impôts −5 et dépenses +5, une dette **plus haute** ;
    - après **6 ans**, aucune politique maintenue ne change la croissance de **plus de 1 point** ;
    - **dette = dette locale + dette en devises**, à chaque mois ;
    - sans action, chaque année, le **taux d'intérêt** reste à **±1 point du taux NET prévu par le
      FMI** pour l'année (tableau C de `src/data/recherche_economique.ts`) ;
    - sans action, le **budget suit le FMI** (section 15 du test) : recettes de chaque année à
      ±0,5 point, solde global à ±1 point, dette à ±8 points (un écart plus grand n'est accepté que
      s'il est expliqué **avec un calcul** dans `a_verifier.md`) ; aucun Trésor à 0 en 10 ans.
    **Un résultat qui va dans le sens inverse de la logique doit toujours être signalé au
    propriétaire, jamais expliqué après coup.** S'il reste une exception, elle est écrite
    noir sur blanc (test, `JOURNAL.md`, `a_verifier.md`) et signalée dans le résumé.
22. **« Terminé » seulement après l'envoi.** Une étape n'est jamais déclarée terminée avant d'avoir
    **poussant sur GitHub** avec une **PR ouverte ou mise à jour** (non fusionnée sans validation
    finale). On donne toujours le **numéro du commit** et le **lien de la PR**.
23. **Auto-vérification obligatoire avant « fait ».** Avant chaque push final, lance
    `npm run verifier` puis `npm run build && python scripts/verifier_ecran.py`, et suis
    la liste de `docs/VERIFICATION.md`. Les deux outils doivent finir par **OK** ; sinon tu
    corriges et tu relances, sans rien demander. Les deux résumés sont collés dans
    `JOURNAL.md` et dans la PR. Les outils de vérification (`scripts/verifier.mjs`,
    `scripts/verifier_ecran.py`, `scripts/audit/`, `docs/verification/`) sont écrits par le
    vérificateur : ne les modifie pas sans demande.


---

## 3. TECHNOLOGIE ET ARCHITECTURE

### Technologies imposées
| Rôle | Outil |
|---|---|
| Interface | React 18 + TypeScript (strict) |
| Compilation | Vite |
| Design | Tailwind CSS |
| État global | Zustand |
| Graphiques | Recharts |
| Icônes | lucide-react |
| Traductions | i18next + react-i18next |
| Tests | Vitest |
| Mobile | Capacitor (Android, puis iOS) |
| Sauvegarde | localStorage, puis @capacitor/preferences |
| CI / mise en ligne | GitHub Actions + GitHub Pages |

### Architecture
```
Filoha/
├── .github/workflows/
│   ├── ci.yml            # build + tests à chaque push
│   ├── deploy.yml        # publication GitHub Pages à chaque push sur main
│   └── android.yml       # construction APK / AAB (étape 17)
├── docs/
│   ├── cahier_des_charges.md
│   ├── feuille_de_route.md
│   ├── gameplay_et_scenarios.md
│   ├── profils_pays.md
│   └── recherches/       # rapports de recherche (etape-XX.md) + a_verifier.md
├── public/
├── src/
│   ├── data/             # countries.json, profils_pays.json, scenarios/ (ex. MDG_2026.json),
│   │                     # events_universels.json, events_pays/, encyclopedie/, laws.json,
│   │                     # ministers.json, achievements.json, names.json
│   ├── i18n/             # fr.json, en.json
│   ├── engine/           # simulation.ts, economy.ts, politics.ts, society.ts,
│   │   │                 # diplomacy.ts, military.ts, events.ts, elections.ts,
│   │   │                 # ai.ts, random.ts, types.ts, constants.ts
│   │   └── __tests__/
│   ├── store/            # gameStore.ts, settingsStore.ts
│   ├── screens/          # un fichier par écran
│   ├── components/       # Button, Card, Gauge, StatCard, Modal, Slider, Chart, NavBar…
│   ├── hooks/
│   ├── utils/            # formatage des nombres, dates, monnaie
│   ├── assets/           # images, sons
│   ├── App.tsx
│   └── main.tsx
├── AGENTS.md
├── JOURNAL.md
├── README.md
└── package.json
```

### Style visuel
- Style **illustré V5** (maquette validée le 14/12/2026 : `docs/maquettes/V5/`). Couleurs, rayons et ombres uniquement dans `src/ui/theme.ts`. Police **Nunito** incluse (`src/assets/fonts/`, licence OFL). Fond ciel → sable, panneaux crème bordés d'or, boutons en relief qui s'enfoncent au toucher. Vert = hausse positive, rouge = baisse négative. Les chiffres affichés viennent toujours de l'état réel de la partie.

### Configuration importante
- `vite.config.ts` → `base: '/Filoha/'` (pour GitHub Pages).
- Identifiant de l'application Android : `mg.alphaproduction.filoha`
- Nom affiché de l'application : `Filoha`

---

## 4. MÉTHODE DE TRAVAIL POUR CHAQUE ÉTAPE

Pour **chaque** étape, suis exactement ce cycle :

1. **Lire** `AGENTS.md`, `README.md`, `JOURNAL.md` et les parties concernées des **documents de référence
   obligatoires** (section 1 : feuille de route, cahier des charges, profils pays, gameplay et scénarios).
2. **Coder** uniquement l'étape demandée.
3. **Ajouter ou mettre à jour les tests.**
4. **Vérifier (règle 23) :** `npm run verifier` ✅ et `python scripts/verifier_ecran.py` ✅, puis la liste de `docs/VERIFICATION.md`.
5. **Envoyer** sur la branche `main` avec un message de commit clair en français.
6. **Mettre à jour** `README.md` (case cochée) et `JOURNAL.md`.
7. **Répondre au propriétaire** en français simple avec ce modèle :

```
✅ Étape XX terminée : [nom de l'étape]

Ce que j'ai fait :
- ...

Comment tester (dans 2–3 minutes) :
1. Ouvrez https://alphaproductionmg-pixel.github.io/Filoha/
2. Cliquez sur ...
3. Vous devez voir ...

Action à faire de votre côté (si besoin) :
- ... (sinon : « Rien à faire »)

Prochaine étape : Étape XX+1 — [nom]
```

### Format de `JOURNAL.md`
```
## Étape XX — [nom] — [date]
- Fait : ...
- Fichiers principaux : ...
- Points à surveiller : ...
```

---

## 5. LES ÉTAPES DU PROJET

> Légende : 📖 = partie du cahier des charges à lire · ✔️ = critères de validation

---

### 🔹 ÉTAPE 00 — Préparation du dépôt
**À faire :**
- Vérifier que `README.md`, `AGENTS.md` et `docs/cahier_des_charges.md` sont présents.
- Créer `JOURNAL.md` (vide, avec un titre).
- Créer `.gitignore` (node_modules, dist, .env, android/app/build, *.keystore…).

✔️ Les fichiers de base existent dans le dépôt.

---

### 🔹 ÉTAPE 01 — Création du projet + mise en ligne automatique
📖 Section 3 de ce fichier

**À faire :**
- Initialiser le projet Vite + React + TypeScript avec Tailwind, Zustand, i18next, lucide-react, Vitest.
- Mettre en place toute l'architecture de dossiers (même les dossiers vides avec un `.gitkeep`).
- Configurer Tailwind avec les couleurs du style visuel.
- Configurer i18n FR / EN avec détection de langue et choix enregistré.
- Créer l'**écran Menu principal** : logo texte « FILOHA », sous-titre, boutons « Nouvelle partie », « Continuer » (grisé s'il n'y a pas de sauvegarde), « Paramètres ».
- Créer un **écran Paramètres minimal** (choix de la langue).
- Créer `.github/workflows/ci.yml` : installation, build et tests à chaque push et pull request.
- Créer `.github/workflows/deploy.yml` : build et publication sur **GitHub Pages** à chaque push sur `main`.
- Régler `base: '/Filoha/'` dans `vite.config.ts`.
- Un test Vitest minimal pour valider la configuration.

**Action du propriétaire (à lui expliquer clic par clic) :**
Settings → Pages → Build and deployment → Source : **GitHub Actions**.

✔️ Build et tests OK · le menu s'affiche sur https://alphaproductionmg-pixel.github.io/Filoha/ · le changement FR/EN fonctionne.

---

### 🔹 ÉTAPE 02 — Pays, choix du pays, création du président
📖 Partie 4.5

**À faire :**
- Définir les types TypeScript dans `src/engine/types.ts` (Country, President, GameState…).
- Créer `src/data/countries.json` avec **15 pays** aux données réalistes : Madagascar, France, États-Unis, Chine, Russie, Brésil, Nigeria, Inde, Allemagne, Japon, Afrique du Sud, Maroc, Égypte, Arabie saoudite, Argentine.
- Ajouter les drapeaux en local (bibliothèque libre `country-flag-icons` ou SVG libres).
- **Écran Choix du pays :** liste, barre de recherche, filtre par continent, drapeau, population, PIB, régime, difficulté.
- **Écran Création du président :** nom, genre, avatar (illustrations générées ou formes simples), parti (nom libre), idéologie (gauche / centre / droite / autoritaire).
- Initialiser le `GameState` dans le store Zustand au lancement d'une partie.

✔️ On peut choisir un pays et créer son président · les données viennent du JSON · FR/EN.

---

### 🔹 ÉTAPE 03 — Moteur de simulation
📖 Parties 2.2 et 2.3

**À faire :**
- Créer dans `src/engine/` toutes les **variables** de la partie 2.2.
- Coder les **formules** de la partie 2.3 (recettes, dépenses, dette, intérêts, croissance, inflation, chômage, popularité, stabilité, risques de coup d'État et de révolution).
- Mettre les coefficients dans `constants.ts` pour pouvoir équilibrer facilement.
- Créer `random.ts` : générateur aléatoire avec **seed**.
- Créer `nextTurn(state): { state, report }` : avance d'un mois et renvoie un rapport des changements.
- Limiter les variations mensuelles, borner toutes les valeurs (0–100, etc.), ne jamais produire de NaN.
- Gérer les difficultés (facile / normal / difficile) via des multiplicateurs.

**Tests (au moins 12) :**
- Plus d'impôts → plus de recettes et moins de popularité.
- Dette supérieure à 90 % du PIB → taux d'intérêt plus élevé.
- Corruption élevée → recettes plus faibles.
- 120 tours sans action → aucune valeur absurde.
- Même seed → même résultat.

✔️ Moteur pur sans React · au moins 12 tests passent · simulation stable sur 10 ans.

---

### 🔹 ÉTAPE 03B — Réalisme : profils des pays (terminée)
📖 `docs/profils_pays.md` · `docs/feuille_de_route.md` §3

**Réalisé :**
- Profils des 15 pays branchés dans le moteur (économie structurelle, mentalité, démographie,
  secteur informel, tolérance de dette, rôle politique de l'armée), d'après `docs/profils_pays.md`.
- Mode de départ « Situation réelle 2026 » / « Classique » sur l'écran de création du président.
- Systèmes politiques, mémoires historiques et événements récurrents stockés (types + données).

✔️ Chaque pays reste lui-même après 10 ans sans action · tests de personnalité et de démographie.

---

### 🔹 ÉTAPE 03C — Fondations du réalisme (nouvelle)
📖 `docs/feuille_de_route.md` §1, §2.2, §2.3, §2.4, §2.7, §2.8 · `docs/gameplay_et_scenarios.md` §3

**À faire :**
- **Commencer par la phase de recherche** (section 2.8 de la feuille de route) : situation politique
  réelle au 1er janvier 2026 (et changements de 2026 à signaler au propriétaire), données économiques
  et sociales récentes (dont accès à l'électricité et à l'eau, pauvreté, secteurs clés), constitutions
  en vigueur, calendriers électoraux 2026–2030, indices (corruption, presse, justice), relations
  diplomatiques, prix des matières premières. Rapport dans `docs/recherches/etape-03C.md`.
- **Architecture par scénarios** (§2.7) : un scénario = un pays + une époque, dans
  `src/data/scenarios/` (ex. `MDG_2026.json`) ; le moteur est générique : ajouter un pays ou une
  époque = ajouter des fichiers, sans toucher au code.
- **Fiche pays complète** dans `profils_pays.json` → `systeme_politique` (§2.3) : pouvoirs du
  dirigeant, élections (durée, limite de mandats, mode de scrutin), délais institutionnels,
  contre-pouvoirs — chaque pouvoir vérifié dans la constitution en vigueur.
- **Nouvelles variables** (§2.4) : accès à l'électricité et à l'eau, prix des aliments de base,
  prix du carburant, pauvreté, secteurs clés, tensions sociales, confiance dans la justice,
  loyauté de la police, liberté de la presse, relations avec les bailleurs, capacité de l'État.
- **Capacité de l'État** (« annoncer ≠ réaliser ») et **système d'effets différés**
  (court terme 0–1 an, moyen terme 1–3 ans, long terme 3–8 ans).
- **Format des données avec sources** (§1.4) : valeur + source + date_verification + statut.
- **Séparation difficulté du pays / niveau de jeu** (§2.2) : la difficulté vient de la réalité et ne
  change jamais ; le niveau de jeu (Découverte, Réaliste, Impitoyable — à confirmer par le
  propriétaire) change l'aide et la sévérité du hasard.

✔️ **Fait (2026-12-04) :** **Étape 03C terminée.** Phase de recherche terminée (rapport
`docs/recherches/etape-03C.md`, points à vérifier dans `docs/recherches/a_verifier.md`) ; nouvelle
statistique **tensions sociales** (contestation séparée de la stabilité) ; effet **« lune de
miel »** + **usure du pouvoir** ; **solde budgétaire réel** (FMI) comme point de départ des dépenses
et recettes + dettes 2025 réelles ; **réaction fiscale** par pays (Arabie saoudite réagit le plus
fort). **Architecture par scénarios** (`src/data/scenarios/` + moteur générique `scenarios.ts`) ;
**système politique** complet (§2.3) ; **variables §2.4** (électricité, eau, prix aliments,
carburant, pauvreté, secteurs, confiance justice, loyauté police, presse, bailleurs, capacité
État — avec sources, dates et statuts, format §1.4) ; **capacité de l'État** + **effets différés**
(court/moyen/long terme) ; **PIB nominal** indexé mensuellement + refinancement de la dette pour
des ratios stables ; **séparation difficulté du pays / niveau de jeu** (Découverte/Réaliste/
Impitoyable). Tests : `realisme_03C.test.ts` (17 tests) + `scenarios_realisme.test.ts` — **118/118
verts**, tsc propre.

---

### 🔹 ÉTAPE 04 — Tableau de bord et rapport mensuel
📖 Partie 3 (écrans 5 et 15)

**À faire :**
- **Écran Tableau de bord :** date (mois/année), drapeau, nom du président, cartes avec jauges pour popularité, stabilité, trésor, PIB, croissance, dette, inflation, chômage.
- Gros bouton **« Mois suivant »** en style illustré V5 (relief doré, §2).
- **Fenêtre Rapport mensuel** après chaque tour : liste des changements (vert = bon, rouge = mauvais).
- **Barre de navigation en bas** : Accueil, Économie, Politique, Monde, Plus (les écrans pas encore faits affichent « Bientôt disponible »).
- Formatage propre des nombres (milliards, %, monnaie).

➕ **Ajouts (feuille de route §3) :**
- **Briefing du chef de cabinet** en début de mois (3 à 5 points clés, alertes, sondage).
- **Capital politique / points d'action** : affichage et dépense (chaque grande action en coûte,
  lune de miel des 6 premiers mois puis usure du pouvoir).
- Le rapport mensuel explique **pourquoi** les chiffres changent (« la popularité baisse à cause
  de la hausse du prix du riz »).

✔️ On peut enchaîner les mois · le rapport est clair · tout est lisible sur un écran de 360 px.

---

### 🔹 ÉTAPE 05 — Budget et impôts
📖 Parties 2.3 et 4.1

**À faire :**
- **Écran Budget :** un curseur par ministère (16 ministères), en milliards et en % du total.
- **Écran Impôts :** impôt sur le revenu, impôt sur les sociétés, TVA, droits de douane (curseurs avec bornes réalistes).
- Affichage en direct : recettes, dépenses, solde mensuel, prévision de la dette.
- Brancher ces valeurs dans le moteur : budget santé → santé, éducation → éducation, défense → armée, etc., avec un effet progressif.
- Option « emprunter » et option « imprimer de la monnaie » (cette dernière fait monter l'inflation).

➕ **Ajouts (feuille de route §3) :**
- **Subventions** (carburant, aliments de base).
- Effets des **mesures populistes** : popularité rapide, puis inflation et dette 1 à 2 ans après.
- **Capacité de l'État** appliquée aux dépenses : une partie du budget « disparaît » selon la
  corruption et l'administration.

✔️ Les choix changent réellement les tours suivants · tests du moteur mis à jour.

---

### 🔹 ÉTAPE 06 — Sauvegarde
**À faire :**
- Sauvegarde **automatique** à chaque tour.
- **3 emplacements** manuels : sauvegarder, charger, supprimer (avec date, pays et durée au pouvoir).
- Le bouton « Continuer » recharge la dernière partie.
- Numéro de **version de sauvegarde** avec système de migration pour les mises à jour futures.
- Interface de stockage abstraite (`storage.ts`) pour passer facilement à Capacitor Preferences.

➕ **Ajouts (feuille de route §3) :** sauvegarde du scénario, du niveau de jeu, des effets différés
et des promesses.

✔️ Fermer puis rouvrir la page conserve la partie · les 3 emplacements fonctionnent.

---

### 🔹 ÉTAPE 07 — Événements aléatoires
📖 Parties 4.6 et 4.7

**À faire :**
- Créer `src/engine/events.ts` : sélection des événements selon les **conditions**, la **probabilité** et un **délai** avant qu'un même événement puisse revenir.
- Créer `src/data/events.json` avec **40 événements** variés (catastrophes, économie, politique, international, société), en FR et EN.
- Prévoir des événements **spécifiques à certains pays** (cyclones pour Madagascar, séismes pour le Japon, etc.).
- **Fenêtre Événement :** titre, illustration ou icône, texte, 2 à 4 choix avec un aperçu des effets (optionnel selon la difficulté).
- Maximum 1 ou 2 événements par mois.

➕ **Ajouts (feuille de route §3) :**
- **Événements en deux familles** : `events_universels.json` + `events_pays/XXX.json` (exclusifs).
- **Chaînes d'événements** (une grève mal gérée devient une grève générale) et **crises sur
  plusieurs mois** (cyclone : alerte → impact → urgence → distribution → reconstruction).
- **Événements saisonniers** et **mémoires historiques** des profils de pays.
- **Encart « Contexte historique »** dans les événements inspirés de faits réels : court, neutre,
  avec sa source (règles : feuille de route §5).
- **Résultats incertains** : ils dépendent de la situation (loyauté de l'armée, finances…).

✔️ Des événements apparaissent · les choix modifient les statistiques · au moins 40 événements · tests.

---

### 🔹 ÉTAPE 08 — Ministres
📖 Partie 4.1

**À faire :**
- Créer `src/data/names.json` : prénoms et noms par région du monde (dont des noms malgaches pour Madagascar).
- Générer un gouvernement en début de partie : 16 ministres avec compétence, loyauté et corruption (1–10), parti et avatar.
- **Écran Gouvernement :** liste, fiche détaillée, renvoyer, nommer (choix entre 3 candidats générés).
- La compétence améliore l'efficacité du ministère, la corruption réduit le budget réellement utilisé.
- Événements liés : scandale, démission, trahison d'un ministre peu loyal.

➕ **Ajouts (feuille de route §3) :**
- **Loyauté → information imparfaite** : un ministre peu loyal présente des chiffres embellis
  (selon le niveau de jeu).
- **Actions d'agenda** (rencontrer un syndicat, voyager) qui coûtent du capital politique.

✔️ Les ministres ont un effet mesurable sur la simulation · tests.

---

### 🔹 ÉTAPE 09 — Lois et parlement
📖 Partie 4.2

**À faire :**
- Créer `src/data/laws.json` avec **au moins 40 lois** (économie, société, justice, libertés, armée, environnement, politique).
- Chaque loi : nom, description, catégorie, coût, effets, soutien parlementaire nécessaire, réaction des groupes sociaux, lois incompatibles.
- **Parlement :** répartition des sièges par parti, vote calculé selon le soutien et l'idéologie.
- **Écran Lois :** proposer (avec probabilité d'adoption), lois en vigueur, abroger.
- Régimes autoritaires : décret possible, mais coût en stabilité et en relations internationales.

➕ **Ajouts (feuille de route §3) :**
- **Pouvoirs du dirigeant** issus du profil (décret, veto, dissolution, loi sans vote, état
  d'urgence, référendum) — vérifiés dans la constitution en vigueur.
- **Majorité / cohabitation / coalition**, **motions de censure**, **Cour constitutionnelle**
  (elle peut annuler une loi).
- **Délais de promulgation** et **calendrier du budget annuel** (délais institutionnels du profil).

✔️ Proposer, voter et abroger fonctionnent · au moins 40 lois en FR et EN · tests.

---

### 🔹 ÉTAPE 10 — Groupes sociaux
📖 Partie 4.4

**À faire :**
- 11 groupes (peuple, pauvres, riches, armée, religieux, jeunes, agriculteurs, ouvriers, opposition, médias, investisseurs étrangers) avec une satisfaction de 0 à 100 et un poids dans la population.
- Réactions aux lois, au budget, aux impôts, aux événements.
- Influence sur la popularité (moyenne pondérée), la stabilité, les élections, les grèves, le coup d'État (armée).
- **Écran Société :** jauges par groupe avec la raison principale de leur humeur.

➕ **Ajouts (feuille de route §3) :**
- **Piliers du pouvoir** (peuple, armée, **police séparée de l'armée**, élites économiques,
  religieux, parti/coalition, partenaires étrangers, famille royale) avec satisfaction et poids
  propres au pays.
- **Médias et scandales**, **la rue** (tensions sociales, grève générale).
- **Promesses et crédibilité** (tenues ou non), **répression coûteuse** et au résultat incertain.

✔️ Réactions logiques et compréhensibles · tests.

---

### 🔹 ÉTAPE 11 — Diplomatie et IA des autres pays
📖 Partie 4.3

**À faire :**
- Relations de −100 à +100 avec chaque pays (valeurs de départ réalistes).
- Toutes les actions de la partie 4.3, avec coûts, conditions et délais.
- Organisations : ONU, Union africaine, UE, OTAN, BRICS, SADC, etc. (selon le pays).
- Commerce : les accords augmentent la croissance, les sanctions la réduisent.
- `src/engine/ai.ts` : chaque pays IA a une personnalité (pacifique, agressif, commerçant…) et agit chaque mois (proposer un accord, sanctionner, menacer, aider).
- **Écran Monde :** liste des pays avec recherche, fiche pays, actions. Carte du monde SVG simple si possible.

➕ **Ajouts (feuille de route §3) :**
- Relations avec les **bailleurs** (FMI, Banque mondiale : prêt simple).
- **Blocs régionaux** (UA, SADC, UE…), voisins et grandes puissances.
- Les autres pays du monde existent comme **partenaires diplomatiques simplifiés** (non jouables).

✔️ Les relations évoluent et ont des effets · les pays IA agissent · tests.

---

### 🔹 ÉTAPE 12 — Armée et guerre
**À faire :**
- Effectifs, équipement (terre, air, mer), moral, budget, soutien de l'armée.
- Actions : recruter, moderniser, déployer, déclarer la guerre (si conditions), proposer la paix.
- Combat simplifié mois par mois : puissance + alliés + moral + hasard.
- Conséquences : pertes, coûts, popularité, sanctions, réparations, fin de guerre.
- Lien direct entre le soutien de l'armée et le risque de coup d'État.
- **Écran Armée.**

➕ **Ajouts (feuille de route §3) :** loyauté de l'armée **et** de la police (deux jauges distinctes).

✔️ Une guerre peut être gagnée ou perdue · les conséquences s'appliquent · tests.

---

### 🔹 ÉTAPE 13 — Élections et fins de partie
**À faire :**
- Élections selon la durée du mandat du pays (démocraties). Option de limitation des mandats.
- Sondages mensuels 6 mois avant le vote.
- **Campagne :** dépenser de l'argent, meetings, promesses (qu'il faudra tenir), débat avec 3 choix de réponse.
- **Écran Résultats :** décompte animé.
- **Fins de partie :** défaite électorale, coup d'État, révolution, faillite (dette ingérable), défaite militaire, démission forcée.
- **Écran de fin :** cause, durée au pouvoir, score, meilleures et pires statistiques, bouton « Rejouer ».

➕ **Ajouts (feuille de route §3) :**
- **Modes de scrutin** et **limites de mandats** issus du profil (direct 1 ou 2 tours, grands
  électeurs, élu par le parlement, 2 mandats consécutifs / à vie, mandat unique…).
- **Élections de mi-mandat** (États-Unis), formation du gouvernement.
- **Objectifs de scénario** (facultatifs), **score d'héritage** sur 5 axes (prospérité, développement
  humain, stabilité, libertés, puissance), **épilogue** écrit comme un livre d'histoire,
  **comparaison avec la réalité** : les résultats du joueur comparés aux vrais chiffres de la
  période, **sans nommer ni montrer de dirigeants réels vivants ou récents**.

✔️ Les élections arrivent au bon moment · chaque fin est possible et couverte par un test.

---

### 🔹 ÉTAPE 14 — Graphiques et journal d'actualités
**À faire :**
- Historique mensuel des principales statistiques dans le `GameState` (limité pour ne pas alourdir la sauvegarde).
- **Écran Statistiques :** graphiques Recharts (PIB, croissance, chômage, inflation, dette, popularité) avec un choix de période (1 an, 5 ans, tout).
- **Journal d'actualités :** titres générés à partir des événements, lois, élections, actions des pays IA.

➕ **Ajouts (feuille de route §3) :**
- **Sondages avec marge d'erreur** (± 3 points dans un pays riche, ± 8 dans un pays pauvre,
  selon le niveau de jeu).
- Le journal relaie les **scandales** (médias) et les promesses non tenues.

✔️ Les graphiques montrent l'historique · le journal se remplit au fil des tours.

---

### 🔹 ÉTAPE 15 — Contenu complet des 15 pays : 150 événements, succès (modifiée)
📖 Partie 4.8 · `docs/feuille_de_route.md` §2.1 et §3

**À faire :**
- **Contenu complet des 15 pays** (remplace « tous les pays du monde ») :
  - **4 pays « vitrines »** très détaillés — Madagascar, France, États-Unis, Allemagne — avec
    **15 à 20 événements historiques exclusifs** chacun ;
  - les **11 autres pays** avec **5 à 8 événements exclusifs** chacun ;
  - **150 événements au total** en FR et EN.
- Créer `achievements.json` et le système de succès (au moins 25), avec une notification au déblocage et un écran Succès.
- Vérifier les performances (chargement rapide, tour rapide).

✔️ Contenu complet des 15 pays · 150 événements · les succès se débloquent · un tour prend moins de 200 ms.

---

### 🔹 ÉTAPE 15B — Encyclopédie intégrée (nouvelle)
📖 `docs/feuille_de_route.md` §2.6 et §2.7

**À faire :**
- Fiches courtes et vulgarisées (3 à 5 phrases), dans `src/data/encyclopedie/` avec leurs sources :
  pays, institutions (parlement, cour constitutionnelle…), organisations (ONU, UA, SADC, FMI…),
  grandes dates, régions principales, ressources.
- Accessibles depuis les écrans et les événements (lien « Encyclopédie »).

✔️ Les fiches s'ouvrent depuis les écrans et les événements · chaque fiche a sa source · FR/EN.

---

### 🔹 ÉTAPE 16 — Sons, animations, tutoriel, finitions
📖 Partie 5

**À faire :**
- Musique de menu, musique de jeu et effets sonores **libres de droits**, stockés dans le dépôt, avec les crédits dans l'écran Crédits.
- Animations douces (transitions d'écran, jauges, compteurs).
- **Tutoriel interactif** pour la première partie (bulles d'explication pas à pas, que l'on peut passer).
- **Écran Paramètres complet :** langue, volume de la musique et des sons, vibrations, réinitialiser.
- **Écran Crédits.**
- Optimisation pour petits et vieux téléphones, accessibilité (contrastes, tailles).

➕ **Ajouts (feuille de route §3) :**
- **Choix des 3 niveaux de jeu** (Découverte, Réaliste, Impitoyable).
- **Tutoriel** sur le capital politique et les institutions.

✔️ Le tutoriel guide un débutant · le jeu est fluide · aucun texte non traduit.

---

### 🔹 ÉTAPE 17 — Application Android construite par GitHub
**À faire :**
- Ajouter Capacitor (`appId: mg.alphaproduction.filoha`, `appName: Filoha`) et la plateforme Android.
- Passer la sauvegarde sur `@capacitor/preferences`.
- Icône d'application et écran de démarrage en style illustré V5 (fond ciel, logo FILOHA de la maquette `#f-chargement`).
- Bouton « retour » Android géré proprement (fermer une fenêtre, revenir en arrière, demander avant de quitter).
- Créer `.github/workflows/android.yml` :
  - à chaque push sur `main`, construire un **APK de test** et le mettre en téléchargement (artifact),
  - lors d'un tag `v*`, créer une **Release** GitHub avec l'APK et un **AAB signé** (keystore dans les **secrets GitHub** : `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`).
- Le propriétaire **n'a pas Android Studio** : tout doit se faire via GitHub Actions.
- Lui expliquer **clic par clic** comment télécharger et installer l'APK, et comment ajouter les secrets.
  Si une keystore doit être créée, fournir un workflow manuel qui la génère et explique comment la sauvegarder en lieu sûr.

✔️ Un APK téléchargeable est produit · il s'installe et fonctionne sur un téléphone Android, hors-ligne.

---

### 🔹 ÉTAPE 18 — Préparation Google Play, publicités et achats
📖 Partie 9

**À faire :**
- Intégrer Google AdMob (avec les **identifiants de TEST** tant que le propriétaire n'a pas fourni les vrais) :
  - pub récompensée (bonus d'argent ou annuler un événement),
  - pub entre les tours (maximum 1 toutes les 5 minutes, jamais pendant le tutoriel).
- Achat intégré **« Supprimer les publicités »**.
- Écran de consentement (RGPD / confidentialité).
- Créer `docs/politique-de-confidentialite.md` (publiée sur GitHub Pages).
- Créer `docs/fiche-google-play.md` : titre, description courte (80 caractères), description longue, mots-clés, en FR et EN.
- Expliquer au propriétaire comment créer ses comptes AdMob et Google Play Console.

➕ **Ajouts (feuille de route §3) :** **vérification finale** de toutes les données réelles —
plus aucun statut `a_verifier` dans `docs/recherches/` et dans les données du jeu.

✔️ Les pubs de test s'affichent · l'achat de test fonctionne · les documents de publication sont prêts.

---

## 6. GESTION DES BUGS

Quand le propriétaire signale un problème :
1. Reformule le problème pour vérifier que tu l'as compris.
2. Trouve la cause et corrige-la **sans toucher au reste**.
3. Ajoute un **test** qui empêche ce bug de revenir.
4. `npm run build` et `npm test` doivent réussir, puis envoi avec un commit `Correction : ...`.
5. Ajoute une ligne dans `JOURNAL.md`.
6. Explique simplement ce qui n'allait pas et comment vérifier que c'est corrigé.

**Règle absolue :** on ne fait **jamais** passer un test en neutralisant le
mécanisme qu'il vérifie. Le test doit s'exécuter sur le vrai mécanisme : si
le code est inactivé, temporisé ou contourné pour faire passer le test, le
test est invalide (il ne protège plus contre le bug). Pour adapter un test
existant après une correction, redimensionne ses bornes pour refléter le
comportement corrigé, sans désactiver la logique sous test.

Si un workflow GitHub Actions échoue (croix rouge ❌), c'est **à toi** de lire l'erreur et de corriger.

---

## 7. DÉFINITION DE « TERMINÉ »

Une étape n'est **terminée** que si :
- [ ] tout ce qui est listé dans « À faire » est réalisé,
- [ ] tous les critères ✔️ sont respectés,
- [ ] `npm run verifier` ✅ et `python scripts/verifier_ecran.py` ✅ (règle 23, résumés dans `JOURNAL.md` et la PR),
- [ ] les workflows GitHub Actions sont **verts**,
- [ ] la version en ligne fonctionne sur https://alphaproductionmg-pixel.github.io/Filoha/,
- [ ] aucun texte non traduit, aucune donnée en dur,
- [ ] `README.md` (case cochée) et `JOURNAL.md` sont mis à jour,
- [ ] le propriétaire a reçu le message de fin d'étape (modèle de la section 4).
