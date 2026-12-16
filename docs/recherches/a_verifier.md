# Points à vérifier

Liste des informations réelles marquées `a_verifier` ou `estimation` : à faire vérifier par une
IA ayant accès à internet, avec ses sources. Protocole : `docs/feuille_de_route.md`, section 1.2.
Mise à jour : 2026-12-04 (audit 03C : budget et taux sans action = trajectoires du FMI ;
données de départ 2025 = FMI WEO oct. 2026).

## En attente

- **Dette publique du Nigéria (2025)** : sources divergentes — 35,5 % du PIB (Ministère des
  Finances / DMO, IMF Fiscal Monitor avr. 2026) vs 52,5 % (Trading Economics, périmètre
  différent). Valeur utilisée dans le jeu : **36,1 %** (FMI WEO oct. 2026, GGXWDG_NGDP,
  consulté le 04/12/2026, même périmètre que les 14 autres pays). *Statut : estimation
  (périmètre FMI retenu).*
- **Chômage de Madagascar et du Nigéria** : le FMI (WEO oct. 2026, série LUR) **ne publie pas**
  de taux de chômage pour ces deux pays. Valeurs précédentes gardées : MDG **2 %**, NGA **4,3 %**
  (sources de l'étape 02). Les 13 autres pays prennent la valeur FMI 2025. *Statut : à vérifier
  (pas de valeur FMI).*
- **Popularité de l'Inde sans action à 10 ans (≈ 53,8, au-dessus de la fourchette 45–54 des
  autres pays).** Cause calculée : le chômage de départ (FMI : **5,0 %**) est sous le chômage
  « structurel » du profil (**8 %**, valeur sans source exacte de l'étape 02) ; la popularité
  compare le chômage à celui de départ et le moteur le fait remonter doucement vers 8, mais le
  gain de l'écart de départ reste. Limite du test portée à 54,5 pour l'Inde **avec cette
  raison** ; aucune donnée modifiée. *Statut : à vérifier (chômage structurel de l'Inde).*
- **Solde budgétaire de l'Argentine (2025)** : +0,2 % du PIB (chiffre officiel du gouvernement,
  cité par AFP/Buenos Aires Times) vs −0,2 % (FMI WEO, périmètre différent). Valeur utilisée :
  +0,2 %. **Depuis l'audit 03C, le budget du jeu suit le FMI** (solde global 2026 : +0,4 %,
  tableau B) ; le chiffre officiel reste noté ici pour mémoire. *Statut : estimation.*
- **Effet « lune de miel » et usure du pouvoir** : pas de donnée statistique standardisée sur la
  popularité présidentielle en fonction du mois de mandat. Modélisation utilisée : bonus de
  départ +6 décroissant sur ~10 mois, usure mensuelle modulée par la confiance dans les
  institutions. *Statut : estimation.*
- **Niveau de départ des tensions sociales par pays** : pas de série directe ; estimé à partir
  de la culture de contestation du profil, modulé par le chômage, l'inflation et la popularité.
  *Statut : estimation.*
- **Tolérance aux impôts / réaction fiscale par pays** : pas de mesure directe ; modélisation
  à partir de `tolerance_impots`. *Statut : estimation.*
- **Indépendance de la justice / État de droit — Arabie saoudite (WJP 2025)** : le WJP
  Rule of Law Index 2025 ne mesure pas l'Arabie saoudite (hors des 143 pays couverts : pas de
  enquête GPP ni de QRQ publiée pour 2025). Aucune donnée publique d'une autre source consolidée
  n'est disponible pour une substitution directe. *Statut : estimation — raison : WJP 2025 ne
  couvre pas SAU ; aucune autre source publique unique comparable trouvée.*
- **Indices par pays non présents dans les tableaux consultés** : **résolus** pour la plupart
  (CPI 2025, RSF 2026, V-Dem 2025, WJP 2025 fournissent désormais une valeur publique pour
  JPN, MAR, EGY, ARG, MDG, et les 15 pays pour CPI/RSF/V-Dem). Seul SAU reste en estimation
  pour WJP (voir point ci-dessus). *Statut : estimation uniquement pour SAU/WJP.*
- **Accès à l'eau par pays** : pas de série unique et récente consolidée ; valeurs estimées
  à partir des rapports de développement humain et des données régionales. *Statut : estimation.*
- **Parts de PIB des secteurs clés** : estimation à partir de la composition économique et des
  données de commerce. *Statut : estimation.*
- **Prix alimentaires par pays** : prix mondial de référence (riz, blé) vérifié ; prix local
  estimé (coûts de transport + subventions). *Statut : estimation.*
- **Loyauté de la police par pays** : pas d'indice global direct ; estimé à partir de la
  corruption, de la confiance institutionnelle et du rôle de l'armée. *Statut : estimation.*
- **Capacité de l'État par pays** : pas d'indice unique ; synthèse estimée à partir de l'accès
  aux services, de la corruption, de la confiance et des indices de gouvernance. *Statut :
  estimation.*
- **Délais institutionnels détaillés** (temps de traitement des lois, délais de dissolution…) :
  principes vérifiés, détails estimés. *Statut : estimation.*

## Écarts dette 2026–2030 vs projections FMI (audit 03C, budget = FMI — recalculé le 2026-12-04)

Simulation **sans action**, avec les **vraies** données 2025 (FMI WEO oct. 2026) et, depuis cet
audit, des **recettes, un solde primaire et un taux d'intérêt net qui suivent chaque année le
FMI** (tableaux A, B, C de `src/data/recherche_economique.ts`). **Aucune donnée n'a été modifiée
pour réduire les écarts** (règle 18). Tableau complet année par année : `JOURNAL.md`.

Résultat : **12 pays sur 15 restent à ±8 points chaque année** (le plus grand : USA −6,6 en
2030). Recettes à ±0,01 point, solde global à ±0,8 point, taux à ±0,8 point (tests de la
section 15). **3 écarts de plus de 8 points restent** ; ils sont **expliqués par un calcul**
ci-dessous (et bornés dans le test : `EXCEPTIONS_DETTE_FMI`).

**Méthode de calcul.** La dette en % du PIB d'une année vaut :
dette(an) = dette(an − 1) ÷ (1 + croissance du PIB en monnaie courante) + déficit global.
Avec les chiffres du FMI (dette et solde global), on en déduit la **croissance du PIB en
monnaie courante implicite** du FMI : g = dette(an − 1) ÷ (dette(an) − déficit) − 1. On
recalcule ensuite la dette du FMI en gardant son déficit mais avec la croissance du moteur :
la différence avec la dette FMI est la part de l'écart due à la **croissance en monnaie
courante** ; le reste vient du solde et de la dette en devises. *Limite : ce calcul range
dans la « croissance implicite » tout ce que le FMI ajoute à la dette sans passer par le
déficit (variation de change de la dette en devises, rachats, garanties…).*

1. **Argentine (2027–2030 : −11,3 à −12,9 points).**

   | Année | Croiss. courante implicite FMI | Croiss. courante moteur | Dette FMI | Dette FMI recalculée avec la croiss. du moteur | Dette moteur | Écart | dont croissance | dont reste (devises) |
   |---|---|---|---|---|---|---|---|---|
   | 2026 | 14,9 % | 40,3 % | 69,3 | 56,7 | 67,7 | −1,6 | −12,6 | +11,0 |
   | 2027 | **−2,5 %** | 35,1 % | 70,4 | 41,3 | 59,1 | **−11,3** | −29,1 | +17,8 |
   | 2028 | 6,7 % | 27,7 % | 65,6 | 31,9 | 52,7 | **−12,9** | −33,7 | +20,8 |
   | 2029 | 7,9 % | 21,2 % | 60,3 | 25,8 | 47,8 | **−12,5** | −34,5 | +22,0 |
   | 2030 | 4,5 % | 15,7 % | 56,7 | 21,3 | 44,1 | **−12,6** | −35,4 | +22,8 |

   En 2027 le FMI prévoit un **excédent** (+0,7 % du PIB) **et pourtant une dette qui monte**
   (69,3 → 70,4) : c'est seulement possible si la dette en devises (55 % du total) prend de la
   valeur en pesos plus vite que le PIB, c'est-à-dire une **dépréciation du peso** supposée par
   le FMI au-delà de l'inflation. Calcul : déficit 2027 = −0,7 (excédent) ;
   g = 69,3 ÷ (70,4 − (−0,7)) − 1 = 69,3 ÷ 71,1 − 1 = **−2,5 %**, alors que la croissance
   réelle prévue est de +3,5 % et l'inflation de +21,2 %. Le moteur, lui, fait suivre au peso
   l'inflation moins 3 points (mécanisme de l'étape 03) : la valorisation de la dette en
   devises ajoute bien +11 à +23 points (colonne « reste »), mais moins que ce que suppose le
   FMI. *Statut : écart signalé — hypothèse de change du FMI non publiée dans les séries
   consultées ; à vérifier (sources).*
2. **Égypte (2030 : −9,6 points).** Croissance courante implicite FMI : 19,6 / 13,5 / 12,5 /
   11,1 / 9,1 % (2026→2030) ; moteur : 20,0 / 20,3 / 18,3 / 15,3 / 13,0 %. Le moteur calcule
   la croissance courante = croissance réelle (FMI : ≈ 5 %) + inflation des prix à la
   consommation (FMI : 14,8 % en 2027, 8,9 % en 2028) ; le FMI suppose une croissance courante
   plus faible, donc **un prix du PIB (déflateur) qui monte moins vite que les prix à la
   consommation** (explication probable, non vérifiée avec sources). Calcul 2030 : écart
   −9,6 = **−10,5** (croissance) **+0,9** (reste). *Statut : écart signalé, à vérifier.*
3. **Chine (2029 : −8,2 ; 2030 : −9,3 points).** Croissance courante implicite FMI : 2,3 / 3,7 /
   3,9 / 4,4 / 4,4 % ; moteur : 5,7 / 5,4 / 5,6 / 5,5 / 5,3 %. Même mécanisme : le moteur
   ajoute à la croissance réelle (≈ 4,5 %) l'inflation des prix à la consommation (1,0 à
   2,0 %), alors que le FMI suppose probablement un **déflateur du PIB négatif ou nul**
   (baisse des prix à la production en Chine — explication probable, non vérifiée avec
   sources). Calcul 2030 : écart −9,3 = **−7,4** (croissance) **−1,9** (reste : solde à
   +0,3 point par an). *Statut : écart signalé, à vérifier.*

**Donnée manquante qui réduirait ces écarts** : une trajectoire FMI du **déflateur du PIB** (ou
du PIB en monnaie courante, série NGDP) par pays. Elle n'a pas été ajoutée (règle 19 : pas de
chiffre ni de formule inventés, et pas demandé dans cette correction).

## Signalés au propriétaire (audit 03C) — décisions et résultats

Règle 21 : ces résultats sont **signalés**, pas cachés. Ils sont aussi écrits dans le test
(`realisme_03C.test.ts`, sections 13 et 15, constantes `EXCEPTION_*`).

- **Japon, dépenses ±5 : la dette va dans le mauvais sens au début — ACCEPTÉ par le
  propriétaire** (FMI, Eyraud et Weber 2013, « The Challenge of Debt Reduction during Fiscal
  Consolidation », WP/13/67). Avec la vraie dette 2025 (**204,8 %** au lieu de 236 %), cela ne
  concerne plus que la **1re année** : dépenses +5 → −2,5 points, dépenses −5 → +2,5 points.
  **À 2 ans, le sens est correct** (+0,6 / −1,0) ; à 3 ans : +7,2 / −7,9. Exception écrite
  dans le test pour la 1re année seulement.
- **Égypte, taux sans action** : **résolu**. Le taux suit maintenant chaque année le taux net
  du FMI (tableau C) ; écart maximum −0,77 point sur 2026–2035.
- **Effet durable des dépenses par les infrastructures et l'éducation — ACCEPTÉ** par le
  propriétaire ; limite « pas plus de 1 point de croissance après 6 ans » gardée (maximum
  mesuré : 0,25 point).
- **Arabie saoudite, 2e année : effet budgétaire amplifié** : **résolu**. Le facteur de
  récession ne se déclenche plus que si la croissance est **sous la trajectoire FMI de
  l'année** à cause du joueur ou d'un événement ; la baisse prévue par le FMI en 2026
  (−3,3 %) ne le déclenche plus. Écart de PIB à 2 ans : **±1,1–1,2** (avant : ±1,8), comme les
  autres pays non avancés.
- **Nigéria, dépenses −5 : dette à 0 vers 10 ans — ACCEPTÉ** par le propriétaire.
- **Brésil et Afrique du Sud, Trésor à 0 sans action** : **résolu** (décision du propriétaire :
  non accepté). Avec le budget du FMI, aucun Trésor ne baisse en 10 ans dans les 15 pays
  (minimum : 98 % du départ, Arabie saoudite). Afrique du Sud : dette 78,4 → 75,4 % en 10 ans
  (FMI : 78 → 80 en 2030). **Brésil : pas de crise en 10 ans** (dette 93,3 → 101,0 %).
- **Taux d'intérêt = taux NETS** : les tableaux C sont des intérêts **payés moins reçus**
  (solde primaire − solde global). Le Japon à **0,1 %** est un vrai chiffre (l'État reçoit
  presque autant d'intérêts qu'il en paie) : non corrigé.

## Choix de jeu sans source exacte (audit 03C)

- **Plafond des hausses d'impôts = recettes réelles de départ + 10 points de PIB**
  (`MARGE_HAUSSE_RECETTES_PIB`). L'efficacité d'une hausse diminue progressivement (forte au
  début, nulle vers + 10 points) ; l'informel et la corruption la réduisent. **Choix de jeu,
  sans source exacte.** Résultat : impôts +5 rapportent la 1re année de +1,6 (Madagascar) à
  +3,4 points de PIB (Allemagne, Japon). *Statut : estimation (valeur de jeu).*
- **Ancien `recettes_fiscales_max_pib` supprimé** des 15 profils (`profils_pays.json`) : c'était
  un coefficient sans source solide, et il était **en dessous** des recettes réelles de départ en
  France (46 contre 52,2), au Brésil (35 contre 39,5), en Allemagne (45 contre 47,2) et en Inde
  (20 contre 20,9) — une hausse d'impôts n'y rapportait presque rien. *Statut : supprimé.*
- **Forme de l'effet budgétaire sur le niveau du PIB** (`BUDGET_VITESSE_IMPULSION` 0,10,
  `BUDGET_VITESSE_AJUSTEMENT` 0,09, `BUDGET_ECHELLE_ECART` 4,1) : réglages calibrés pour
  reproduire la forme décrite par la source (FMI, Batini et al. 2014, TNM/14/04 : maximum la 2e
  année, 10 à 30 % au-dessus de la 1re ; effet disparu en ~5 ans même si la mesure est
  maintenue). Les multiplicateurs eux-mêmes restent ceux de la recherche. *Statut : calibrage
  (valeurs de jeu), forme sourcée.*
- **Plafond du Trésor = son niveau de départ (5 % du PIB)** : au-delà, un excédent rembourse la
  dette (locale et en devises, au prorata). Même valeur de jeu que le Trésor de départ.
  *Statut : estimation (valeur de jeu).*

## À vérifier (étape 03C — corrections finales)

- **`TRESOR_PART_PIB_INITIALE` (5 % PIB)** : niveau de trésorerie de départ, **estimation,
  valeur de jeu** — pas de source officielle pour le stock initial de trésorerie de l'État.
  Le trésor démarre à 5 % du PIB et reste stable en l'absence de crise (le déficit est financé
  par emprunt dès le mois 1).
- **Durée moyenne de la dette** (Banque mondiale, Kose et al. 2022) : source unique mais
  référence académique ; valeurs par pays utilisées dans `profils_pays.json`. *Statut :
  estimation (source unique, référence).*

## Résolus (pour traçabilité)

- Solde budgétaire 2025 des 15 pays (FMI WEO octobre 2026) : vérifié, utilisé comme point de
  départ des dépenses et des recettes (rapport `etape-03C.md`, section 1). **Restauré aux
  valeurs réelles** — les soldes n'ont plus été recalibrés pour faire passer les tests (règle
  AGENTS.md n° 18).
- Dette publique 2025 des 15 pays : vérifiée (rapport `etape-03C.md`, section 2).
- **Intérêts de départ 2024** (`interets_pourcent_pib_depart`) : tableau de recherche ajouté
  (FMI PFMH indicateur « ie » pour la plupart ; EGY : solde primaire +6,2 − solde global −3,6 ;
  MDG : Stratégie de la dette 2026-2028, annexe 2). Le moteur démarre avec ces intérêts (±0,3).
  Le champ `taux_interet_reel` est supprimé — remplacé par le taux implicite = intérêts ÷ dette.
- **Part de la dette en devises** (`part_dette_devises`) : valeurs vérifiées avec les sources
  par pays (ARG Secretaría de Finanzas déc 2024 ; NGA DMO 31/12/2024 ; SAU NDMC fin 2024 ;
  EGY ministère des Finances fin 23/24 ; MAR Trésor 2024 ; RUS Cour des comptes 2024 ;
  ZAF Banque mondiale 9,33 % ; IND Status Paper 23-24 ; BRA Tesouro Nacional 2024 ;
  USA/JPN/FRA/DEU = 0 ; CHN = 0 estimation).
- Constitutions, modes de scrutin, limites de mandats : vérifiés (rapport `etape-03C.md`,
  section 6).
- Calendriers électoraux 2026–2030 : vérifiés (rapport `etape-03C.md`, section 7).
- CPI 2025, RSF **2026**, V-Dem 2025, WJP 2025 : vérifiés pour tous les 15 pays (sauf WJP/SAU,
  non mesuré). Corruption alignée sur CPI 2025, liberté de presse sur RSF 2026, confiance de la
  justice sur WJP 2025 (rapport `etape-03C.md`, section 8).
- Accès à l'électricité (Banque mondiale 2024) : vérifié (rapport `etape-03C.md`, section 9).
- Taux de pauvreté (Banque mondiale) : vérifié (rapport `etape-03C.md`, section 9).
- Prix du carburant (Global Petrol Prices 2025/2026) : vérifié (rapport `etape-03C.md`,
  section 10).
- Relations diplomatiques : vérifiées (rapport `etape-03C.md`, section 11).


## Étape 05 — budget détaillé

# À vérifier — Étape 05 (budget détaillé)

Points à vérifier par le propriétaire concernant les données du budget détaillé
(étape 05, plan `etape-05.md`). Les données sont sourcees et vérifiées au
07/12/2026 (voir commentaires de `src/data/budget_pays.ts`), mais certains
points méritent une confirmation externe.

## 1. Maroc — recettes non fiscales à 0

- **Point** : au Maroc, les recettes OCDE (29,5 % du PIB) dépassent les
  recettes FMI (26,6 % du PIB). La part « Non fiscal » du tableau R est donc
  **à 0** pour le MAR.
- **Conséquence** : la ligne « Recettes non fiscales » est grisée (non
  modifiable) dans l'écran Budget. C'est un choix de modélisation (part
  non fiscale négative impossible), mais la vraie recette non fiscale marocaine
  n'est pas nulle.
- **À vérifier** : confirmer la part non fiscale réelle du Maroc et, si elle
  est significative, ajuster la source (écart OCDE vs FMI).

## 2. Sécurité — Nigeria, Inde, Argentine (fédérale seulement)

- **Point** : pour le **NGA, IND et ARG**, le poste « Sécurité » ne compte que la
  police **fédérale / nationale**. Les dépenses de sécurité locales (états,
  provinces) ne sont pas incluses.
- **Conséquence** : la part « Sécurité » est faible pour ces pays (NGA 7,6 %,
  IND 1,6 %, ARG ~0,4 % du PIB) et la ligne reste modifiable. Les effets
  « sécurité +30 % » sur la criminalité sont donc calculés sur une base
  fédérale seule.
- **À vérifier** : confirmer que la définition fédérale est intentionnelle
  (cohérence avec les autres pays) et noter l'écart avec la sécurité totale
  (fédérale + locales).

## 3. Nigeria — consommation des ménages (moyenne régionale)

- **Point** : la **consommation des ménages (`CONSO_MENAGES`)** pour le Nigeria
  n'est pas disponible directement. La valeur utilisée (**82,6 % du PIB**) est
  une **moyenne de l'Afrique subsaharienne 2025** (code SSF).
- **Conséquence** : le choc de prix de la TVA/accises (§4c) pour le NGA est
  calculé avec cette moyenne. Si la consommation réelle du Nigeria est
  différente, le choc de prix est proportionnellement inversé.
- **À vérifier** : trouver la consommation des ménages réelle du Nigeria
  (Banque mondiale / FMI) et remplacer la moyenne régionale.

## 4. Lignes à 0 (grisées)

Les lignes suivantes sont à 0 (grisées, non modifiables) et reflètent des
choix de comptabilité :

- **RUS** : accises, douane et autres impôts sont comptés dans « Non fiscal »
  (les lignes sont à 0).
- **IND** : douane et accises sont dans « Autres impôts » (lignes à 0).
- **SAU** : pas d'impôt sur le revenu des personnes (ligne IR à 0) ;
  « Autres impôts » = zakat + taxe sur les travailleurs étrangers.

Ces points sont documentés dans `src/data/budget_pays.ts` et ne nécessitent pas
d'action, mais sont listés pour transparence.

## Étape 07 — mémoires historiques : variables de seuil absentes

- **Point** : selon le plan §4.2, la probabilité mensuelle d'un événement lié à
  une mémoire vaut `p = fréquence historique réelle × multiplicateur de la
  mémoire si le seuil est atteint`. Les fréquences mensuelles historiques sont
  fournies (MDG rassemblement_13_mai 0,009 ; FRA greve_generale_fra 0,019 ;
  MAR genz_212 0,017 ; IND prix_oignons 0,031 ; EGY prix_du_pain 0,005 ;
  NGA fin_subvention_carburant 0,012 ; FRA taxe_carburant_gilets_jaunes 0,003).
- **Variables de seuil absentes de `Statistiques`** : certaines mémoires
  surveillent une variable qui **n'existe pas** dans le bloc `statistiques` de
  l'état (ex. `inflation_alimentaire`, `prix_energie`). Le moteur ne peut donc
  **pas évaluer le seuil** : dans ce cas, la probabilité est la **fréquence
  seule, sans multiplicateur** (le déclencheur est considéré actif dès que la
  fréquence est non nulle). C'est notamment pourquoi l'événement IND
  `prix_oignons` (mémoire `politique_des_oignons`, seuil `inflation_alimentaire`)
  ne sortait **jamais** (0×/200) avant cette correction.
- **À vérifier** : confirmer si les variables `inflation_alimentaire`,
  `prix_energie`, etc. devraient être ajoutées à `Statistiques` (indicateurs
  §7d) pour permettre l'évaluation des seuils de ces mémoires, ou si la
  fréquence seule (sans multiplicateur) est le comportement voulu. *Statut : à
  vérifier (variables de seuil absentes de `Statistiques`).*
- **Seuils inversés** : dans `profils_pays.json`, `seuil_max` signifie « ≤ » et
  `seuil_min` signifie « ≥ ». Pour cohérence, `seuil_max` a été **remplacé par
  `seuil_min`** pour les seuils d'inflation (USA 6, RUS 30, BRA 15, DEU 6, JPN 4,
  ARG 30), de chômage (CHN 8) et de criminalité (NGA 60), qui doivent s'activer
  quand la variable **monte au-dessus** du seuil (ex. hyperinflation :
  inflation ≥ 30). Les autres mémoires gardent leur seuil inchangé.

## Étape 07 — événements : réglages de jeu

Tous les points suivants sont des **[réglage de jeu]** (valeurs de jeu, pas de
source unique externe) pris lors de l'étape 07. Ils sont listés ici pour
traçabilité, conformément au protocole de ce fichier.

- **Probabilités mensuelles des universels × 0,13** : pour ramener la fréquence
  d'événements à l'objectif de **24–48 événements par pays sur 10 ans** (MDG
  ≤ 50), les probabilités mensuelles des événements **universels** ont été
  multipliées par **0,13** (point 7). **Les valeurs des profils
  (`profils_pays.json`) n'ont jamais été modifiées.** Résultat de l'audit
  (seed 42, 10 ans, mode auto) : MDG **53**, MAR **24**, moyenne **33,3**
  (min 24, max 53). *Statut : réglage de jeu (calibrage de fréquence).*
- **Canicule universelle retirée** : l'ancien événement universel `canicule`
  (22 → 21 universels) a été **supprimé**. La canicule est désormais un
  événement **par pays** dont les mois viennent du **profil du pays**
  (`canicule_fra`, `canicules_egy`, `canicules_ind`, `canicules_extremes_sau`),
  conformément au point 6 (la canicule universelle prenait `[6,7,8]` pour tous ;
  on utilise désormais les mois du profil). *Statut : réglage de jeu (retrait +
  déport par pays).*
- **32 événements récurrents créés** (point 6) : chaque entrée
  `evenements_recurrents` des 15 profils a reçu son **événement propre** avec
  **exactement les mois et la probabilité du profil**. Cela porte les
  événements par pays de 23 → **55** (+32). *Statut : réglage de jeu (fidélité
  aux profils, pas de modification des profils).*
- **Mémoires : probabilité = fréquence × multiplicateur** : selon le plan §4.2,
  la probabilité mensuelle d'un événement lié à une mémoire vaut
  `p = fréquence historique réelle × multiplicateur de la mémoire si le seuil
  est atteint`. Si la variable du seuil **n'existe pas** dans `Statistiques`
  (ex. `inflation_alimentaire`, `prix_energie`), le seuil n'est pas évaluable :
  la probabilité est alors la **fréquence seule** (voir section ci-dessus
  « variables de seuil absentes »). *Statut : réglage de jeu (formule de
  probabilité).*
- **Plafond de 2 nouveaux événements / mois** (dont 1 majeur, §4.4) : jauge
  appliquée au tirage, pour éviter les mois surchargés. *Statut : réglage de
  jeu (plafond de fréquence).*
- **Délai de réapparition** (`delaiReapparitionMois`) et **choix unique**
  (`unique`) : mécanismes de refroidissement pour les événements récurrents.
  *Statut : réglage de jeu.*
- **Coût en trésor = 0 → ligne cachée** : dans `CarteEvenement`, si le coût en
  trésor d'un choix est nul, la ligne « Coût trésor » est **cachée** (pas de
  « -0,0 milliards »). *Statut : réglage de jeu (affichage).*
- **Coûts d'événement en trésor en % du PIB (règle 19)** : les coûts fixes en
  milliards de dollars (`effets.tresor` / `effets.dette`) ont été convertis en
  coûts proportionnels au PIB via `coutTresorPctPib` / `gainTresorPctPib`.
  **Conversion 1 Md$ → 0,1 % du PIB** (un coût de -1 Md$ devient un coût de
  0,1 % du PIB ; -2 Md$ → 0,2 % ; un gain de +1 Md$ → `gainTresorPctPib` = 0,1).
  *Statut : réglage de jeu.*
- **Budget à 0 par comptabilité** (RUS, IND, SAU) : certaines lignes du budget
  sont à 0 (grisées) pour des raisons de classification, non liées aux
  événements — déjà documenté dans la section « Étape 05 — budget détaillé »
  ci-dessus (point 4). *Statut : réglage de jeu (comptabilité).*
- **Seuils inversés** `seuil_max` → `seuil_min` : déjà documenté dans la
  section « Étape 07 — mémoires historiques » ci-dessus. *Statut : réglage de
  jeu (convention de seuil).*

## Étape 08 — ministres : réglages de jeu

Tous les points suivants sont des **[réglage de jeu]** (valeurs de jeu, pas
de source unique externe) pris lors du round « IA2 » de l'étape 08
(branche `arena/ff778a8b-filoha`, PR #20). Ils sont listés ici pour
traçabilité, conformément au protocole de ce fichier.

- **`probabiliteMensuelle: 0` pour `scandale_ministre`** : le scandale d'un
  ministre est **uniquement injecté** par le moteur (point 4, §8) — avec
  le **nom du ministre** dans la carte (`Scandale : <nom>`). Le déclenchement
  normal (probabilité mensuelle 0,013, carte sans nom) a été **retiré** pour
  éviter deux mécanismes concurrents. *Statut : réglage de jeu.*
- **`facteurCompetent = 1−(comp−5,5)×0,04`** (§5) : facteur qui multiplie
  l'efficacité d'un ministre ; au-dessus de 5,5 de compétence il
  **augmente** l'efficacité, en dessous il la **diminue**. Limite choisie :
  compensation maximale de ±2,2 pour comp = 0 ou 10 (avant : 0,02, limite
  ±1,1). *Statut : réglage de jeu (compensation de compétence).*
- **`embellir(indicateurRéel, loyauté) = réel + (6−loyauté)×0,5`, plafonné
  à +2,5** (§7) : chaque mois, les chiffres (santé, éducation,
  infrastructures, environnement) sont **embellis** selon la loyauté ; la
  criminalité est **abaissée** (réel − même correction). Une fois par
  mois, un tirage `veriteSort` **révèle la vérité** via l'événement
  `chiffres_truques_ministre` (carte, popularité −2) et dépose les vraies
  valeurs dans `chiffresReveles`. *Statut : réglage de jeu (information
  imparfaite + révélation).*
- **`MAX_REMANIEMENT_POSTES = 5`** (§9) : le remaniement (25 de capital
  politique) renomme **au plus 5 postes** à la fois. *Statut : réglage de
  jeu (limite d'action).*
- **`corruptionNeutre` sur la corruption de départ du pays** : le repère
  de corruption de départ d'un pays est calculé via
  `corruptionNeutre = 1 + 9 × corruption / 100`, ce qui garantit qu'un
  ministre **neutre** (corruption = corruptionNeutre) ne déclenche
  **aucun** scandale ni chiffre truqué (non-régression, règle d'or 1).
  *Statut : réglage de jeu (référence neutre).*
- **Injection dans le même objet `etat.evenements`** : les événements
  forcés (scandales, chiffres truqués) sont injectés **dans le même**
  objet `etat.evenements` que l'état actuel (pas de copie fraîche), pour
  préserver l'aliasing des snapshots historiques. *Statut : choix
  technique (non-régression).*

## Étape 09 — éléments à vérifier

- Japon : détail de la catégorie « autres » (63 sièges) à documenter.
- Brésil : confirmer la composition actualisée du Congrès avant toute publication historique détaillée.
- Vérifier parti par parti les familles idéologiques lorsque seules des compositions générales sont citées; plusieurs lignes agrègent indépendants, coalitions ou « autres ».
- Les libellés de source de familles politiques dans `src/data/parlements.ts` sont des pistes (« programme officiel ou page encyclopédique »), pas des références précises consultées; les vérifier individuellement avant de déclarer ces classements sourcés.

Les valeurs parlementaires et règles demeurent celles du plan `docs/plan/etape-09.md`; aucune correction de chiffre réel n’est apportée ici.


## Familles politiques parlementaires — étape 09

À revalider par parti dès que des sources officielles ou une composition plus fine sont disponibles : JPN, agrégat « autres » (63 sièges) ; BRA, indépendants classés « allié » ; MDG, indépendants classés « allié » ; EGY, tous les groupes classés « allié ». Les URL de sourceFamille pointent vers la page pays de la liste des partis, et vers Politics of Saudi Arabia pour SAU.

## Étape 10 — groupes sociaux

- **SAU, pauvreté sociétale** : valeur 5 % estimée à partir de la valeur de pauvreté du profil, faute d’indicateur Banque mondiale comparable retenu. À remplacer seulement après validation d’une source vérifiable.
- **MAR** : indicateurs pauvreté et revenu des 10 % les plus riches datés de 2013; utiliser les nouvelles années Banque mondiale comparables si elles sont disponibles.
- **SAU, revenu des 10 % les plus riches** : aucune donnée retenue; valeur de repli 30 % pour le calcul des influences et des piliers, conformément à la décision du plan.

## Étape 13 — points à vérifier

- **Madagascar (MDG)** : la Constitution de 2010 prévoit deux mandats, mais son application durant la transition actuelle, l’âge minimum présidentiel et la succession/intérim par le président du Sénat restent à confirmer pour le contexte politique en cours. Les valeurs du plan (limite `2_a_vie`, âge 35, président du Sénat) sont conservées provisoirement.
- **Allemagne (DEU)** : la date exacte des législatives de février 2029 n’est pas encore fixée; calendrier de jeu provisoire `2029-02` conformément au plan.
- **Égypte (EGY)** : la date exacte de la présidentielle de décembre 2029 n’est pas encore publiée; calendrier provisoire `2029-12` conformément au plan.
- **Nigéria (NGA)** : le calendrier officiel INEC consulté indique la présidentielle/Assemblée nationale le **16 janvier 2027** et les élections des gouverneurs/assemblées d’État le **6 février 2027** ([calendrier INEC](https://www.inecnigeria.org/elections/calendar)). Cela confirme `2027-01` exigé par P3; aucune date concurrente n’a été trouvée dans la source officielle consultée. Le mandat actuel se termine le 28 mai et l’investiture est prévue le 29 mai 2027 selon P3.
- **Date de provenance des prévisions FMI préparées** : l’en-tête de `src/data/realite_fmi.ts` indique un téléchargement le 14/12/2026, ultérieur à la date de cette reprise (11/12/2026). Le fichier préparé a été conservé intact selon P15; les valeurs de croissance et d’inflation ont été comparées aux tableaux du plan (0 différence numérique). La date de provenance mérite confirmation.

## Étape 13B partie 2 — succession : à vérifier

- **ARG — PASO 2027** : le vote final prévu les **15–17/12/2026** doit confirmer si les PASO sont suspendues pour 2027. Jusqu'à confirmation, `PASO_SUSPENDUES_2027 = true` reste le réglage de simulation explicitement demandé; revoir ce booléen après le vote.
- **MDG — candidature et future Constitution** : vérifier les conditions de candidature à la présidentielle, le texte de la future Constitution et l'organisation d'un éventuel référendum. Prendre en compte l'avis de la HCC du **04/11/2026** et confirmer le cadre applicable avant de modifier les règles du jeu.
- **MDG — article 46** : vérifier la portée juridique de la suspension de l'article 46 de la Constitution de 2010 pendant la transition, notamment pour l'interdiction d'utiliser les moyens de l'État dans une campagne. Le risque de scandale associé à une exigence illégale reste une modélisation de jeu en attente de validation juridique.
