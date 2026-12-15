# Étape 09 — Lois, parlement, constitution

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Le joueur propose des **lois** qui passent par **le vrai parlement de son pays**
(vrais sièges au 1er janvier 2026, vraies majorités, vrais outils : décret, veto,
49.3, dissolution, référendum, censure, cour constitutionnelle, calendrier du budget).

## 1. Règle d'or : non-régression

1. **Sans loi votée et sans action institutionnelle**, l'audit 10 ans × 15 pays est
   **IDENTIQUE** (au centième) à celui de fin d'étape 08 (ministres neutres,
   événements désactivés).
2. Hasard des votes : flux séparé `creerGenerateur(melangerSeed(seed, 'parlement') + tour)`.
3. Chaque effet d'une loi est une **cause nommée** (« Loi : salaire minimum +10 % »).
4. `soutienParlement` (0–100) n'est plus inventé : il devient
   `100 × siègesDuCampPrésidentiel / siègesTotaux` de la chambre principale, puis
   varie seulement avec les ralliements et défections (§6).
   **Exception** : CHN, SAU, et MDG (transition) gardent leur valeur actuelle,
   car leur parlement ne bloque pas (§3).

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/parlements.ts` | chambres, sièges par parti, camp, famille politique (§3) |
| `src/data/institutions.ts` | outils constitutionnels par pays (§4), calendrier budgétaire (§5) |
| `src/data/lois.ts` | les 40 lois (§7) |
| `src/engine/parlement.ts` | vote, navette, censure, dissolution, référendum, cour |
| `src/screens/Lois.tsx` | écran Lois (proposer, voir le vote prévu, lois en vigueur) |
| `src/screens/Parlement.tsx` | hémicycle (demi-cercle de points colorés) + outils du §4 |
| `src/engine/__tests__/parlement.test.ts` | tests du §11 |

## 3. Les sièges au 1er janvier 2026 (données réelles)

Chaque parti reçoit un **camp** (`gouvernement`, `allie`, `opposition`,
`opposition_radicale`) et une **famille** (`gauche_radicale`, `gauche`, `centre`,
`droite`, `droite_nationaliste`, `regionaliste`, `parti_du_pouvoir`) d'après son
programme officiel ou sa page Wikipédia ; écris la source de chaque famille.

| Pays | Chambre principale (sièges) | Composition au départ | Majorité | Sources |
|---|---|---|---|---|
| FRA | Assemblée nationale (577) | RN 122 · EPR 92 · LFI 71 · SOC 69 · DR 49 · EcoS 38 · Dem 36 · HOR 34 · LIOT 22 · GDR 17 · UDR 16 · NI 10 · vacant 1 | 289 | assemblee-nationale.fr |
| USA | Chambre (435) + Sénat (100) | Chambre : R 218 · D 213 · I 1 · vacants 3. Sénat : R 53 · D 45 · I 2 | 218 ; Sénat 51 (60 pour clore un débat) | clerk.house.gov ; Bloomberg 15/01/2026 ; senate.gov |
| DEU | Bundestag (630) | CDU/CSU 208 · AfD 152 · SPD 120 · Grünen 85 · Linke 64 · SSW 1 | 316 | Bundeswahlleiterin, 14/03/2025 |
| JPN | Chambre des représentants (465) | LDP 196 · Ishin 34 (coalition = 230) · CDP + Komeito 172 · autres 63 (DPP, JCP, Sanseito, Reiwa, indépendants, vacants : détail dans `a_verifier.md`) | 233 | nippon.com 29/01/2026 (état au 23/01/2026) ; Asahi 15/01/2026 |
| RUS | Douma (450) | Russie unie 349 · KPRF 37 · LDPR 23 · Nouveaux gens 19 · SR 17 · autres 5 | 226 | duma.gov.ru |
| BRA | Chambre des députés (513) | Élus 2022 : PL 97 · fédération PT-PCdoB-PV 82 · União + PP 105 · PSD 42 · Republicanos 40 · MDB 41 · autres 106 (composition à jour : `a_verifier.md`, source camara.leg.br) | 257 | Agência Senado 05/10/2026 |
| NGA | Chambre (360) + Sénat (109) | Chambre : APC 243 · PDP 72 · LP 21 · NNPP 15 · autres 9. Sénat : APC 73 | 181 ; Sénat 55 | Daily Trust |
| IND | Lok Sabha (543) | BJP 240 · TDP 16 · JD(U) 12 · autres NDA 25 (NDA = 293) · INC 99 · SP 37 · AITC 29 · DMK 22 · autres INDIA 47 (INDIA = 234) · autres 16 | 272 | Commission électorale (résultats 04/06/2024) |
| ZAF | Assemblée nationale (400) | ANC 159 · DA 87 · MK 58 · EFF 39 · IFP 17 · PA 9 · FF+ 6 · ActionSA 6 · ACDP 3 · UDM 3 · ATM 2 · Al Jama-ah 2 · BOSA 2 · NCC 2 · Rise Mzansi 2 · GOOD 1 · PAC 1 · UAT 1. Gouvernement d'unité nationale = ANC, DA, IFP, PA, FF+, UDM, Al Jama-ah, Rise, GOOD, PAC = 287 | 201 | IEC / SAnews 02/06/2024 |
| MAR | Chambre des représentants (395) | RNI 102 · PAM 87 · Istiqlal 81 (coalition = 270) · USFP 34 · MP 28 · PPS 22 · UC 18 · PJD 13 · MDS 5 · autres 5 | 198 | IPU Parline (élection 08/09/2021) |
| EGY | Chambre des représentants (596) | Mostaqbal Watan 227 · Houmat al-Watan 87 · Front national 65 · indépendants 103 · autres 114 | 299 | Ahram / SIS |
| ARG | Chambre des députés (257) | LLA 95 · UxP 93 · PU 18 · PRO 12 · IF 7 · UCR 6 · FIT 4 · autres 22 | 129 | ámbito |
| MDG | Assemblée nationale (163) | IRMAR 84 · Firaisankina 22 · indépendants 50 · autres 7. **Sénat suspendu**, Constitution suspendue (Ordonnance 2025-001, octobre 2025) | — (transition) | RFI ; madagascar-tribune |
| CHN | ANP (2 977 délégués) | Parti communiste dominant ; vote annuel en mars ; le Comité permanent (175 membres) vote la plupart des lois | — (pas de blocage) | npc.gov.cn ; NPC Observer |
| SAU | Majlis al-Choura (150, **nommés** par le Roi, rôle consultatif) | — | — (lois par décret royal) | Loi fondamentale 1992 ; Loi du Conseil de la Choura 1992 |

Notes réalistes :
- **JPN** : la vraie Première ministre a dissous le 23/01/2026 (élection 08/02/2026).
  Dans le jeu, la dissolution est **un choix du joueur**, pas un événement forcé.
  Résultat réel de février 2026 (LDP 316 sur 465) = repère pour l'audit seulement.
- **MAR** : élection réelle du 23/09/2026 (PAM 97, RNI 66, Istiqlal 65, PJD 54 ;
  le360, Al Jazeera 24/09/2026) = repère pour l'audit de l'élection 2026 du jeu.
- **BRA** : résultat réel du 04/10/2026 (PL 121, fédération PT 88, União + PP 87,
  PSD 43, Republicanos 41, MDB 36) = repère pour l'audit.
- **USA** : les démocrates ont gagné la Chambre en novembre 2026 (élus en
  fonction en janvier 2027) = repère pour l'audit des midterms.

## 4. Les outils constitutionnels (règles réelles)

| Pays | Outils du dirigeant | Contre-pouvoirs | Révision de la constitution |
|---|---|---|---|
| FRA | Art. 49.3 : loi adoptée sans vote, **illimité pour le budget**, sinon 1 texte par session ; ordonnances (art. 38) ; dissolution (art. 12), **pas de nouvelle dissolution dans l'année qui suit les élections** (dernières : 30 juin et 7 juillet 2024) ; référendum (art. 11) | Motion de censure : 289 voix (art. 49) ; Conseil constitutionnel saisi par 60 députés ou 60 sénateurs (art. 61) | Art. 89 : Congrès 3/5 ou référendum |
| USA | Décrets présidentiels (ne changent pas la loi) ; **veto** (art. I §7) | Veto annulé à 2/3 des deux chambres ; obstruction au Sénat (60 voix) ; Cour suprême | Art. V : 2/3 des deux chambres + 3/4 des États (38) |
| DEU | Aucun décret | Défiance **constructive** (art. 67) ; dissolution seulement après une question de confiance perdue (art. 68) ; Cour constitutionnelle de Karlsruhe | 2/3 Bundestag + 2/3 Bundesrat (art. 79) |
| JPN | Dissolution de la Chambre (art. 7) | Motion de défiance (art. 69) | 2/3 des deux chambres + référendum (art. 96) |
| RUS | Décrets (art. 90) ; veto | Veto annulé à 2/3 de la Douma (art. 107) | Chap. 3–8 : 3/4 Conseil de la Fédération + 2/3 Douma + 2/3 des régions (art. 136) |
| BRA | Mesure provisoire (art. 62) : en vigueur **60 + 60 jours**, puis caduque si non votée ; veto | Veto annulé à la majorité absolue des deux chambres (art. 66) ; STF | 3/5 des deux chambres, deux fois (art. 60) |
| ARG | DNU, décret de nécessité et d'urgence (art. 99.3), **interdit** en matière pénale, fiscale, électorale, partis ; veto | Les deux chambres peuvent rejeter un DNU (loi 26.122) ; Cour suprême | Convention constituante, vote 2/3 du Congrès (art. 30) |
| NGA | Veto | Veto annulé à 2/3 des deux chambres (s. 58(5)) ; Cour suprême | 2/3 des deux chambres + 2/3 des assemblées d'États, 24 sur 36 (s. 9) |
| IND | Ordonnances (art. 123), seulement hors session, caduques **6 semaines** après la reprise | Motion de défiance ; Cour suprême | Majorité absolue + 2/3 des votants dans chaque chambre (art. 368) |
| ZAF | — | Motion de défiance contre le Président (s. 102) ; Cour constitutionnelle | 2/3 de l'Assemblée (s. 74) ; 75 % pour les principes fondateurs (s. 1) |
| MAR | Le Roi : dahirs, dissolution (art. 96) | Motion de censure : 1/5 pour la déposer, majorité absolue pour l'adopter (art. 105) ; Cour constitutionnelle | Initiative royale + référendum (art. 172 à 174) |
| EGY | Décrets-lois quand la Chambre ne siège pas, examinés sous 15 jours (art. 156) | Cour constitutionnelle suprême | 2/3 de la Chambre + référendum (art. 226) |
| CHN | Le Parti décide ; l'ANP approuve | Commission centrale d'inspection disciplinaire (étape 10) | 2/3 de l'ANP (art. 64) |
| SAU | Décret royal ; le Roi est aussi Premier ministre | Aucun vote contraignant | Décret royal |
| MDG | **Transition** : ordonnances du chef de l'État de la Refondation (Ordonnance 2025-001) | Haute Cour constitutionnelle | Référendum constitutionnel prévu en 2027 (fenêtre mai–juillet ; le jeu garde 2027-06) |

Règles du jeu sur ces outils :
1. Un outil absent du tableau **n'existe pas** pour ce pays (pas de 49.3 aux USA).
2. Chaque outil coûte du capital (§9) et provoque une **réaction réelle** :
   49.3 → motion de censure votée le mois suivant ; DNU, mesure provisoire,
   ordonnance → caduque si le parlement ne la valide pas dans le délai réel.
3. **Cour constitutionnelle** : une loi marquée `risqueConstitutionnel` (0 à 1)
   peut être annulée. `chanceAnnulation = risqueConstitutionnel × confiance_justice / 100`
   (`indicateurs_realisme.confiance_justice`, WJP 2025). CHN, SAU : jamais annulée.

## 5. Le calendrier du budget (lié à l'étape 05)

| Pays | Année budgétaire | Règle réelle en cas de blocage |
|---|---|---|
| USA | 1er octobre – 30 septembre | Pas de crédits votés = **shutdown** (réel : 1er oct – 12 nov 2025, 43 jours, le plus long) |
| JPN, IND, ZAF | 1er avril – 31 mars | IND : budget présenté le 1er février |
| EGY | 1er juillet – 30 juin | — |
| FRA | année civile | Art. 47 : sans vote en 70 jours, le budget peut être mis en œuvre par ordonnance ; sinon loi spéciale |
| DEU | année civile | Gestion provisoire (art. 111) |
| autres (RUS, CHN, BRA, NGA, ARG, MAR, SAU, MDG) | année civile | Reconduction du budget précédent par douzièmes |

Le budget de l'étape 05 est comparé à `EtatParlement.budgetReference` (variations
impôts et postes du dernier budget adopté). Une loi fiscale qui entre en vigueur
ou sort est déjà autorisée : elle synchronise la référence et n'impose pas un
nouveau vote budgétaire. Le budget modifié est soumis au vote automatique de la
chambre au mois réel, sans coût de capital; en cas d'échec, le vote est retenté
chaque mois de blocage. Pour le budget, chaque famille gouvernementale et alliée
reçoit une position +1, l'opposition radicale −1, les autres 0.

Durée maximale de blocage : **USA 2 mois** (43 jours dans le plus long shutdown
réel) et **3 mois dans les autres pays**. À l'échéance, le budget précédent est
reconduit, le statut revient à `normal`, la référence est alignée sur le budget
actuel et la cause `parlement:budget_reconduit` s'affiche (« Budget reconduit » /
« Budget rolled over »). Aux États-Unis, chaque mois en shutdown applique
popularité −1 et croissance −0,2 point (non cumulatif pour la croissance).

## 6. Le vote

Pour chaque parti (en bloc) :
```
position = positionFamille[loi][famille]            // +1 pour, 0 neutre, −1 contre (§7)
chancePour = 0,5 + 0,35 × position
           + 0,25 si camp = gouvernement, +0,10 si allie, −0,15 si opposition_radicale
           + 0,01 × capitalDepense (max +0,15)        // négociation
           + 0,10 × (popularite − 50) / 50             // pression de l'opinion
chancePour bornée 0,02–0,98                           // [réglage de jeu]
```
Discipline de vote (part des députés qui suivent leur parti) **[réglage de jeu]** :
DEU, FRA, IND, JPN, ZAF, MAR 0,95 · USA 0,90 · ARG 0,80 · NGA 0,75 ·
BRA 0,70 (partis du « centrão ») · MDG 0,70 · RUS, EGY 0,99.
Les rebelles votent l'inverse de leur parti.

Seuils : `simple` = majorité des sièges de la chambre principale ;
`organique` et `constitutionnelle` = seuils réels du §4.
Bicamérisme : USA et NGA votent dans les deux chambres ; ailleurs la chambre
haute n'est pas simulée.

**Avant le vote**, l'écran affiche la prévision : Découverte = nombre exact ;
autres niveaux = « Large majorité / Serré / Perdu d'avance ».

Ralliements et défections : chaque mois, un député sur 100 du camp présidentiel
part si popularité < 30 ; un député d'opposition sur 100 rejoint si popularité > 65
**[réglage de jeu]**. Seuls les sièges changent; les camps des partis restent inchangés.
`soutienParlement` suit.

## 7. Les 40 lois

Chaque loi : `id`, `categorie`, `seuil`, `coutCapital`, `coutTresor` (% du PIB par
an), `effets`, `positionFamille`, `risqueConstitutionnel`, `paysExclus`,
`casReel` (texte de contexte). `effets` est un objet loi par loi et exprime le
total des variations sur 12 mois (application mensuelle = total / 12), sauf la
croissance : sa valeur entière s'applique chaque mois pendant 12 mois (cause
`loi:<id>`). Aucun
effet monétaire dans `effets` : les finances passent par `coutTresor` ou le
budget détaillé. Les lois fiscales ajustent le vrai budget de l’étape 05. **[réglage de jeu]**.

| Catégorie | Lois |
|---|---|
| Économie (9) | baisser l'impôt sur le revenu · augmenter l'impôt sur le revenu · hausse de la TVA · salaire minimum +10 % · privatisation · nationalisation · zone économique spéciale · contrôle des prix alimentaires · **supprimer les subventions au carburant** |
| Social (7) | santé gratuite · école gratuite et obligatoire · réforme des retraites (âge +2 ans) · allocations chômage · transferts monétaires aux pauvres · logements sociaux · aide aux agriculteurs |
| Justice et sécurité (6) | loi anti-corruption (agence indépendante) · police renforcée · abolir la peine de mort · rétablir la peine de mort · couvre-feu · réforme de la justice |
| Libertés (6) | liberté de la presse · censure d'internet · droit de manifester encadré · état d'urgence · limiter les mandats · **supprimer la limite des mandats** (révision constitutionnelle, lien étape 13) |
| Armée (4) | service militaire obligatoire · armée professionnelle · hausse de la solde · loi de programmation militaire |
| Environnement (4) | protection des forêts · énergies renouvelables · taxe carbone · interdiction des sacs plastiques |
| Politique (4) | décentralisation · réforme électorale (proportionnelle) · quotas de femmes sur les listes · réduction du nombre de députés |

**Disponibilité réelle (`paysExclus`)** :
- Abolir la peine de mort : exclue là où elle est **déjà abolie** : FRA (1981),
  DEU (1949), ZAF (1995, Cour constitutionnelle), ARG (2008, abolition totale),
  MDG (loi 2014-035, 2015). BRA : abolie sauf en temps de guerre (disponible
  en version « abolition totale »).
- Rétablir la peine de mort : disponible seulement là où elle est abolie ;
  FRA, DEU : interdite par la Constitution et la CEDH → révision constitutionnelle.
- Moratoire réel (exécutions arrêtées, peine maintenue) : RUS (1996), MAR (1993).
- Supprimer les subventions au carburant : seulement les pays qui en ont
  (NGA a supprimé la sienne le 29/05/2023 : à NGA, loi déjà « en vigueur » au départ).
- Censure d’internet : CHN, SAU, RUS, EGY partent avec la censure **en vigueur**.
  La loi « Liberté de la presse » peut être proposée dans les 15 pays.

**Cas réels à mettre dans `casReel`** (faits connus, sans chiffres inventés) :
FRA réforme des retraites 2023 (âge 62 → 64, adoptée par 49.3) ; FRA taxe carbone
2018 (gilets jaunes, hausse suspendue) ; NGA fin des subventions 2023 ; IND lois
agricoles 2020 abrogées en novembre 2021 après un an de manifestations ; ARG DNU
70/2023 ; SAU droit de conduire des femmes (décret de 2017, appliqué en juin 2018) ;
EGY flottement de la livre (novembre 2016) ; MDG coupures d'eau et d'électricité
puis manifestations de septembre 2025.

**Réactions des groupes** : chaque loi a un champ `reactionsGroupes` avec les
11 groupes de l'étape 10 (valeurs −2 à +2). À cette étape le champ est rempli
mais **pas encore utilisé** par le moteur.

## 8. Dissolution, censure, référendum

- **Dissolution** (pays du §4 seulement) : élection anticipée 1 à 2 mois plus tard
  (FRA : 20 à 40 jours, art. 12). Le résultat utilise le vote de l'étape 13 ;
  à cette étape : `nouveauxSieges = siègesActuels × (0,6 + 0,8 × popularite/100)`
  pour le camp présidentiel, le reste réparti au prorata [réglage de jeu].
- **Censure / défiance** : c’est un vote de la chambre, jamais une action du joueur.
  Après un 49.3 français, les députés votent selon leur camp, la popularité et la
  discipline de vote. Une motion adoptée renverse le gouvernement; après un 49.3,
  le texte est rejeté et retiré des lois en vigueur. Le joueur doit nommer un
  nouveau Premier ministre (FRA, MAR, JPN, IND, ZAF : le dirigeant lui-même tombe
  s’il est le chef du gouvernement : fin de partie de l’étape 13).
  DEU : seulement si une majorité élit un autre chancelier (défiance constructive).
- **Référendum** : `oui = 50 + (popularite − 50) × 0,6 ± hasard(5)` [réglage de jeu] ;
  MDG : référendum constitutionnel prévu en 2027 (déjà dans `scenarios`).

## 9. Coûts en capital (constantes dans `COUTS_ACTIONS`, sans multiplicateur : le niveau agit déjà sur le gain)

| Action | Coût |
|---|---|
| Proposer une loi | `coutCapital` de la loi (10 à 30), tarif fixe aux trois niveaux |
| Discours à la nation (étape 04) | 10 aux trois niveaux |
| Négocier (+0,01 par point) | 1 à 15, tarif fixe |
| 49.3 / DNU / mesure provisoire / ordonnance / décret-loi | 25 aux trois niveaux |
| Veto | 10 |
| Dissoudre | 40 |
| Référendum | 30 |
| Révision constitutionnelle | 50 |

## 10. Sauvegarde

`parlement: { chambres, lois en vigueur, lois en navette, decretsEnAttente,
compteur49_3Session, derniereDissolution, budgetReference,
budgetMoisBloquesConsecutifs, budgetCause, effetsFiscauxLois, vetosEnAttente }`.
`VERSION_ETAT` reste **10**; la migration **v9→v10** initialise ces champs et
les sièges du §3, les lois de départ en vigueur du §7, et préserve le budget existant.

## 11. Tests obligatoires (Vitest)

1. **Non-régression** : aucune loi, aucune action → 15 pays × 120 mois identiques
   à la fin de l'étape 08, ±0,01 (sauf `soutienParlement`, recalculé au §1.4 :
   vérifier sa valeur de départ, point 2).
2. **Sièges** : total = taille de la chambre pour chaque pays ; `soutienParlement`
   de départ : DEU 52,1 (328/630) ; ZAF 71,8 (287/400) ; FRA 36,6 (211/577 :
   EPR + Dem + HOR + DR) ; IND 54,0 (293/543) ; MAR 68,4 (270/395) ; tolérance 0,1.
3. **Outils** : 49.3 disponible seulement en FRA ; DNU seulement en ARG, refusé
   pour une loi fiscale ; aucun décret en DEU ; mesure provisoire BRA caduque
   après 4 mois si non votée ; ordonnance IND caduque 6 semaines (2 mois de jeu)
   après la reprise.
4. **Veto USA** (2/3 des présents) : Chambre avec 432 présents → annulé avec 288
   voix, pas avec 287 ; Sénat avec 100 présents → 67 voix.
5. **Dissolution FRA** : impossible moins de 12 mois après les élections qui ont
   suivi la précédente dissolution.
6. **Peine de mort** : « abolir » absente pour FRA, DEU, ZAF, ARG, MDG.
7. **Révision constitutionnelle USA** : impossible sans 2/3 des deux chambres.
8. **Budget (§5)** : variations comparées à `budgetReference`; loi fiscale entrant/sortant synchronise la référence; vote automatique sans capital à l'échéance et nouvelle tentative chaque mois bloqué. Vote avec positions +1 gouvernement/alliés, −1 opposition radicale, 0 autres. USA : pas plus de 2 mois consécutifs de shutdown; autres : 3; puis budget reconduit, statut normal et cause `parlement:budget_reconduit`. Shutdown USA : popularité −1 et croissance −0,2 par mois. Tester USA et FRA 24 mois sans clic, plus audit identique sans loi/action. Auditer les taux d'adoption par pays sur 200 tirages avec l'état réel.
9. **Vote** : 10 000 votes simulés d’une loi soutenue par le camp gouvernemental,
   avec état réel initialisé par `initialiserPartie` et le Parlement créé comme en jeu :
   DEU → adoptée dans 95 % à 100 % des cas ; FRA → 50 % à 85 % (gouvernement minoritaire).
10. **CHN, SAU** : toute loi passe ; `soutienParlement` inchangé.
11. **Causes** : somme des causes = variation du mois (±0,05), 15 pays × 120 mois,
    avec 3 lois votées par an au hasard.
12. **Sauvegarde** : sauver → recharger → mêmes sièges, lois, budgets de référence et vetos en attente ; migration v9→v10 conserve le budget enregistré et initialise tous les nouveaux champs. `VERSION_ETAT` reste 10.

## 12. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) sans loi = baseline ; (b) 3 lois populaires par an ;
  (c) FRA avec 49.3 répété ; (d) USA avec Chambre d'opposition après les midterms.
  Tableau dans le `JOURNAL.md`.
- `a_verifier.md` : JPN « autres 63 », BRA composition à jour, familles discutables.
- Captures 360×640 : hémicycle FRA ordonné par familles en colonnes, vote prévu, motion en attente après 49.3, shutdown USA.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
