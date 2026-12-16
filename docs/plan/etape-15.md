# Étape 15 — Contenu complet : 150 événements, 2 scénarios secrets, succès

> Fichier de plan. Lis-le en entier avant de coder. Les faits réels ci-dessous
> sont **déjà choisis** : garde-les. Pour chaque contexte historique, applique le
> protocole de `docs/feuille_de_route.md` §1 (2 sources, date de vérification)
> et écris le rapport `docs/recherches/etape-15.md`. Si un fait du plan te
> semble faux, écris-le dans `a_verifier.md` et ne publie pas ce texte.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Chaque pays devient **vivant** : 150 événements au total (dont 4 pays
« vitrines » très détaillés), les deux scénarios secrets validés par le
propriétaire (**« L'Ombre du Palais »** et **« Gouverner dans l'ombre »**), et
au moins 25 **succès**.

**Important :** l'ancienne ligne de l'étape 15 dans `AGENTS.md` (« environ 195
pays ») est **remplacée** par la feuille de route (§2.1 et §3) : **15 pays
jouables**, les autres pays restent des partenaires diplomatiques simplifiés.
Ne crée aucun nouveau pays. Corrige la ligne de l'étape 15 dans `AGENTS.md`.

## 1. Règle d'or : non-régression

1. Avec `evenementsActifs = false`, l'audit 10 ans × 15 pays est **IDENTIQUE**
   (au centième) à celui de fin d'étape 14.
2. Les nouveaux événements utilisent le flux existant `melangerSeed(seed, 'evenements')`.
   Les scénarios secrets utilisent `melangerSeed(seed, 'secrets')`. Les succès
   ne tirent jamais au hasard.
3. Le plafond de l'étape 07 reste : **2 événements par mois au maximum, dont
   1 majeur**.
4. Un tour (moteur seul, Node) prend **moins de 50 ms** en médiane ; dans le
   navigateur avec le ralentissement processeur ×4 de Chrome, **moins de 200 ms**
   (critère d'AGENTS) [réglage de jeu].

## 2. Fichiers

| Fichier | Contenu |
|---|---|
| `src/data/events_pays/XXX.json` | événements exclusifs, un fichier par pays (§4) |
| `src/data/events_universels.json` | inchangé (20 événements, étape 07) |
| `src/engine/secrets.ts` | les 2 scénarios secrets (§6–§7) |
| `src/data/achievements.json` + `src/engine/succes.ts` | succès (§8) |
| `src/screens/Succes.tsx` | écran Succès + notification |
| `src/engine/__tests__/evenements15.test.ts`, `secrets.test.ts`, `succes.test.ts` | tests du §10 |

Format d'un événement : **celui de l'étape 07** (conditions, 2 à 4 choix, coûts,
risque, `contexteHistorique` FR/EN avec `sources` et `date_verification`).
Rappels des règles d'écriture (`docs/gameplay_et_scenarios.md` §4.1 et
`docs/feuille_de_route.md` §5) :
- chaque choix a **au moins un effet négatif** ;
- popularité : ±1 à ±5 par choix, jamais plus de ±8 au total dans le mois [réglage de jeu] ;
- contexte historique : 3 à 5 phrases, neutre, « Ce qui s'est réellement passé »
  puis « Dans votre partie » ;
- **aucun nom** de dirigeant vivant ou récent ; personnages du jeu = fictifs ;
- sujets sensibles (MDG, violences, religion, conflits) : liste dans le rapport
  pour **relecture par le propriétaire**.

## 3. Le compte (vérifié)

| | Déjà là (étape 07) | Ajoutés ici | Total |
|---|---|---|---|
| Universels | 20 | 0 | 20 |
| MDG (vitrine) | 5 | 13 | 18 |
| FRA (vitrine) | 3 | 13 | 16 |
| USA (vitrine) | 2 | 14 | 16 |
| DEU (vitrine) | 1 | 14 | 15 |
| CHN, RUS, BRA, IND, JPN, ZAF, MAR, EGY | 1 chacun = 8 | 5 chacun = 40 | 6 chacun = 48 |
| NGA | 2 | 5 | 7 |
| SAU, ARG | 1 chacun = 2 | 4 chacun = 8 | 5 chacun = 10 |
| **Total** | **43** | **107** | **150** |

Vérification : vitrines 18 + 16 + 16 + 15 = 65 (15 à 20 chacun ✔) ; 11 autres
pays 48 + 7 + 10 = 65 (5 à 8 chacun ✔) ; 20 + 65 + 65 = **150** ✔.
Les scénarios secrets (§6–§7) **ne comptent pas** dans les 150.

## 4. Les 107 nouveaux événements

Colonnes : identifiant · déclencheur principal · choix (résumé) · fait réel du
contexte historique (à sourcer selon le §0).

### 4a. Madagascar (+13)

| id | Déclencheur | Choix | Fait réel |
|---|---|---|---|
| `vanille_cours` | 1 fois par an, mai–juillet (campagne) | Prix plancher / Laisser le marché / Lutter contre les vols | MDG premier producteur mondial de vanille ; prix très instables (FAO, Banque mondiale) |
| `mine_nickel_cobalt` | `unique`, après 24 mois | Renégocier / Garder le contrat / Suspendre | Ambatovy (nickel-cobalt) : activité suspendue en 2020 pendant la COVID-19, puis reprise |
| `peste_pulmonaire` | août–avril, santé ≤ 45 | Campagne massive / Isoler les foyers / Minimiser | épidémie de peste pulmonaire d'août à novembre 2017 (OMS) |
| `rougeole_epidemie` | couverture vaccinale faible (santé ≤ 40) | Vaccination d'urgence / Aide internationale / Rien | épidémie de rougeole 2018–2019 (OMS, UNICEF) |
| `invasion_criquets` | saison des pluies, emploi agricole ≥ 50 % | Traitement aérien (FAO) / Traitement local / Attendre | invasion acridienne 2012–2013 et campagne avec la FAO |
| `trafic_bois_de_rose` | corruption ≥ 50 | Saisie et procès / Vente des stocks saisis / Fermer les yeux | trafic de bois de rose après 2009 ; espèces inscrites à la CITES en 2013 |
| `prix_du_riz` | inflation alimentaire, 1 fois par an | Importer / Subventionner / Laisser les prix | le riz, aliment de base ; crise mondiale des prix alimentaires de 2008 (FAO) |
| `terres_agricoles_etrangeres` | `unique`, investisseur étranger | Accepter / Bail limité / Refuser | 2008 : projet de location de terres à une entreprise étrangère, l'une des causes de la crise de 2009 |
| `bousculade_stade` | grand événement organisé | Enquête indépendante / Deuil national / Silence | août 2023 : bousculade meurtrière au stade de Mahamasina, ouverture des Jeux des îles de l'océan Indien |
| `feux_de_brousse_tavy` | saison sèche | Interdiction stricte / Aide aux paysans / Rien | culture sur brûlis (« tavy ») et déforestation |
| `minerais_critiques` | `unique`, stabilité ≥ 40 | Code minier strict / Contrats rapides / Moratoire | MDG producteur de graphite, nickel et cobalt |
| `iles_eparses` | diplomatie avec FRA | Saisir l'ONU / Négocier / Garder le silence | revendication des îles Éparses ; résolution 34/91 de l'Assemblée générale de l'ONU (1979) |
| `mission_ua_sadc` | tant que l'UA suspend MDG | Calendrier électoral / Gagner du temps / Refuser | UA : suspension le 15/10/2025 ; la SADC n'a pas suspendu MDG (étape 11) |

### 4b. France (+13)

| id | Déclencheur | Choix | Fait réel |
|---|---|---|---|
| `reforme_retraites` | dette > 100 % ou loi retraites votée | Passer en force / Négocier / Retirer | 2023 : âge légal de 62 à 64 ans, adoption sans vote (49.3), grandes manifestations |
| `gouvernement_renverse` | `soutienParlement` ≤ 40 et budget | Nouveau Premier ministre / Dissoudre / Budget minimal | 4 décembre 2024 : motion de censure adoptée, première depuis 1962 |
| `emeutes_urbaines` | tensions ≥ 60, criminalité ≥ 50 | État d'urgence / Dialogue / Police renforcée | 2005 (état d'urgence) et 2023 |
| `attentat_terroriste` | 0,005 par mois [réglage de jeu] | État d'urgence / Unité nationale / Loi sécuritaire | 2015 : attentats de janvier et du 13 novembre, état d'urgence |
| `nouvelle_caledonie` | `unique`, après 6 mois | Dialogue / Réforme électorale / Forces de l'ordre | 3 référendums (2018, 2020, 2021) ; violences de mai 2024 |
| `cyclone_mayotte` | décembre–mars | Plan d'urgence / Aide de l'UE / Minimal | 14 décembre 2024 : cyclone Chido à Mayotte |
| `note_souveraine` | dette > 110 % et déficit > 5 % | Plan d'économies / Ignorer / Hausse d'impôts | 2024–2025 : plusieurs agences de notation abaissent la note de la France |
| `greve_transports` | réforme impopulaire | Céder / Service minimum / Tenir | 1995 et 2019–2020 : très longues grèves des transports |
| `incendie_monument` | `unique`, 0,002 par mois | Souscription nationale / Budget public / Les deux | 15 avril 2019 : incendie de Notre-Dame ; réouverture le 7 décembre 2024 |
| `grand_evenement_international` | `unique`, stabilité ≥ 50 | Accueillir (coût, sécurité) / Refuser | Jeux olympiques de Paris 2024 |
| `occupation_universites` | tensions ≥ 55, chômage des jeunes élevé | Dialogue / Évacuation / Réforme | mai 1968 |
| `restrictions_eau` | été, sécheresse | Restrictions / Aide aux agriculteurs / Rien | été 2022 : sécheresse et restrictions d'eau dans la plupart des départements |
| `retrait_sahel` | soldats déployés à l'étranger + relation dégradée avec le pays hôte (étape 11) | Rester / Partir / Réduire | 2022 : fin de l'opération Barkhane au Mali |

### 4c. États-Unis (+14)

| id | Déclencheur | Choix | Fait réel |
|---|---|---|---|
| `fermeture_administration` | budget non voté au 1er octobre | Céder / Tenir / Loi temporaire | fermetures (« shutdowns ») : 2018–2019, puis octobre–novembre 2025, la plus longue (durée à sourcer) |
| `plafond_dette` | dette proche du plafond légal | Relever / Négocier des coupes / Bras de fer | 2011 : la note AAA perd un cran chez S&P ; 2023 : Fitch abaisse la note |
| `siege_cour_supreme` | 0,01 par mois [réglage de jeu] | Candidat modéré / Candidat fidèle / Attendre | la nomination exige l'accord du Sénat (Constitution, art. II) ; 2016 : siège resté vide près d'un an |
| `incendies_ouest` | été–hiver, Californie | Aide fédérale / État fédéré seul / Réforme forestière | janvier 2025 : incendies de Los Angeles |
| `crise_opioides` | santé ≤ 60 | Urgence de santé publique / Police / Procès des laboratoires | 2017 : urgence de santé publique déclarée pour les opioïdes |
| `manifestations_police` | tensions ≥ 55 | Réforme de la police / Garde nationale / Rien | mai 2020 : mort d'un homme lors d'une interpellation à Minneapolis, manifestations nationales |
| `frontiere_sud` | 1 fois par an | Plus d'agents / Accords régionaux / Réforme de l'asile | arrivées à la frontière sud (U.S. CBP) |
| `droits_de_douane` | relation CHN ≤ 0 | Hausse des droits / Accord / Statu quo | 2018 puis avril 2025 : fortes hausses des droits de douane |
| `faillite_banque_regionale` | taux d'intérêt en hausse | Garantir les dépôts / Laisser faire | mars 2023 : faillite de Silicon Valley Bank |
| `greve_automobile` | inflation > 4 % | Soutenir les grévistes / Neutralité | 2023 : grève du syndicat UAW contre les 3 grands constructeurs |
| `obstruction_senat` | loi bloquée au Sénat | Supprimer l'obstruction / Compromis / Décret | règle des 60 voix au Sénat (« filibuster ») |
| `procedure_destitution` | scandale publié + Chambre hostile | Coopérer / Refuser / Contre-attaquer | procédures : 1868, 1998, 2019, 2021 (aucune destitution finale) |
| `recomptage_conteste` | élection serrée (écart < 1 %) | Recomptage / Accepter / Justice | 2000 : recomptage en Floride, décidé par la Cour suprême |
| `tornades` | mars–juin, centre du pays | Aide fédérale / Prévention | saison des tornades (NOAA) |

### 4d. Allemagne (+14)

| id | Déclencheur | Choix | Fait réel |
|---|---|---|---|
| `frein_endettement` | déficit structurel > 0,35 % du PIB | Respecter / Réformer (2/3 des 2 chambres) / Fonds spécial | frein inscrit en 2009 ; 15/11/2023 : décision de la Cour de Karlsruhe ; mars 2025 : réforme (défense, infrastructures) |
| `rupture_coalition` | coalition ≥ 3 partis, tensions internes | Compromis / Rupture et élections / Gouvernement minoritaire | novembre 2024 : fin de la coalition, élections anticipées le 23 février 2025 |
| `crise_gaz` | dépendance au gaz importé | Terminaux GNL / Bouclier tarifaire / Rationnement | 2022 : arrêt du gaz russe, sabotage de Nord Stream (septembre) |
| `sortie_nucleaire` | `unique` | Confirmer / Prolonger / Charbon temporaire | 15 avril 2023 : arrêt des 3 dernières centrales |
| `afflux_demandeurs_asile` | voisin en crise (étape 11) | Accueillir / Contrôles aux frontières / Accord européen | 2015 : arrivée très importante de demandeurs d'asile |
| `inondations_ahr` | été | Reconstruction / Aide de l'UE / Alerte améliorée | juillet 2021 : inondations, plus de 180 morts en Allemagne |
| `greve_ferroviaire` | inflation > 4 % | Céder / Arbitrage / Tenir | 2023–2024 : grèves des conducteurs de train (GDL) |
| `vote_cordon_sanitaire` | parti contestataire ≥ 20 % | Maintenir le cordon / Coopérer / Ignorer | janvier 2025 : vote au Bundestag avec les voix de l'AfD, forte polémique (texte neutre) |
| `industrie_energivore` | prix de l'énergie élevés | Prix subventionné / Laisser partir / Plan de transition | 2022–2024 : baisse de la production des industries très consommatrices d'énergie (Destatis) |
| `fonds_special_defense` | guerre en Europe (étape 12) | Fonds spécial / Budget normal / Refuser | 27/02/2022 : annonce d'un fonds spécial de 100 milliards d'euros |
| `ecart_est_ouest` | 1 fois par an | Investir à l'Est / Rien | écarts de salaires et de chômage depuis la réunification (1990) |
| `reforme_marche_travail` | chômage > 6 % | Réforme dure / Formation / Rien | réformes de 2003–2005 (« Agenda 2010 ») |
| `memoire_inflation_1923` | inflation > 6 % | Priorité aux prix / Priorité à l'emploi | hyperinflation de 1923 (mémoire déjà dans le profil) |
| `attentat_marche_noel` | décembre, 0,005 [réglage de jeu] | Sécurité renforcée / Unité nationale / Loi | décembre 2016 à Berlin, décembre 2024 à Magdebourg |

### 4e. Les 11 autres pays

| Pays | id | Fait réel |
|---|---|---|
| CHN | `inondations_yangtse` | 1998 et 2020 |
| CHN | `chomage_des_jeunes` | juin 2023 : record de 21,3 %, publication suspendue puis nouvelle méthode |
| CHN | `tensions_detroit` | grandes manœuvres militaires autour de Taïwan (texte neutre) |
| CHN | `pollution_smog` | 2013 : pics de pollution, plan national pour la qualité de l'air |
| CHN | `vieillissement` | fin de la politique de l'enfant unique (2016), 3 enfants (2021), population en baisse depuis 2022 |
| RUS | `mobilisation_partielle` | 21 septembre 2022 |
| RUS | `chute_du_rouble` | 2014 et 2022 (taux directeur à 20 % en février 2022) |
| RUS | `incendies_siberie` | grands incendies de 2021 |
| RUS | `attentat_salle_concert` | mars 2024, Crocus City Hall |
| RUS | `mutinerie_groupe_arme` | juin 2023 (groupe Wagner) |
| BRA | `rupture_barrage_minier` | Mariana (2015) et Brumadinho (2019) |
| BRA | `scandale_petrolier` | enquête « Lava Jato » (2014) |
| BRA | `inondations_sud` | mai 2024, Rio Grande do Sul |
| BRA | `epidemie_moustiques` | Zika (2015–2016), dengue record (2024) |
| BRA | `greve_camionneurs` | mai 2018 |
| NGA | `insurrection_nord_est` | Boko Haram depuis 2009 |
| NGA | `manifestations_endsars` | octobre 2020 |
| NGA | `devaluation_naira` | juin 2023 : unification du taux de change |
| NGA | `conflit_eleveurs_agriculteurs` | Middle Belt |
| NGA | `vol_petrole_delta` | vols de pétrole ; amnistie du delta (2009) |
| IND | `mousson_defaillante` | 2009 : sécheresse |
| IND | `colere_agricole_ind` | lois agricoles de 2020, retirées en novembre 2021 |
| IND | `pollution_delhi` | pics de pollution chaque hiver |
| IND | `frontiere_himalaya` | juin 2020 : affrontement de la vallée de Galwan |
| IND | `retrait_billets` | novembre 2016 : retrait des billets de 500 et 1 000 roupies |
| JPN | `redemarrage_nucleaire` | redémarrages après Fukushima (2011) |
| JPN | `prix_du_riz_jpn` | 2024–2025 : flambée du prix du riz, stocks publics libérés en mars 2025 |
| JPN | `yen_faible` | 2022 et 2024 : interventions sur le yen |
| JPN | `manque_main_oeuvre` | visa « travailleur qualifié spécifique » (2019) |
| JPN | `scandale_caisses_noires` | 2023–2024 : caisses noires des factions du parti au pouvoir |
| ZAF | `penurie_eau_le_cap` | 2018 : « Day Zero » évité de justesse |
| ZAF | `greve_mines` | août 2012, Marikana |
| ZAF | `violences_xenophobes` | 2008 et 2019 |
| ZAF | `commission_capture_etat` | commission Zondo (2018–2022) |
| ZAF | `inondations_kzn` | avril 2022, Durban |
| MAR | `seisme_al_haouz` | 8 septembre 2023 |
| MAR | `hirak_rif` | 2016–2017, Al Hoceïma |
| MAR | `secheresse_barrages` | sécheresse de plusieurs années, barrages très bas (2022–2024) |
| MAR | `sahara_diplomatie` | plan d'autonomie (2007), reconnaissances de pays tiers (texte neutre) |
| MAR | `coupe_du_monde_2030` | coorganisation avec l'Espagne et le Portugal (FIFA, décembre 2024) |
| EGY | `barrage_nil` | grand barrage éthiopien de la Renaissance |
| EGY | `canal_de_suez` | mars 2021 (navire bloqué) ; 2024 : baisse des recettes après les attaques en mer Rouge |
| EGY | `devaluation_livre` | novembre 2016 et mars 2024 |
| EGY | `pression_demographique` | 100 millions d'habitants dépassés en 2020 |
| EGY | `attaque_sinai` | novembre 2017, mosquée d'al-Rawda |
| SAU | `attaque_installations_petrolieres` | septembre 2019, Abqaïq |
| SAU | `guerre_des_prix_opep` | mars 2020 |
| SAU | `chaleur_hajj` | juin 2024 : morts de chaleur pendant le hajj |
| SAU | `saoudisation_emploi` | programme Nitaqat (2011) |
| ARG | `defaut_dette` | 2001, 2014, 2020 |
| ARG | `programme_fmi_arg` | 2018 (plus grand programme de l'histoire du FMI) ; avril 2025 : nouveau programme |
| ARG | `greve_generale_arg` | grèves générales de la CGT (2024) |
| ARG | `secheresse_soja` | 2022–2023 : sécheresse historique |

Compte du §4e : CHN 5, RUS 5, BRA 5, NGA 5, IND 5, JPN 5, ZAF 5, MAR 5, EGY 5,
SAU 4, ARG 4 = **53**. Total §4 : 13 + 13 + 14 + 14 + 53 = **107** ✔.

Pour le §4e, écris toi-même déclencheurs et choix avec les données existantes
(profils, étapes 05–13B), en respectant le §2.

## 5. Fréquence

- Chaque événement exclusif a un poids de base 1 ; les vitrines n'en ont pas plus.
- Un même événement ne revient pas avant **24 mois** (sauf saisonniers : 12 mois)
  [réglage de jeu].
- Audit attendu : sur 10 ans sans action, **entre 8 et 20 événements exclusifs**
  par pays vitrine et **entre 4 et 14** pour les autres [réglage de jeu].

## 6. Scénario secret « L'Ombre du Palais » (décision n°3 du propriétaire)

**Conditions, toutes obligatoires** (vérifiées chaque mois) :

| # | Condition | Valeur |
|---|---|---|
| 1 | Fin de règne proche | dernier mandat autorisé dans ≤ 12 mois, **ou** santé < 30, **ou** âge ≥ espérance de vie réelle à cet âge − 2 ans (étape 13) |
| 2 | Dauphin élu | le dauphin désigné (étape 13B) vient de gagner |
| 3 | Services de sécurité | loyauté renseignement **et** garde présidentielle ≥ 80 (étapes 12 et 13B) |
| 4 | Contre-pouvoirs faibles | `liberte` < 40 (catégorie RSF « très grave ») **et** `confiance_justice` < 45 (WJP) [réglage de jeu pour 45] |
| 5 | Chaîne préparatoire | 3 événements plus tôt : `dossier_secret`, `medecin_de_confiance` (médecin loyauté ≥ 80, étape 13B), `reseau_de_fideles` ; le joueur a choisi « garder » aux 3 |
| 6 | Une seule fois | jamais proposé dans un menu ; le chef des services secrets le propose **en privé** ; le joueur peut refuser |

Exclusion structurelle : monarchies (MAR, SAU). Au départ, seules RUS et EGY
remplissent la condition 4 (RSF 23,15 / 24,92 ; WJP 41 / 35) ; les autres pays
peuvent y arriver si le joueur change son pays.

**Déroulement** : (1) dauphin élu ; (2) sortie mise en scène (maladie, faux
décès ou retraite) ; le dauphin est écarté ; (3) le joueur gouverne sous
l'identité du dauphin.
- Jauge **Soupçons** (0–100), départ 10. Montent : même style que l'ancien
  dirigeant (+2/mois), contacts de la famille du vrai dauphin (+5), presse libre
  (`liberte` ≥ 55 : +3/mois), purge (+8 à chaque fois). Baissent : changer de
  style (−1/mois), contrôle des services (−1/mois si loyauté ≥ 80), fidèles
  récompensés (−2, coût en trésor) [réglage de jeu].
- **Le corps continue de vieillir** (âge et santé du joueur avancent, étape 13).
- Fins : **Succès total** (10 ans sans Soupçons ≥ 100, ou mort naturelle sans
  être démasqué : succès secret) ; **Démasqué** (Soupçons ≥ 100 : chute, procès
  ou exil) ; **Le dauphin revient** (s'il a été seulement exilé : 2 % par mois
  de révélations si Soupçons ≥ 50) [réglage de jeu].
- Ton : thriller politique crédible, aucune science-fiction.

## 7. Scénario « Gouverner dans l'ombre » (conception §16.2, validée)

**Conditions, toutes obligatoires** au moment de la passation :

| # | Condition | Valeur |
|---|---|---|
| 1 | Le dirigeant ne peut plus ou ne veut plus se représenter | limite de mandats, santé, âge |
| 2 | Le dauphin a gagné | élection ou désignation (étape 13B) |
| 3 | Un poste puissant existe pour l'ancien dirigeant | tableau ci-dessous |
| 4 | Le camp contrôle le Parlement | `soutienParlement` ≥ 55 [réglage de jeu] |
| 5 | Contre-pouvoirs moyens ou faibles | `liberte` < 55 (catégories RSF « difficile » ou « très grave ») **et** `confiance_justice` < 60 [réglage de jeu pour 60] |
| 6 | Dauphin fidèle, ancien dirigeant influent | loyauté du dauphin ≥ 70 **et** réseau ≥ 70 |

| Pays | Poste puissant (fait réel) |
|---|---|
| RUS | Premier ministre (2008–2012 : un président sortant devient Premier ministre) |
| EGY, MDG | Premier ministre |
| CHN | président de la Commission militaire centrale (2002–2004 : gardée deux ans après le départ de la tête du parti) |
| ARG | vice-présidence (2019 : une ancienne présidente élue vice-présidente) |
| NGA, ZAF | direction du parti au pouvoir |
| IND | présidence du parti |
| JPN | **forme adaptée « faiseur de rois »** : influence par une faction, sans poste ; conditions 4 et 6 seulement ; influence plafonnée à 40 [réglage de jeu] |
| USA, FRA, DEU, BRA | aucun (contre-pouvoirs forts) |
| MAR, SAU | exclusion structurelle |

**Déroulement** : le joueur reste l'ancien dirigeant ; le dauphin (joué par le
jeu) gouverne. Jauge **Influence** (départ = réseau). Le joueur peut
**imposer** une décision (coût 10 d'influence), **conseiller** (gratuit, le
dauphin suit si loyauté ≥ 60) ou **se retirer**.
- Chaque mois, le dauphin s'émancipe avec la chance
  `0,01 × (ambition − loyauté + 50) / 50`, bornée entre 0 et 0,05 [réglage de jeu].
- Fins : **Retour au pouvoir** (si la constitution le permet après une pause,
  comme RUS en 2012) ; **Émancipation du dauphin** (modèle réel : Angola 2017,
  le pacte de l'étape 13B est rompu) ; **Retraite**.
- Une seule fois par partie, proposé en privé par un proche conseiller au moment
  de la passation ; le joueur peut refuser.

## 8. Succès (30, dont 5 secrets)

| id | Condition |
|---|---|
| `premier_mois` | finir le premier mois |
| `cent_jours` | finir les 100 premiers jours (4 mois) |
| `budget_equilibre` | déficit ≤ 0 pendant une année civile |
| `croissance_forte` | croissance ≥ prévision FMI + 2 points pendant 2 ans |
| `inflation_vaincue` | inflation passée de ≥ 20 % à ≤ 5 % |
| `plein_emploi` | chômage ≤ 4 % |
| `dette_reduite` | dette/PIB −10 points en un mandat |
| `reelu` | gagner une réélection |
| `cohabitation_survecue` | finir 12 mois de cohabitation (FRA) |
| `coalition_tenue` | coalition de 3 partis tenue 4 ans |
| `loi_adoptee` | 10 lois adoptées |
| `cour_respectee` | une loi annulée par la Cour, sans passer en force |
| `remaniement` | premier remaniement |
| `promesses_tenues` | 3 promesses tenues dans un mandat |
| `greve_resolue` | grève générale terminée par un accord |
| `cyclone_gere` | crise cyclone MDG menée jusqu'à la reconstruction « résistante » |
| `ami_de_tous` | relation ≥ 50 avec 5 pays |
| `fmi_negocie` | programme FMI terminé |
| `paix_retablie` | guerre terminée par un accord |
| `pas_de_coup` | 10 ans sans tentative de coup d'État dans un pays où `role_politique_armee` ≥ 50 |
| `sain_de_corps` | 5 bonnes habitudes pendant 5 ans (étape 13B) |
| `dauphin_elu` | votre dauphin gagne |
| `partir_dignement` | choisir « partir dignement » |
| `heritage_or` | score d'héritage ≥ 80 |
| `encyclopediste` | lire 20 fiches de l'encyclopédie (étape 15B) |
| `secret_ombre_palais` (secret) | succès total de « L'Ombre du Palais » |
| `secret_demasque` (secret) | être démasqué |
| `secret_faiseur_de_rois` (secret) | finir « Gouverner dans l'ombre » sans émancipation |
| `secret_retour` (secret) | revenir au pouvoir après une pause |
| `secret_centenaire` (secret) | dirigeant toujours vivant à 95 ans |

Compte : 25 visibles + 5 secrets = **30** (≥ 25 ✔).
- Notification discrète au déblocage (bandeau 3 s, pas de pause du jeu).
- Écran Succès : liste, date de déblocage, succès secrets affichés « ??? ».
- Les succès sont gardés **hors** de la sauvegarde de partie (fichier de profil
  joueur), pour survivre à « Nouvelle partie ».

## 9. Sauvegarde

`secrets` (état des 2 scénarios, Soupçons, Influence), `evenements.dernieresDates`.
Version + 1 ; migration : scénarios inactifs. Profil joueur séparé : `succes`.

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : `evenementsActifs = false` → identique à la fin de l'étape 14 (±0,01).
2. **Compte** : 150 événements chargés ; par pays exactement le total du §3 ;
   chaque événement exclusif a un `contexteHistorique` avec au moins 2 `sources`.
3. **Règle d'écriture** : chaque choix de chaque événement a au moins un effet négatif.
4. **Traductions** : chaque texte existe en FR et EN (aucune clé brute).
5. **Plafond** : jamais plus de 2 événements par mois, jamais 2 majeurs (15 pays × 120 mois).
6. **Délai** : aucun événement non saisonnier ne revient avant 24 mois.
7. **Ombre du Palais** : RUS avec toutes les conditions → proposé une seule fois ;
   FRA (RSF 76,68) → jamais ; MAR → jamais ; 10 000 parties RUS sans chaîne
   préparatoire → jamais.
8. **Gouverner dans l'ombre** : USA → jamais ; CHN avec conditions → poste =
   Commission militaire ; émancipation mensuelle jamais > 0,05.
9. **Succès** : 30 succès ; `budget_equilibre` débloqué dans une partie test où
   le déficit est ≤ 0 pendant 12 mois ; succès conservés après « Nouvelle partie ».
10. **Performance** : médiane d'un tour < 50 ms (Node, 15 pays, 120 tours).

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) événements coupés = baseline 14 ; (b) événements
  actifs avec `choixParDefaut` : **nombre d'événements par pays et par type**
  dans le `JOURNAL.md` ; (c) RUS remplissant les conditions de l'Ombre du Palais.
- Rapport `docs/recherches/etape-15.md` : chaque fait du §4 avec ses 2 sources et
  sa date ; liste des textes sensibles à relire par le propriétaire.
- Mesure du tour dans le navigateur (ralentissement ×4) dans le `JOURNAL.md`.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
