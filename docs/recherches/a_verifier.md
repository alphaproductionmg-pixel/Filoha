# Points à vérifier

Liste des informations réelles marquées `a_verifier` ou `estimation` : à faire vérifier par une
IA ayant accès à internet, avec ses sources. Protocole : `docs/feuille_de_route.md`, section 1.2.
Mise à jour : 2026-12-04 (audit 03C : 5 défauts du moteur corrigés).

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

## Écarts dette 2030 vs projections FMI (audit 03C, 5 défauts — recalculé le 2026-12-04)

Simulation **5 ans sans action** (60 mois), avec les **vrais** recettes, soldes et intérêts de
départ (FMI Fiscal Monitor / WEO oct. 2026) et les trajectoires FMI d'inflation et de
croissance. **Aucune donnée n'a été modifiée pour réduire les écarts** (règle 18).

**Correction d'une explication fausse.** La version précédente de ce tableau expliquait les
grands écarts (ARG −33, EGY −22, NGA −14, MDG −15) par la « croissance nominale du PIB ».
**C'était faux** : la vraie cause était un **bug** — la dette en devises grandissait avec la
dépréciation, mais **n'était plus ajoutée à la dette totale** (la ligne « dette = dette locale +
dette en devises » avait disparu). Exemple Argentine : en 1 an, la dette en devises passait de
278 à 372, mais la dette totale restait à 506. Bug corrigé (audit défaut 2) ; les écarts de ces
pays ont fortement diminué (ARG −33,4 → −13,2 ; EGY −22,3 → −14,8 ; NGA −14,1 → −7,8 ;
MDG −14,8 → −8,4).

| Pays | Dette départ | 2030 simulée | 2030 FMI | Écart (pts) |
|------|------|------|------|------|
| MDG | 50,0 | 41,5 | 49,9 | −8,4 |
| FRA | 113,0 | 121,8 | 123,2 | −1,4 |
| USA | 123,0 | 128,5 | 140,7 | **−12,2** |
| CHN | 96,0 | 108,7 | 119,5 | **−10,8** |
| RUS | 23,0 | 36,1 | 29,1 | +7,0 |
| BRA | 91,0 | 101,9 | 104,5 | −2,6 |
| NGA | 36,0 | 24,4 | 32,2 | −7,8 |
| IND | 81,0 | 73,2 | 77,0 | −3,8 |
| DEU | 64,0 | 67,0 | 73,6 | −6,6 |
| JPN | 236,0 | 208,6 | 190,1 | **+18,5** |
| ZAF | 76,0 | 85,3 | 79,7 | +5,6 |
| MAR | 67,0 | 65,4 | 62,6 | +2,8 |
| EGY | 86,0 | 60,2 | 75,0 | **−14,8** |
| SAU | 30,0 | 52,2 | 45,9 | +6,3 |
| ARG | 79,0 | 43,5 | 56,7 | **−13,2** |

**Écarts de plus de 10 points qui restent.** La cause côté moteur est certaine (hypothèse
simplificatrice du moteur) ; la partie « ce que suppose le FMI » est une **explication
probable, non vérifiée avec sources** (pas d'accès internet pendant cette correction) :

- **USA (−12,2) et CHN (−10,8)** : le moteur garde le **solde budgétaire de départ constant en %
  du PIB** (hors intérêts) ; le FMI projette probablement des déficits qui **se creusent**
  (vieillissement, santé et retraites aux USA ; administrations locales en Chine). Ces hausses
  de dépenses ne sont pas dans le moteur « sans action ». *Statut : à vérifier (sources).*
- **JPN (+18,5)** : le moteur fait baisser le ratio de 236 à 209 grâce à la croissance nominale
  (≈2,6 %/an) et au faible coût de la dette (taux effectif 0,64 %, constant). Le FMI projette
  une baisse **plus rapide** (190), probablement grâce à une hausse progressive des recettes
  (retour de l'inflation) et à une hausse des taux qui n'apparaît qu'au refinancement — non
  modélisées ici. *Statut : à vérifier (sources).*
- **EGY (−14,8)** : le moteur refinance la dette au **taux implicite de départ** (intérêts 2024
  ÷ dette 2024 = 11,4 %) ; en réalité les **nouvelles émissions** égyptiennes se font
  probablement à des taux de marché bien plus élevés (à vérifier avec sources), ce que le FMI
  intègre.
  La dette simulée baisse donc trop vite. **Donnée manquante** : taux de marché actuel des
  nouvelles émissions par pays (non recherché — règle 19 : aucun chiffre inventé). *Statut :
  manquant.*
- **ARG (−13,2)** : même cause probable que l'Égypte (coût des nouvelles émissions), plus le fait
  que le moteur garde l'excédent budgétaire constant alors que le FMI suppose des besoins de
  financement plus élevés. *Statut : hypothèse du moteur + donnée manquante (taux de marché).*

## Signalés au propriétaire (audit 03C, 5 défauts) — résultats non résolus

Règle 21 : ces résultats sont **signalés**, pas cachés. Ils sont aussi écrits dans le test
(`realisme_03C.test.ts`, section 13, constantes `EXCEPTION_*`).

- **Japon, dépenses ±5, à 2 ans : la dette va (très légèrement) dans le mauvais sens.**
  Dépenses +5 → dette −0,6 point par rapport à « sans action » ; dépenses −5 → +0,3 point. Dès
  la 3e année, le sens est correct (+6,1 / −7,4). Cause : avec 236 % de dette, la hausse du PIB
  (multiplicateur des pays avancés 0,75) fait baisser le ratio presque autant que le déficit le
  fait monter. Ce phénomène est décrit par le FMI (Eyraud et Weber 2013, « The Challenge of Debt Reduction during Fiscal Consolidation », FMI WP/13/67 : une
  consolidation peut faire **monter** le ratio de dette à court terme si la dette et le
  multiplicateur sont élevés), mais **il contredit le contrôle de logique demandé** : décision
  du propriétaire nécessaire.
- **Égypte, sans action : le taux effectif baisse de 1,7 point en 10 ans (11,40 → 9,72 %).**
  Ce n'est **pas** la prime d'inflation (corrigée : à dette figée, le taux reste à ±1 point,
  vérifié par le test) : c'est la **prime de risque de la dette** qui baisse parce que la dette
  simulée baisse (86 → 46 % du PIB), plus vite que le FMI (voir ligne EGY ci-dessus). Les 14
  autres pays restent à ±1 point (Argentine : −0,96).
- **Effet permanent léger des dépenses sur la croissance par les infrastructures et
  l'éducation.** Dépenses +5 maintenues améliorent les infrastructures et l'éducation (+6
  points en 6 ans), ce qui ajoute environ +0,2 point de croissance par an tant que la mesure
  dure (effet sur la croissance potentielle, mécanisme de l'étape 03). Après 10 ans, l'écart
  de PIB atteint 0,5 à 1,8 % selon le pays. Reste sous la limite « pas plus de 1 point de
  croissance après 6 ans » (max 0,27), mais c'est encore un effet de **taux** et non de
  niveau : à confirmer par le propriétaire.
- **Arabie saoudite, 2e année : effet budgétaire amplifié (écart de PIB ±1,8 au lieu de ±1,2).**
  La trajectoire FMI saute de −3,3 % (2026) à +7,9 % (2027) ; la croissance du moteur suit ce
  saut avec un délai, et le facteur de récession (multiplicateurs plus forts quand l'économie
  est sous sa trajectoire) l'interprète comme une récession. Effet temporaire.
- **Nigéria, dépenses −5 : la dette tombe à 0 % du PIB après ~10 ans** (excédent de 5 points de
  PIB par an qui rembourse tout). Valeur bloquée à 0 **avec une raison**.
- **Brésil et Afrique du Sud, sans action : Trésor à 0 vers 10 ans.** La dette dépasse le seuil
  de crise des marchés (tolérance × 1,5 et +15 points depuis le départ) : le déficit est alors
  pris sur le Trésor. Comportement voulu (déjà signalé), avec une raison.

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
