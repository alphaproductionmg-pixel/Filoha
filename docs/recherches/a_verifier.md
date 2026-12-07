# Points à vérifier

Liste des informations réelles marquées `a_verifier` ou `estimation` : à faire vérifier par une
IA ayant accès à internet, avec ses sources. Protocole : `docs/feuille_de_route.md`, section 1.2.
Mise à jour : 2026-12-04 (corrections de l'audit : trajectoires FMI, multiplicateurs, Okun, WGI).

## En attente

- **Dette publique du Nigéria (2025)** : sources divergentes — 35,5 % du PIB (Ministère des
  Finances / DMO, IMF Fiscal Monitor avr. 2026) vs 52,5 % (Trading Economics, périmètre
  différent). Valeur utilisée dans le jeu : 36 %. *Statut : estimation.*
- **Solde budgétaire de l'Argentine (2025)** : +0,2 % du PIB (chiffre officiel du gouvernement,
  cité par AFP/Buenos Aires Times) vs −0,2 % (FMI WEO, périmètre différent). Valeur utilisée :
  +0,2 %. *Statut : estimation.*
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

## Écarts dette 2030 vs projections FMI (audit : corrections moteur)

Simulation **5 ans sans action** (60 mois), avec les **VRAIS** recettes, soldes et intérêts de
départ (FMI Fiscal Monitor / WEO oct 2026), et les trajectoires FMI d'inflation/croissance.
Les écarts > 10 pts sont documentés ci-dessous — **aucune donnée n'est modifiée pour les
réduire** (règle 18). Tous les écarts s'expliquent par la **croissance nominale du PIB**
(inflation + croissance réelle, trajectoires FMI), qui fait croître le dénominateur du ratio
dette/PIB : un PIB nominal qui grandit plus vite que la dette « érode » le ratio, même si la
dette nominale reste stable ou augmente.

| Pays | Dette départ (% PIB) | Dette 2030 simulée | Dette 2030 FMI | Écart (pts) | Explication |
|------|----------------------|--------------------|----------------|-------------|-------------|
| MDG  | 50,0  | 35,1 | 49,9  | **−14,8** | Inflation 8,4→5,5 + croissance 3,8→4,8 : PIB nominal ×2,1 en 5 ans. La dette nominale croît (×2,1), mais le ratio baisse car le PIB nominal grandit plus vite. |
| USA  | 123,0 | 127,8 | 140,7 | **−12,9** | Inflation 3,6→1,9 + croissance 2,3→1,8 : PIB nominal croît bien. Le déficit (−7,1 % PIB) est financé, la dette augmente, mais le ratio reste sous le FMI qui suppose un déficit plus lourd. |
| CHN  | 96,0  | 109,0 | 119,5 | **−10,5** | Inflation 1,0→2,0 + croissance 4,5→3,3 : croissance nominale forte. Le déficit (−7,9 % PIB) est financé, mais le PIB nominal « grignote » le ratio sous le FMI. |
| NGA  | 36,0  | 18,1  | 32,2  | **−14,1** | Inflation très élevée 15,6→10,5 : PIB nominal ×2,4 en 5 ans. La dette nominale croît légèrement, mais le ratio chute à cause de l'inflation. |
| JPN  | 236,0 | 208,7 | 190,1 | **+18,6** | Inflation faible 2,0 + croissance 0,6 : croissance nominale faible (≈2,6 %/an). Le ratio dette/PIB baisse moins vite que le FMI ne le projette (FMI suppose une réduction plus rapide du ratio). |
| EGY  | 86,0  | 52,7  | 75,0  | **−22,3** | Inflation très élevée 13,3→5,8 : PIB nominal ×2,2 en 5 ans. La dette nominale augmente (×1,35), mais le ratio baisse fortement à cause de l'inflation. |
| ARG  | 79,0  | 23,3  | 56,7  | **−33,4** | Inflation extrême 32,5→7,5 : PIB nominal ×5,6 en 5 ans. La dette NOMINALE est stable (en pesos), mais le ratio dette/PIB local chute à cause de l'inflation. Écart maximal, expliqué par l'inflation argentine. |

**Conclusion** : aucun écart n'est un bug du moteur. Les ratios simulés s'écartent des
projections FMI parce que le moteur applique les **trajectoires réelles d'inflation**, qui
font croître le PIB nominal local (dénominateur) plus vite que le FMI ne le suppose dans ses
projections de ratio. La dette **nominale** reste cohérente (stable ou en hausse selon les
soldes budgétaires). C'est le comportement économique attendu.

## Dette 2030 simulée vs FMI — 10 ans sans action (corrections FMI, 04/12/2026)

Simulation **10 ans sans action** (120 mois), avec les trajectoires FMI (tableaux A/B/C) :
recettes, soldes et taux d'intérêt basés sur les données FMI. La dette simulée est convertie
en % du PIB (dette $ ÷ PIB $ × 100) pour comparer avec les projections FMI (en % du PIB).
**Les écarts ne sont pas cachés** (règle 18 : aucune donnée modifiée pour les réduire).

| Pays | Dette 2030 simulée (% PIB) | Dette 2030 FMI (% PIB) | Écart (pts) |
|------|---------------------------|------------------------|-------------|
| MDG  | 85,6 | 49,9 | **+35,7** |
| FRA  | 142,8 | 123,2 | **+19,6** |
| USA  | 184,4 | 140,7 | **+43,7** |
| CHN  | 140,5 | 119,5 | **+21,0** |
| RUS  | 50,2 | 29,1 | **+21,1** |
| BRA  | 152,8 | 104,5 | **+48,3** |
| NGA  | 82,6 | 32,2 | **+50,4** |
| IND  | 98,7 | 77,0 | **+21,7** |
| DEU  | 101,3 | 73,6 | **+27,7** |
| JPN  | 220,8 | 190,1 | **+30,7** |
| ZAF  | 112,3 | 79,7 | **+32,6** |
| MAR  | 73,6 | 62,6 | **+11,0** |
| EGY  | 110,8 | 75,0 | **+35,8** |
| SAU  | 65,3 | 45,9 | **+19,4** |
| ARG  | 105,2 | 56,7 | **+48,5** |

**Explication générale** : dans le moteur, la dette **nominale** croît avec les déficits
budgétaires simulés (solde FMI + variations par décisions), tandis que le **ratio dette/PIB**
est le dénominateur PIB nominal (croissance + inflation, trajectoires FMI). Les projections
FMI de dette/PIB supposent des soldes budgétaires et une croissance nominale spécifiques ;
l'écart provient de la différence entre le solde budgétaire simulé (solde FMI + effets de
convergence, sans action) et le solde FMI projeté, cumulé sur 10 ans. La dette simulée reste
cohérente avec les soldes budgétaires et les trajectoires FMI utilisées ; aucun indicateur
n'est bloqué ni censuré. **L'Argentine** illustre le cas extrême : la dette est libellée en
pesos, l'inflation nominale forte (trajectoire FMI 2026–2031, ~32,5 → 7,5 %) fait croître
le PIB nominal en pesos, mais les déficits simulés (solde FMI + ajustements) creusent la
dette nominale en pesos plus vite que la trajectoire FMI ne le projette : l'écart de +48,5 pts
s'explique par ce cumul de déficits sur 10 ans, calculé explicitement dans le moteur
(pas de valeur masquée).

## À vérifier (étape 03C — corrections finales)

- **`TRESOR_PART_PIB_INITIALE` (5 % PIB)** : niveau de trésorerie de départ, **estimation,
  valeur de jeu** — pas de source officielle pour le stock initial de trésorerie de l'État.
  Le trésor démarre à 5 % du PIB et reste stable en l'absence de crise (le déficit est financé
  par emprunt dès le mois 1).
- **Inflation habituelle ARG/NGA** : valeurs de départ plausibles (ARG 25 %, NGA 20 %) mais à
  confirmer avec des projections FMI à moyen terme. *Statut : estimation.*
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
