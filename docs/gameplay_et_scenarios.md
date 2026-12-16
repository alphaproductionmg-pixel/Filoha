# 🎮 GAMEPLAY ET SCÉNARIOS — Vision de jeu de Filoha

> Document de conception (brouillon à valider par le propriétaire avant de le donner à l'IA).
> Objectif : un jeu **réaliste, crédible et prenant**, où chaque décision ressemble à une vraie décision de chef d'État.

---

## 1. LES 7 PILIERS DU GAMEPLAY

| # | Pilier | Ce que ça veut dire concrètement |
|---|---|---|
| 1 | **Pas de bon choix évident** | Chaque décision aide un groupe et en fâche un autre. Gouverner, c'est arbitrer. |
| 2 | **Les conséquences arrivent plus tard** | Baisser les impôts fait plaisir tout de suite ; le déficit arrive 1 an après. Construire des écoles coûte maintenant ; l'effet arrive dans 5 à 10 ans. |
| 3 | **Annoncer ≠ réaliser** | Avec beaucoup de corruption et une administration faible, une partie du budget « disparaît » et les réformes avancent lentement. |
| 4 | **On ne sait jamais tout** | Les statistiques et les sondages ont une marge d'erreur ; un ministre peu loyal peut cacher la vérité. |
| 5 | **Le pouvoir repose sur des piliers** | Peuple, armée, élites économiques, religieux, parti, partenaires étrangers. Si trop de piliers lâchent, on tombe. |
| 6 | **Chaque pays est unique** | Mentalité, histoire, institutions et crises propres (voir `docs/profils_pays.md`). |
| 7 | **Des histoires qui s'enchaînent** | Les événements ont une suite : une grève mal gérée devient une grève générale, puis une crise politique. |

---

## 2. LE DÉROULEMENT D'UN MOIS (boucle de jeu)

1. **📰 Briefing du matin** : le chef de cabinet résume la situation (3 à 5 points clés, alertes, sondage).
2. **🧠 Capital politique** : le joueur reçoit des points d'action selon sa popularité, son soutien au parlement et la stabilité.
3. **⚙️ Décisions** : budget, lois, nominations, diplomatie, armée. Chaque grande action **coûte du capital politique**, pour qu'on ne puisse pas tout réformer en même temps, comme dans la réalité.
4. **⚡ Événements** : 0 à 2 situations à gérer (crise, opportunité, demande d'un groupe).
5. **⏭️ Mois suivant** : le moteur calcule tout.
6. **📊 Rapport mensuel** : ce qui a changé et pourquoi (« La popularité baisse de 3 % à cause de la hausse du prix du riz »).

> **Règle d'or : le joueur doit toujours comprendre POURQUOI quelque chose s'est passé.**

---

## 3. MÉCANIQUES DE RÉALISME

### 3.1 Capital politique
- Il se gagne grâce à une popularité élevée, une victoire électorale, une crise bien gérée ou l'effet « lune de miel » en début de mandat.
- Il se dépense pour faire voter une loi, mener une réforme difficile, renvoyer un ministre puissant ou réprimer. À l’étape 09, les propositions, amendements, motions, outils constitutionnels et votes de budget ont des coûts distincts et le résultat d’un scrutin utilise un flux aléatoire dédié au Parlement, indépendant des autres simulations.
- **Lune de miel :** beaucoup de capital les 6 premiers mois, puis usure du pouvoir.

### 3.2 Délais et inertie
| Décision | Effet immédiat | Effet réel |
|---|---|---|
| Baisse d'impôts | Popularité ↑ | Déficit ↑ après 6 à 12 mois |
| Budget éducation ↑ | Coût | Éducation ↑ après 3 à 10 ans |
| Nouvelle centrale électrique | Coût et chantier | Électricité ↑ après 2 à 4 ans |
| Hausse des salaires publics | Popularité ↑ | Inflation ↑ après 6 à 18 mois |
| Lutte contre la corruption | Colère des élites | Recettes et confiance ↑ après 2 à 5 ans |

### 3.3 Capacité de l'État
- Chaque pays a une **capacité administrative** liée à la corruption, à l'éducation et aux infrastructures.
- Sur 100 investis, Madagascar peut n'en « réaliser » que 50 à 60, l'Allemagne 90 à 95.
- Améliorer l'État lui-même (anti-corruption, formation, numérique) devient une stratégie de long terme.

### 3.4 Information imparfaite
- Sondages avec marge d'erreur (± 3 points dans un pays riche, ± 8 dans un pays pauvre).
- Un ministre peu loyal peut présenter des chiffres embellis.
- Un institut de statistiques faible donne des données en retard.

### 3.5 Les piliers du pouvoir
Chaque pilier a une **satisfaction** et un **poids** qui dépend du pays :

| Pilier | Poids fort dans… | S'il lâche |
|---|---|---|
| Peuple / rue | France, Argentine, Madagascar | Manifestations, révolution, défaite électorale |
| Armée | Égypte, Madagascar, Nigeria | Coup d'État |
| Élites économiques | Russie, Brésil, Afrique du Sud | Fuite des capitaux, financement de l'opposition |
| Religieux | Arabie saoudite, Maroc, Égypte | Perte de légitimité |
| Parti / coalition | Chine, Allemagne, Japon, Inde | Renversement par son propre camp |
| Partenaires étrangers / FMI | Madagascar, Égypte, Argentine | Plus de prêts, crise de financement |
| Famille royale | Arabie saoudite, Maroc | Révolution de palais |

### 3.6 Promesses et crédibilité
- Pendant les campagnes et les crises, le joueur peut faire des promesses.
- Une promesse tenue fait monter la crédibilité ; une promesse oubliée la fait baisser, et à la longue la confiance s'effondre.

### 3.7 Répression : possible, mais jamais gratuite
- Ça marche à court terme **seulement si** l'armée et la police sont loyales.
- Coûts : libertés ↓, relations internationales ↓, sanctions possibles, risque de martyrs (la contestation repart plus fort).
- Le résultat dépend du pays (culture de contestation, attentes de liberté).

---

## 4. LES ÉVÉNEMENTS RÉALISTES

### 4.1 Règles d'écriture
1. Chaque événement s'inspire de **situations qui arrivent vraiment** dans ce type de pays.
2. Les choix proposés sont **ceux qu'un vrai gouvernement envisagerait** : négocier, céder, réprimer, gagner du temps, demander de l'aide, déléguer à un ministre.
3. **Aucun choix n'est parfait** : chaque option a un coût.
4. Le résultat peut être **incertain** : il dépend de la situation (loyauté de l'armée, état des finances…).
5. Les conséquences sont **multiples et parfois différées**.
6. Le texte est adapté au pays (noms de lieux, institutions, monnaie).

### 4.2 Les chaînes d'événements (exemple)
```
Grève des enseignants
 ├─ Céder → budget ↓, d'autres secteurs réclament aussi (médecins…)
 ├─ Négocier → 2 mois de discussions → accord partiel, ou échec
 └─ Refuser → grève qui dure
       ├─ Grève générale (si culture de contestation élevée)
       │    ├─ Céder tard → popularité ↓, crédibilité ↓
       │    └─ Envoyer les forces de l'ordre → victime ? → crise nationale
       └─ Le mouvement s'essouffle (si pays peu contestataire)
```

### 4.3 Les crises sur plusieurs mois (exemple : cyclone à Madagascar)
| Phase | Durée | Décisions |
|---|---|---|
| Alerte | 1 semaine avant | Évacuer (coût) ou attendre (risque) |
| Impact | Mois 1 | Bilan selon les infrastructures et l'évacuation |
| Urgence | Mois 1–2 | Aide d'urgence, demande d'aide internationale (France, UE, ONU, Chine…) |
| Distribution | Mois 2–4 | Risque de **détournement de l'aide** si la corruption est forte → scandale |
| Reconstruction | Mois 3–24 | Reconstruire à l'identique (moins cher) ou de façon résistante (plus cher) |

---

## 5. SCÉNARIOS « SITUATION RÉELLE 2026 »

> Chaque pays démarre au **1er janvier 2026** avec ses vrais défis.
> ⚠️ L'IA doit **vérifier chaque point** avec les sources les plus récentes avant de l'intégrer.
> Chaque scénario a des **objectifs** (facultatifs) qui donnent un but et un score d'« héritage ».

### 🇲🇬 Madagascar — « La Refondation »
- **Situation :** transition militaire depuis octobre 2025, après le mouvement Gen Z provoqué par les coupures d'eau et d'électricité. Une jeunesse impatiente, la SADC qui réclame un retour à l'ordre constitutionnel, une saison des cyclones qui commence.
- **Défis :** rétablir l'eau et l'électricité, lutter contre la corruption, organiser consultations, nouvelle constitution, référendum et élection (prévue en 2027), gérer la pression internationale.
- **Dilemme central :** respecter le calendrier de transition (et prendre le risque de perdre le pouvoir) ou le prolonger (sanctions, colère de la jeunesse, risque de nouvelle crise).
- **Objectifs :** électricité et eau en hausse nette · élection organisée à temps · popularité supérieure à 40 % · pas de famine dans le Grand Sud.

### 🇫🇷 France — « Sans majorité »
- **Situation :** Assemblée sans majorité, gouvernements fragiles, déficit et dette élevés, agences de notation vigilantes, présidentielle en 2027.
- **Défis :** faire voter un budget sans être renversé, réduire le déficit sans déclencher de mouvement social.
- **Dilemme :** réformes impopulaires (retraites, dépenses) ou laisser filer la dette.
- **Objectifs :** survivre jusqu'à la présidentielle · déficit en baisse · pas de crise sociale majeure.

### 🇺🇸 États-Unis — « L'année des midterms »
- **Situation :** polarisation extrême, élections de mi-mandat en novembre 2026, tensions commerciales, dette élevée.
- **Défis :** garder le Congrès, éviter un shutdown, gérer le coût de la vie.
- **Objectifs :** gagner les midterms · inflation sous 3 % · pas de shutdown.

### 🇨🇳 Chine — « Le ralentissement »
- **Situation :** crise immobilière, chômage des jeunes, population en baisse, rivalité commerciale avec les États-Unis, tensions autour de Taïwan, congrès du Parti en 2027.
- **Défis :** relancer la consommation, gérer la dette locale, garder le contrôle du Parti.
- **Objectifs :** croissance supérieure à 4 % · stabilité supérieure à 60 · arriver au congrès sans rival.

### 🇷🇺 Russie — « Économie de guerre »
- **Situation :** conflit avec l'Ukraine et sanctions (**état à vérifier**), inflation et taux d'intérêt élevés, manque de main-d'œuvre, dépendance aux hydrocarbures.
- **Défis :** financer l'État, garder le soutien des élites et des services de sécurité, éviter une mobilisation impopulaire.
- **Objectifs :** inflation sous 6 % · stabilité supérieure à 50 · relations améliorées avec au moins un grand partenaire.

### 🇧🇷 Brésil — « Année électorale »
- **Situation :** élections générales en octobre 2026, Congrès fragmenté, polarisation, taux d'intérêt très élevés, pression sur l'Amazonie.
- **Défis :** cadre budgétaire, inflation, sécurité, déforestation.
- **Objectifs :** gagner les élections · déforestation en baisse · inflation maîtrisée.

### 🇳🇬 Nigeria — « Après les réformes chocs »
- **Situation :** fin de la subvention du carburant et dévaluation du naira (2023), inflation très élevée, insécurité (Nord-Est et Nord-Ouest), élections générales début 2027.
- **Défis :** soulager les ménages sans revenir en arrière, sécurité, production de pétrole.
- **Objectifs :** inflation en forte baisse · enlèvements en recul · réélection.

### 🇮🇳 Inde — « La course à l'emploi »
- **Situation :** forte croissance mais emplois insuffisants pour les jeunes, tensions commerciales avec les États-Unis, rivalités avec la Chine et le Pakistan, mousson décisive pour l'agriculture.
- **Objectifs :** croissance supérieure à 6 % · chômage des jeunes en baisse · pas de conflit armé.

### 🇩🇪 Allemagne — « Relancer la machine »
- **Situation :** coalition gouvernementale, industrie (automobile, chimie) en difficulté, réarmement et investissements massifs, montée de l'extrême droite, débat sur le frein à l'endettement.
- **Objectifs :** sortir de la stagnation · garder la coalition · inflation sous 2,5 %.

### 🇯🇵 Japon — « Gouvernement fragile »
- **Situation :** majorité fragile ou coalition, retour de l'inflation (dont le prix du riz en 2025), vieillissement, tensions régionales.
- **Objectifs :** salaires réels en hausse · survivre à son propre parti · natalité en légère hausse.

### 🇿🇦 Afrique du Sud — « Le gouvernement d'unité nationale »
- **Situation :** coalition depuis 2024, électricité, chômage autour de 32 %, criminalité, relations tendues avec les États-Unis, élections locales à venir.
- **Objectifs :** fin des délestages · chômage en baisse · coalition maintenue.

### 🇲🇦 Maroc — « La génération qui demande des comptes »
- **Situation :** mouvement de jeunes GenZ 212 (2025) pour la santé et l'éducation, législatives en 2026, grands investissements (CAN, Coupe du monde 2030), sécheresse, dossier du Sahara.
- **Dilemme :** dépenses de prestige ou services publics.
- **Objectifs :** santé et éducation en hausse · stabilité élevée · réussite des grands événements.

### 🇪🇬 Égypte — « Sous perfusion »
- **Situation :** programme du FMI, dette lourde, revenus du canal de Suez touchés par la crise en mer Rouge, prix du pain, conflit à Gaza à la frontière.
- **Objectifs :** inflation en baisse · réserves de devises reconstituées · pas d'émeutes.

### 🇸🇦 Arabie saoudite — « Vision 2030 face au baril »
- **Situation :** prix du pétrole insuffisant pour équilibrer le budget, mégaprojets à revoir, Expo 2030 et Coupe du monde 2034 à préparer, rivalité et détente avec l'Iran.
- **Objectifs :** part du non-pétrolier en hausse · budget équilibré · emploi des Saoudiens en hausse.

### 🇦🇷 Argentine — « La thérapie de choc »
- **Situation :** austérité forte, inflation en baisse mais encore élevée, accords avec le FMI, peso fragile, syndicats puissants, présidentielle en 2027.
- **Dilemme :** continuer l'austérité (inflation ↓, colère sociale ↑) ou relâcher (popularité ↑, retour de l'inflation).
- **Objectifs :** inflation sous 20 % · pas de défaut · réélection.

---

## 6. FIN DE PARTIE ET HÉRITAGE

- **Score d'héritage** sur 5 axes : prospérité (PIB par habitant, pauvreté), développement humain (santé, éducation), stabilité, libertés, puissance internationale.
- **Épilogue écrit** à la manière d'un livre d'histoire, par exemple :
  *« Le président Rakoto restera dans l'histoire comme celui qui ramena l'électricité dans les villes, mais ne parvint pas à vaincre la corruption. Il quitta le pouvoir en 2031 après une défaite électorale… »*
- Plusieurs fins possibles : retraite honorable, défaite électorale, exil, prison, coup d'État, révolution, assassinat.
