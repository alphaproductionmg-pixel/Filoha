# Étape 10 — Groupes sociaux, piliers du pouvoir, rue, médias, promesses, répression

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

La popularité devient la moyenne de **11 groupes sociaux** pesés avec les vraies
données de chaque pays, et le pouvoir repose sur **des piliers** (peuple, armée,
police, élites, religieux, parti, partenaires étrangers, famille royale) : si
trop de piliers lâchent, le président tombe.

## 1. Règle d'or : non-régression

1. Au départ, chaque groupe a `satisfaction = popularite + ecartDepart[groupe]`,
   et la moyenne pondérée des `ecartDepart` vaut **0** (§4). Sans action, chaque
   groupe suit la popularité : la moyenne pondérée **reste égale** à la
   popularité du moteur actuel.
2. **Sans action et sans événement**, l'audit 10 ans × 15 pays est **IDENTIQUE**
   (au centième) à celui de fin d'étape 09.
3. Chaque réaction d'un groupe est une **cause nommée** (« Agriculteurs :
   subvention aux engrais +4 »). L'écran Société montre la raison principale.
4. Hasard : flux séparé `creerGenerateur(melangerSeed(seed, 'societe') + tour)`.

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/groupes.ts` | les 11 groupes, leurs poids par pays (§3) |
| `src/data/piliers.ts` | les piliers et leurs poids par pays (§5) |
| `src/engine/groupes.ts` | satisfaction, réactions, popularité pondérée |
| `src/engine/piliers.ts` | piliers, chute du pouvoir, coup d'État, révolution |
| `src/engine/rue.ts` | manifestations, grève générale, répression |
| `src/engine/promesses.ts` | promesses et crédibilité |
| `src/screens/Societe.tsx` | écran Société (le bouton n'est plus verrouillé) |
| `src/engine/__tests__/societe.test.ts` | tests du §10 |

## 3. Les 11 groupes : poids réels dans la population

Groupes du cahier des charges (§4.4) : Peuple / classe moyenne · Pauvres ·
Riches / entrepreneurs · Armée · Religieux · Jeunes · Agriculteurs ·
Ouvriers / syndicats · Opposition · Médias · Investisseurs étrangers.

Les groupes se chevauchent (un jeune peut être pauvre et agriculteur). On
garde deux poids distincts :
- **poids électoral** (part de la population, pour la popularité) : 7 groupes
  « de population » ;
- **influence** (0–100, pour la stabilité et les piliers) : les 4 groupes
  « d'influence » (Armée, Opposition, Médias, Investisseurs étrangers) ont un
  poids électoral nul.

### 3a. Données réelles par pays (Banque mondiale, API consultée le 07/12/2026)

| Pays | Pauvreté sociétale % (`SI.POV.SOPO`) | 15–24 ans % de la pop. | Emploi agricole % (`SL.AGR.EMPL.ZS`) | Emploi industriel % (`SL.IND.EMPL.ZS`) | Revenu des 10 % les plus riches % (`SI.DST.10TH.10`) | Chômage des 15–24 ans % (`SL.UEM.1524.ZS`) | Syndicalisation % (OIT) |
|---|---|---|---|---|---|---|---|
| MDG | 69,2 (2021) | 20,1 | 69,2 | 9,9 | 29,6 | 5,2 | 7,2 |
| FRA | 13,2 (2023) | 12,5 | 2,3 | 19,3 | 25,0 | 18,9 | 8,9 |
| USA | 20,2 (2024) | 13,2 | 1,5 | 18,9 | 30,7 | 9,3 | 10,3 |
| CHN | 19,7 (2022) | 11,5 | 21,7 | 31,8 | 28,4 | 15,8 | 44,2 |
| RUS | 13,7 (2023) | 10,9 | 5,1 | 25,8 | 25,1 | 7,6 | 27,5 |
| BRA | 26,2 (2024) | 14,2 | 7,6 | 20,2 | 39,3 | 14,0 | 13,0 |
| NGA | 41,8 (2022) | 20,9 | 33,5 | 17,0 | 26,3 | 5,3 | 9,9 |
| IND | 17,4 (2023) | 17,5 | 41,6 | 25,8 | 20,5 | 16,0 | 19,8 |
| DEU | 13,3 (2022) | 9,5 | 1,1 | 26,0 | 26,2 | 6,9 | 16,3 |
| JPN | 15,4 (2020) | 9,6 | 2,8 | 23,2 | 24,3 | 3,9 | 16,8 |
| ZAF | 33,8 (2022) | 16,3 | 5,4 | 20,8 | 42,1 | 59,9 | 29,1 |
| MAR | 23,1 (2013) | 16,1 | 27,9 | 23,8 | 31,9 (2013) | 21,9 | 10,9 |
| EGY | 16,3 (2021) | 17,7 | 17,5 | 29,4 | 24,6 | 18,3 | 23,8 |
| SAU | **pas de donnée BM** → 5 (valeur `pauvreté` du profil, statut « estimation ») | 15,4 | 2,5 | 23,1 | — | 10,0 | **pas de donnée OIT** (syndicats interdits) → 0 |
| ARG | 24,1 (2024) | 15,4 | 7,0 | 21,2 | 31,2 | 19,2 | 27,7 |

Sources : indicateurs Banque mondiale cités (valeur la plus récente) ; 15–24 ans
= (`SP.POP.1519.MA.5Y` + `SP.POP.1519.FE.5Y` + `SP.POP.2024.MA.5Y` +
`SP.POP.2024.FE.5Y`) / 2, année 2025 ; syndicalisation = OIT ILOSTAT
`ILR_TUMT_NOC_RT_A`. Mettre ces valeurs dans `groupes.ts` avec la source et l'année.

### 3b. Poids électoraux (calculés, pas inventés)

```
pauvres      = pauvreté sociétale
riches       = 10                      // les 10 % du haut de la distribution
classeMoyenne= 100 − pauvres − riches
jeunes       = part des 15–24 ans
agriculteurs = emploi agricole × tauxEmploi   // tauxEmploi = 1 − chômage/100 ; part des actifs ≈ 50 % de la pop. [réglage de jeu]
ouvriers     = emploi industriel × tauxEmploi × 0,5
religieux    = mentalite.poids_religion × 0,3   // part « pratiquante et mobilisable » [réglage de jeu]
```
Les 7 poids sont normalisés pour faire 100 %. Les poids ne changent qu'avec la
démographie (étape 03C) : pas de saut.

### 3c. Influence (0–100) des groupes d'influence

| Groupe | Influence de départ | Donnée |
|---|---|---|
| Armée | `mentalite.role_politique_armee` | profil (ex. EGY 95, MDG 80, NGA 55, FRA 3) |
| Opposition | 100 − `soutienParlement` (étape 09) | sièges réels |
| Médias | `indicateurs_realisme.liberte_presse` | RSF 2026 (ex. DEU 82,17, MDG 50,95, CHN 13,85) |
| Investisseurs étrangers | 20 + 10 × IDE entrants % du PIB, plafonné à 80 | BM `BX.KLT.DINV.WD.GD.ZS` 2025 : MDG 4,5 · EGY 4,2 · BRA 3,4 · SAU 2,6 · DEU 1,9 · FRA 1,8 · MAR 1,8 · NGA 1,4 · USA 1,0 · IND 1,0 · JPN 1,0 · ARG 0,6 · CHN 0,4 · RUS 0,4 · ZAF −0,5 (→ 20) |

Les riches ont aussi une influence = part du revenu des 10 % les plus riches (§3a).

## 4. Satisfaction et réactions

- `satisfaction ∈ [0, 100]`. Départ : `popularite + ecartDepart`.
- `ecartDepart` **[réglage de jeu]**, construit à partir des données du §3a :
  - jeunes : `−0,3 × (chômage 15–24 − chômage total)` (ex. ZAF : −0,3 × (59,9 − 32,4) = −8,3) ;
  - pauvres : `−0,1 × (pauvreté − 20)` ;
  - riches : `+0,1 × (part du revenu des 10 % − 30)` ;
  - ensuite, on retire la moyenne pondérée pour que la somme pondérée soit 0 (§1.1).
- Chaque mois : `satisfaction = popularite + ecartDepart + Σ réactions accumulées`.
- Une réaction s'efface de **5 % par mois** (mémoire des groupes) [réglage de jeu].
- **Popularité** : `popularite_nouvelle = popularite_moteur + Σ poidsElectoral × Σ réactions`.

Sources des réactions (chacune a une valeur −10 à +10 par groupe, [réglage de jeu]) :
- **lois** (`reactionsGroupes` déjà remplies à l'étape 09) : valeurs −2 à +2 multipliées par 5 ;
- **budget** (étape 05) : poste Santé → pauvres +, Éducation → jeunes +,
  Défense → armée +, Subventions → pauvres + agriculteurs +, hausse d'impôt
  sur le revenu → riches −, TVA → pauvres − ;
- **événements** (étape 07) : champ `groupes` des choix ;
- **ministres** (étape 08) : un ministre de l'Agriculture compétent → agriculteurs + ;
- **répression** (§7).

## 5. Les piliers du pouvoir

| Pilier | Satisfaction = | Poids de départ (0–100) |
|---|---|---|
| Peuple / rue | popularité | `mentalite.culture_contestation` |
| Armée | `soutienArmee` (déjà dans le moteur) | `mentalite.role_politique_armee` |
| **Police** (séparée de l'armée) | `loyautePolice`, départ = `indicateurs_realisme.loyaute_police` | 100 − `mentalite.attente_libertes` |
| Élites économiques | satisfaction du groupe Riches | influence des riches (§3c) |
| Religieux | satisfaction du groupe Religieux | `mentalite.poids_religion` |
| Parti / coalition | `soutienParlement` (étape 09) | 80 pour CHN, DEU, JPN, IND (tableau §3.5 du document de gameplay) et ZAF (cas réel : l'ANC a rappelé deux présidents, Thabo Mbeki en septembre 2008 et Jacob Zuma en février 2018) ; sinon 40 [réglage de jeu] |
| Partenaires étrangers / FMI | 50 + 20 si programme FMI en cours et revues réussies (MDG, EGY, ARG au 07/12/2026 : FMI PR26/312, Ahram, PR26/120) ; l'étape 11 la remplace par les relations | 70 pour MDG, EGY, ARG ; sinon 20 |
| Famille royale | départ 70 [réglage de jeu] | **SAU et MAR seulement** : 90 ; ailleurs le pilier n'existe pas |

Les poids sont normalisés à 100 %. **Chute du pouvoir** :
```
poidsLache = Σ poids des piliers dont la satisfaction < 30
poidsLache ≥ 50 % → crise de régime (événement majeur, pause automatique)
poidsLache ≥ 66 % pendant 3 mois → fin de partie « Renversé » (étape 13)
```
**Coup d'État** : le risque actuel du moteur (rapport « risques ») est multiplié
par `0,5 + poidsArmee/100` et par `2` si `soutienArmee < 30`. Repères réels
(Powell & Thyne, version 2026.08.29) : tentatives / réussites depuis 1950 :
NGA 8/6, EGY 4/4, MDG 4/1 (+ prise du pouvoir d'octobre 2025), ARG 20/7.
Un test vérifie que le risque reste **0** pour FRA, DEU, JPN, USA tant que
`soutienArmee ≥ 30` (pas de coup d'État depuis 1950 dans ces pays).

## 6. La rue : manifestations et grève générale

- `tensions` (déjà dans le moteur) monte avec les groupes mécontents :
  `+0,02 × Σ poidsElectoral × max(0, 35 − satisfaction)` par mois [réglage de jeu].
- **Manifestation** (événement) si `tensions > 60` : chance par mois =
  `(tensions − 60)/40 × culture_contestation/100`.
- **Grève générale** si `tensions > 75` et satisfaction des ouvriers < 30 :
  chance par mois = `syndicalisation/100 × (tensions − 75)/25`. Effets pendant le
  mois : croissance du trimestre −0,2 point, popularité −2 [réglage de jeu].
  SAU (syndicats interdits) : jamais de grève générale.
- Repères réels (textes `casReel`, sans chiffres inventés) : FRA gilets jaunes
  (novembre 2018) et retraites (2023) ; ARG grèves générales de la CGT contre les
  réformes de 2024 ; ZAF grèves du secteur public ; MDG manifestations de
  septembre 2025 contre les coupures d'eau et d'électricité.

## 7. Répression : possible, jamais gratuite

Action « Disperser par la force » (coût 20 de capital), disponible seulement
pendant une manifestation ou une grève.
```
chanceSucces = 0,2 + 0,5 × loyautePolice/100 + 0,3 × soutienArmee/100
             − 0,3 × culture_contestation/100,  bornée 0,05–0,95     [réglage de jeu]
```
- **Toujours** : `liberte` −3, médias −10, relations avec les démocraties −5
  (étape 11), crédibilité −5.
- **Réussite** : tensions −10 tout de suite, mais **+5 trois mois plus tard**
  (effet différé, mécanisme de l'étape 04).
- **Échec** : tensions +10, popularité −5, risque de **martyrs** : nouvelle
  manifestation le mois suivant avec chance ×2.
- **Défection de l'armée** : si `soutienArmee < 40`, chance que l'armée refuse de
  tirer et rejoigne la rue = `(40 − soutienArmee)/40 × 0,5`. Alors : pilier Armée
  à 0, crise de régime. Cas réels : EGY janvier–février 2011 (l'armée refuse,
  départ du président le 11 février 2011) ; MDG octobre 2025 (une unité militaire,
  le CAPSAT, rejoint les manifestants le 11 octobre ; prise du pouvoir par
  l'armée le 14 octobre).
- Effet plus fort là où l'on attend des libertés : coût en popularité × `attente_libertes/50`.

## 8. Médias, scandales, promesses

**Médias** : influence = liberté de la presse. Un scandale (étapes 07 et 08) fait
perdre `popularité × (0,5 + influenceMedias/100)`. La loi « censure d'internet »
(étape 09) baisse l'influence des médias de 30, mais : jeunes −8, liberté −5.

**Promesses** (bouton dans Dossiers, max 3 en cours) :

| Promesse | Délai | Tenue si |
|---|---|---|
| Baisser le chômage | 24 mois | chômage < valeur de départ − 1 point |
| Ne pas augmenter les impôts | jusqu'à la prochaine élection | aucun taux relevé |
| Rétablir l'électricité | 12 mois | indicateur infrastructures + 5 |
| Organiser des élections | délai réel du pays | élection tenue à temps |
| Lutter contre la corruption | 36 mois | corruption − 5 |

- Faire une promesse : popularité +2 tout de suite.
- **Crédibilité** (0–100), départ = `mentalite.confiance_institutions`.
- Tenue : crédibilité +10, popularité +3. Non tenue : crédibilité −15, popularité −4.
- Le gain des promesses et du discours de l'étape 04 est multiplié par `crédibilité/50`.
- **MDG (cas réel)** : le pouvoir de transition a annoncé en octobre 2025 des
  élections dans un délai de 18 à 24 mois : promesse « Organiser des élections »
  **déjà en cours au départ** pour MDG, échéance 2027-09 (date de la
  présidentielle dans `scenarios`).

## 9. Écran Société et sauvegarde

- 11 jauges (couleur verte > 60, orange 30–60, rouge < 30), la **raison
  principale** de chaque humeur (la plus grande cause du mois), et le poids
  électoral en petit.
- Onglet **Piliers** : les piliers, leur poids, une alerte si `poidsLache ≥ 30 %`.
- Onglet **Promesses** : promesses en cours, temps restant, crédibilité.
- **Sauvegarde** : `groupes` (écarts, réactions), `piliers`, `loyautePolice`,
  `credibilite`, `promesses`. Version + 1 ; migration = valeurs de départ.

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : sans action, 15 pays × 120 mois identiques à la fin de
   l'étape 09 (±0,01).
2. **Moyenne** : au départ, moyenne pondérée des 7 groupes = popularité (±0,01), 15 pays.
3. **Poids** : MDG agriculteurs > FRA agriculteurs ; ZAF jeunes en dessous de la
   popularité de 5 points ou plus ; somme des poids électoraux = 100 (±0,01).
4. **Famille royale** : pilier présent pour SAU et MAR seulement.
5. **Grève générale** : jamais en SAU ; chance en ZAF > chance en FRA à tensions égales.
6. **Coup d'État** : risque 0 pour FRA, DEU, JPN, USA quand `soutienArmee ≥ 30`.
7. **Répression** : chanceSucces toujours dans 0,05–0,95 ; `liberte` −3 à chaque fois ;
   avec `soutienArmee = 20`, chance de défection = 0,25.
8. **Promesses** : promesse non tenue → crédibilité −15 ; MDG commence avec la
   promesse « Organiser des élections », échéance 2027-09.
9. **Chute** : forcer 4 piliers lourds sous 30 pendant 3 mois → fin « Renversé ».
10. **Causes** : somme des causes = variation (±0,05) pour popularité et tensions,
    15 pays × 120 mois, avec des actions au hasard.

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) sans action = baseline ; (b) répression chaque fois
  que possible ; (c) 3 promesses non tenues ; (d) hausse de TVA de 5 points.
  Tableau dans le `JOURNAL.md`.
- `a_verifier.md` : SAU pauvreté (estimation), MAR données de 2013.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.

## Précisions du 14/12/2026

- **P1 (§3b)** : agriculteurs = emploi agricole × tauxEmploi × 0,5, même facteur 0,5 que les ouvriers.
- **P2 (§3c)** : Opposition = 100 − soutienParlementDepart de l’étape 09; CHN et SAU = 5; MDG (fonction undefined, parlement de transition) = 100 − statistiques.soutienParlement de départ; plancher 5 (EGY = 5).
- **P3 (§3c)** : riches SAU sans donnée « 10 % les plus riches » : valeur 30.
- **P4 (§4)** : chômage total = statistiques.chomage de départ du moteur; les quatre groupes d’influence ont un écart de départ nul.
- **P5 (§4)** : choix d’événement sans champ `groupes` aujourd’hui; ajouter `groupes?: Record<string, number>` optionnel au type et le lire si présent; aucune valeur inventée pour les événements existants.
- **P6 (§4)** : l’étape 08 n’est pas fusionnée; prévoir `ajouterReaction(etat, groupe, valeur, cause)` réutilisable, brancher les ministres après fusion de 08.
- **P7 (§4, budget)** : à l’adoption (vote, 49.3, automatique ou reconduction étape 09), chaque variation modifiée depuis le budget précédent donne (nouvelle − ancienne)/5, bornée −10…+10, une fois : santé → pauvres; éducation → jeunes; défense → armée; social → pauvres et agriculteurs. IR relevé de X points → riches −X/5; TVA relevée de X points → pauvres −X/5 (baisse inverse). Les lois fiscales de l’étape 09 passent par `reactionsGroupes`, sans double compte.
- **P8 (§4, lois)** : à l’entrée en vigueur, chaque groupe reçoit `reactionsGroupes × 5`, cause `loi:<id>`. Pour les groupes de population, retirer la moyenne pondérée par les poids électoraux avant application afin de ne pas changer la popularité totale (déjà affectée par l’effet `popularite` de la loi). Groupes d’influence : pas de recentrage. Budget, répression, promesses et événements : pas de recentrage.
- **P9 (§5, coup d’État)** : prendre `rapport.risques.probaCoupDetat` de `politics.ts`; si le risque est déjà positif pour FRA, DEU, JPN ou USA avec soutien de l’armée ≥30, le mettre à zéro et consigner dans le JOURNAL les pays touchés.
- **P10 (§5, partenaires étrangers)** : poids 70 pour MDG, EGY, ARG, sinon 20; satisfaction initiale 70 pour le programme FMI MDG/EGY/ARG, sinon 50.
- **P11 (§9, sauvegarde)** : `VERSION_ETAT` 10 → 11; migration v10 → v11 avec valeurs de départ (groupes, piliers, loyauté de la police, crédibilité, promesses); MDG commence avec « Organiser des élections », échéance 2027-09. Si l’étape 08 est fusionnée avant cette partie, demander le passage en 12.

**Périmètre de cette partie** : moteur, données, store et tests uniquement; aucun fichier de `src/screens/`, `src/components/` ou `src/ui/` ne doit être modifié. L’écran Société sera réalisé en partie 2 après l’étape Apparence.
