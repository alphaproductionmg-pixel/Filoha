# Points à vérifier

Liste des informations réelles marquées `a_verifier` ou `estimation` : à faire vérifier par une
IA ayant accès à internet, avec ses sources. Protocole : `docs/feuille_de_route.md`, section 1.2.
Mise à jour : 2026-12-04 (étape 03C : corrections finales des 3 points).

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

## Écarts dette 2030 vs projections FMI (étape 03C, point 2)

Simuler 5 ans sans action avec les **VRAIS** soldes budgétaires et les **VRAIS** intérêts de
départ. Les écarts > 10 pts sont documentés ci-dessous : on ne touche à aucune donnée pour
les réduire — les projections FMI supposent souvent des réformes ou des déficits persistants
que le scénario « sans action » ne reproduce pas exactement.

- **EGY** : dette 2030 simulée **54,5 %** vs FMI 75,0 % (écart **20,5 pts**). Le FMI suppose
  des réformes budgétaires (excédents) qui réduiraient la dette ; la simulation « sans action »
  ne reproduce pas ces réformes, la dette reste plus basse.
- **USA** : dette 2030 simulée **124,3 %** vs FMI 140,7 % (écart **16,4 pts**). La simulation
  sans action voit la dette légèrement supérieure au FMI : le déficit budgétaire (−7,1 % PIB)
  est financé par emprunt dès le mois 1, mais la croissance nominale du PIB « grignote » le
  ratio ; les projections FMI supposent une accumulation plus rapide du déficit.
- **JPN** : dette 2030 simulée **203,5 %** vs FMI 190,1 % (écart **13,4 pts**). Sans action, la
  dette du Japon reste légèrement supérieure aux projections FMI : les intérêts et le déficit
  persistent, le FMI suppose une réduction plus rapide du ratio.
- **ARG** : dette 2030 simulée **44,5 %** vs FMI 56,7 % (écart **12,2 pts**). L'Argentine démarre
  avec un excédent budgétaire (+0,2 % PIB) et une forte inflation (25 %) : l'excédent réduit la
  dette et l'inflation fait croître le PIB nominal au dénominateur ; le FMI suppose une dette
  plus élevée.
- **CHN** : dette 2030 simulée **107,4 %** vs FMI 119,5 % (écart **12,1 pts**). Sans action, la
  Chine réduit légèrement son déficit (solde −7,9 % PIB) et la croissance nominale forte «
  grignote » le ratio ; les projections FMI supposent un déficit persistant.
- **MDG** : dette 2030 simulée **38,9 %** vs FMI 49,9 % (écart **11,0 pts**). Le trésor de départ
  (5 % PIB) et la croissance nominale réduisent le ratio ; le FMI suppose une accumulation de la
  dette plus forte.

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
