# Étape 12 — Armée, police, guerre et coup d'État

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres réels ci-dessous
> sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres, ne
> change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Chaque pays a sa **vraie armée** (budget, effectifs, arme nucléaire ou non,
service militaire), deux jauges distinctes **loyauté de l'armée** et **loyauté
de la police**, des **guerres simples mois par mois**, et un **risque de coup
d'État** relié aux vrais antécédents du pays.

## 1. Règle d'or : non-régression

1. Sans guerre et sans action du joueur sur l'armée, l'audit 10 ans × 15 pays est
   **IDENTIQUE** (au centième) à celui de fin d'étape 11. Le risque de coup
   d'État reste celui de l'étape 10 tant que le joueur ne touche à rien.
2. Hasard : flux séparé `creerGenerateur(melangerSeed(seed, 'armee') + tour)`.
3. Chaque effet (budget de défense, pertes, coût de guerre, moral) est une **cause nommée**.
4. `puissanceMilitaire` et `soutienArmee` existent déjà : **les garder**, ne pas
   créer de doublon. `loyaute_police` existe dans les indicateurs : l'utiliser
   comme valeur de départ de la jauge Police.

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/armees.ts` | données réelles du §3 |
| `src/engine/armee.ts` | effectifs, équipement, moral, loyautés, actions |
| `src/engine/guerre.ts` | combat mensuel, fin de guerre, conséquences |
| `src/engine/coup_etat.ts` | risque mensuel de coup d'État (§7) |
| `src/screens/Armee.tsx` | écran Armée (bouton déverrouillé) |
| `src/engine/__tests__/armee.test.ts` | tests du §10 |

## 3. Données réelles par pays

| Pays | Dépense militaire 2025 (% du PIB) | Dépense 2025 (milliards $) | Effectifs (armée + paramilitaires, 2020) | Ogives nucléaires (stock militaire, janv. 2026) | Service militaire au 01/01/2026 |
|---|---|---|---|---|---|
| MDG | 0,6 | 0,12 | 22 000 | 0 | `a_verifier` |
| FRA | 2,0 | 68,0 | 304 000 | 290 | volontaire (service de 10 mois annoncé en novembre 2025) |
| USA | 3,1 | 954,4 | 1 395 000 | 3 700 | non (fin en 1973) |
| CHN | 1,7 | 335,5 | 2 535 000 | 620 | légal, rempli par des volontaires |
| RUS | 7,5 | 190,4 | 1 454 000 | 4 400 | oui |
| BRA | 1,1 | 23,9 | 762 000 | 0 | oui |
| NGA | 0,9 | 2,1 | 223 000 | 0 | non |
| IND | 2,3 | 92,1 | 3 068 000 | 190 | non |
| DEU | 2,3 | 113,6 | 183 000 | 0 | volontaire + questionnaire obligatoire pour les hommes de 18 ans (loi du 05/12/2025, en vigueur le 01/01/2026) |
| JPN | 1,4 | 62,2 | 261 000 | 0 | non |
| ZAF | 0,7 | 3,2 | 89 000 | 0 | non (fin en 1994) |
| MAR | 3,5 | 6,3 | 246 000 | 0 | oui (rétabli en 2019) |
| EGY | 0,6 | 2,5 | 836 000 | 0 | oui |
| SAU | 6,5 | 83,2 | 282 000 | 0 | `a_verifier` |
| ARG | 0,6 | 3,9 | 103 000 | 0 | non (fin en 1994) |

Sources : Banque mondiale `MS.MIL.XPND.GD.ZS`, `MS.MIL.XPND.CD` (2025, données
SIPRI) et `MS.MIL.TOTL.P1` (2020) ; SIPRI Yearbook 2026, chapitre 8 (stocks
militaires de janvier 2026) ; Bundesregierung et BBC (05/12/2025) pour DEU ;
BBC (05/12/2025) pour FRA.

**Conflits réels en cours au départ (janvier 2026)** :
- **RUS** : guerre en Ukraine depuis le 24/02/2022, toujours en cours en
  décembre 2026 (Reuters 30/11/2026 ; Politico 06/12/2026). Au départ :
  `guerreEnCours = { adversaire: 'UKR', depuis: '2022-02' }`. UKR = pays
  secondaire (étape 11) avec une puissance propre.
- **NGA** : insurrection djihadiste dans le Nord-Est (Boko Haram depuis 2009,
  ISWAP) : `conflitInterne = true` (pas une guerre entre États).

## 4. Puissance militaire

```
puissance = dépense militaire annuelle (milliards $, §3)
          × (0,5 + équipement/200)  × (0,5 + moral/200)
dissuasion nucléaire = vrai si ogives > 0
```
- `équipement` (0–100) et `moral` (0–100) : départ 50 pour tous [réglage de jeu].
- Le poste « Défense » du budget (étape 05) fait varier la dépense ; l'équipement
  monte de +1 par an par point de PIB au-dessus de la dépense de départ, et
  baisse de −2 par an par point en dessous [réglage de jeu].
- `puissanceMilitaire` (indicateur existant) : **au départ, garder la valeur
  actuelle** (§1). Ensuite : `puissanceMilitaire = valeurDépart × puissance / puissanceDépart`.
- **Défaut de l'audit du 04/12/2026 à corriger** : la puissance militaire des USA
  est bloquée à 100. La borne haute de `puissanceMilitaire` passe de 100 à **200**
  [réglage de jeu], pour que les USA puissent monter (modernisation) ou baisser
  (coupes). L'affichage montre la valeur telle quelle.

## 5. Deux loyautés distinctes

| Jauge | Départ | Monte avec | Baisse avec |
|---|---|---|---|
| Armée (`soutienArmee`, existant) | valeur actuelle | budget Défense, guerre gagnée, ministre de la Défense loyal (étape 08) | défaite, coupes du budget, ordre de tirer sur la foule, purges |
| Police (`loyautePolice`, nouveau) | `indicateurs_realisme.loyaute_police` | salaires (poste Sécurité), ministre de l'Intérieur loyal | répression longue, corruption, criminalité qui monte |

Effets par mois et par point [réglage de jeu] : coupe de 10 % du poste Défense →
armée −5 ; défaite dans une bataille → armée −3 ; victoire → armée +2 ;
répression (étape 10) → police −2 par mois de répression.

## 6. Actions (écran Armée)

| Action | Coût capital | Effet [réglage de jeu] | Condition réelle |
|---|---|---|---|
| Recruter | 10 | effectifs +5 % en 6 mois, coût = poste Défense +0,1 % du PIB | — |
| Moderniser | 15 | équipement +10 en 24 mois, coût 0,3 % du PIB par an | — |
| Augmenter la solde | 5 | armée +5, coût 0,05 % du PIB par an | — |
| Purger l'état-major | 30 | risque de coup −50 % pendant 12 mois, puis armée −15, équipement −5 | interdit en démocratie (`systeme_politique` démocratique) |
| Déployer (mission de paix ONU) | 10 | relations +5 avec 3 pays (étape 11) | — |
| Déclarer la guerre | 50 | §8 | ultimatum de l'étape 11 expiré ; **USA** : vote du Congrès ou War Powers Resolution (60 jours sans vote) ; **DEU** : vote du Bundestag ; **JPN** : article 9, guerre offensive interdite |
| Proposer la paix | 20 | §8 | en guerre |

## 7. Coup d'État (lien direct avec l'armée)

```
risqueMensuel = base(pays) × (1 + (40 − soutienArmee)/20 si soutienArmee < 40, sinon 1)
              × (1,5 si crise des piliers de l'étape 10, sinon 1)
```
- `base(pays)` = (tentatives Powell & Thyne depuis 1950) / (12 × 76 ans), multiplié
  par `role_politique_armee/50` [réglage de jeu]. Tentatives (V2026.08.29) :
  NGA 8, EGY 4, MDG 4 (+ octobre 2025 = 5), ARG 20 (aucun depuis 1976). Pour les
  11 autres pays : base = 0,0001 par mois [réglage de jeu].
- Borné à 0,05 par mois maximum [réglage de jeu].
- Coup réussi = fin de partie « Renversé par l'armée » (étape 13).
  Coup raté = armée −10, police +5, popularité +5 (ralliement).
- Exemples réels pour les textes : MDG octobre 2025 (le CAPSAT refuse de tirer
  sur la foule et rejoint les manifestants), EGY 2013, NGA 1966 et 1983.

## 8. Guerre simplifiée mois par mois

```
force = puissance (§4) + Σ puissance des alliés militaires (étape 11) × 0,5
chance de gagner la bataille du mois = force / (force + forceEnnemi), bornée 0,1–0,9
```
- Chaque mois : 1 bataille. Victoire = `score +1`, défaite = `score −1`.
  Fin de guerre : `score = +6` (victoire), `score = −6` (défaite), ou paix
  négociée acceptée par les deux.
- Coût : +0,5 % du PIB par mois au poste Défense ; croissance −0,1 point par mois ;
  pertes = 0,1 % des effectifs par bataille gagnée, 0,3 % par bataille perdue
  [réglage de jeu].
- Popularité : +5 le premier mois (ralliement autour du drapeau), puis −1 par
  mois après 6 mois de guerre [réglage de jeu].
- **Arme nucléaire** : jamais utilisée par le moteur ; un pays sans arme
  nucléaire ne peut pas gagner `score = +6` contre un pays nucléaire (paix au mieux).
- Conséquences : sanctions (étape 11) contre l'agresseur par l'UE et les USA si
  l'agresseur n'est pas leur allié ; réparations = 1 % du PIB du perdant par an
  pendant 5 ans.
- **RUS** commence en guerre : le joueur russe peut continuer ou proposer la
  paix ; les sanctions de l'étape 11 restent tant que la guerre dure.

## 9. Écran Armée et sauvegarde

- Écran : dépense, effectifs, équipement, moral, ogives, loyauté Armée et
  Police (deux barres), risque de coup en mots (« faible / moyen / élevé »,
  jamais le chiffre), guerre en cours avec score.
- **Sauvegarde** : `armee`, `loyautePolice`, `guerres`, `purgeJusqua`.
  Version + 1 ; migration = valeurs de départ du §3 et §5.

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : sans guerre ni action → identique à la fin de l'étape 11 (±0,01).
2. **Données** : ogives > 0 seulement pour USA, RUS, CHN, FRA, IND ; RUS commence
   en guerre contre UKR ; NGA `conflitInterne = true`.
3. **Puissance** : USA > CHN > RUS > IND > SAU au départ (ordre des dépenses du §3).
4. **Guerre** : sur 1 000 guerres USA contre MDG, les USA gagnent ≥ 95 % ;
   MDG contre FRA (nucléaire) ne finit jamais à `score = +6` pour MDG.
5. **Coup d'État** : sur 100 000 mois, risque EGY > risque FRA ; risque ≤ 0,05 ;
   `soutienArmee` 20 → risque × 2 par rapport à 40.
6. **USA** : 10 ans de modernisation → `puissanceMilitaire` > 100 ; coupe de 30 % du
   poste Défense pendant 5 ans → `puissanceMilitaire` < 100.
7. **Conditions** : JPN ne peut pas déclarer une guerre offensive ; « Purger »
   impossible pour FRA, DEU, USA, JPN, IND.
8. **Causes** : somme des causes = variation (±0,05) pendant une guerre.

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) sans action = baseline ; (b) RUS propose la paix
  au mois 1 ; (c) MDG coupe la Défense de 30 % (risque de coup) ;
  (d) USA modernise pendant 10 ans. Tableau dans le `JOURNAL.md`.
- `a_verifier.md` : service militaire MDG et SAU.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
