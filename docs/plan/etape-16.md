# Étape 16 — Niveaux de jeu, sons, animations, tutoriel, paramètres, finitions

> Fichier de plan. Lis-le en entier avant de coder. Les règles réelles
> ci-dessous (licences, normes d'accessibilité) sont **déjà vérifiées** : ne les
> change pas. Si une valeur te semble fausse, écris-le dans `a_verifier.md` et
> garde quand même la valeur du plan.
> **[réglage de jeu]** = choix de jeu, pas une donnée réelle : à garder tel quel.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Le jeu devient **agréable et accueillant** : le joueur choisit son **niveau**,
un **tutoriel** guide sa première partie, une **musique calme** l'accompagne
(plus tendue pendant les crises), et tout reste **fluide sur un petit et vieux
téléphone**.

## 1. Règle d'or : non-régression

1. Sons, animations, tutoriel et paramètres **ne changent aucune statistique**.
   Au niveau **Réaliste**, l'audit 10 ans × 15 pays est **IDENTIQUE** (au
   centième) à celui de fin d'étape 15B.
2. Pendant une bulle du tutoriel, le jeu est **en pause** ; le tutoriel ne
   force jamais un événement ni un choix.
3. La disposition V4 (`MAQUETTE_INTERFACE_V4.html`) **ne change pas**, sauf les
   corrections d'accessibilité du §8. Thème **sombre uniquement** : aucune
   option de thème.

## 2. Fichiers

| Fichier | Contenu |
|---|---|
| `src/screens/ChoixNiveau.tsx` | choix du niveau (§3) |
| `src/audio/sons.ts` | lecteur de musique et de sons (§4) |
| `public/sons/` | fichiers audio retenus |
| `docs/credits_sons.md` + `src/screens/Credits.tsx` | crédits (§4.4) |
| `src/tutoriel/etapes.ts`, `src/tutoriel/Bulle.tsx` | tutoriel (§6) |
| `src/screens/Settings.tsx` | paramètres complets (§7) |
| `src/engine/__tests__/niveaux.test.ts`, `src/__tests__/tutoriel.test.tsx`, `src/__tests__/textes.test.tsx` | tests du §11 |

## 3. Choix des 3 niveaux de jeu (validés le 04/12/2026)

Écran après le choix du pays et avant la création du dirigeant. 3 grandes
cartes, **Réaliste** sélectionné par défaut. Le niveau change **les aides,
jamais les données réelles**.

| | Découverte | Réaliste | Impitoyable |
|---|---|---|---|
| Chiffres | Exacts | Petite marge d'erreur | Peu fiables, ministres qui peuvent mentir |
| Conséquences des choix | Affichées avant de décider | Tendance seulement | Rien d'affiché |
| Alertes de danger | Longtemps à l'avance | Peu avant | Aucune |
| Capital politique | Généreux | Normal | Limité |
| Crises | Moins fréquentes | Réalistes | Plus fréquentes |
| Sauvegardes | Libres | Libres | Une seule sauvegarde automatique |

- Utilise les multiplicateurs **déjà dans le code** (`MULTIPLICATEURS_NIVEAU_JEU`,
  `CAPITAL_MULTIPLICATEUR_NIVEAU`, `SEUIL_SONDAGE_MULTIPLICATEUR_NIVEAU`) : n'en
  invente pas d'autres. Si une ligne du tableau n'a encore aucun effet dans le
  code, écris-la dans le `JOURNAL.md` et ajoute l'effet le plus simple.
- Impitoyable : une seule sauvegarde automatique, écrite à chaque tour ; pas de
  « Charger » d'une autre sauvegarde pour cette partie.
- Le niveau ne change plus pendant la partie (affiché dans le menu Pause).

## 4. Le son (décision du propriétaire du 07/12/2026)

### 4.1 Les sources autorisées : CC0 seulement

Le dépôt GitHub est **public** : tout fichier audio qu'il contient peut être
téléchargé tel quel. Pour ne jamais enfreindre une licence, n'utilise **que des
fichiers CC0** (domaine public, usage commercial libre, sans attribution
obligatoire) :

| Source | Ce qui est autorisé |
|---|---|
| Kenney (kenney.nl) | packs audio CC0 : « Interface Sounds », « UI Audio », « Music Jingles » |
| Freesound | **uniquement** les fichiers dont la licence affichée est « Creative Commons 0 » |
| OpenGameArt | **uniquement** les fichiers dont la licence est « CC0 » |
| Pixabay | **uniquement** les fichiers publiés **avant le 9 janvier 2019** (CC0 selon les conditions de Pixabay du 20/10/2026) ; les fichiers plus récents ont une licence qui interdit la redistribution « telle quelle » : **refusés** |

Interdit : toute musique sans licence claire, « libre de droits » sans texte de
licence, CC BY-NC, ou tout fichier créé par une IA de musique.

### 4.2 Ce qu'il faut

| Emplacement | Usage | Durée |
|---|---|---|
| `musique_menu` | menu principal, calme et « présidentiel » | boucle 60–180 s |
| `musique_jeu` | partie, calme | boucle 60–180 s |
| `musique_crise` | partie pendant une crise | boucle 60–180 s |
| `jingle_victoire`, `jingle_defaite` | résultats d'élection | 2–6 s |
| `jingle_succes` | succès débloqué | 1–3 s |
| 8 effets | toucher, ouvrir, fermer, pièce (budget), alerte (événement), nouveau mois, notification, coup de marteau (vote d'une loi) | < 1,5 s |

- « Crise » = événement majeur en cours, guerre, ou `tensions` ≥ 70 [réglage de jeu].
  Passage d'une musique à l'autre en fondu de 2 s.
- Format OGG (lu par le WebView d'Android) ; poids total des sons **≤ 6 Mo**
  [réglage de jeu].

### 4.3 Le propriétaire choisit en écoutant (pause obligatoire)

1. **Phase A** : pour chacune des 3 musiques, choisis **3 candidates** CC0 ;
   pour les jingles et effets, 1 proposition chacun. Mets-les dans
   `public/sons/candidats/` avec une page d'écoute simple (ouverte par
   `?ecoute=1`, absente du build final) qui montre : nom, source, licence, lien.
2. Pousse, et écris dans la PR : « Phase A prête : écoutez et choisissez ».
   **Arrête-toi** et attends le choix du propriétaire (exemple : « menu 2, jeu 1,
   crise 3 »).
3. **Phase B** : garde les fichiers choisis dans `public/sons/`, supprime
   `candidats/` et la page d'écoute, puis continue l'étape.

### 4.4 Crédits

`docs/credits_sons.md` et l'écran **Crédits** : titre, auteur, source (lien),
licence, date de téléchargement, pour chaque fichier (même CC0 : c'est une
preuve d'origine). L'écran Crédits cite aussi les polices (Fredoka, Lilita One)
et les bibliothèques principales.

### 4.5 Comportement

- La musique ne démarre **qu'après le premier toucher** (règle des navigateurs
  sur la lecture automatique).
- Musique et sons coupés quand l'application passe en arrière-plan
  (`visibilitychange`), repris au retour.
- Volumes séparés Musique / Sons (0–100 ; départ 60 et 80 [réglage de jeu]).
- **Vibrations** : interrupteur ; dans cette étape, `navigator.vibrate` (court,
  pour les alertes) ; rien si le téléphone ne le permet pas.

## 5. Animations

- Transitions d'écran et de fenêtres : 150 à 250 ms [réglage de jeu].
- Jauges et compteurs (trésor, sondage, capital) : animation vers la nouvelle
  valeur en 400 ms au plus.
- Aucune animation ne bloque un bouton.
- Respecte le réglage du téléphone `prefers-reduced-motion` **et** le paramètre
  « Animations réduites » : alors, plus aucune animation de mouvement.

## 6. Tutoriel interactif (première partie)

- Bulles pas à pas avec une flèche vers l'élément, boutons **« Suivant »** et
  **« Passer le tutoriel »**. Rejouable depuis les Paramètres.
- 10 bulles :
  1. Les barres du haut ; la popularité est **un sondage** avec une marge.
  2. Le **capital politique** : départ 30, il revient chaque mois, les actions
     le dépensent.
  3. Le temps : vitesse, pause.
  4. Le rapport mensuel et le briefing du chef de cabinet.
  5. Le budget.
  6. Les ministres.
  7. Les lois et le Parlement (majorité, Cour constitutionnelle).
  8. Les élections et la limite de mandats **de votre pays**.
  9. Le « ? » qui ouvre l'encyclopédie.
  10. La sauvegarde (et la règle Impitoyable si ce niveau est choisi).
- **Textes adaptés au pays** (lus dans les données) : FRA Premier ministre et
  cohabitation ; USA Congrès et veto ; DEU coalition et frein à l'endettement ;
  MDG transition et calendrier électoral ; MAR et SAU monarchie (pas d'élection
  du chef de l'État) ; CHN parti unique.
- **Conseils de « première fois »** (une seule fois chacun) : premier événement,
  première loi, première élection, premier conseil des ministres.
- Jamais de publicité pendant le tutoriel (règle reprise à l'étape 18).

## 7. Écran Paramètres complet

Langue · volume Musique · volume Sons · Vibrations · Animations réduites ·
**Taille du texte** (100 / 115 / 130 %) · Revoir le tutoriel · Crédits ·
Version du jeu · **Réinitialiser** (efface parties, succès, réglages ; double
confirmation). Pas d'option de thème (décision n°4).

## 8. Accessibilité

- Contrastes (norme WCAG 2.2) : texte normal ≥ **4,5:1** ; grand texte (≥ 24 px,
  ou ≥ 18,66 px en gras) et éléments d'interface (bordures, icônes utiles)
  ≥ **3:1**. Vérifie chaque couple or / sable du thème illustré V5 et écris les
  rapports de contraste dans le `JOURNAL.md`. Corrige la teinte si besoin, sans
  changer l'esprit illustré V5 (fond ciel → sable, panneaux crème bordés d'or).
- Zones touchables : au moins **44 px** (règle 15 d'AGENTS) ; **48 px** là où la
  place le permet (recommandation d'Android : 48 dp).
- Une information n'est jamais donnée **seulement par la couleur** : hausses et
  baisses ont aussi une flèche ▲ ▼.
- Avec la taille de texte 130 %, aucun texte coupé à 360 × 640.

## 9. Petits et vieux téléphones

- Build : JavaScript du premier écran ≤ **250 Ko compressés** [réglage de jeu] ;
  Recharts, encyclopédie et sons chargés à la demande.
- Mesures avec Playwright à 360 × 640 et le ralentissement processeur ×4 de
  Chrome : premier écran affiché en moins de **3 s** ; un tour en moins de
  **200 ms** [réglage de jeu].
- Images et icônes compressées ; aucun fichier de plus de 300 Ko hors sons.

## 10. Aucun texte non traduit

Leçon de l'étape 04 (défaut C) : un test Playwright parcourt **tous les
écrans** en FR puis en EN et échoue s'il voit une clé brute (texte du type
`mot.mot` ou `mot.mot_mot`) ou un texte vide dans un bouton.

## 11. Tests obligatoires

1. **Non-régression** : niveau Réaliste → audit identique à la fin de 15B (±0,01).
2. **Niveaux** : Découverte → sondage = popularité réelle ; Impitoyable → marge
   doublée (code de l'étape 04) et une seule sauvegarde possible.
3. **Tutoriel** : pendant une bulle, le tour n'avance pas ; « Passer » le ferme
   pour toujours ; « Revoir » le relance.
4. **Pays** : la bulle 8 de SAU ne parle pas d'élection présidentielle ; celle
   de FRA parle de cohabitation.
5. **Son** : aucune lecture avant le premier toucher ; volume 0 = aucun son ;
   passage en arrière-plan = pause.
6. **Crise** : `tensions` = 75 → `musique_crise` ; retour à 60 → `musique_jeu`.
7. **Licences** : chaque fichier de `public/sons/` a une ligne dans
   `docs/credits_sons.md` avec une licence « CC0 ».
8. **Animations réduites** : aucune transition CSS de mouvement active.
9. **Contrastes** : test automatique des couples de couleurs du thème (≥ 4,5:1 texte).
10. **Textes** : le test du §10 passe en FR et EN.
11. **Taille** : le premier écran ≤ 250 Ko compressés (lu dans le rapport de build).

## 12. Sauvegarde

Réglages et « tutoriel vu » : dans le magasin des paramètres (profil joueur),
pas dans la partie. Partie : `niveauDeJeu` existe déjà ; ajoute
`sauvegardeUnique` (Impitoyable). Version + 1 ; migration : `sauvegardeUnique = false`.

## 13. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays aux 3 niveaux (tableau dans le `JOURNAL.md`) ; Réaliste = baseline.
- Mesures du §9 et rapports de contraste du §8 dans le `JOURNAL.md`.
- Captures 360 × 640 : choix du niveau, une bulle du tutoriel, Paramètres,
  Crédits, dans `docs/captures/etape-16/`.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
