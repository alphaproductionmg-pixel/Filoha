# Étape 11 — Diplomatie, organisations, commerce, bailleurs, IA des autres pays

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Le joueur a des **relations de −100 à +100** avec les autres pays, appartient aux
**vraies organisations** de son pays, commerce avec ses **vrais partenaires**,
peut emprunter au **FMI / Banque mondiale** avec de vraies conditions, et les
autres pays **agissent seuls** selon leur personnalité.

## 1. Règle d'or : non-régression

1. Avec `diplomatieActive = false` (ou sans action du joueur et IA des autres pays
   coupée), l'audit 10 ans × 15 pays est **IDENTIQUE** (au centième) à celui de
   fin d'étape 10.
2. Hasard des pays IA : flux séparé `creerGenerateur(melangerSeed(seed, 'diplomatie') + tour)`.
3. Chaque effet (commerce, sanction, prêt, aide) est une **cause nommée**.

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/organisations.ts` | organisations et membres réels (§3) |
| `src/data/commerce.ts` | partenaires d'exportation réels (§4) |
| `src/data/relations_depart.ts` | règles et valeurs de départ (§5) |
| `src/data/pays_secondaires.ts` | pays non jouables (§6) |
| `src/engine/diplomatie.ts` | relations, actions, délais, effets |
| `src/engine/bailleurs.ts` | FMI, Banque mondiale (§8) |
| `src/engine/ai.ts` | comportement des pays IA (§9) |
| `src/screens/Monde.tsx` | écran Monde (bouton Diplomatie déverrouillé) |
| `src/engine/__tests__/diplomatie.test.ts` | tests du §11 |

## 3. Organisations (membres réels au 07/12/2026)

Corrige aussi `geopolitique.organisations` dans `profils_pays.json` avec ce tableau.

| Organisation | Membres parmi les 15 pays | Notes réelles |
|---|---|---|
| ONU | les 15 | Conseil de sécurité, membres permanents : USA, CHN, RUS, FRA (+ GBR) |
| UA (Union africaine) | NGA, ZAF, MAR, EGY, **MDG suspendu** | MDG suspendu depuis le 15/10/2025 (CPS de l'UA, 1306e réunion) jusqu'au retour à l'ordre constitutionnel par une élection présidentielle (InfosGabon 16/10/2025 ; allAfrica 20/07/2026). MAR revenu dans l'UA en 2017 |
| SADC | MDG, ZAF | MDG **non suspendu** par la SADC (mission d'enquête, puis Groupe des sages) ; MDG a renoncé à la présidence de la SADC (Amani Africa, 09/03/2026) |
| CEDEAO | NGA | — |
| UE | FRA, DEU | — |
| OTAN | USA, FRA, DEU | — |
| G7 | USA, FRA, DEU, JPN | — |
| G20 | USA, FRA, DEU, JPN, CHN, RUS, BRA, IND, ZAF, SAU, ARG (+ UE, UA) | MDG, NGA, MAR, EGY non membres (MDG et NGA via l'UA) |
| BRICS | BRA, RUS, IND, CHN, ZAF, EGY (membre depuis le 01/01/2024) | SAU : invitée, statut non confirmé → `a_verifier` ; ARG a refusé l'adhésion (décembre 2023) |
| OCS | CHN, RUS, IND | — |
| Ligue arabe | EGY, MAR, SAU | — |
| OPEP | SAU, NGA | RUS : OPEP+ seulement |
| Mercosur | BRA, ARG | — |
| OIF (Francophonie) | FRA, MDG, MAR, EGY | — |
| Commonwealth | NGA, IND, ZAF | — |
| OCI | NGA, EGY, MAR, SAU | — |
| Quad | USA, JPN, IND | — |
| COI | MDG, FRA (La Réunion) | — |
| CCG | SAU | — |

**Retraits réels à respecter** : les USA ont quitté l'OMS (effet 22/01/2026) et
l'Accord de Paris (effet 27/01/2026) (OMS EB158/45 ; ONU C.N.71.2025). ARG a
notifié son retrait de l'OMS (effet annoncé 17/03/2026 ; l'OMS discute la
validité : `a_verifier`). Dans le jeu : l'aide d'urgence sanitaire de l'OMS
(événements de l'étape 07) n'est pas disponible pour USA.

Effets des organisations (**[réglage de jeu]**) : membre commun = relation +5
(max +20) ; UA suspendue = MDG ne peut ni voter ni demander une médiation UA ;
l'UE et l'OTAN imposent la règle commune (sanction UE = FRA et DEU ensemble).

## 4. Commerce (données réelles)

Part des exportations par partenaire (WITS / UN Comtrade, consulté le 07/12/2026) :

| Pays | Principaux clients (% des exportations) |
|---|---|
| MDG (2023) | FRA 14,5 · USA 12,6 · JPN 8,2 · KOR 8,2 · CHN 8,1 · NLD 6,3 |
| FRA (2023) | DEU 13,5 · ITA 9,0 · BEL 8,2 · ESP 7,5 · USA 7,1 · GBR 6,0 |
| USA (2023) | CAN 17,5 · MEX 16,0 · CHN 7,3 · NLD 4,1 · DEU 3,8 · JPN 3,8 |
| CHN (2023) | USA 14,8 · HKG 8,1 · JPN 4,7 · KOR 4,4 · VNM 4,1 · IND 3,5 |
| RUS (2021, dernière année complète) | CHN 14,0 · NLD 8,6 · DEU 6,0 · TUR 5,4 · BLR 4,7 · GBR 4,5 |
| BRA (2023) | CHN 30,7 · USA 11,0 · ARG 4,9 · NLD 3,6 · MEX 2,5 · CHL 2,3 |
| NGA (2023) | NLD 12,6 · ESP 9,4 · IND 8,4 · USA 7,5 · IDN 6,5 · FRA 6,5 |
| IND (2023) | USA 17,6 · ARE 7,7 · NLD 5,4 · CHN 3,8 · GBR 2,9 · SGP 2,8 |
| DEU (2023) | USA 10,0 · FRA 7,6 · NLD 7,0 · CHN 6,2 · POL 5,7 · ITA 5,4 |
| JPN (2023) | USA 20,2 · CHN 17,6 · KOR 6,5 · HKG 4,5 · THA 4,1 · DEU 2,7 |
| ZAF (2023) | CHN 11,3 · USA 7,5 · DEU 6,8 · MOZ 5,6 · JPN 5,2 · GBR 4,8 |
| MAR (2023) | ESP 22,5 · FRA 20,5 · ITA 5,2 · GBR 4,5 · DEU 4,3 · USA 3,0 |
| EGY (2023) | TUR 8,6 · ITA 7,6 · SAU 6,3 · ARE 5,2 · USA 4,7 · LBY 4,3 |
| ARG (2023) | BRA 17,8 · USA 8,5 · CHN 7,7 · CHL 7,4 · PER 3,8 · IND 3,7 |
| SAU | données WITS incomplètes → `a_verifier` (source à utiliser : GASTAT) ; en attendant, clients connus sans pourcentage : CHN, IND, JPN, KOR |

**Effet d'une relation sur la croissance** (choix de jeu, proportionnel au poids réel) :
```
effetCroissance(partenaire) = partExport/100 × (relation − relationDepart)/100 × 0,5 point
```
- Accord commercial : +0,2 × partExport/100 point de croissance par an, pendant 3 ans.
- Sanction reçue : −0,5 × partExport/100 point ; embargo : −1,0 × partExport/100.
  **[réglage de jeu]**. Avec les relations de départ, l'effet vaut 0 (§1).

## 5. Relations de départ (−100 à +100)

```
relation = 0
  + 60 si allié (profil)           + 30 si partenaire (profil)
  − 40 si rival (profil)           − 15 par contentieux (profil)
  + 5 par organisation commune (max +20)
  + 1 par point de part d'exportation vers ce pays (max +15)
```
**[réglage de jeu]**, puis bornée −100 / +100. Faits réels qui s'ajoutent :
- **Sanctions en vigueur** contre RUS depuis 2014 et 2022 (USA, UE, JPN) :
  relation RUS ↔ USA, FRA, DEU, JPN = −70 au minimum, et `sanctionEnCours = true`.
- MDG ↔ UA : l'organisation est en mode « suspension » (§3).
- IND ↔ CHN : contentieux frontalier (affrontements de la vallée de Galwan, juin 2020).
- MAR ↔ DZA : frontière fermée depuis 1994, relations rompues par l'Algérie en août 2021.
- ARG ↔ GBR : contentieux Malouines (guerre de 1982).

## 6. Pays secondaires (non jouables)

Tous les pays cités aux §4 et §5 qui ne sont pas parmi les 15 (CAN, MEX, GBR,
NLD, BEL, ESP, ITA, POL, KOR, VNM, HKG, SGP, THA, IDN, ARE, TUR, LBY, CHL, PER,
MOZ, MUS, BLR, IRN, PAK, ETH, DZA) : nom, drapeau (fichier local), relation avec
chacun des 15 pays, **pas de simulation interne**. Ils peuvent recevoir les
actions simples (ambassadeur, visite, accord, sanction).

## 7. Actions diplomatiques (cahier des charges §4.3)

| Action | Coût capital | Délai | Effet principal [réglage de jeu] | Condition réelle |
|---|---|---|---|---|
| Envoyer un ambassadeur | 3 | 1 mois | relation +3 | relations non rompues |
| Visite officielle | 10 | immédiat | relation +8 ; popularité −1 si `mentalite.nationalisme` > 60 et que le pays visité est un ancien colonisateur ou un rival, sinon +1 | max 1 par mois |
| Accord commercial | 20 | 6 mois de négociation | §4 | relation ≥ 20 ; UE : négocié par l'UE (FRA, DEU) |
| Alliance militaire | 30 | 12 mois | défense mutuelle (étape 12) | relation ≥ 60 ; impossible avec un rival |
| Demander une aide financière | 10 | 2 mois | don = 0,1 à 0,5 % du PIB | relation ≥ 30 ; pays donateurs : USA, FRA, DEU, JPN, CHN, SAU |
| Prêt FMI / Banque mondiale | 15 | §8 | §8 | §8 |
| Sanctions économiques | 15 | immédiat | §4 ; relation −30 | — |
| Embargo | 25 | immédiat | §4 ; relation −50 | — |
| Rompre les relations | 20 | immédiat | relation −80, commerce bilatéral −50 % | — |
| Ultimatum | 15 | 3 mois | menace ; mène à la guerre (étape 12) | — |
| Déclarer la guerre | 50 | — | étape 12 | — |
| Proposer la paix | 20 | 1 à 6 mois | étape 12 | en guerre |
| Rejoindre une organisation | 30 | 12 à 60 mois | membre | critères réels : UE et OTAN seulement pour les pays d'Europe ; Mercosur pour l'Amérique du Sud ; BRICS sur invitation |

## 8. Bailleurs : FMI et Banque mondiale

**Programmes FMI réels en cours au départ** (à mettre dans `scenarios`) :
- **MDG** : FEC + FRD (ECF + RSF) ; revues du 30/09/2026 : environ 155 millions de dollars versés (FMI, PR26/312).
- **EGY** : MEDC (EFF) de 8 milliards de dollars, fin le 15/12/2026 (Ahram).
- **ARG** : MEDC (EFF) ; objectif d'excédent primaire de 1,4 % du PIB (FMI, PR26/120).

Règles réelles (simplifiées) :
1. **Type de prêt** selon le revenu : FEC (ECF, taux zéro, Fonds fiduciaire RPC)
   pour les pays à faible revenu (MDG) ; MEDC (EFF) ou accord de confirmation
   (SBA) pour les autres.
2. **Versements par tranches** tous les 6 mois, **après une revue réussie**.
3. **Conditions** (choix du jeu, inspirés des programmes réels) : solde primaire ≥
   objectif, inflation en baisse, pas de nouvelles subventions à l'énergie. Revue
   ratée → tranche bloquée, pilier « Partenaires étrangers » −20 (étape 10),
   taux d'intérêt du marché +0,5 point (étape 03C).
4. Montant demandé : 1 à 3 % du PIB **[réglage de jeu]**.
5. **Banque mondiale** : prêt projet (infrastructures, santé, éducation),
   versé sur 3 ans, effet sur le poste concerné × `capacite_etat` (étape 05).
6. Pas de prêt FMI pour les pays sans besoin de financement : USA, CHN, DEU,
   JPN, SAU, FRA (refus automatique, message « Pas de besoin de financement
   reconnu »).

## 9. L'IA des autres pays (`ai.ts`)

Personnalité (dérivée du profil, pas inventée) :
| Personnalité | Pays | Comportement mensuel |
|---|---|---|
| Superpuissance | USA, CHN | sanctionne les rivaux, propose des accords, aide les alliés |
| Puissance révisionniste | RUS | menace ses rivaux, vend des armes, soutient les régimes isolés |
| Commerçant | DEU, JPN, SAU, MAR | accords commerciaux, aide financière (SAU, JPN, DEU) |
| Non-aligné | IND, BRA, ZAF, EGY, NGA, ARG | équilibre, accords avec tous, refuse les sanctions |
| Pays fragile | MDG | demande de l'aide, cherche des médiations |

Chaque pays IA fait **au plus 1 action par mois**, avec une chance de 10 %
[réglage de jeu], choisie selon sa personnalité et ses relations. Les actions
envers le joueur arrivent comme des **événements** (étape 07) avec des choix.

## 10. Écran Monde et sauvegarde

- Liste des pays (15 + secondaires) avec recherche ; carte SVG simple si possible.
- Fiche pays : relation (barre −100 / +100), organisations communes, part de
  commerce, actions possibles (grisées si condition non remplie, avec la raison).
- Onglet **Bailleurs** : programme en cours, prochaine revue, conditions.
- **Sauvegarde** : `relations`, `accords`, `sanctions`, `programmesFMI`,
  `actionsEnCours`. Version + 1 ; migration = valeurs de départ du §5.

## 11. Tests obligatoires (Vitest)

1. **Non-régression** : diplomatie coupée → identique à la fin de l'étape 10 (±0,01).
2. **Organisations** : MDG dans l'UA avec statut « suspendu » ; MDG membre actif
   de la SADC ; EGY dans les BRICS ; ARG pas dans les BRICS ; MAR dans l'UA.
3. **Relations** : RUS ↔ USA ≤ −70 au départ ; FRA ↔ DEU ≥ 60 ; toutes dans −100 / +100.
4. **Commerce** : sanction de la CHN contre BRA → baisse de croissance BRA plus
   forte qu'une sanction de la CHN contre FRA (30,7 % contre une part faible).
5. **FMI** : USA, CHN, DEU, JPN, SAU, FRA → refus ; MDG → type FEC ; revue ratée →
   tranche bloquée.
6. **USA** : aide d'urgence de l'OMS indisponible.
7. **IA** : sur 10 000 mois, chaque pays IA fait au plus 1 action par mois ;
   un pays « non-aligné » ne sanctionne jamais.
8. **Causes** : somme des causes = variation (±0,05) avec 3 accords et 1 sanction.

## 12. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) diplomatie coupée = baseline ; (b) IA active sans
  action du joueur ; (c) MDG demande un prêt FMI et respecte les conditions ;
  (d) BRA sous sanction de la CHN. Tableau dans le `JOURNAL.md`.
- `a_verifier.md` : SAU commerce (GASTAT), SAU dans les BRICS, ARG et l'OMS.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
