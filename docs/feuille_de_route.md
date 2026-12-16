# 🗺️ FEUILLE DE ROUTE DE FILOHA

> **Document de référence pour l'agent IA.**
> Il décrit **tout ce que contient le jeu à sa sortie**, comment chaque élément se répartit dans les étapes,
> et le **protocole de recherche obligatoire**.
> En cas de contradiction avec `docs/cahier_des_charges.md`, **c'est ce document qui compte**.
> Documents liés : `AGENTS.md`, `docs/cahier_des_charges.md`, `docs/profils_pays.md`, `docs/gameplay_et_scenarios.md`.

---

## 📌 SOMMAIRE
1. [Protocole de recherche et de vérification (obligatoire)](#1-protocole-de-recherche-et-de-vérification-obligatoire)
2. [Contenu du jeu](#2-contenu-du-jeu)
3. [Répartition dans les étapes](#3-répartition-dans-les-étapes)
4. [Ce qu'on ne fait pas](#4-ce-quon-ne-fait-pas)
5. [Règles pour les contenus historiques](#5-règles-pour-les-contenus-historiques)

---

## 1. PROTOCOLE DE RECHERCHE ET DE VÉRIFICATION (OBLIGATOIRE)

> **Règle absolue : aucune information réelle (chiffre, date, institution, fait historique, situation politique) n'entre dans le jeu sans avoir été recherchée et vérifiée.**
> Les connaissances internes d'une IA peuvent être **dépassées ou fausses** : on recherche toujours l'information à jour.

### 1.1 Avant chaque étape qui utilise des informations réelles
1. **Lister** les informations réelles nécessaires.
2. **Rechercher** chacune dans les sources fiables (1.3), à la date la plus récente possible.
3. **Croiser au moins 2 sources** pour chaque fait important.
4. **Enregistrer** l'information dans les JSON avec sa source et sa date de vérification (1.4).
5. **Écrire un rapport** dans `docs/recherches/etape-XX.md` : ce qui a été vérifié, les sources, ce qui diffère des documents de conception, les points incertains.
6. **Signaler au propriétaire** les changements importants (exemple : « l'élection prévue a été déplacée »).

### 1.2 Si l'agent n'a pas accès à internet
- Il **n'invente jamais**. Il marque l'information `"statut": "a_verifier"`.
- Il ajoute le point dans `docs/recherches/a_verifier.md`.
- Le propriétaire fera vérifier ces points par une autre IA qui a accès à internet.

### 1.3 Sources fiables
| Domaine | Sources |
|---|---|
| Économie | FMI (World Economic Outlook), Banque mondiale (WDI), OCDE, banques centrales, instituts nationaux de statistique (INSTAT Madagascar, INSEE…) |
| Population, pauvreté, santé, éducation | ONU (World Population Prospects), PNUD (IDH), OMS, UNESCO |
| Énergie, eau | AIE, Banque mondiale (accès à l'électricité et à l'eau), sociétés nationales |
| Prix des matières premières et des aliments | Banque mondiale (Pink Sheet), FMI, FAO |
| Institutions et constitutions | Textes officiels (Constitute Project), sites des parlements et des gouvernements |
| Calendriers électoraux | Commissions électorales nationales, IFES ElectionGuide |
| Libertés, corruption, démocratie | Transparency International, V-Dem, Freedom House, RSF |
| Armées | SIPRI, IISS |
| Actualité politique | Agences et médias reconnus (AFP, Reuters, RFI, Al Jazeera, BBC, Le Monde…), en croisant plusieurs sources |
| Histoire | Encyclopédies (Universalis, Britannica), ouvrages universitaires, Wikipédia **uniquement en vérifiant les sources citées** |

### 1.4 Format obligatoire dans les données
```json
"population": {
  "valeur": 31900000,
  "source": "ONU World Population Prospects",
  "date_verification": "2026-12",
  "statut": "verifie"
}
```
Valeurs possibles de `statut` : `verifie` · `estimation` (aucune donnée exacte, estimation justifiée) · `a_verifier`.

---

## 2. CONTENU DU JEU

### 2.1 Les pays
- **15 pays jouables**, chacun avec un **profil complet** (`docs/profils_pays.md`) :
  Madagascar, France, États-Unis, Chine, Russie, Brésil, Nigeria, Inde, Allemagne, Japon, Afrique du Sud, Maroc, Égypte, Arabie saoudite, Argentine.
- **4 pays « vitrines »**, très détaillés, avec **15 à 20 événements historiques exclusifs** chacun :
  | Pays | Ce qu'il représente |
  |---|---|
  | 🇲🇬 Madagascar | Pays en développement riche en ressources, en transition politique |
  | 🇫🇷 France | Semi-présidentiel, cohabitation, culture de la contestation |
  | 🇺🇸 États-Unis | Présidentiel fédéral, élections de mi-mandat, contre-pouvoirs forts |
  | 🇩🇪 Allemagne | Parlementaire, coalitions, frein à l'endettement |
- **Les 11 autres pays** : **5 à 8 événements exclusifs** chacun.
- Les autres pays du monde existent **seulement comme partenaires diplomatiques simplifiés** (non jouables).

### 2.2 Modes de départ et difficulté
- **« Situation réelle 2026 »** : vraie situation au 1er janvier 2026.
- **« Classique »** : institutions normales du pays, sans crise particulière.
- **Séparer deux notions** (aujourd'hui confondues dans le code) :
  - la **difficulté du pays**, qui vient de la réalité et ne change jamais ;
  - le **niveau de jeu**, choisi par le joueur, qui change l'aide et la sévérité du hasard.
- **3 niveaux de jeu** : Découverte, Réaliste, Impitoyable *(à confirmer par le propriétaire)*.

  | | Découverte | Réaliste | Impitoyable |
  |---|---|---|---|
  | Chiffres | Exacts | Petite marge d'erreur | Peu fiables, ministres qui peuvent mentir |
  | Conséquences des choix | Affichées avant de décider | Tendance seulement | Rien d'affiché |
  | Alertes de danger | Longtemps à l'avance | Peu avant | Aucune |
  | Capital politique | Généreux | Normal | Limité |
  | Crises | Moins fréquentes | Réalistes | Plus fréquentes |
  | Sauvegardes | Libres | Libres | Une seule sauvegarde automatique |
- **Objectifs de scénario facultatifs** et **score d'héritage**.

### 2.3 La fiche pays complète (extension du profil)
À ajouter dans `src/data/profils_pays.json` → `systeme_politique` :

```json
"pouvoirs_dirigeant": {
  "dissoudre_parlement": true,
  "gouverner_par_decret": "limite",
  "veto_lois": false,
  "nommer_ministres_seul": false,
  "faire_passer_loi_sans_vote": true,
  "declarer_etat_urgence": true,
  "referendum": true
},
"elections": {
  "duree_mandat": 5,
  "limite_mandats": "2_consecutifs",
  "mode_scrutin": "direct_2_tours",
  "elections_intermediaires": false,
  "election_parlement_tous_les": 5
},
"delais_institutionnels": {
  "promulgation_loi_jours": 15,
  "formation_gouvernement_mois_max": 2,
  "vote_budget_mois": [10, 11, 12],
  "delai_controle_constitutionnel_jours": 30
},
"contre_pouvoirs": {
  "cour_constitutionnelle_independance": 70,
  "liberte_presse": 75,
  "independance_justice": 70
}
```
Valeurs possibles de `mode_scrutin` : `direct_1_tour` · `direct_2_tours` · `grands_electeurs` · `elu_par_parlement` · `aucune_election`.
Valeurs possibles de `limite_mandats` : `2_consecutifs` · `2_a_vie` · `1_unique` · `illimite`.

> 🔍 Chaque pouvoir et chaque délai doit être **vérifié dans la constitution en vigueur** (attention aux pays en transition, comme Madagascar, dont la constitution est en cours de réécriture).

### 2.4 Les indicateurs (variables)
**Déjà présents :** PIB, croissance, inflation, dette, chômage, trésor, popularité, stabilité, corruption, criminalité, santé, éducation, infrastructures, environnement, puissance militaire, liberté, soutien de l'armée, soutien du parlement, population.

**À ajouter :**
| Nouvelle variable | Pourquoi |
|---|---|
| **Accès à l'électricité** (%) | Déclencheur de crises (Madagascar 2025, délestages en Afrique du Sud et au Nigeria) |
| **Accès à l'eau potable** (%) | Même raison |
| **Prix des aliments de base** (indice : riz, pain, maïs selon le pays) | Vrai déclencheur de révoltes |
| **Prix du carburant** (indice) | Gilets jaunes, Nigeria 2023 |
| **Taux de pauvreté** (%) | Plus parlant que le chômage dans les pays pauvres |
| **Secteurs clés** (% du PIB : agriculture, mines, industrie, services, tourisme) | Les chocs touchent les bons secteurs |
| **Tensions sociales** (0–100) | Niveau de grèves et de manifestations |
| **Confiance dans la justice** (0–100) | Lutte contre la corruption, contre-pouvoirs |
| **Loyauté de la police** (séparée de l'armée) | Maintien de l'ordre, répression |
| **Liberté de la presse** (0–100) | Scandales, contre-pouvoir |
| **Relations avec les bailleurs** (FMI, Banque mondiale) | Accès aux prêts |
| **Capacité de l'État** (0–100) | « Annoncer ≠ réaliser » |

### 2.5 Les mécaniques de gameplay
| Mécanique | Description courte | Détail |
|---|---|---|
| **Capital politique / points d'action** | Chaque action importante consomme du temps et de l'influence (rencontrer un syndicat, voyager, préparer une loi, gérer une crise) | `gameplay_et_scenarios.md` 3.1 |
| **Majorité, cohabitation, coalition** | Sièges par chambre, coalitions, censure et outils propres aux pays; budget voté automatiquement, shutdown borné et reconduction en cas de blocage | Étape 09 — implémentée : `docs/plan/etape-09.md` et `src/engine/parlement.ts` |
| **Effets différés** | Court terme (0–1 an), moyen terme (1–3 ans), long terme (3–8 ans) ; les réformes peuvent profiter au successeur | `gameplay_et_scenarios.md` 3.2 |
| **Mesures populistes** | Popularité rapide, puis dette et inflation 1 à 2 ans après | Étapes 05 et 09 |
| **Capacité de l'État** | La corruption et une administration faible réduisent l'effet réel des dépenses | `gameplay_et_scenarios.md` 3.3 |
| **Contre-pouvoirs** | La Cour constitutionnelle peut annuler une loi ; médias et opinion réagissent aux scandales et aux promesses non tenues ; la rue peut bloquer le pays | Étapes 09 et 10 |
| **Piliers du pouvoir** | Peuple, armée, police, élites économiques, religieux, parti ou coalition, partenaires étrangers, famille royale | `gameplay_et_scenarios.md` 3.5 |
| **Promesses et crédibilité** | Promesses tenues ou non tenues | Étapes 10 et 13 |
| **Répression** | Possible mais coûteuse, avec un résultat incertain | Étape 10 |
| **Information imparfaite** | Sondages avec marge d'erreur, ministres peu loyaux (selon le niveau de jeu) | Étapes 08 et 14 |
| **Événements en chaîne et crises sur plusieurs mois** | Une grève mal gérée peut devenir une grève générale ; un cyclone se gère en phases | `gameplay_et_scenarios.md` section 4 |
| **Événements saisonniers et mémoires historiques** | Cyclones de janvier à mars, mousson, inflation qui rappelle 1923 ou 2001… | `profils_pays.md` |

### 2.6 L'apprentissage historique
| Fonction | Description |
|---|---|
| **Encart « Contexte historique »** | Dans les événements inspirés de faits réels : ce qui s'est vraiment passé, les décisions prises à l'époque, leurs conséquences. **Court, neutre, avec sa source.** |
| **Encyclopédie intégrée (simple)** | Fiches courtes et vulgarisées : pays, institutions (parlement, cour constitutionnelle…), organisations (ONU, UA, SADC, FMI…), grandes dates, régions principales, ressources. |
| **Bilan « Comparaison avec la réalité »** | En fin de partie : les résultats du joueur comparés aux **vrais chiffres** de la période (croissance, inflation, dette…). **Sans nommer ni montrer de dirigeants récents ou vivants.** |
| **Score d'héritage et épilogue** | Bilan sur 5 axes et texte final écrit comme un livre d'histoire |

### 2.7 Technique

> **Étape 10 partie 1 (moteur) en cours** : données, moteur, store et tests Société. Aucun écran n’est inclus; l’écran Société sera la partie 2, après l’étape Apparence.
- **Architecture par scénarios** : un scénario = un pays + une époque, dans `src/data/scenarios/` (exemple : `MDG_2026.json`). Le moteur est **générique** : ajouter un pays ou une époque = ajouter des fichiers, **sans toucher au code**.
- **Événements en deux familles** : `events_universels.json` (inflation, grève, sommet…) et `events_pays/XXX.json` (événements exclusifs).
- **Textes historiques et encyclopédie** dans `src/data/encyclopedie/`, avec leurs sources.
- Français et anglais.
- Android (APK et AAB construits par GitHub Actions).

### 2.8 🔍 Recherches nécessaires (phase de recherche de l'étape 03C)
- [ ] Situation politique réelle de chaque pays au **1er janvier 2026** (et grands changements survenus en 2026, à signaler au propriétaire)
- [ ] Données économiques et sociales récentes (FMI, Banque mondiale, ONU), y compris accès à l'électricité et à l'eau, pauvreté, secteurs clés
- [ ] Constitutions en vigueur : pouvoirs du dirigeant, modes de scrutin, limites de mandats, délais institutionnels
- [ ] Calendriers électoraux réels 2026–2030
- [ ] Indices : corruption, liberté de la presse, démocratie, indépendance de la justice
- [ ] Relations diplomatiques et organisations de chaque pays
- [ ] Prix actuels des principales matières premières et des aliments de base (pétrole, riz, pain, vanille, nickel, soja…)
- [ ] *(Aux étapes 07 et 15)* faits historiques des événements exclusifs et des encarts « Contexte historique »

---

## 3. RÉPARTITION DANS LES ÉTAPES

> Les étapes 00 à 05 sont terminées. Voici où chaque élément s'intègre.
> Le plan détaillé de chaque étape à venir est dans [`docs/plan/`](plan/).

| Étape | Contenu d'origine | ➕ Ajouts |
|---|---|---|
| **03B** *(terminée)* | Réalisme : profils des pays | — |
| **03C** *(terminée)* | **Fondations du réalisme** | Phase de recherche (2.8) · architecture par scénarios (2.7) · fiche pays complète : pouvoirs, élections, délais, contre-pouvoirs (2.3) · nouvelles variables (2.4) · capacité de l'État · système d'**effets différés** (file d'effets à court, moyen et long terme) · format des données avec sources (1.4) · **séparation difficulté du pays / niveau de jeu** (2.2) |
| **04** *(terminée)* | Tableau de bord et rapport mensuel | **Briefing du chef de cabinet** · **capital politique / points d'action** (affichage et dépense) · rapport qui explique **pourquoi** les chiffres changent |
| **05** *(terminée)* | Budget et impôts | **Budget détaillé** : 9 recettes (impôt sur le revenu, sur les sociétés, TVA, douane…) et 7 postes de dépenses aux vraies parts de chaque pays · effets différents selon la ligne (santé, sécurité, armée, prix) · effets des mesures populistes (inflation et dette différées) · capacité de l'État appliquée aux dépenses · [plan](plan/etape-05.md) |
| **06** | Sauvegarde | Sauvegarde du scénario, du niveau de jeu, des effets différés et des promesses · [plan](plan/etape-06.md) |
| **07** | Événements aléatoires | **Événements universels + exclusifs** · **chaînes d'événements** · **crises sur plusieurs mois** · **événements saisonniers** · **mémoires historiques** · **encart « Contexte historique » avec source** · résultats incertains · crise de la vie chère (réponse : **subventions**) · [plan](plan/etape-07.md) |
| **08** | Ministres | **Loyauté → information imparfaite** (chiffres embellis + révélation de la vérité) · **scandales** (carte avec le nom du ministre) · **approbation parlementaire**, **technocrates** (JPN ≤ 7), **coalitions** (DEU/ZAF) · **remaniement** (5 postes / 25) · actions d'agenda (rencontres, voyages) qui coûtent du capital politique · [plan](plan/etape-08.md) |
| **09** | Lois et parlement | **Pouvoirs du dirigeant** (décret, veto, dissolution, loi sans vote, état d'urgence, référendum) · **majorité / cohabitation / coalition** · **motions de censure** · **Cour constitutionnelle** · **délais de promulgation** · **calendrier du budget annuel** · lois sur les **subventions** (carburant) · [plan](plan/etape-09.md) |
| **09B** *(terminée)* | Apparence illustrée (style V5) | Refonte visuelle **illustrée** (fond ciel → sable, panneaux crème bordés d'or, police Nunito) · parcours d'ouverture (chargement · conseiller · décor) · écran principal V5 en 8 zones · **bulles « i »** (§7B) · **tutoriel + « À faire ce mois-ci »** (§7C) · **paramètres** (§8) · moteur inchangé · [plan](plan/etape-09B.md) |
| **10** | Groupes sociaux | **Piliers du pouvoir** (police séparée de l'armée) · **médias et scandales** · **la rue** (tensions sociales, grève générale) · **promesses et crédibilité** · **répression coûteuse** · [plan](plan/etape-10.md) |
| **13 partie 1** *(en cours)* | Élections et fins de partie — moteur, données, store et tests; aucun écran | **Modes de scrutin** · calendrier réel · limites de mandats · fins de partie · âge/mortalité · score d'héritage et comparaison FMI · [plan](plan/etape-13.md) |
| **13 partie 2** | Interface de l’étape 13, après Apparence | Campagne · résultats · fin de partie · création d’âge · épilogues FR/EN |
| **13B** *(nouvelle)* | **Vie du dirigeant et dauphin** | Santé, stress et agenda du dirigeant (base : vraies tables de l'OMS) · préparation d'un **dauphin** qui devient le nouveau personnage · [plan](plan/etape-13B.md) |
| **11** | Diplomatie et IA des pays | Relations avec les **bailleurs** (FMI, Banque mondiale : prêt simple) · blocs régionaux (UA, SADC, UE…) · voisins et grandes puissances · [plan](plan/etape-11.md) |
| **12** | Armée et guerre | Loyauté de l'armée **et** de la police · risque de coup d'État · [plan](plan/etape-12.md) |
| **14** | Graphiques et journal | **Sondages avec marge d'erreur** · journal qui relaie les scandales (médias) · comparaison avec la réalité (FMI) · [plan](plan/etape-14.md) |
| **15** *(modifiée)* | **Contenu complet des 15 pays** (remplace « tous les pays du monde ») | 4 vitrines avec 15 à 20 événements exclusifs · 11 autres pays avec 5 à 8 événements · **150 événements au total** · 2 scénarios secrets · succès · [plan](plan/etape-15.md) |
| **15B** *(nouvelle)* | **Encyclopédie intégrée** | Fiches pays, institutions, organisations, grandes dates, accessibles depuis les écrans et les événements · [plan](plan/etape-15B.md) |
| **16** | Sons, animations, tutoriel | **Choix des 3 niveaux de jeu** · tutoriel sur le capital politique et les institutions · [plan](plan/etape-16.md) |
| **17** | Application Android | APK construit par GitHub (Capacitor) · [plan](plan/etape-17.md) |
| **18** | Google Play, publicités, achats | **Vérification finale** de toutes les données (`a_verifier` = 0) · [plan](plan/etape-18.md) |
| **19** | ~~Traduction malgache~~ | **Retirée du plan actuel** |

---

## 4. CE QU'ON NE FAIT PAS

| Idée | Raison |
|---|---|
| Noms et photos de **dirigeants vivants ou récents** | Risque juridique, refus possible sur Google Play, polémiques |
| Événements créés en direct par une IA en ligne | Coût, besoin d'internet, risques d'erreurs et de contenus inappropriés |
| Multijoueur en ligne | Serveurs coûteux, le jeu ne marcherait plus hors-ligne |
| Graphismes 3D | N'apporte rien à ce type de jeu |
| Modèle économique « parfait » | Objectif : **crédible**, pas exact |
| Fonctionnalités non listées dans ce document | **Ne pas les ajouter** sans demande du propriétaire |

---

## 5. RÈGLES POUR LES CONTENUS HISTORIQUES

1. **Toujours une source** (champ `sources`) pour chaque encart historique, fiche d'encyclopédie ou événement inspiré de faits réels.
2. **Neutralité** : décrire les faits et les points de vue, sans juger. Les sujets sensibles (colonisation, répressions, coups d'État, conflits ethniques ou religieux, crises récentes) sont traités avec respect et prudence.
3. **Court et vulgarisé** : 3 à 5 phrases par encart, compréhensibles par un lycéen.
4. **Séparer clairement le réel et le jeu** : « Ce qui s'est réellement passé » / « Dans votre partie ».
5. **Relecture** : les contenus sur Madagascar et les sujets sensibles sont signalés au propriétaire pour relecture avant publication.
6. **Personnages** : tous fictifs dans le jeu.
