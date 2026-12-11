# Étape 05 — Budget détaillé (impôts + postes de dépenses)

> Fichier de plan. Lis-le en entier avant de coder. Toutes les valeurs ci-dessous
> sont **déjà recherchées et sourcées** : ne cherche pas d'autres chiffres, ne
> change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> Données vérifiées le 07/12/2026.
>
> **Patch du vérificateur (obligatoire, à appliquer EN PREMIER)** : télécharge
> `ETAPE_05_BASE.patch` depuis Google Drive (dossier `Filoha/instructions_IA`),
> sans le recopier à la main, puis `git apply ETAPE_05_BASE.patch`. Il crée déjà,
> testés : `src/data/budget_pays.ts` (§2), `src/engine/budget.ts` (formules §1,
> §4a, §4b, §4c), `src/engine/__tests__/budget.test.ts` (14 tests), les types du
> §3 à la fin de `types.ts` et le coût `budget: 10` dans `COUTS_ACTIONS`.
> **Ne modifie pas ces 3 nouveaux fichiers.** Ton travail = brancher ces
> fonctions dans le moteur, l'état, l'écran et le rapport (§3 à §8).

---

## 0. Le but en une phrase

Le joueur ouvre l'écran **Budget**, il voit **d'où vient l'argent** (9 lignes de
recettes) et **où il va** (7 postes de dépenses + intérêts). Il peut monter ou
baisser chaque impôt et chaque poste. Chaque ligne a des effets **différents et
réalistes**.

## 1. Règle d'or : le moteur de base ne change pas

Le moteur actuel garde ses deux leviers globaux
(`PolitiqueFiscale.tauxImpots` et `PolitiqueFiscale.depensesPubliquesPourcentPib`).
Le budget détaillé **calcule ces deux leviers** à partir des lignes :

```
deltaImpot_i   (points de PIB) = partRecette_i / 100 × reperes.recettesPourcent  × variation_i / 100
deltaPoste_j   (points de PIB) = partDepense_j / 100 × reperes.depensesPubliques × variation_j / 100

tauxImpots                   = reperes.tauxImpots        + Σ deltaImpot_i
depensesPubliquesPourcentPib = reperes.depensesPubliques + Σ deltaPoste_j
```

`variation_i` et `variation_j` = choix du joueur en **%** (de −50 à +50, pas de 5).

Conséquences obligatoires (vérifiées par les tests du §8) :
1. **Sans action** (toutes les variations à 0) → les chiffres de l'audit sont
   **IDENTIQUES** à ceux de la fin de l'étape 04 (au centième).
2. **Toutes les lignes bougées du même %** → mêmes résultats qu'avec l'ancien
   levier global (à ±0,01).
3. Le plafond actuel des hausses d'impôts (`MARGE_HAUSSE_RECETTES_PIB` = +10
   points, fonction `recettesPourcentPib` de `economy.ts`) et la règle
   « dépenses ≥ 0 » restent en place.
4. `petrole` et `nonFiscal` ne bougent jamais : si tous les impôts font +10 %,
   le levier monte de `0,10 × (part des 7 impôts modifiables) × recettesPourcent`.

## 2. Données à ajouter : `src/data/budget_pays.ts`

**Déjà fait par le patch** (`src/data/budget_pays.ts` = `PARTS_RECETTES`,
`PARTS_DEPENSES`, `CONSO_MENAGES`). Les tableaux ci-dessous servent de référence.

### 2a. Tableau R — d'où vient l'argent (% des recettes publiques)

Clés : `ir` impôt sur le revenu · `is` impôt sur les sociétés · `cotisations`
cotisations sociales (+ taxes sur les salaires) · `tva` TVA et taxes générales
sur la consommation · `accises` (alcool, tabac, carburant) · `douane` · `autresImpots`
(foncier, patrimoine, autres) · `petrole` (pétrole, gaz, mines) · `nonFiscal`
(dividendes, ventes, dons, autres).

| Pays | IR | IS | Cotis. | TVA | Accises | Douane | Autres impôts | Pétrole | Non fiscal |
|---|---|---|---|---|---|---|---|---|---|
| MDG | 9.6 | 11.8 | 5.1 | 35.3 | 5.1 | 11.0 | 3.7 | 0.0 | 18.4 |
| FRA | 18.2 | 4.5 | 32.6 | 13.9 | 4.1 | 0.2 | 11.5 | 0.0 | 15.0 |
| USA | 34.6 | 7.4 | 20.1 | 7.0 | 2.0 | 1.0 | 13.8 | 0.0 | 14.1 |
| CHN | 4.3 | 11.7 | 25.3 | 19.1 | 5.8 | 0.8 | 8.9 | 0.0 | 24.1 |
| RUS | 11.8 | 11.4 | 18.0 | 19.1 | 0.0 | 0.0 | 0.0 | 17.8 | 21.9 |
| BRA | 13.7 | 9.4 | 22.1 | 30.2 | 2.3 | 1.8 | 6.1 | 0.0 | 14.4 |
| NGA | 3.8 | 25.0 | 2.6 | 11.5 | 0.6 | 10.3 | 3.2 | 37.8 | 5.2 |
| IND | 16.8 | 14.5 | 0.0 | 31.3 | 0.0 | 0.0 | 26.2 | 0.0 | 11.2 |
| DEU | 21.9 | 4.8 | 32.3 | 14.9 | 3.2 | 0.2 | 5.0 | 0.0 | 17.7 |
| JPN | 15.8 | 14.4 | 37.2 | 14.1 | 3.4 | 0.3 | 9.9 | 0.0 | 4.9 |
| ZAF | 35.2 | 15.4 | 2.2 | 22.3 | 10.6 | 3.7 | 9.9 | 0.0 | 0.7 |
| MAR | 13.6 | 17.3 | 21.7 | 27.1 | 7.8 | 3.7 | 8.8 | 0.0 | 0.0 |
| EGY | 12.7 | 25.3 | 9.5 | 20.3 | 6.3 | 3.2 | 5.1 | 0.0 | 17.6 |
| SAU | 0.0 | 2.5 | 0.0 | 14.8 | 5.0 | 1.9 | 6.0 | 60.1 | 9.7 |
| ARG | 4.8 | 8.6 | 16.2 | 35.9 | 3.2 | 2.2 | 16.8 | 0.0 | 12.3 |

Notes à mettre en commentaire :
- USA : pas de TVA ; la colonne TVA = taxes de vente des États (sales tax).
- SAU : pas d'impôt sur le revenu des personnes. « Autres impôts » = zakat + taxe
  sur les travailleurs étrangers (expat levy).
- RUS : « Pétrole » = impôt sur l'extraction (NDPI). Accises, douane et foncier
  sont comptés dans « Non fiscal » (pas de détail officiel trouvé) → ces lignes
  à 0 sont **grisées** dans l'écran.
- IND : douane et accises sont dans « Autres impôts » (avec les droits de timbre
  et les taxes des États sur le carburant) → lignes Douane/Accises grisées.
- MAR : les impôts OCDE (29,5 % du PIB) dépassent les recettes FMI (26,6 %) →
  « Non fiscal » mis à 0 ; à noter dans `a_verifier.md`.
- Une ligne à 0,0 est affichée grisée « compris dans … » et ne peut pas bouger.

### 2b. Tableau D — où va l'argent (% des dépenses HORS intérêts)

Clés : `sante` · `education` · `defense` (armée) · `securite` (police, gendarmerie,
justice, prisons) · `social` (retraites, allocations, aides, hors santé) ·
`economie` (routes, énergie, agriculture, eau, transports, subventions
économiques) · `administration` (État, collectivités, environnement, logement,
culture, autres).

| Pays | Santé | Éducation | Défense | Sécurité | Social | Économie | Admin |
|---|---|---|---|---|---|---|---|
| MDG | 6.5 | 19.4 | 3.9 | 4.8 | 13.5 | 31.1 | 20.8 |
| FRA | 16.0 | 9.1 | 3.3 | 3.1 | 42.3 | 11.4 | 14.8 |
| USA | 28.3 | 15.4 | 8.6 | 4.9 | 21.4 | 9.2 | 12.2 |
| CHN | 10.5 | 10.6 | 4.2 | 3.7 | 27.0 | 29.9 | 14.1 |
| RUS | 4.6 | 7.6 | 20.5 | 4.8 | 29.2 | 9.6 | 23.7 |
| BRA | 13.4 | 13.6 | 1.3 | 7.9 | 44.1 | 6.0 | 13.7 |
| NGA | 7.2 | 11.6 | 11.4 | 7.6 | 3.2 | 17.1 | 41.9 |
| IND | 5.3 | 16.8 | 9.4 | 1.6 | 16.4 | 23.2 | 27.3 |
| DEU | 15.8 | 9.3 | 2.8 | 3.4 | 42.3 | 11.2 | 15.2 |
| JPN | 20.5 | 8.3 | 3.4 | 3.1 | 42.4 | 11.1 | 11.2 |
| ZAF | 11.7 | 22.4 | 2.1 | 8.0 | 14.2 | 18.9 | 22.7 |
| MAR | 12.0 | 21.1 | 12.3 | 9.4 | 24.3 | 8.3 | 12.6 |
| EGY | 11.3 | 12.1 | 4.3 | 14.2 | 26.8 | 24.0 | 7.3 |
| SAU | 15.1 | 15.6 | 21.5 | 9.0 | 2.0 | 16.2 | 20.6 |
| ARG | 21.2 | 17.1 | 2.0 | 1.4 | 36.9 | 11.3 | 10.1 |

Notes à mettre en commentaire :
- Les **intérêts de la dette** ne sont pas dans ce tableau : ils restent calculés
  par le moteur (ligne « Intérêts » affichée, non modifiable).
- NGA, IND, ARG : la sécurité ne compte que la police **fédérale/nationale**
  (police des États/provinces non trouvée) → valeur trop basse, à noter dans
  `a_verifier.md`.
- SAU : « Social » bas car les retraites (GOSI) sont hors budget de l'État.
- RUS : défense = 7,5 % du PIB (SIPRI/Banque mondiale 2025) ; autres postes =
  structure FMI COFOG 2020.

### 2c. Tableau C — consommation des ménages (% du PIB, Banque mondiale NE.CON.PRVT.ZS)

Sert à l'effet de la TVA/accises sur les prix (§4c).

| MDG | FRA | USA | CHN | RUS | BRA | NGA | IND | DEU | JPN | ZAF | MAR | EGY | SAU | ARG |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 72.8 | 54.1 | 67.9 | 40.0 | 51.3 | 63.4 | 82.6* | 56.7 | 53.2 | 53.1 | 65.8 | 59.3 | 93.4 | 46.2 | 70.0 |

Années : 2025 (CHN, JPN, USA : 2024). *NGA : pas de donnée → moyenne Afrique
subsaharienne 2025 (Banque mondiale, code SSF).

### 2d. Sources (à copier en commentaire en tête du fichier)

- OCDE, *Revenue Statistics* (base DF_RSGLOBAL), année 2024 (JPN : 2023) : structure
  des impôts de MDG, FRA, USA, CHN, BRA, NGA, DEU, JPN, ZAF, MAR, EGY, ARG.
- OCDE, *Revenue Statistics in Africa 2025*, note Nigeria : recettes non fiscales
  6,7 % du PIB dont rentes et redevances 5,9 %.
- FMI Fiscal Monitor (recettes GGR et dépenses 2024) : part « Non fiscal » = recettes
  FMI − impôts OCDE.
- Arabie saoudite, ministère des Finances, rapport d'exécution budgétaire 2024
  (recettes 1 259,1 Mds SAR dont pétrole 756,6) et budget 2024 par secteur
  (total 1 251 Mds SAR).
- Russie : Minfin (budget consolidé 2024 : recettes 70 941 Mds RUB) et Service
  fédéral des impôts via Interfax (21/01/2025 et 26/02/2025).
- Inde : Union Budget 2025-26 (impôts bruts du Centre 2024-25 : 37,96 lakh crore),
  Press Information Bureau (GST 2024-25 : 22,08 lakh crore, publié le 30/06/2025), CAG *State
  Finances 2024-25*, MHA Demande n°51 (police 2023-24 : 1,28 lakh crore).
- FMI GFS COFOG (dépenses par fonction, administrations publiques) : FRA 2023 ;
  USA, CHN, BRA, DEU, JPN, ZAF 2024 ; RUS 2020.
- OIT, *World Social Protection Report 2024-26*, annexe 6 (protection sociale hors
  santé, % du PIB).
- Banque mondiale : santé publique SH.XPD.GHED.GD.ZS (2023), éducation
  SE.XPD.TOTL.GD.ZS, défense MS.MIL.XPND.GD.ZS (2025, SIPRI).
- Madagascar : loi de finances initiale 2025 (DG Trésor France, 11/12/2025 :
  travaux publics 14,3 %, énergie 8,2 %, agriculture 4,9 %, eau 3,7 %, forces
  armées 3,3 %, gendarmerie 2,7 %, sécurité publique 1,4 %).
- Nigeria : loi de finances 2024 (BudgIT ; défense et sécurité 3 880 Mds NGN ;
  ministère de la Défense 1 308 Mds et police 869 Mds en fonctionnement ; service
  de la dette 8 271 Mds sur 28 777 Mds).
- Maroc : projet de loi de finances 2025 (Défense 59 MMDH, Intérieur 44,94 MMDH,
  Agriculture 20,3 MMDH, Équipement et Eau 19,31 MMDH).
- Égypte : exercice 2024/25 (ministre des Finances, août 2025 : subventions, dons
  et prestations sociales 642 Mds EGP, énergie 440 Mds, subventions agricoles
  136 Mds ; éducation 1,7 % du PIB selon Human Rights Watch 27/01/2025 ; PIB
  ≈ 17 000 Mds EGP).
- Argentine : Gasto Público Consolidado 2024 (services économiques 3,3 % du PIB) ;
  budget national 2024 (sécurité intérieure 0,42 % du PIB).
- Effets (§4) : FMI Batini et al. 2014 (multiplicateurs, déjà dans le moteur) ;
  OCDE, Arnold 2008 (WP n°643) et Arnold et al. 2011 (*Economic Journal*) :
  classement des impôts du plus nuisible à la croissance au moins nuisible
  (sociétés > revenu > consommation > foncier) ; FMI Benedek et al. 2015
  (WP/15/214) : une hausse du taux normal de TVA passe presque entièrement dans
  les prix.

## 3. Types et état du jeu

Les types ci-dessous sont **déjà à la fin de `src/engine/types.ts`** (patch) :

```ts
export type CleImpot = 'ir' | 'is' | 'cotisations' | 'tva' | 'accises' | 'douane' | 'autresImpots';
export type CleRecetteFixe = 'petrole' | 'nonFiscal';           // non modifiables
export type ClePoste = 'sante' | 'education' | 'defense' | 'securite' | 'social' | 'economie' | 'administration';

export interface BudgetDetaille {
  variationsImpots: Record<CleImpot, number>;   // % de −50 à +50, pas de 5
  variationsPostes: Record<ClePoste, number>;   // % de −50 à +50, pas de 5
}
```

- `GameState` reçoit `budget: BudgetDetaille` (au départ : `budgetVide()`).
- `VERSION_ETAT` (dans `gameStore.ts`) passe de **6 à 7** : une ancienne
  partie enregistrée est ignorée proprement.
- `agregerBudget(paysId, reperes, budget)` (patch, `budget.ts`) renvoie
  `LeviersBudget` = les 2 leviers de `PolitiqueFiscale` + `facteurCroissanceImpots`.
  Le moteur continue d'utiliser `PolitiqueFiscale`.
- Fonctions du patch à utiliser (ne pas réécrire) : `budgetVide`,
  `variationValide`, `impotModifiable`, `posteModifiable`, `deltaImpot`,
  `deltaPoste`, `agregerBudget`, `ecartEquivalentPoste`,
  `facteurCroissanceImpots`, `chocPrixTvaAccises`, `CLES_IMPOTS`,
  `CLES_POSTES`, `CLES_RECETTES_FIXES`.
- `petrole` et `nonFiscal` : pas de levier. Info-bulle : « Dépend du prix du
  pétrole et des entreprises publiques. »

## 4. Effets différents selon la ligne

### 4a. Postes de dépenses → indices de société (`society.ts`)

Aujourd'hui, `majSociete(stats, fiscale, reperes, economie, gen, capaciteEtat,
registre)` utilise l'écart **total** `ecartDepenses` pour santé, éducation et
infrastructures (cause `'depenses'`). On le remplace par un écart **par poste**
(fonction `ecartEquivalentPoste` du patch ; ajoute un paramètre `budget` et
`paysId` à `majSociete`) :

```
ecartEquivalent_j = deltaPoste_j / (partDepense_j / 100)     // en points de PIB « équivalents »
                    borné à [−10 ; +10]                         (choix de jeu)
```

Si toutes les lignes bougent du même %, `ecartEquivalent_j` = ancien écart total
→ mêmes résultats qu'avant (règle d'or).

| Poste | Indice touché | Formule de la cible (en plus de l'existant) |
|---|---|---|
| Santé | `sante` | `ecartEquivalent_sante × CIBLE_SANTE_EFFET_DEPENSES × facteurCapacité` (remplace l'écart total) |
| Éducation | `education` | `ecartEquivalent_education × CIBLE_SANTE_EFFET_DEPENSES × facteurCapacité` (remplace l'écart total) |
| Économie | `infrastructures` | `ecartEquivalent_economie × CIBLE_INFRASTRUCTURES_EFFET_DEPENSES × facteurCapacité` (remplace l'écart total) |
| Sécurité | `criminalite` | **nouveau** : `− ecartEquivalent_securite × CIBLE_CRIMINALITE_EFFET_SECURITE × facteurCapacité`, constante = **1,0** (choix de jeu) |
| Défense | `soutienArmee` | **nouveau** : cible `reperes.soutienArmee + ecartEquivalent_defense × SOUTIEN_ARMEE_EFFET_BUDGET`, constante = **1,0** (choix de jeu ; Powell 2012 : mieux payer l'armée réduit le risque de coup d'État) |
| Social | `tensions` | **nouveau** : `− ecartEquivalent_social × TENSIONS_EFFET_SOCIAL`, constante = **0,5** (choix de jeu) |
| Administration | — | aucun effet direct (seulement le total, la dette, la croissance) |

Le bonus environnement « budget faible » garde le **total** des dépenses.

### 4b. Impôts → croissance (multiplicateur, `economy.ts`)

Le moteur calcule `deltaRecettes` (points de PIB réellement collectés). On le
**pondère** selon le type d'impôt (classement OCDE, Arnold 2008) :

| Impôt | IS | IR | Cotisations | Douane | TVA | Accises | Autres impôts |
|---|---|---|---|---|---|---|---|
| Poids brut (choix de jeu) | 1,5 | 1,0 | 1,0 | 1,0 | 0,6 | 0,6 | 0,4 |

```
poidsNormalisé_i = poidsBrut_i / ( Σ_k partRecette_k × poidsBrut_k / Σ_k partRecette_k )   // k = 7 impôts modifiables
facteurCroissanceImpots = Σ_i poidsNormalisé_i × deltaImpot_i / Σ_i deltaImpot_i            // = 1 si Σ deltaImpot = 0
deltaRecettesPondéré = deltaRecettes × facteurCroissanceImpots
```

Avec des variations toutes égales, le facteur vaut exactement 1 (règle d'or).
Ajoute le champ optionnel `facteurCroissanceImpots?: number` (défaut 1) dans
`PolitiqueFiscale` (`types.ts`) et multiplie `deltaRecettes` (`economy.ts`,
calcul de `impulsionVisee`) par `fiscale.facteurCroissanceImpots ?? 1`.

### 4c. TVA et accises → prix (inflation)

Une hausse (ou baisse) de TVA/accises change le niveau des prix **une fois**
(FMI Benedek 2015, passage ≈ 100 %) :

```
chocPrix (%) = (deltaImpot_tva + deltaImpot_accises) × efficaciteImpots / conso_menages × 100
```

- Calcul : `chocPrixTvaAccises(paysId, reperes, budget, efficaciteImpots)` (patch).
- `efficaciteImpots` = celle déjà utilisée par le moteur (informel + corruption,
  variable `efficaciteImpots` de `economy.ts`).
- `conso_menages` = tableau C.
- L'inflation annuelle reçoit **+chocPrix points pendant 12 mois** à partir du mois
  suivant la décision, puis 0. Une nouvelle décision remplace l'ancienne (on
  garde la différence avec la décision précédente, pas un cumul infini).
- Exemple attendu : FRA, TVA +10 % → deltaImpot ≈ 0,139 × 52,2 × 0,10 ≈ 0,73
  point de PIB ; efficacité FRA ≈ (1 − 12/200) × (1 − 34/200) ≈ 0,78 →
  chocPrix ≈ 0,73 × 0,78 ÷ 54,1 × 100 ≈ **+1,05 point** (fourchette de test 0,8 à 1,4).

### 4d. Impôts → popularité

Pas de changement : on garde la formule actuelle avec
`Σ deltaImpot_i` (même poids pour tous les impôts).

## 5. Écran Budget (UI)

- Le bouton **Budget** est déverrouillé (les autres boutons verrouillés restent
  « Pas encore disponible »).
- Fenêtre plein écran, thème sombre bleu nuit et or, polices V3, deux onglets :
  1. **Recettes** : 9 lignes. Chaque ligne affiche le nom, la part (%), le
     montant **par an** en monnaie du pays et en $ (format court : « 1,2 Md »),
     et pour les 7 impôts modifiables des boutons **−5 %** / **+5 %** avec la
     variation choisie (ex. « +10 % »). Les lignes à 0 ou non modifiables sont
     grisées avec une info-bulle.
  2. **Dépenses** : 7 postes avec les mêmes boutons, puis la ligne
     **Intérêts de la dette** (non modifiable).
- Bas de l'écran, toujours visible : **Recettes**, **Dépenses**, **Solde**
  (vert si positif, rouge si négatif), en % du PIB et en monnaie, et l'**aperçu**
  du nouveau solde avec les changements en attente.
- Boutons : **Annuler** (efface les changements en attente) et **Valider le
  budget**.
- Valider coûte **10 de capital politique, coût fixe** :
  `depenserCapital(partie, 'budget')` (le coût `budget: 10` est déjà dans
  `COUTS_ACTIONS` grâce au patch ; pas de multiplicateur de niveau, comme le
  Discours). Si le capital manque : bouton grisé « Capital politique
  insuffisant ». Valider sans aucun changement en attente : bouton grisé,
  aucun coût.
- Les boutons −5 % / +5 % s'arrêtent à −50 % et +50 % (`variationValide`).
- Les changements validés s'appliquent **au début du mois suivant**. Message dans
  le briefing : « Nouveau budget en vigueur ».
- Écran testé à **320×568, 360×640 et 412×915** : rien ne dépasse, tout est
  touchable (cibles ≥ 44 px).
- Positions et tailles dans `src/ui/disposition.ts`, icônes dans
  `src/ui/icones.ts` (comme à l'étape 04).

## 6. Rapport « pourquoi » (étape 04)

Les causes budgétaires deviennent **détaillées** : « Budget Santé », « Budget
Sécurité », « TVA », « Impôt sur le revenu », etc. La somme des causes doit
toujours égaler la variation du mois (±0,05).

## 7. Sauvegarde de l'état

`budget` fait partie de `GameState` : il doit être copié par la simulation comme
les autres champs (prêt pour l'étape 06, sauvegarde).

## 8. Tests obligatoires (Vitest)

1. **Données, lignes bloquées, agrégation** : **déjà faits** dans
   `budget.test.ts` (patch, 14 tests). Ils doivent rester verts et inchangés.
   Les tests 2 à 12 ci-dessous testent le **moteur branché** : écris-les dans
   `src/engine/__tests__/budget_moteur.test.ts`.
2. **Non-régression** : sans action, 15 pays × 120 mois → popularité, PIB, dette,
   trésor, inflation, chômage, population **identiques** à l'audit de fin
   d'étape 04 (±0,01).
3. **Équivalence** : toutes les variations d'impôts à +10 % = ancien levier
   `tauxImpots + 0,10 × partImpotsModifiables × recettesPourcent`
   (partImpotsModifiables = somme des 7 impôts du tableau R ÷ 100) ; toutes les variations de postes à
   +10 % = ancien levier `depenses + 0,10 × depensesPubliques` (15 pays,
   120 mois, ±0,01). Pareil à −10 %.
4. **Santé seule +20 %** (MDG, FRA, NGA) : après 24 mois, `sante` > sans action ;
   `education` à ±0,5 de sans action.
5. **Sécurité seule +30 %** (MDG, ZAF, EGY) : après 24 mois, `criminalite` < sans action.
6. **Défense seule +30 %** (MDG, NGA) : après 12 mois, `soutienArmee` > sans action.
7. **Social seul +20 %** (FRA, BRA) : après 12 mois, `tensions` < sans action.
8. **TVA +10 % FRA** : inflation des mois 1 à 12 au-dessus de sans action de
   **0,8 à 1,4 point** ; mois 13 à 24 : écart < 0,2 point.
9. **IS contre TVA** (DEU) : pour le même montant collecté, la perte de PIB après
   24 mois est **1,8 à 3,2 fois plus forte** avec l'IS qu'avec la TVA.
10. **Lignes bloquées** : pétrole, non fiscal et les lignes à 0 ne peuvent pas être
    modifiées (RUS accises, IND douane…).
11. **Capital** : valider coûte 10 (fixe) ; impossible sous 10 ; sans changement = pas de coût ;
    le budget s'applique au mois suivant, pas au mois en cours.
12. **Causes** : la somme des causes = variation du mois (±0,05), 15 pays × 120 mois,
    sans action ET avec santé +20 %, TVA +10 %, sécurité −30 %.

## 9. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : sans action + 3 scénarios (TVA +10 %, santé +20 %,
  défense −30 %), tableau dans le `JOURNAL.md`.
- `a_verifier.md` : ajouter les points MAR (non fiscal), sécurité NGA/IND/ARG,
  NGA consommation (moyenne régionale).
- Avant de commencer : `git fetch`, puis mettre la branche à jour avec `main`
  (`git merge origin/main`).
- Pousser sur la branche, ouvrir une **nouvelle PR** « Étape 05 — budget
  détaillé », donner le **lien de la PR et le commit**. Ne pas écrire
  « terminé » avant le push. **Pas de fusion avant la validation du
  vérificateur.**
