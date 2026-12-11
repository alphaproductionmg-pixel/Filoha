# Étape 14 — Graphiques, sondages et journal d'actualités

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Le joueur voit **l'histoire de son mandat** en graphiques (PIB, croissance,
chômage, inflation, dette, sondage), **comparée à la réalité** (10 vraies années
avant 2026 et les prévisions du FMI), et lit un **journal d'actualités** dont le
ton dépend de la **liberté de la presse** de son pays.

## 1. Règle d'or : non-régression

1. Cette étape **n'ajoute aucun effet** sur les statistiques. L'audit 10 ans ×
   15 pays est **IDENTIQUE** (au centième) à celui de fin d'étape 13B.
2. Le journal tire au hasard avec son propre flux : `melangerSeed(seed, 'journal')`.
   Aucun autre flux ne change.
3. Les graphiques montrent **ce que le joueur a vu**, jamais la valeur cachée :
   - popularité = **le sondage** (`SondageMensuel.valeur`), pas `statistiques.popularite`
     (même erreur que le défaut D de l'étape 04 : ne jamais la refaire) ;
   - si un ministre peu loyal a embelli un chiffre (étape 08), le graphique garde
     le chiffre embelli ; le vrai chiffre n'apparaît que lorsqu'il est découvert.
   - En **Découverte**, affiché = réel (aide du niveau).

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/engine/historique.ts` | enregistrement mensuel, compression annuelle (§3) |
| `src/engine/journal.ts` | génération des titres, ton selon la presse (§6–§7) |
| `src/data/realite_fmi_historique.ts` | tableau du §5 (2016–2025) |
| `src/screens/Statistiques.tsx` | écran des graphiques, **chargé à la demande** (`React.lazy`) |
| `src/screens/Journal.tsx` | écran du journal |
| `src/engine/__tests__/historique.test.ts`, `journal.test.ts` | tests du §10 |

Bibliothèque : **Recharts 3.11.3** (version stable au 07/12/2026 ; accepte React 18).
Installe-la avec `npm i recharts@3.11.3`. Elle ne doit être chargée **que** par
l'écran Statistiques (morceau séparé du build) : le premier écran ne doit pas
grossir de plus de **20 Ko compressés** [réglage de jeu]. Écris la taille avant /
après dans le `JOURNAL.md`.

## 3. Historique des statistiques

Ajoute à `GameState` :

```ts
historique: {
  mensuel: PointHistorique[];   // les 120 derniers mois au maximum
  annuel: PointAnnuel[];        // une ligne par année civile plus ancienne
}
interface PointHistorique {
  tour: number; annee: number; mois: number;
  pib: number;          // PIB réel affiché (milliards de dollars)
  croissance: number;   // % affiché
  chomage: number;      // % affiché
  inflation: number;    // % affiché
  detteRatio: number;   // 100 × dette / pibNominal
  sondage: number;      // SondageMensuel.valeur
  marge: number;        // SondageMensuel.marge
}
```

- Un point est ajouté **à la fin de chaque tour**, après le sondage.
- Quand `mensuel` dépasse 120 points : les 12 mois les plus anciens d'une même
  année civile deviennent **une** ligne `PointAnnuel` (moyenne des 12 mois pour
  croissance, chômage, inflation, sondage ; **valeur de décembre** pour PIB et
  `detteRatio`) [réglage de jeu].
- Arrondi à 2 décimales avant l'enregistrement (taille de la sauvegarde).
- Taille de la sauvegarde : toujours **≤ 200 Ko après 120 mois** (règle de
  l'étape 06) et **≤ 300 Ko après 600 mois** [réglage de jeu] (le dauphin
  permet des parties très longues).

## 4. Écran Statistiques

- 6 graphiques en ligne (Recharts `LineChart`) : PIB, croissance, chômage,
  inflation, dette (% du PIB), sondage.
- Choix de période : **1 an** (12 points mensuels), **5 ans** (60 points), **Tout**
  (annuel + mensuel).
- Bouton **« Comparer à la réalité »** (activé par défaut en Découverte) :
  - ligne grise **« Avant votre arrivée (FMI) »** : 2016 → 2025 (§5) ;
  - ligne pointillée **« Prévision du FMI »** : 2026 → 2031 (données de
    `src/data/realite_fmi.ts`, créées à l'étape 13) ;
  - jamais de nom de dirigeant réel, seulement « FMI ».
  - Pas de ligne réelle après 2031 (pas de donnée).
- Sondage : une **bande** autour de la courbe (valeur ± marge) et la phrase :
  « Marge d'erreur ±X points, comme un sondage sur environ N personnes ».
  Formule statistique réelle (sondage aléatoire simple, confiance 95 %) :
  `N = arrondi((1,96 × 0,5 / (marge / 100))²)`.
  Valeurs attendues : ±3 → **1 067** ; ±5 → **384** ; ±7,5 → **171** ; ±8 → **150**.
  En Découverte (marge 0) : pas de bande, phrase « Chiffre exact (aide Découverte) ».
- Chaque graphique a un bouton **« Voir les chiffres »** (tableau simple), pour
  l'accessibilité et les petits écrans.
- Thème sombre uniquement : couleurs prises dans le fichier de thème existant
  (bleu nuit et or). Tous les textes dans `fr.json` et `en.json`.
- Mise en page : l'écran tient sur 360 × 640 px sans défilement horizontal ;
  les graphiques défilent verticalement.

## 5. Données réelles 2016–2025 (FMI, World Economic Outlook, DataMapper, consulté le 07/12/2026)

Indicateurs FMI : `NGDP_RPCH` (croissance réelle %), `PCPIPCH` (inflation
moyenne %), `LUR` (chômage %), `GGXWDG_NGDP` (dette publique brute, % du PIB).
« — » = pas de donnée FMI : **ne trace rien** pour ces années (n'invente pas).
Les valeurs 2025 sont des estimations du FMI : écris « 2025 (estimation) ».

| Croissance | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
|---|---|---|---|---|---|---|---|---|---|---|
| MDG | 4 | 3,9 | 3,2 | 4,4 | -7,1 | 4,7 | 4,1 | 4,2 | 4,3 | 3,1 |
| FRA | 0,7 | 2,3 | 1,6 | 2,1 | -7,6 | 6,8 | 2,8 | 1,8 | 1,4 | 0,9 |
| USA | 1,8 | 2,5 | 3 | 2,6 | -2,1 | 6,3 | 2,4 | 2,9 | 3 | 2,3 |
| CHN | 6,8 | 6,9 | 6,8 | 6,1 | 2,3 | 8,6 | 3,1 | 5,4 | 5 | 5 |
| RUS | 0,2 | 1,8 | 2,8 | 2,2 | -2,7 | 5,9 | -1,4 | 4,1 | 4,9 | 1 |
| BRA | -3,3 | 1,3 | 1,8 | 1,2 | -3,3 | 4,8 | 3 | 3,2 | 3,4 | 2,3 |
| NGA | -1,6 | 0,8 | 1,9 | 2,2 | -6,4 | 1,1 | 4,3 | 3,3 | 4,1 | 4 |
| IND | 8,3 | 6,8 | 6,5 | 3,9 | -5,8 | 9,7 | 7,6 | 7,3 | 7,2 | 7,8 |
| DEU | 2,3 | 2,9 | 1,2 | 1,1 | -4 | 4 | 1,9 | -1 | 0 | 0,2 |
| JPN | 0,7 | 1,6 | 0,8 | -0,3 | -4,3 | 3,6 | 1,2 | 0,9 | 0,1 | 1,2 |
| ZAF | 0,7 | 1,2 | 1,6 | 0,3 | -6,2 | 4,9 | 2,1 | 0,8 | 0,5 | 1,1 |
| MAR | 0,5 | 5,1 | 3,1 | 2,9 | -7,2 | 8,2 | 1,8 | 3,8 | 4,4 | 4,9 |
| EGY | 4,3 | 4,2 | 5,3 | 5,5 | 3,6 | 3,3 | 6,7 | 3,8 | 2,4 | 4,4 |
| SAU | 1,7 | 1,2 | 3,2 | 1,7 | -3,8 | 6,5 | 12 | 0,5 | 2,6 | 4,6 |
| ARG | -2,1 | 2,8 | -2,6 | -2 | -9,9 | 10,4 | 6 | -1,9 | -1,4 | 4,5 |

| Inflation | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
|---|---|---|---|---|---|---|---|---|---|---|
| MDG | 6,1 | 8,6 | 8,6 | 5,6 | 4,2 | 5,8 | 8,2 | 9,9 | 7,6 | 8 |
| FRA | 0,3 | 1,2 | 2,1 | 1,3 | 0,5 | 2,1 | 5,9 | 5,7 | 2,3 | 0,9 |
| USA | 1,3 | 2,1 | 2,4 | 1,8 | 1,3 | 4,7 | 8 | 4,1 | 3 | 2,7 |
| CHN | 2 | 1,6 | 2,1 | 2,9 | 2,5 | 0,9 | 2 | 0,2 | 0,2 | 0 |
| RUS | 7 | 3,7 | 2,9 | 4,5 | 3,4 | 6,7 | 13,7 | 5,9 | 8,4 | 8,7 |
| BRA | 8,7 | 3,4 | 3,7 | 3,7 | 3,2 | 8,3 | 9,3 | 4,6 | 4,4 | 5 |
| NGA | 15,7 | 16,5 | 12,1 | 11,4 | 13,2 | 17 | 18,8 | 24,7 | 33,2 | 23 |
| IND | 4,5 | 3,6 | 3,4 | 4,8 | 6,2 | 5,5 | 6,6 | 5,4 | 4,6 | 2 |
| DEU | 0,4 | 1,7 | 1,9 | 1,4 | 0,4 | 3,2 | 8,7 | 6 | 2,5 | 2,3 |
| JPN | -0,1 | 0,5 | 1 | 0,5 | 0 | -0,2 | 2,5 | 3,3 | 2,7 | 3,2 |
| ZAF | 6,3 | 5,3 | 4,6 | 4,1 | 3,3 | 4,6 | 6,9 | 5,9 | 4,4 | 3,2 |
| MAR | 1,5 | 0,8 | 1,6 | 0,2 | 0,7 | 1,4 | 6,6 | 6,1 | 0,9 | 0,8 |
| EGY | 10,2 | 23,5 | 20,9 | 13,9 | 5,7 | 4,5 | 8,5 | 24,4 | 33,3 | 20,4 |
| SAU | 2,9 | -0,9 | 2,5 | -2 | 3,2 | 3,1 | 2,5 | 2,5 | 1,5 | 2 |
| ARG | — | 25,7 | 34,3 | 53,5 | 42 | 48,4 | 72,4 | 133,5 | 219,9 | 41,9 |

| Chômage | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
|---|---|---|---|---|---|---|---|---|---|---|
| MDG | — | — | — | — | — | — | — | — | — | — |
| FRA | 10,1 | 9,4 | 9 | 8,4 | 8 | 7,9 | 7,3 | 7,3 | 7,4 | 7,7 |
| USA | 4,9 | 4,4 | 3,9 | 3,7 | 8,1 | 5,4 | 3,7 | 3,6 | 4 | 4,3 |
| CHN | — | 5 | 4,9 | 5,2 | 5,6 | 5,1 | 5,6 | 5,2 | 5,1 | 5,1 |
| RUS | 5,5 | 5,2 | 4,8 | 4,6 | 5,8 | 4,8 | 4 | 3,2 | 2,5 | 2,2 |
| BRA | 11,6 | 12,9 | 12,4 | 12 | 13,8 | 13,2 | 9,3 | 8 | 6,9 | 6 |
| NGA | 13,4 | 17,5 | 22,6 | — | — | — | — | — | — | — |
| IND | — | — | 8,9 | 7,5 | 8,7 | 7,4 | 5,3 | 4,9 | 5 | 5 |
| DEU | 3,9 | 3,5 | 3,2 | 3 | 3,6 | 3,6 | 3,1 | 3,1 | 3,4 | 3,8 |
| JPN | 3,1 | 2,8 | 2,4 | 2,4 | 2,8 | 2,8 | 2,6 | 2,6 | 2,5 | 2,5 |
| ZAF | 26,7 | 27,5 | 27,1 | 28,7 | 29,2 | 34,3 | 33,5 | 32,4 | 32,6 | 32,4 |
| MAR | 9,4 | 10,2 | 9,5 | 9,2 | 11,9 | 12,3 | 11,8 | 13 | 13,3 | 13 |
| EGY | 12,7 | 12,2 | 10,9 | 8,6 | 8,3 | 7,3 | 7,3 | 7,2 | 7,4 | 7,3 |
| SAU | 5,6 | 5,9 | 6 | 5,6 | 7,7 | 6,1 | 4,9 | 4 | 3,5 | 3,2 |
| ARG | 8,5 | 8,4 | 9,2 | 9,8 | 11,6 | 8,8 | 6,8 | 6,1 | 7,2 | 7,4 |

Note : le chômage du jeu vient de l'OIT (étape 03C) ; celui du FMI peut être un
peu différent (méthodes nationales). La légende dit donc « Réalité (FMI) » : ne
corrige pas l'un avec l'autre.

| Dette % PIB | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
|---|---|---|---|---|---|---|---|---|---|---|
| MDG | 40,3 | 40,1 | 42,9 | 41,3 | 52,9 | 49,4 | 49,8 | 52,1 | 49,8 | 47,7 |
| FRA | 98,1 | 98,8 | 98,5 | 98,2 | 114,9 | 112,8 | 111,4 | 109,5 | 112,6 | 115,5 |
| USA | 107,5 | 106,5 | 107,7 | 108,8 | 132,6 | 125 | 119,2 | 120 | 122,3 | 124,4 |
| CHN | 50 | 53,7 | 55,7 | 59,9 | 70,6 | 72,1 | 77,3 | 84,1 | 90,5 | 98,6 |
| RUS | 14,8 | 14,3 | 13,6 | 13,7 | 19,2 | 16,5 | 15,1 | 15,2 | 14,8 | 16,6 |
| BRA | 77,4 | 82,7 | 84,8 | 87,1 | 96 | 88,9 | 83,9 | 84 | 87 | 93,3 |
| NGA | 17,4 | 18 | 20,4 | 21,4 | 25,7 | 26,6 | 29,8 | 36,3 | 39,3 | 36,1 |
| IND | 69,7 | 70,7 | 71,6 | 76,5 | 90,4 | 85,5 | 84,4 | 84,7 | 84,8 | 84,3 |
| DEU | 68,1 | 63,7 | 60,5 | 58,3 | 67,5 | 67,4 | 64,1 | 61,8 | 61,4 | 62,7 |
| JPN | 202,1 | 203,1 | 203,7 | 206,3 | 228,8 | 222,6 | 228 | 220,1 | 213,6 | 204,8 |
| ZAF | 47,1 | 48,6 | 51,5 | 56,1 | 68,9 | 68,8 | 70,7 | 73,2 | 76 | 78,4 |
| MAR | 60,1 | 60,3 | 60,5 | 60,3 | 72,2 | 69,4 | 71,4 | 68,4 | 67 | 66,6 |
| EGY | 91,6 | 97,8 | 87,9 | 80,1 | 86,2 | 89,9 | 88,5 | 95,9 | 90,9 | 86,8 |
| SAU | 12,2 | 15,9 | 16,8 | 20,3 | 29,7 | 25,5 | 21,3 | 23 | 25,9 | 31,8 |
| ARG | 53,1 | 57 | 85,2 | 89,8 | 103,8 | 81 | 84,3 | 153,4 | 84,6 | 80,1 |

Le graphique PIB n'a pas de ligne « réalité » (le PIB du jeu est en dollars réels
de l'étape 03C ; les séries FMI en dollars courants ne sont pas comparables).

## 6. Journal d'actualités : d'où viennent les titres

Chaque fait du tour peut créer **un titre** (texte FR/EN avec variables) :

| Source | Exemples de titres (modèles) | Étape d'origine |
|---|---|---|
| Événement | « Grève des enseignants : les écoles fermées » | 07 |
| Loi | « Le Parlement adopte la loi sur … » / « La Cour annule … » | 09 |
| Ministres | « Remaniement : un nouveau ministre des Finances » | 08 |
| Groupes, scandales | « Scandale : un ministre soupçonné de corruption » | 10 |
| Autres pays | « Le président américain annonce de nouveaux droits de douane » | 11 |
| Armée | « Manœuvres militaires à la frontière » | 12 |
| Élections | « Résultats : le camp présidentiel l'emporte avec X % » | 13 |
| Santé, dauphin | « Rumeurs sur la santé du chef de l'État » | 13B |
| Économie | « L'inflation dépasse X % » (seuils : 5, 10, 20, 50, 100 %) | 05 |

- Les dirigeants étrangers sont nommés **par leur fonction** (« le président
  américain »), jamais par un vrai nom.
- 6 titres par mois au maximum, les plus importants d'abord [réglage de jeu].
- Garder les **24 derniers mois** (au plus 150 titres) dans la sauvegarde
  [réglage de jeu].

## 7. Le ton selon la liberté de la presse (classement réel de RSF)

Le score RSF de départ est déjà dans `profils_pays.json` (`liberte_presse`,
« RSF Index 2026 »). En jeu, utilise la statistique `liberte` qui évolue.
Les 5 catégories officielles de RSF (méthode depuis 2022) :

| Score | Catégorie RSF | Dans le journal [réglage de jeu pour les chances] |
|---|---|---|
| 85–100 | Bonne | tout est publié, scandales compris, le mois même |
| 70–85 | Plutôt bonne | tout est publié ; scandales : 90 % le mois même, sinon le mois suivant |
| 55–70 | Problématique | scandales publiés à 70 % ; titres neutres |
| 40–55 | Difficile | scandales publiés à 40 % ; 1 titre élogieux du gouvernement par mois |
| 0–40 | Très grave | **médias d'État** : scandales jamais publiés dans la presse nationale ; 2 titres élogieux par mois ; une rubrique **« Presse étrangère »** publie un scandale caché avec 30 % de chance |

Départ réel des 15 pays (RSF 2026) : DEU 82,17 ; ZAF 77,95 ; FRA 76,68 ;
BRA 66,37 ; JPN 62,9 ; USA 62,61 ; ARG 52,44 ; MDG 50,95 ; MAR 50,55 ;
NGA 48,11 ; IND 31,96 ; EGY 24,92 ; RUS 23,15 ; SAU 19,11 ; CHN 13,85.

- Un scandale **non publié** existe quand même dans le moteur (étape 10) : il
  peut sortir plus tard (même règle chaque mois).
- Le tirage « publié ou non » utilise le flux `'journal'`.
- Pas d'effet sur la popularité dans cette étape (règle §1) : le journal
  **montre**, il ne calcule pas.

## 8. Écran Journal

- Ouvert depuis le bouton « Journal » de l'écran principal (icône déclarée dans
  `src/ui/icones.ts`, comme toutes les icônes).
- Mise en page « une de journal » : nom du journal fictif selon le régime
  (« Le Quotidien national » ; « Agence officielle » si RSF < 40), date, titres.
- Une pastille sur le bouton quand il y a de nouveaux titres.
- Touchable partout, boutons d'au moins 44 px.

## 9. Sauvegarde

`historique`, `journal`. Version + 1. Migration : `historique.mensuel` reçoit un
seul point (l'état actuel), `annuel` vide, `journal` vide.

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : audit 10 ans × 15 pays identique à la fin de l'étape 13B (±0,01).
2. **Popularité cachée** : en Réaliste, chaque point `sondage` de l'historique
   est égal au `SondageMensuel.valeur` du même mois, et **différent** de
   `statistiques.popularite` au moins une fois sur 120 mois (FRA, seed fixe).
3. **Découverte** : `sondage` = popularité réelle à chaque mois.
4. **Compression** : après 300 tours, `mensuel.length = 120` et `annuel` contient
   les années complètes plus anciennes ; la moyenne annuelle de croissance est
   exacte (±0,01).
5. **Taille** : sauvegarde ≤ 200 Ko après 120 mois et ≤ 300 Ko après 600 mois.
6. **Échantillon** : marge 3 → 1 067 ; 5 → 384 ; 7,5 → 171 ; 8 → 150.
7. **FMI** : `realite_fmi_historique` contient 15 pays × 4 indicateurs ; ARG
   inflation 2023 = 133,5 ; ZAF chômage 2021 = 34,3 ; JPN dette 2020 = 228,8 ;
   MDG chômage = aucune valeur.
8. **Presse très grave** (CHN) : sur 10 000 scandales simulés, 0 publié dans la
   presse nationale ; « Presse étrangère » entre 28 % et 32 %.
9. **Presse bonne** (liberte 90) : 100 % des scandales publiés le mois même.
10. **Plafond** : jamais plus de 6 titres par mois ; jamais plus de 150 titres gardés.
11. **Flux séparé** : activer le journal ne change aucun sondage ni aucun
    événement des 120 mois (même seed).

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : identique à 13B. Ajoute au tableau du `JOURNAL.md` :
  taille de la sauvegarde à 120 et 600 mois, taille du premier écran avant /
  après Recharts, nombre de titres publiés / cachés par pays sur 10 ans.
- Captures d'écran 360 × 640 de l'écran Statistiques (FRA, période « Tout »,
  réalité affichée) et de l'écran Journal (CHN et DEU) dans `docs/captures/etape-14/`.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
