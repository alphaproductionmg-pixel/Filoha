# 🧬 PROFILS DES PAYS — Réalisme, mentalité et histoire

> **Document de référence pour l'agent IA.**
> Chaque pays de Filoha doit **réagir comme le vrai pays** : selon sa culture politique, son histoire,
> ses peurs collectives, ses institutions et son économie réelle.
> Choisir Madagascar, l'Allemagne ou l'Argentine doit donner **trois jeux complètement différents**.

---

## 1. PRINCIPES DE RÉALISME

1. **Données de départ réelles et récentes** : sources FMI (World Economic Outlook), Banque mondiale, ONU, OCDE, SIPRI (armées), V-Dem / Freedom House (libertés), Transparency International (corruption). Chaque pays a un champ `sources` et une `date_donnees`.
2. **Chaque pays a sa propre « normalité »** : croissance potentielle, chômage structurel, inflation habituelle, natalité, stabilité. Sans action du joueur, un pays **reste lui-même** (pas de convergence vers une moyenne mondiale).
3. **La mentalité change les réactions** : une même décision (ex. +10 % sur le carburant) n'a **pas le même effet** en France, au Nigeria ou en Arabie saoudite.
4. **L'histoire crée des « mémoires collectives »** : certains seuils réveillent des traumatismes (ex. inflation en Argentine ou en Allemagne, coupures d'électricité à Madagascar, prix du pain en Égypte).
5. **Les institutions réelles définissent comment on gagne et comment on perd** : élection présidentielle, motion de censure, coalition, monarchie, parti unique, armée arbitre…
6. **La culture politique change très lentement** : les profils évoluent sur des décennies, pas en quelques mois.
7. **Respect et neutralité** : décrire des faits historiques et des tendances mesurées, **jamais de caricature ni de jugement**. Aucun dirigeant réel vivant n'est nommé dans le jeu : les personnages sont fictifs.

---

## 2. STRUCTURE D'UN PROFIL (`src/data/profils_pays.json`)

Toutes les valeurs « 0–100 » sont des **coefficients de jeu** (50 = moyenne mondiale).

```json
{
  "id": "MDG",
  "systeme_politique": {
    "type": "semi_presidentiel",
    "titre_dirigeant": { "fr": "Président de la République", "en": "President" },
    "duree_mandat": 5,
    "limite_mandats": 2,
    "mode_perte_pouvoir": ["election", "revolution", "coup_etat", "destitution"],
    "elections_intermediaires": false,
    "parlement_peut_renverser": false,
    "coalitions_necessaires": false
  },
  "scenario_reel_2026": {
    "regime_actuel": "transition_militaire",
    "description": { "fr": "...", "en": "..." },
    "evenements_programmes": [ { "date": "2027-09", "type": "election_presidentielle" } ]
  },
  "economie_structurelle": {
    "croissance_potentielle": 4.5,
    "chomage_structurel": 3,
    "inflation_habituelle": 7,
    "croissance_population": 2.4,
    "part_informel": 85,
    "recettes_fiscales_max_pib": 14,
    "tolerance_dette_marches": 25,
    "monnaie": { "nom": "ariary", "reserve_mondiale": false, "arrimee": false, "volatilite": 60 },
    "dependances": ["vanille", "nickel_cobalt", "graphite", "textile", "tourisme", "aide_internationale"]
  },
  "mentalite": {
    "sensibilite_inflation": 75,
    "sensibilite_chomage": 40,
    "sensibilite_prix_alimentaires": 95,
    "sensibilite_energie_services": 95,
    "tolerance_impots": 30,
    "tolerance_corruption": 25,
    "attente_libertes": 60,
    "tolerance_autoritarisme": 45,
    "culture_contestation": 70,
    "poids_religion": 75,
    "nationalisme": 55,
    "confiance_institutions": 20,
    "role_politique_armee": 80,
    "poids_jeunesse_connectee": 75
  },
  "clivages": ["cotiers_hautes_terres", "urbain_rural", "inegalites"],
  "memoires_historiques": [
    {
      "id": "crises_place_13_mai",
      "declencheur": { "variable": "acces_eau_electricite", "seuil_max": 35 },
      "effet": { "probabilite_manifestation_x": 2.5, "role_armee_x": 1.5 },
      "texte": { "fr": "Les foules se rassemblent comme en 1972, 1991, 2002, 2009 et 2025.", "en": "..." }
    }
  ],
  "geopolitique": {
    "allies": ["FRA"],
    "partenaires": ["CHN", "USA", "MUS", "ZAF"],
    "rivaux": [],
    "contentieux": [ { "pays": "FRA", "sujet": "Îles Éparses" } ],
    "organisations": ["ONU", "UA", "SADC", "COI", "OIF"]
  },
  "evenements_recurrents": [
    { "id": "cyclone", "mois": [1, 2, 3], "probabilite_mensuelle": 0.25 },
    { "id": "kere_grand_sud", "mois": [9, 10, 11, 12], "probabilite_mensuelle": 0.08 }
  ],
  "sources": ["FMI WEO 2025", "Banque mondiale 2025"],
  "date_donnees": "2025"
}
```

---

## 3. COMMENT LE MOTEUR UTILISE LES PROFILS

| Élément du profil | Effet dans le moteur |
|---|---|
| `croissance_potentielle` | Valeur vers laquelle la croissance revient **sans action** (rattrapage des pays pauvres) |
| `chomage_structurel`, `inflation_habituelle` | « Normalité » propre au pays, ancre de long terme |
| `croissance_population` | Évolution démographique réelle (Japon, Chine, Russie : baisse ; Nigeria, Madagascar : forte hausse) |
| `part_informel` | Réduit les impôts réellement collectés |
| `recettes_fiscales_max_pib` | Au-delà, hausse d'impôts = fraude et colère, peu de recettes en plus |
| `tolerance_dette_marches` | Seuil à partir duquel les taux d'intérêt s'envolent (États-Unis et Japon ≠ Argentine) |
| `sensibilite_*` | **Multiplicateurs** de l'effet sur la popularité de chaque variable |
| `tolerance_impots` | Force de la réaction aux hausses d'impôts |
| `culture_contestation` | Probabilité de grèves et manifestations, et leur ampleur |
| `role_politique_armee` | Seuils et probabilité de **coup d'État** |
| `tolerance_autoritarisme`, `attente_libertes` | Réaction aux lois liberticides / démocratiques |
| `poids_religion` | Réaction aux lois sociétales, poids des chefs religieux (médiation, opposition) |
| `nationalisme` | Bonus de popularité en cas de crise extérieure (« ralliement au drapeau »), réaction aux concessions |
| `confiance_institutions` | Efficacité des réformes, crédibilité des promesses |
| `poids_jeunesse_connectee` | Vitesse de propagation des mouvements sur les réseaux sociaux |
| `memoires_historiques` | Événements spéciaux et réactions amplifiées quand un seuil est franchi |
| `systeme_politique` | Façon de gouverner, de voter les lois et de **perdre le pouvoir** |
| `evenements_recurrents` | Catastrophes et crises **saisonnières** réelles |
| `geopolitique` | Relations de départ, alliances, rivalités, contentieux |

### Systèmes politiques à gérer (réalisme institutionnel)
| Type | Pays | Particularités dans le jeu |
|---|---|---|
| **Présidentiel** | USA, BRA, ARG, NGA | Élections fixes ; USA et ARG : **élections de mi-mandat** qui changent le Congrès ; USA : « shutdown » si budget non voté ; BRA : coalitions au Congrès, risque de **destitution** (impeachment) |
| **Semi-présidentiel** | FRA, MDG | FRA : **cohabitation** possible, dissolution, motion de censure du gouvernement, 49.3 |
| **Parlementaire** | DEU, JPN, IND, ZAF | Le joueur est **Chancelier / Premier ministre / Président élu par le Parlement** ; il peut être renversé par une **motion de censure** ou perdre sa coalition ; DEU : coalitions obligatoires et frein à l'endettement |
| **Monarchie constitutionnelle à roi fort** | MAR | Le joueur incarne le **Roi** ; les élections législatives désignent le chef du gouvernement et changent le soutien du parlement, mais ne renversent pas le Roi |
| **Monarchie absolue** | SAU | Pas d'élections ; dangers = famille royale, stabilité, prix du pétrole |
| **Parti unique** | CHN | Pas d'élections compétitives ; dangers = luttes internes au Parti (congrès tous les 5 ans), instabilité sociale |
| **Présidentiel à dominante militaire** | EGY | L'armée est un pilier économique et politique ; perdre son soutien = coup d'État |
| **Présidentiel à verticale du pouvoir** | RUS | Élections peu compétitives ; dangers = élites (siloviki, oligarques), sanctions, guerre |
| **Transition militaire** | MDG (scénario réel 2026) | Calendrier de transition imposé (constitution, référendum, élection 2027), pression de la SADC |

### Deux modes de départ
- **« Situation réelle 2026 »** : chaque pays démarre avec sa vraie situation politique, économique et géopolitique au 1er janvier 2026.
- **« Classique »** : institutions normales du pays, sans crise particulière au départ.

---

## 4. LES 15 PROFILS

> Valeurs indicatives de départ (coefficients 0–100). L'IA les **vérifie et les affine** avec les sources récentes.
> Les données économiques exactes viennent des sources officielles les plus récentes.

---

### 🇲🇬 MADAGASCAR (MDG)
- **Système :** semi-présidentiel, mandat de 5 ans. **Scénario réel 2026 :** transition militaire dite de « Refondation » après le mouvement Gen Z d'octobre 2025 (départ du président, prise du pouvoir par un colonel de l'unité CAPSAT). Calendrier : consultations nationales en 2026, nouvelle constitution et référendum, élection présidentielle prévue en 2027. La SADC demande un retour à l'ordre constitutionnel.
- **Mémoire historique :** colonisation française et insurrection de **1947** (répression très meurtrière) ; indépendance en 1960 ; crises politiques récurrentes réglées dans la rue et sur la **Place du 13-Mai** (1972, 1991, 2002, 2009, 2025) ; en 2009 comme en 2025, la même unité militaire fait basculer le pouvoir ; les Églises (FFKM) jouent souvent les **médiateurs**.
- **Mentalité :** énorme sensibilité au **prix du riz** et aux **coupures d'eau et d'électricité** (déclencheur de 2025) ; jeunesse urbaine très connectée ; faible confiance dans les institutions ; forte exaspération face à la corruption ; attachement au fihavanana (lien social, recherche du consensus).
- **Clés :** prix_alimentaires 95 · énergie/services 95 · inflation 75 · contestation 70 (surtout à Antananarivo) · rôle de l'armée 80 · religion 75 · confiance institutions 20 · tolérance corruption 25.
- **Économie :** croissance potentielle 4–5 % ; très grand secteur informel et sous-emploi (chômage officiel faible, mais pauvreté massive) ; recettes fiscales très faibles ; dépendance à la vanille, au nickel-cobalt, au graphite, au textile (zones franches), à la pêche, au tourisme et à l'aide internationale (FMI, Banque mondiale) ; ariary en dépréciation tendancielle ; société d'électricité et d'eau publique en grande difficulté.
- **Clivages :** côtiers / Hautes Terres, urbain / rural, inégalités.
- **Géopolitique :** France (relation étroite mais ambivalente, contentieux des Îles Éparses), Chine (investisseur), États-Unis (accès commercial préférentiel), Maurice, Afrique du Sud ; SADC, UA, COI, OIF.
- **Événements récurrents :** cyclones (janvier–mars), sécheresse et famine dans le Grand Sud (**kere**), peste (saison septembre–avril), délestages, vols de zébus par les **dahalo**, chute ou envolée du prix de la vanille, trafic de bois de rose.

---

### 🇫🇷 FRANCE (FRA)
- **Système :** semi-présidentiel (Ve République), mandat de 5 ans (2 consécutifs maximum) ; **cohabitation** possible ; dissolution ; motion de censure ; article 49.3. Instabilité gouvernementale depuis 2024 (Assemblée sans majorité).
- **Mémoire historique :** Révolution de 1789 (culture de la contestation), Mai 68, grèves de 1995, **gilets jaunes 2018** (déclenchés par une taxe sur le carburant), réforme des retraites 2023.
- **Mentalité :** très fort attachement aux **services publics** et au modèle social ; sensibilité extrême aux **retraites** et au **coût de la vie / carburant** ; prélèvements parmi les plus élevés du monde, acceptés mais au bord de la saturation ; laïcité ; exigence élevée de libertés.
- **Clés :** contestation 90 · tolérance impôts 60 (mais choc si hausse brutale) · énergie/carburant 80 · inflation 65 · libertés 85 · rôle de l'armée 3 · religion 20 · confiance institutions 35.
- **Économie :** croissance potentielle 1–1,3 % ; dette supérieure à 110 % du PIB ; déficit élevé ; euro (pas de politique monétaire propre) ; les marchés surveillent l'écart de taux avec l'Allemagne ; nucléaire civil, aéronautique, luxe, agriculture, tourisme.
- **Clivages :** grandes villes / périphéries, banlieues, polarisation en trois blocs.
- **Géopolitique :** UE (moteur avec l'Allemagne), OTAN, membre permanent du Conseil de sécurité, puissance nucléaire ; influence en recul en Afrique francophone (Sahel).
- **Événements récurrents :** grèves et manifestations, canicules (été), colère agricole, émeutes urbaines, risque d'attentat, motions de censure.

---

### 🇺🇸 ÉTATS-UNIS (USA)
- **Système :** présidentiel fédéral, mandat de 4 ans (2 maximum) ; **élections de mi-mandat** tous les 2 ans ; veto ; Cour suprême ; **shutdown** si le budget n'est pas voté ; **plafond de la dette**.
- **Mémoire historique :** culture des libertés individuelles et méfiance envers l'État fédéral ; 11 septembre 2001 ; crise de 2008 ; Covid ; assaut du Capitole en 2021 ; polarisation très forte.
- **Mentalité :** faible tolérance aux impôts ; très sensible au **prix de l'essence** et à l'inflation (souvenir de 2022) ; nationalisme élevé ; ralliement au drapeau fort en cas de crise extérieure ; débat sur les armes à feu.
- **Clés :** tolérance impôts 25 · énergie 80 · inflation 70 · nationalisme 80 · libertés 90 · contestation 55 · rôle de l'armée 2 · religion 55 · polarisation très forte (les deux camps réagissent à l'opposé).
- **Économie :** croissance potentielle 1,8–2,2 % ; **dollar = monnaie de réserve mondiale**, donc tolérance à la dette très élevée ; technologie, finance, premier producteur de pétrole et de gaz.
- **Géopolitique :** chef de file de l'OTAN ; alliés : Japon, Corée du Sud, Royaume-Uni, Israël… ; rivaux : Chine, Russie, Iran.
- **Événements récurrents :** ouragans (août–octobre), tornades, incendies en Californie, fusillades de masse, shutdowns, crises du plafond de la dette.

---

### 🇨🇳 CHINE (CHN)
- **Système :** parti unique (PCC) ; congrès du Parti tous les 5 ans ; pas d'élections compétitives ; limitation des mandats supprimée en 2018.
- **Mémoire historique :** « siècle d'humiliation » (1839–1949) ; Révolution culturelle ; réformes de 1978 ; 1989 ; contrat social implicite : **prospérité et stabilité** en échange de la légitimité du Parti.
- **Mentalité :** priorité à la stabilité et à l'ordre ; nationalisme très fort (Taïwan, souveraineté) ; forte sensibilité au **chômage des jeunes** et à l'**immobilier** (épargne des familles) ; contestation ouverte faible, mais nombreux incidents locaux ; censure.
- **Clés :** nationalisme 90 · tolérance autoritarisme 70 · libertés attendues 30 · chômage 70 · contestation 20 (locale) · rôle de l'armée 10 (armée soumise au Parti) · religion 10.
- **Économie :** croissance potentielle 3,5–5 % (en baisse) ; population en baisse et vieillissement ; crise immobilière ; dette des collectivités locales ; surcapacités industrielles ; yuan contrôlé ; « atelier du monde » et leader des technologies vertes.
- **Clivages :** côte / intérieur, Xinjiang, Tibet, Hong Kong, inégalités.
- **Géopolitique :** rival des États-Unis ; partenaire de la Russie ; BRICS, OCS ; Routes de la soie (très présente en Afrique) ; tensions en mer de Chine, avec l'Inde (frontière), avec le Japon, autour de Taïwan.
- **Événements récurrents :** inondations (été), typhons, épidémies, faillites de promoteurs, crises dans le détroit de Taïwan.

---

### 🇷🇺 RUSSIE (RUS)
- **Système :** présidentiel à forte verticale du pouvoir ; mandat de 6 ans ; opposition marginalisée.
- **Mémoire historique :** effondrement de l'URSS (1991) et **années 1990 chaotiques** (hyperinflation, oligarques), d'où une forte valeur accordée à la stabilité ; « Grande Guerre patriotique » au cœur de l'identité ; défiance envers l'OTAN.
- **Mentalité :** tolérance élevée à l'autoritarisme si l'ordre est assuré ; forte peur de l'inflation et du chaos ; nationalisme très fort ; mobilisation militaire très impopulaire.
- **Clés :** stabilité prioritaire · nationalisme 90 · tolérance autoritarisme 75 · inflation 75 · contestation 15 (réprimée) · rôle de l'armée 25 (mutinerie de 2023 = précédent) · poids des services de sécurité élevé.
- **Économie :** croissance potentielle 1–2 % ; forte dépendance au pétrole et au gaz ; **sanctions occidentales** (depuis 2014, renforcées en 2022) ; économie de guerre ; dette faible ; rouble volatil.
- **Géopolitique :** guerre contre l'Ukraine depuis 2022 (**l'IA doit vérifier la situation à date**) ; partenaires : Chine, Inde, Iran, Corée du Nord ; rivaux : OTAN, UE, États-Unis ; BRICS, OCS, Union économique eurasiatique.
- **Événements récurrents :** nouvelles sanctions, chocs sur le prix du pétrole, attaques de drones, incendies en Sibérie (été), attentats.

---

### 🇧🇷 BRÉSIL (BRA)
- **Système :** présidentiel fédéral, mandat de 4 ans (2 consécutifs) ; Congrès très fragmenté (coalitions obligatoires) ; **destitutions** déjà arrivées (1992, 2016).
- **Mémoire historique :** dictature militaire (1964–1985) ; hyperinflation jusqu'au Plan Real de 1994 ; grands scandales de corruption ; émeutes du 8 janvier 2023.
- **Mentalité :** forte sensibilité à l'inflation, à la corruption, à l'insécurité et aux programmes sociaux ; polarisation gauche / droite ; poids croissant des Églises évangéliques.
- **Clés :** inflation 75 · corruption 70 (rejet) · contestation 65 · religion 70 · rôle de l'armée 35 · inégalités très fortes.
- **Économie :** croissance potentielle 2–2,5 % ; agro-industrie (soja, bœuf, café), minerais, pétrole offshore ; taux d'intérêt très élevés ; real.
- **Clivages :** Nord-Nordeste / Sud-Sudeste, inégalités raciales et sociales.
- **Géopolitique :** BRICS, Mercosur, voix du « Sud global », non-alignement ; pression internationale sur l'Amazonie.
- **Événements récurrents :** incendies et déforestation en Amazonie (saison sèche), inondations, violence liée aux gangs, scandales de corruption.

---

### 🇳🇬 NIGERIA (NGA)
- **Système :** république fédérale présidentielle, mandat de 4 ans (2 maximum) ; alternance tacite Nord / Sud.
- **Mémoire historique :** colonisation britannique ; guerre du Biafra (1967–1970) ; nombreux coups d'État de 1966 à 1993 ; démocratie depuis 1999 ; mouvement #EndSARS (2020).
- **Mentalité :** sensibilité extrême au **prix du carburant** (suppression de la subvention en 2023) et à l'inflation ; insécurité ; chômage massif des jeunes ; identités religieuses et ethniques très fortes.
- **Clés :** énergie 95 · inflation 85 · prix alimentaires 85 · religion 90 · contestation 60 · rôle de l'armée 55 (contagion des coups au Sahel voisin) · confiance institutions 20.
- **Économie :** croissance potentielle 3–4 % ; pétrole très majoritaire dans les exportations ; secteur informel énorme ; recettes fiscales très faibles ; vols de pétrole ; naira dévalué ; population très jeune en forte croissance.
- **Clivages :** Haoussa-Peul / Yoruba / Igbo, Nord musulman / Sud chrétien, Delta du Niger.
- **Géopolitique :** puissance régionale de la CEDEAO, UA ; partenaires : Chine, États-Unis, Royaume-Uni.
- **Événements récurrents :** attaques djihadistes (Nord-Est), enlèvements de masse (Nord-Ouest), conflits éleveurs / agriculteurs, inondations (août–octobre), pénuries de carburant, séparatisme biafrais.

---

### 🇮🇳 INDE (IND)
- **Système :** république **parlementaire** fédérale ; le joueur est **Premier ministre** ; législatives tous les 5 ans ; plus grande démocratie du monde ; États fédérés puissants.
- **Mémoire historique :** colonisation britannique ; Partition de 1947 ; non-alignement ; libéralisation de 1991 ; guerres avec le Pakistan.
- **Mentalité :** forte sensibilité aux **prix alimentaires** (les oignons sont un indicateur politique), à l'emploi des jeunes, aux agriculteurs (grandes manifestations 2020–2021) ; identités religieuses et de caste ; nationalisme élevé.
- **Clés :** prix alimentaires 90 · religion 85 · nationalisme 75 · contestation 65 · rôle de l'armée 3 · libertés 60.
- **Économie :** croissance potentielle 6–7 % ; services informatiques ; agriculture qui emploie près de la moitié des actifs ; grand secteur informel ; roupie.
- **Clivages :** hindous / musulmans, castes, Nord / Sud, langues.
- **Géopolitique :** rivaux : Pakistan, Chine (frontière himalayenne) ; partenaires : États-Unis (Quad), Russie (armement, pétrole) ; BRICS, OCS, G20 ; « multi-alignement ».
- **Événements récurrents :** **mousson** (juin–septembre : inondations ou sécheresse), canicules (avril–juin), cyclones (golfe du Bengale), tensions au Cachemire.

---

### 🇩🇪 ALLEMAGNE (DEU)
- **Système :** république fédérale **parlementaire** ; le joueur est **Chancelier** ; Bundestag élu tous les 4 ans ; **coalitions** quasi obligatoires ; motion de censure constructive ; **frein constitutionnel à l'endettement**.
- **Mémoire historique :** **hyperinflation de 1923**, d'où une obsession de la stabilité des prix ; nazisme, d'où une méfiance envers l'extrémisme, le pouvoir personnel et le militarisme ; réunification de 1990.
- **Mentalité :** aversion pour l'inflation et la dette ; culture du consensus (syndicats associés aux décisions des entreprises) ; sensibilité à l'énergie (depuis la fin du gaz russe) et à l'immigration ; nationalisme faible, mais montée de l'extrême droite.
- **Clés :** inflation 95 · aversion dette 85 · contestation 30 · libertés 85 · rôle de l'armée 2 · nationalisme 25 · confiance institutions 60.
- **Économie :** croissance potentielle 0,5–1,2 % ; industrie exportatrice (automobile, chimie, machines) en difficulté ; vieillissement ; euro ; dette relativement basse.
- **Clivages :** Est / Ouest.
- **Géopolitique :** moteur de l'UE avec la France, OTAN, allié des États-Unis ; dépendance commerciale à la Chine ; réarmement en cours.
- **Événements récurrents :** crises de coalition, grèves des transports, inondations, difficultés de l'automobile, crises énergétiques.

---

### 🇯🇵 JAPON (JPN)
- **Système :** monarchie constitutionnelle **parlementaire** ; le joueur est **Premier ministre** ; un parti dominant presque sans interruption depuis 1955 ; Premiers ministres souvent remplacés par leur propre parti.
- **Mémoire historique :** Seconde Guerre mondiale, Hiroshima et Nagasaki, d'où un **pacifisme constitutionnel** (article 9) ; « décennies perdues » et déflation depuis 1990 ; catastrophe de Fukushima en 2011.
- **Mentalité :** valeur de l'ordre, de l'harmonie et de la sécurité ; contestation très faible ; habitués à des prix stables, donc **choqués par l'inflation** ; préoccupation pour les retraites et le vieillissement ; réticence à l'immigration ; nucléaire sensible.
- **Clés :** contestation 10 · inflation 70 · libertés 75 · rôle de l'armée 1 · religion 10 · confiance institutions 45.
- **Économie :** croissance potentielle 0,3–0,8 % ; **population en baisse** ; dette d'environ 250 % du PIB mais détenue surtout par les Japonais, donc tolérance à la dette très élevée ; yen ; automobile, électronique, robotique.
- **Géopolitique :** allié des États-Unis ; tensions avec la Chine, la Corée du Nord (missiles) et la Russie (îles Kouriles) ; G7, Quad.
- **Événements récurrents :** **séismes** (toute l'année), tsunamis, typhons (août–octobre), missiles nord-coréens.

---

### 🇿🇦 AFRIQUE DU SUD (ZAF)
- **Système :** république **parlementaire** ; le Président est élu par le Parlement ; le parti historique a perdu sa majorité en 2024, d'où un **gouvernement d'unité nationale** (coalition).
- **Mémoire historique :** **apartheid** (1948–1994) ; Mandela et la réconciliation ; « capture de l'État » (corruption) ; émeutes de juillet 2021.
- **Mentalité :** chômage parmi les plus élevés du monde ; inégalités extrêmes ; exaspération face aux **délestages électriques**, à la criminalité et à la corruption ; question foncière ; forte culture de manifestations locales.
- **Clés :** chômage 95 · énergie 90 · criminalité 90 · corruption 80 (rejet) · contestation 85 · rôle de l'armée 5 · religion 60.
- **Économie :** croissance potentielle 1–2 % ; chômage structurel autour de 30 % ; mines (platine, or, charbon) ; secteur financier développé ; rand.
- **Clivages :** inégalités raciales et économiques, xénophobie envers les migrants africains.
- **Géopolitique :** BRICS, UA, leader de la SADC ; non-alignement ; relations tendues avec les États-Unis.
- **Événements récurrents :** délestages, grèves dans les mines, manifestations pour les services publics, sécheresse, violences xénophobes.

---

### 🇲🇦 MAROC (MAR)
- **Système :** monarchie constitutionnelle où **le Roi détient l'essentiel du pouvoir** (armée, religion en tant que Commandeur des croyants, affaires étrangères) ; le joueur incarne le **Roi** ; les législatives (tous les 5 ans) désignent le chef du gouvernement.
- **Mémoire historique :** protectorats français et espagnol ; indépendance en 1956 ; « années de plomb » ; Printemps arabe 2011 et réforme constitutionnelle ; Hirak du Rif (2016–2017) ; mouvement de jeunes **GenZ 212** (2025) réclamant santé et éducation.
- **Mentalité :** forte sensibilité aux **services publics** (santé, éducation), au chômage des jeunes, au prix du carburant et des aliments ; **consensus national très fort sur le Sahara** ; légitimité religieuse de la monarchie.
- **Clés :** religion 90 · nationalisme 80 (Sahara) · services publics 80 · chômage 75 · contestation 45 · rôle de l'armée 10 (loyale au Roi) · tolérance autoritarisme 55.
- **Économie :** croissance potentielle 3–4 % ; phosphates ; agriculture très dépendante de la pluie ; tourisme ; industrie automobile (Tanger) ; transferts de la diaspora ; Coupe du monde 2030 co-organisée.
- **Géopolitique :** rival de l'Algérie (frontière fermée) ; partenaires : France, Espagne, UE, États-Unis, pays du Golfe ; normalisation avec Israël (2020) ; retour dans l'UA en 2017.
- **Événements récurrents :** sécheresses, séismes (Al Haouz 2023), migrations vers l'Europe, crises avec l'Algérie.

---

### 🇪🇬 ÉGYPTE (EGY)
- **Système :** présidentiel à **forte domination militaire** ; mandat de 6 ans ; l'armée est aussi un **acteur économique majeur**.
- **Mémoire historique :** Nasser et le panarabisme ; guerres avec Israël (1967, 1973), paix en 1979 ; **émeutes du pain de 1977** ; révolution de 2011 ; renversement du président par l'armée en 2013.
- **Mentalité :** sensibilité extrême au **prix du pain** (subventionné) et à l'inflation (dévaluations successives) ; forte valeur accordée à la stabilité après 2011 ; contestation réprimée mais explosive ; religion très présente (minorité copte).
- **Clés :** prix alimentaires 98 · inflation 90 · rôle de l'armée 95 · religion 90 · contestation 25 (mais seuil d'explosion brutal) · libertés 35.
- **Économie :** croissance potentielle 4–5 % ; canal de Suez (revenus touchés par la crise en mer Rouge) ; tourisme ; gaz ; transferts des expatriés ; dette élevée et programmes du FMI ; livre égyptienne dévaluée ; grands projets (nouvelle capitale) ; forte croissance de la population.
- **Géopolitique :** aide militaire américaine ; financement de l'Arabie saoudite et des Émirats ; Russie, Chine ; **conflit de l'eau avec l'Éthiopie** (barrage sur le Nil) ; médiateur pour Gaza ; siège de la Ligue arabe.
- **Événements récurrents :** pénuries de devises, attaques dans le Sinaï, crises de l'eau du Nil, perturbations en mer Rouge, canicules.

---

### 🇸🇦 ARABIE SAOUDITE (SAU)
- **Système :** **monarchie absolue** ; pas d'élections ni de parlement élu (Conseil consultatif) ; dangers : famille royale, stabilité, prix du pétrole.
- **Mémoire historique :** alliance de la dynastie avec le courant religieux wahhabite (XVIIIᵉ siècle) ; découverte du pétrole (1938) ; gardienne des lieux saints de La Mecque et Médine ; Vision 2030 (réformes sociales, diversification).
- **Mentalité :** État rentier : la population est habituée à très peu d'impôts (TVA seulement depuis 2018), donc **tolérance aux impôts très faible** ; attentes fortes sur l'emploi des nationaux et les subventions ; religion centrale ; prestige national.
- **Clés :** tolérance impôts 10 · religion 95 · contestation 5 · libertés 25 · tolérance autoritarisme 80 · rôle de l'armée 15 · nationalisme 70.
- **Économie :** croissance potentielle 2–4 % ; pétrole = majorité des recettes de l'État, donc **dépendance au prix du baril** ; fonds souverain géant ; riyal arrimé au dollar ; mégaprojets (NEOM) ; main-d'œuvre étrangère importante.
- **Géopolitique :** rival de l'Iran (rapprochement en 2023) ; allié des États-Unis ; OPEP+ avec la Russie ; Conseil de coopération du Golfe ; Yémen ; partenaire de la Chine.
- **Événements récurrents :** chocs pétroliers, décisions de l'OPEP+, attaques depuis le Yémen, **pèlerinage du Hajj** (date selon le calendrier lunaire), canicules extrêmes.

---

### 🇦🇷 ARGENTINE (ARG)
- **Système :** présidentiel fédéral, mandat de 4 ans (2 consécutifs) ; **élections de mi-mandat** tous les 2 ans ; clivage péronisme / anti-péronisme.
- **Mémoire historique :** péronisme ; **dictature de 1976–1983** (disparus), d'où un rejet très fort de l'armée en politique ; guerre des Malouines (1982) ; **hyperinflation de 1989** ; crise et défaut de 2001 (« corralito », « que se vayan todos ») ; nombreux défauts sur la dette ; thérapie de choc libérale depuis fin 2023.
- **Mentalité :** traumatisme de l'**inflation** et réflexe de l'épargne en **dollars** ; méfiance envers le FMI ; syndicats puissants ; contestation de rue intense (piquets, concerts de casseroles, grèves générales) ; nationalisme fort sur les Malouines.
- **Clés :** inflation 100 · contestation 85 · rôle de l'armée 3 · nationalisme 75 · confiance institutions 20 · tolérance dette marchés 10.
- **Économie :** croissance potentielle 1,5–3 % mais **très volatile** ; agro-exportations (soja, bœuf, blé) ; pétrole et gaz de schiste (Vaca Muerta) ; lithium ; contrôle des changes ; crédibilité très faible auprès des marchés.
- **Géopolitique :** Mercosur ; contentieux avec le Royaume-Uni (Malouines) ; partenaires : Brésil, États-Unis, Chine ; FMI créancier principal.
- **Événements récurrents :** crises de change, sécheresses (récolte de soja), grèves générales, risque de défaut, poussées d'inflation.

---

## 5. MÉMOIRES HISTORIQUES : EXEMPLES DE DÉCLENCHEURS

| Pays | Seuil franchi | Réaction spéciale |
|---|---|---|
| 🇦🇷 Argentine | Inflation > 50 % | Ruée vers le dollar, concerts de casseroles, popularité −×2 |
| 🇩🇪 Allemagne | Inflation > 6 % | Panique « 1923 », pression maximale sur le Chancelier |
| 🇲🇬 Madagascar | Accès eau/électricité trop bas + prix du riz en hausse | Rassemblements Place du 13-Mai, jeunesse Gen Z mobilisée, l'armée « arbitre » |
| 🇪🇬 Égypte | Hausse du prix du pain | Risque d'émeutes du pain (comme en 1977 et 2011) |
| 🇫🇷 France | Taxe carburant ou recul de l'âge de la retraite | Mouvement social national (gilets jaunes, grèves) |
| 🇳🇬 Nigeria | Hausse du carburant | Grève générale des syndicats |
| 🇿🇦 Afrique du Sud | Délestages longs | Manifestations violentes, chute du parti au pouvoir |
| 🇷🇺 Russie | Mobilisation militaire | Exode de jeunes, chute de la stabilité |
| 🇯🇵 Japon | Hausse de la TVA | Chute de popularité, changement de Premier ministre par son propre parti |
| 🇺🇸 États-Unis | Essence chère | Défaite aux élections de mi-mandat |
| 🇧🇷 Brésil | Grand scandale de corruption | Procédure de destitution possible |
| 🇨🇳 Chine | Chômage des jeunes très élevé + crise immobilière | Incidents locaux, purges au sein du Parti |
| 🇲🇦 Maroc | Services publics dégradés + grandes dépenses de prestige | Mouvement de jeunes de type GenZ 212 |
| 🇸🇦 Arabie saoudite | Baril très bas | Coupes budgétaires, mégaprojets gelés |

---

## 6. POUR LES ~195 PAYS (ÉTAPE 15)

- Chaque pays reçoit un profil complet construit avec la **même méthode et les mêmes sources**.
- Prévoir des **profils régionaux par défaut** (Afrique de l'Ouest, Afrique australe, Golfe, Europe du Nord, Amérique latine…) que l'on affine pays par pays.
- Les petits pays peuvent avoir un profil plus simple, mais toujours avec : système politique, croissance potentielle, mentalité principale, rôle de l'armée, événements récurrents.
