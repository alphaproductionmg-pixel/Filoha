# Étape 09B — Apparence illustrée (maquette V5)

> Plan rédigé par le vérificateur le 2026-12-14. **Pré-requis** : les étapes 08 et 09 sont
> fusionnées dans `main`. Pars de `main` à jour. Pas de fusion avant ma validation.
> Le propriétaire a **validé** la maquette V5 le 14/12/2026. Elle **remplace** le thème
> sombre bleu nuit / or (V4).

## 0. Ce que cette étape fait (et ne fait pas)

- Elle change **seulement l'apparence** et la **navigation** : couleurs, police, images,
  disposition de l'écran principal, parcours de création de partie, Paramètres.
- Elle **ne change pas le moteur** : aucun fichier de `src/engine/` sauf les tests
  d'interface, aucune donnée de `src/data/` sauf les 3 nouveaux fichiers listés au §6 et au §7B (`aide.ts`).
  L'audit 15 pays × 10 ans doit rester **IDENTIQUE**. `VERSION_ETAT` ne change pas
  (les nouveaux choix sont dans le store des paramètres, pas dans la partie).
- **Aucune fonction ne disparaît** : chaque bouton qui existe dans `src/ui/disposition.ts`
  au début de l'étape garde son panneau et son statut (actif / verrouillé). Seul son
  **emplacement** change (tableau du §5).
- Les 3 fichiers protégés (`budget_pays.ts`, `budget.ts`, `budget.test.ts`) ne bougent pas.

## 1. Référence visuelle (à lire en premier)

Télécharge depuis le Google Drive du propriétaire, dossier `instructions_IA/apparence_V5/` :

| Fichier Drive | Destination dans le dépôt |
|---|---|
| `MAQUETTE_V5_ILLUSTREE.html` (1 Mo, autonome) | `docs/maquettes/V5/MAQUETTE_V5_ILLUSTREE.html` |
| `conseiller_hasina.webp` | `src/assets/conseillers/hasina.webp` |
| `conseiller_marc.webp` | `src/assets/conseillers/marc.webp` |
| `conseiller_henri.webp` | `src/assets/conseillers/henri.webp` |
| `conseiller_mei.webp` | `src/assets/conseillers/mei.webp` |
| `conseiller_kofi.webp` | `src/assets/conseillers/kofi.webp` |
| `conseiller_lucia.webp` | `src/assets/conseillers/lucia.webp` |
| `decor_tropicale.webp` | `src/assets/decors/tropicale.webp` |
| `decor_metropole.webp` | `src/assets/decors/metropole.webp` |
| `decor_desert.webp` | `src/assets/decors/desert.webp` |
| `decor_temperee.webp` | `src/assets/decors/temperee.webp` |
| `aide.ts` (textes des bulles « i » §7B et du tutoriel §7C) | `src/data/aide.ts` (copie telle quelle) |

- Ouvre la maquette dans le navigateur (Playwright) et fais une capture de chaque écran :
  c'est **le modèle à reproduire** (formes, couleurs, tailles, ombres, ordre).
  Dans la maquette : `aller('f-menu')`, `aller('f-pays')`… changent d'écran de création ;
  `voir('budget')`, `voir('lois')`… changent d'écran de jeu ; `ouvrirReglages()` ouvre les Paramètres.
- Les images sont créées pour Filoha (libres d'usage dans le projet). Ajoute
  `src/assets/conseillers/LISEZ_MOI.md` et `src/assets/decors/LISEZ_MOI.md` : « images
  générées pour Filoha le 14/12/2026, usage libre dans le projet ».
- Les chiffres écrits dans la maquette sont des **exemples** (Madagascar). Dans le jeu,
  **tous les chiffres viennent de l'état réel de la partie** (aucun chiffre en dur).

## 2. Thème : un seul fichier pour tout changer

Le propriétaire changera l'apparence plus tard : tout doit se régler à **un seul endroit**.

1. Crée `src/ui/theme.ts` (couleurs, rayons, ombres) et reporte-les dans
   `tailwind.config.js` (`theme.extend.colors`) **depuis ce fichier**. Valeurs exactes :

| Nom | Couleur | Nom | Couleur |
|---|---|---|---|
| `bleu` | `#1f6fd1` | `bleu-f` (foncé) | `#0f3f86` |
| `vert` | `#2fb35a` | `vert-f` | `#17773a` |
| `violet` | `#7b4fd6` | `violet-f` | `#4b2b9a` |
| `orange` | `#f39a1e` | `orange-f` | `#b8600a` |
| `or` | `#ffcf4a` | `or-f` | `#d99a12` |
| `creme` | `#fff8e8` | `encre` (texte) | `#1d2b45` |
| `rouge` | `#e8443a` | `gris-texte` | `#5d7185` |
| `ciel-haut` | `#bfe6ff` | `ciel-milieu` / `sable` | `#e8f6ff` / `#fdf6e3` |

   - Fond de l'application : dégradé vertical `ciel-haut` → `ciel-milieu` (38 %) → `sable`.
   - Hausse positive = `vert`, baisse négative = `rouge` (même règle qu'avant).
2. Composants de base à créer dans `src/components/ui/` (un fichier chacun), copiés du
   style de la maquette (classes CSS de `MAQUETTE_V5_ILLUSTREE.html` entre parenthèses) :
   - `BoutonOr` (`.btn-or`, `.suivant`) — dégradé `#ffe27a` → `#ffbf2e`, ombre intérieure basse `or-f`, texte `#5a3500`.
   - `BoutonBleu` (`.btn-rond`, `.date`) — dégradé `#2d7fe0` → `#1755ad`, ombre basse `#0d3c80`.
   - `TuileStat` (`.stat` + `.s1`…`.s4`) — 4 couleurs : bleu, vert, violet, orange.
   - `Panneau` (`.panneau`) — fond `creme`, bord `#f2d48a` 3 px, rayon 18 px.
   - `CarteBlanche` (`.carte`, `.loi`, `.ministre`) — fond blanc, bord `#dbe7f5` 2 px.
   - `Onglets` (`.onglets`), `Ligne` (`.ligne`), `Piste` (curseur `.piste`), `Pastille` (`.pastille`), `Etiquette` (`.etiquette`), `Fenetre` (`.toast`).
   - Tous les boutons s'enfoncent de 2 px au toucher (`:active { transform: translateY(2px) }`).
   - Zone de toucher ≥ 44 × 44 px (règle existante).
3. Remplace partout `bg-night`, `bg-card`, `text-gold`, `text-light`, `font-titre`…
   par les nouvelles classes. À la fin : `grep -rn "bg-night\|bg-card\|text-gold\|text-light\|Lilita\|Fredoka" src` = **0 résultat**.

## 3. Police : Nunito (fixe, incluse dans le jeu)

- Installe les fichiers depuis le paquet npm `@fontsource/nunito` (registre npm autorisé) :
  copie `nunito-latin-{600,700,800,900}-normal.woff2` **et** `nunito-latin-ext-{600,700,800,900}-normal.woff2`
  dans `src/assets/fonts/`, puis retire le paquet (pas de dépendance ajoutée).
- `@font-face` dans `src/index.css` avec `unicode-range` latin et latin-ext (accents français,
  ŋ, ñ, ã, ç… doivent s'afficher). `font-display: swap`. Police de secours :
  `"Nunito", "Segoe UI Rounded", "Trebuchet MS", system-ui, sans-serif`.
- Supprime les fichiers Fredoka et Lilita One et leurs `@font-face`.
- Licence : ajoute `src/assets/fonts/LICENCE_Nunito_OFL.txt` (texte OFL 1.1 du paquet).
- Poids utilisés : 600 (texte), 800 (libellés), 900 (titres, chiffres). Les tailles de la
  maquette sont la référence (titres d'écran 19 px, chiffres des tuiles 16 px, texte 12–13 px).

## 4. Parcours d'ouverture (tous les écrans dès l'ouverture du jeu)

Ordre exact, comme dans la maquette (`flux.html`) :

1. **Chargement** — décor flou en fond, logo « FILOHA », sous-titre « Simulateur de président »,
   jauge de chargement (durée réelle du chargement, au moins 1,2 s, au plus 2 s).
2. **Menu principal** — `MainMenu.tsx` : Nouvelle partie (or), Continuer, Charger une partie,
   Paramètres (gris). Garde toute la logique actuelle (confirmation, sauvegardes).
3. **Choix du pays** — `CountrySelect.tsx` : grille de cartes (drapeau, nom, `titre_dirigeant`,
   étiquette de difficulté depuis `countries.json` → `difficulte` : facile = vert, normal = orange,
   difficile = rouge). Les 4 points d'étape en haut (1/4).
4. **Votre personnage** — `PresidentCreate.tsx` : **tous les champs actuels restent**
   (nom, parti, idéologie, genre, avatar dessiné en code, mode de départ…) dans le style V5
   (`.champ`, `.puces`). Étape 2/4.
5. **Votre conseiller** — NOUVEL écran : grille des 6 conseillers (images §1), phrase
   « Il vous présente les événements et vous guide. Vous pourrez le changer dans les Paramètres. » Étape 3/4.
6. **Le décor de votre capitale** — NOUVEL écran : 4 décors avec leur nom. Pré-sélection selon
   le pays (le joueur peut changer) : tropicale = MDG, NGA, BRA, IND ; métropole = USA, CHN, JPN, ZAF ;
   désert = EGY, SAU, MAR ; tempérée = FRA, DEU, RUS, ARG. Bouton « Créer la partie ». Étape 4/4.
7. **Briefing** — `GameCreated.tsx` / `Briefing.tsx` : image du conseiller choisi + bulle de texte
   (le texte du briefing actuel, inchangé) + résumé (pays, personnage, niveau, conseiller, décor).
   Bouton « Commencer à gouverner ».

- Chaque écran a un bouton ◀ retour vers le précédent (sauf chargement et briefing).
- Le script `scripts/verifier_ecran.py` doit parcourir **ce nouveau parcours complet**.

## 5. Écran principal V5 — où va chaque bouton

Réécris `src/ui/disposition.ts` avec les zones V5 (toujours **un seul tableau**, une ligne par
bouton, testable sans React) : `haut`, `tuiles`, `ville`, `coteVille`, `evenement`, `cartesBas`,
`navigation`, `plus`.

| Zone V5 (maquette) | Contenu | Ouvre |
|---|---|---|
| `haut` (`.haut`) | drapeau, nom du pays, badge `titre_dirigeant` | — |
| `haut` | **pastille violette « Capital N »** sous le nom (le capital politique doit rester visible partout) | `capital` |
| `haut` (`.date`) | mois, année, « mois n » (+ « PAR MOIS » en petit) | `date` |
| `haut` | contrôle du temps ⏸ ▶ ⏩ **existant**, dessiné en boutons or (remplace « Mois suivant » de la maquette) | — |
| `tuiles` 1 bleu | Trésor (valeur) + « dette X % » | `tresor` |
| `tuiles` 2 vert | Popularité % + variation | `sondage` |
| `tuiles` 3 violet | Stabilité + « tensions N » | `societe` |
| `tuiles` 4 orange | Croissance % + « infl. X % » | `economie` |
| `ville` (`.ville`) | image du décor choisi ; étiquette « Palais » | `parlement` |
| `ville` | étiquette « Marché » | `economie` |
| `ville` (`.tension`) | « Humeur de la rue » = statistique `tensions` (jauge 0–100 ; texte : < 35 « calme », 35–65 « tendue », > 65 « explosive ») | — |
| `coteVille` (`.cotes`) | Réglages ⚙ | `regler` |
| `coteVille` | Presse / Journal (statut actuel de `droite_presse`) | idem |
| `coteVille` | Succès (verrouillé, nouveau bouton) | — |
| `evenement` (`.evt`) | **événement en cours** (`CarteEvenement`, mêmes choix et mêmes effets) avec l'image du conseiller ; s'il n'y a pas d'événement : bulle du conseiller « Aucun événement ce mois-ci » + bouton « Dossiers (n) » | `evenement` / `dossiers` |
| `cartesBas` gauche | « Budget de l'année » : recettes et dépenses en % du PIB (valeurs réelles de la partie) + barre | `budget` |
| `cartesBas` droite (`.obj`) | « Prochaine échéance » (fichier §6) | — |
| `navigation` (6 boutons) | Accueil · Budget · Actus · Lois · Société · Plus | — / `budget` / `dossiers` / `lois` / `societe` / écran Plus |
| `plus` (`.tuiles`, grille de 3) | Ministres, Parlement, Économie, Sondages, Diplomatie, Armée, Santé publique (`petits_sante`), Santé du dirigeant (`barre_sante`), Âge (`gauche_age`), Famille, Sauvegarde, Succès, Réglages (13 tuiles) | panneau actuel de chaque bouton |

- **Actus** ouvre les dossiers / l'actualité existants (`dossiers`) dans le style « journal » de la maquette (`.journal`) ; la pastille rouge = nombre de dossiers non traités.
- Un même panneau peut avoir deux boutons (ex. Réglages sur la ville et dans « Plus ») : chaque bouton a son propre `id` (ex. `plus_reglages`), un `id` n'est écrit qu'une fois.
- Un bouton verrouillé garde son cadenas (`.tuile.verrou`) et sa bulle « disponible à l'étape X » existante (`BulleVerrou`).
- Bas de l'écran (`.pied`) : « {titre_dirigeant} : {nom} · {niveau} » et « ● Partie sauvegardée » (état réel de la sauvegarde automatique).
- Écran de 320 × 568 : la ville passe à 200 px de haut ; rien ne déborde, pas de défilement horizontal.
- L'avatar du président dessiné en code reste affiché : petit rond (40 px) à gauche du drapeau dans `haut`.

## 6. Deux petits fichiers de données

1. `src/data/apparence.ts` : listes `CONSEILLERS` (id, nom, image) = hasina « Hasina », marc « Marc »,
   henri « Henri », mei « Mei », kofi « Kofi », lucia « Lucia » ; `DECORS` (id, nom FR/EN, image) ;
   `DECOR_PAR_PAYS` (§4.6). Ajouter un conseiller ou un décor = ajouter une ligne.
2. `src/data/echeances.ts` : prochaine échéance électorale **à la date de départ (janvier 2026)**,
   avec `source` et `verifieLe: '2026-12-14'` (règle 19) :

| Pays | Texte FR | Source |
|---|---|---|
| MDG | Présidentielle : sept. 2027 | HCC avis n°06 du 04/11/2026 ; calendrier officiel 2027-09 |
| FRA | Présidentielle : avril 2027 | Constitution art. 6–7 (mandat 2022–2027) |
| USA | Élections de mi-mandat : nov. 2026 | Constitution art. I §2 ; 3 nov. 2026 |
| CHN | Congrès du Parti : automne 2027 | rythme quinquennal (20e congrès oct. 2022) |
| RUS | Douma : sept. 2026 | Constitution art. 96 (mandat 5 ans, élue en 2021) |
| BRA | Présidentielle : oct. 2026 | Constitution art. 77 ; 4 oct. 2026 |
| NGA | Présidentielle : févr. 2027 | calendrier INEC connu au 1er janv. 2026 ; Constitution sect. 132 |
| IND | Législatives : avril 2029 | Constitution art. 83 (Lok Sabha élue en 2024) |
| DEU | Législatives : févr. 2029 | Loi fondamentale art. 39 (entre le 25/01 et le 25/03/2029) |
| JPN | Chambre haute : juil. 2028 | Constitution art. 46 (moitié élue en 2025) |
| ZAF | Législatives : mai 2029 | Constitution sect. 49 (élue en 2024) |
| MAR | Législatives : sept. 2026 | décret du 05/03/2026 : 23 sept. 2026 (Constitution art. 62) |
| EGY | Présidentielle : déc. 2029 | mandat 02/04/2024–2030 (Constitution art. 140) |
| SAU | Aucune élection nationale | Loi fondamentale de 1992 |
| ARG | Présidentielle : oct. 2027 | Constitution art. 90 et 94 |

   Clés FR/EN pour chaque texte. Écris dans `docs/recherches/a_verifier.md` :
   « JPN : législatives anticipées du 8/02/2026 = décision de dissolution, pas une échéance fixe » ;
   « NGA : loi électorale 2026 (18/02/2026) a avancé la présidentielle au 16/01/2027 ; le jeu part du calendrier connu au 1er janvier 2026 ».

## 7. Écrans secondaires et panneaux

- **Tous** les panneaux et écrans (Trésor, Sondage, Économie, Société, Budget, Rapport 12 mois,
  Âge, Date, Capital, Sauvegarde, Réglages, Lois, Parlement, Ministres, Événement, Dossiers,
  Briefing, Charger une partie) passent au style V5 : titre avec icône dorée (`.titre`),
  blocs `Panneau`, listes `Ligne`, boutons `BoutonOr`, onglets `Onglets`.
- Modèles exacts dans la maquette : Budget (`#e-budget`), Lois et Parlement (`#e-lois`, hémicycle
  `#hemi`), Société (`#e-societe`), Actualités (`#e-actus`), Gouvernement (`#e-ministres`), Plus (`#e-plus`).
- Les panneaux s'ouvrent **en plein écran entre `haut`+`tuiles` et `navigation`** (comme `.zone`
  dans la maquette), avec un bouton « ◀ Retour » ; plus de fenêtre sombre par-dessus.
- Le contenu, les chiffres, les causes (`CausesListe`), les boutons d'action et les messages
  d'erreur restent **les mêmes** ; seul le style change.
- Les icônes webp actuelles (`src/assets/icones/`) restent utilisables ; la maquette utilise
  des dessins SVG simples : tu peux les reprendre (SVG en code, pas de fichier externe).

## 7B. Bulles « i » : expliquer chaque choix (demande du propriétaire, 16/12/2026)

Le propriétaire a joué : « on comprend presque rien car il n'y a pas d'explication ». Chaque choix
doit avoir un **petit bouton « i »** juste à côté, qui ouvre une bulle « Ce que c'est / Ce que ça
implique ».

1. **Composant** `src/components/BulleInfo.tsx` : rond de 22 px, lettre « i », couleur `bleu` du
   thème, zone de toucher ≥ 44 px, `aria-label` « Explication » / « Explanation ». Un toucher ouvre
   une bulle crème (style `Panneau`) sous le choix ; un 2e toucher ou « Fermer » la ferme. Une seule
   bulle ouverte à la fois. Elle ne cache jamais le bouton de validation.
2. **Contenu de la bulle**, toujours dans cet ordre :
   - **Ce que c'est** : le texte de `src/data/aide.ts` (fourni, copie telle quelle) ou la
     `description` déjà présente dans les données (lois, événements).
   - **Ce que ça implique** : lignes **calculées automatiquement depuis les données du jeu**, jamais
     écrites à la main : coût en capital 🧠, coût en Trésor, effets (flèche verte ▲ / rouge ▼ et
     nom de la statistique), délai si l'effet est différé, chance de réussite si le choix est
     incertain (`chanceSucces`), suite possible (« Peut entraîner : … »), groupes **pour**
     (`reactionsGroupes` ≥ 1) et **contre** (≤ −1), seuil de vote (`AIDE_SEUILS`), « Cas réel »
     (`casReel`) s'il existe. Une ligne dont la donnée est absente n'est pas affichée.
   - Budget : pour un impôt ou un poste, le texte « + » et le texte « − » de `aide.ts`, plus la
     recette ou la dépense **actuelle** déjà calculée par le panneau.
3. **Où mettre un « i »** (tous obligatoires) :
   - chaque ligne d'impôt (7) et chaque poste de dépense (7) du Budget ;
   - chaque loi de la liste des Lois, et le seuil de vote ;
   - chaque choix d'une carte d'événement (Dossiers) ;
   - chaque action qui coûte du capital : Discours à la nation, Proposer une loi, Négocier, passer
     sans le Parlement (49.3, décret, DNU…), Veto, Dissolution, Référendum, Réviser la Constitution,
     Valider le budget, Réprimer ;
   - chaque tuile ou statistique affichée (popularité, stabilité, Trésor, croissance, cerveau…),
     avec `AIDE_STATS` ;
   - écran Société : chaque groupe (`AIDE_GROUPES`) et chaque pilier (`AIDE_PILIERS`), avec leur
     satisfaction ou leur niveau actuel.
4. **Toutes les étapes suivantes** ajoutent un « i » à chaque nouveau choix (règle à ajouter dans
   `AGENTS.md` §3 : « Chaque choix du joueur a une bulle « i » : texte dans `src/data/aide.ts` ou
   dans la donnée, implications calculées depuis les données »).
5. **Honnêteté des textes** : si un texte de `aide.ts` annonce un effet que le moteur ne calcule
   pas encore (ex. « les investisseurs sont moins attirés »), **ne change pas le moteur** :
   liste ces cas dans le JOURNAL (section « Textes d'aide à vérifier »). Le vérificateur ajustera.
6. **Tests** : (a) chaque clé de `CleImpot`, `ClePoste`, `COUTS_ACTIONS` (49_3, dnu, decret… →
   `passer_sans_parlement`), `IdGroupe`, `IdPilier` et chaque statistique affichée a un texte FR et EN non vide ;
   (b) rendu : ouvrir le « i » de la TVA affiche le texte « quoi » et les textes « + » / « − » ;
   (c) rendu : le « i » d'une loi affiche son coût en capital **égal** à `coutCapital` de la donnée
   et au moins un groupe pour ou contre ; (d) rendu : le « i » d'un choix d'événement affiche son
   `coutCapital` ; (e) 1 seule bulle ouverte à la fois.
7. **Captures** (§11) : ajoute 3 captures avec une bulle ouverte (Budget TVA, une loi, un choix
   d'événement).

## 7C. Tutoriel et « À faire ce mois-ci » (demande du propriétaire, 16/12/2026)

« Il faut une partie tutoriel pour que le joueur sache où il va et ce qu'il peut et doit faire. »
Textes fournis dans `src/data/aide.ts` (`TUTORIEL`, `CONSEILS_DU_MOIS`) : copie-les tels quels.

1. **Mission (où il va)** : sur l'écran principal, un bandeau court « 🎯 Mission : rester au
   pouvoir — prochaine échéance : {texte de `echeances.ts`} » (élément `data-tuto="mission"`).
   Un toucher ouvre la bulle « i » avec le texte de la bulle `but` du tutoriel.
2. **Tutoriel (première partie)** — `src/tutoriel/Tutoriel.tsx` :
   - démarre automatiquement au **1er mois de la première partie** (après le Briefing) ;
   - affiche les 10 bulles de `TUTORIEL` dans l'ordre, dites par le **conseiller choisi** (son
     image à côté de la bulle) ; flèche vers l'élément `cible` (attribut `data-tuto` = id du
     bouton de `disposition.ts`, ou `mission`, `barreHaut`, `temps`) ; cible absente → bulle centrée ;
   - boutons **« Suivant »** et **« Passer le tutoriel »** (FR/EN) ; le **jeu est en pause** pendant
     le tutoriel (le temps n'avance pas, aucune statistique ne change) ;
   - variables remplacées : `{conseiller}` (nom), `{pays}` (nom du pays), `{echeance}` (echeances.ts) ;
   - fin ou « Passer » → `tutorielVu: true` dans `settingsStore.ts` (clé `filoha:parametres`) ;
     bouton **« Revoir le tutoriel »** dans Paramètres (remet `tutorielVu` à false et le relance).
3. **« À faire ce mois-ci »** — `src/ui/conseils.ts` (fonction pure `conseilsDuMois(etat)`, lecture
   seule de l'état, **aucun changement du moteur**) + petit encadré sous le conseiller sur l'écran
   principal, 3 lignes au maximum, ordre de `CONSEILS_DU_MOIS` ; toucher une ligne ouvre le panneau
   `ouvre`. Conditions exactes [réglages d'interface] :
   - `dossier_en_attente` : au moins un événement en cours non résolu (`evenements.enCours`) ;
   - `tresor_negatif` : `statistiques.tresor < 0` ;
   - `budget_annee` : aucun budget validé dans l'année civile en cours (`budgetValideAuTour`
     absent, ou son année ≠ `date.annee`) ;
   - `tensions_hautes` : `statistiques.tensions >= 60` ;
   - `popularite_basse` : `statistiques.popularite < 40` ET le Discours à la nation est disponible
     (même règle que le bouton : capital suffisant et délai respecté) ;
   - `capital_plein` : `capitalPolitique >= 80` ;
   - `tout_va_bien` : seulement si aucune autre ligne.
4. **Plan 16** : dans `docs/plan/etape-16.md` §6, ajoute en tête : « La base du tutoriel est faite
   à l'étape 09B (10 bulles, mission, « À faire ce mois-ci », Revoir le tutoriel). L'étape 16
   ajoute : bulles Ministres, Élections et limite de mandats du pays, encyclopédie « ? »,
   sauvegarde et règle Impitoyable ; textes adaptés au pays ; conseils de première fois. »
   Fichiers du tableau §2 du plan 16 : `src/tutoriel/etapes.ts` devient « compléter
   `TUTORIEL` dans `src/data/aide.ts` ».
5. **Tests** : (a) première partie → la bulle 1 s'affiche, le tour ne change pas tant que le
   tutoriel est ouvert ; (b) « Passer » → `tutorielVu` true, pas de tutoriel à la partie
   suivante ; « Revoir le tutoriel » le relance ; (c) `conseilsDuMois` : un test par condition
   (7 cas) + au plus 3 lignes + `tout_va_bien` seul ; (d) les 10 cibles existent sur l'écran
   principal (ou la bulle est centrée) ; (e) `{pays}`, `{conseiller}`, `{echeance}` sont remplacés
   (aucune accolade visible).
6. **Captures** (§11) : bulle 1, bulle « budget » avec sa flèche, encadré « À faire ce mois-ci ».

## 8. Paramètres

Écran Paramètres (depuis le menu ET depuis le jeu), modèle `#f-reglages` :
- Langue (Français / English) — existant.
- **Conseiller affiché** : 6 miniatures, changement immédiat (l'écran principal change tout de suite).
- **Décor de la capitale** : 4 miniatures, changement immédiat.
- Sauvegarder / Charger / Retour au menu — existants.
- Enregistre `conseiller` et `decor` dans `settingsStore.ts` (clé `filoha:parametres`).
  Valeur absente (ancien joueur) : conseiller `hasina`, décor = `DECOR_PAR_PAYS` du pays joué.

## 9. Règles du dépôt à mettre à jour

- Copie ce plan tel quel dans `docs/plan/etape-09B.md`.
- `AGENTS.md` §3 « Style visuel » : remplace les 4 lignes par :
  « Style **illustré V5** (maquette validée le 14/12/2026 : `docs/maquettes/V5/`). Couleurs,
  rayons et ombres uniquement dans `src/ui/theme.ts`. Police **Nunito** incluse
  (`src/assets/fonts/`, licence OFL). Fond ciel → sable, panneaux crème bordés d'or, boutons
  en relief qui s'enfoncent au toucher. Vert = hausse positive, rouge = baisse négative.
  Les chiffres affichés viennent toujours de l'état réel de la partie. »
- Cherche « thème sombre », « bleu nuit », « #0b1a33 », « doré » dans `AGENTS.md`,
  `CONCEPTION_*.md`, `docs/plan/etape-10.md` à `etape-18.md` et `README.md` : remplace par
  « style illustré V5 » (et les couleurs du §2). Plans 16 et 17 : le logo et l'écran de
  démarrage suivent le style V5 (fond ciel, logo FILOHA de la maquette `#f-chargement`).
- README : nouvelles captures ; ligne « Étape 09B — Apparence illustrée » dans la liste des
  étapes. `docs/feuille_de_route.md` : ajoute l'étape 09B entre 09 et 10.

## 10. Tests

1. `disposition.test.ts` réécrit : chaque bouton présent avant l'étape existe encore (même `id`,
   même `panneau`, même `statut`) — liste comparée à celle de `main` avant l'étape ;
   chaque bouton actif ouvre un panneau qui existe ; les 6 boutons de navigation existent.
2. Test de rendu : choisir un conseiller et un décor dans le parcours → ils apparaissent sur
   l'écran principal ; les changer dans Paramètres → l'écran change ; relecture après rechargement.
3. Test : les 4 tuiles affichent les valeurs de l'état réel (MDG départ : trésor, popularité 56,
   stabilité, croissance) — pas de chiffre en dur.
4. Test : `echeances.ts` a 15 pays, chacun avec `source` et `verifieLe`.
5. Test : aucune classe ancienne (`bg-night`, `text-gold`…) dans `src/` (lecture des fichiers).
6. Audit moteur : IDENTIQUE (aucun changement de `src/engine/`).

## 11. Contrôle navigateur et captures

- `scripts/verifier_ecran.py` mis à jour pour le nouveau parcours. Il doit toujours vérifier,
  **sans en enlever** : 3 tailles (320×568, 360×640, 412×915), 0 erreur JavaScript, aucun
  débordement, **chaque** bouton de navigation, **chaque** tuile de « Plus » et **chaque** bouton
  de l'écran principal s'ouvre ou affiche sa bulle de verrou. Écris dans le JOURNAL le nombre
  de boutons testés avant et après.
- Captures 360×640 dans `docs/captures/etape-09B/` : chargement, menu, pays, personnage,
  conseiller, décor, briefing, écran principal MDG, écran principal FRA (autre décor), Budget,
  Lois et Parlement (hémicycle), Société, Plus, Paramètres. Compare chaque capture à la même
  vue de la maquette et corrige les écarts visibles.

## 12. JOURNAL et fin

- Section « Étape 09B — Apparence illustrée — date du jour » : fichiers créés, tableau des
  boutons (ancien emplacement → nouvel emplacement), poids ajouté au build (Ko), nombre de
  tests, résultat du contrôle navigateur, captures.
- Règle 23 : `npm run verifier` puis `npm run build && python3 scripts/verifier_ecran.py`
  puis `python3 scripts/test_evenement_mdg.py`. Pousse sur ta branche, ouvre la PR, donne le
  commit. **Pas de fusion avant ma validation.**

FIN DU PLAN 09B
