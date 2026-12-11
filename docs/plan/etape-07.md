# Étape 07 — Événements (chaînes, crises sur plusieurs mois, mémoires historiques)

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres réels ci-dessous
> sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres et ne
> change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> Les lignes marquées **[réglage de jeu]** ne sont pas des données réelles : ce sont
> des limites d'équilibrage, à garder telles quelles.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Chaque mois, **0, 1 ou 2 situations réalistes** arrivent (crise, demande d'un
groupe, opportunité). Le joueur choisit parmi des réponses qu'un vrai
gouvernement envisagerait ; **aucune n'est gratuite**, certaines ont un **résultat
incertain**, et beaucoup ont **une suite** des mois plus tard.

## 1. Règle d'or : non-régression

1. Nouveau réglage `evenementsActifs` (vrai par défaut dans le jeu).
   **Avec `evenementsActifs = false`**, l'audit 10 ans × 15 pays « sans action » est
   **IDENTIQUE** (au centième) à l'audit de fin d'étape 06.
2. Les événements utilisent **leur propre flux de hasard** :
   `creerGenerateur(melangerSeed(seed, 'evenements') + tour)`.
   Le flux principal (sondage, économie) ne doit **jamais** être consommé par les
   événements. Même `seed` → mêmes événements, même après chargement (étape 06).
3. La règle des causes (étape 04) reste vraie : chaque effet d'événement est une
   cause nommée (ex. « Cyclone Fytia : −0,4 croissance »), la somme des causes =
   variation du mois (±0,05).

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/engine/events.ts` | tirage, conditions, probabilités, délais de réapparition, chaînes, crises en phases, résultat incertain, application des effets |
| `src/data/events_universels.json` | événements possibles dans tous les pays (conditions différentes selon le profil) |
| `src/data/events_pays/XXX.json` | 15 fichiers (MDG, FRA, USA, CHN, RUS, BRA, NGA, IND, DEU, JPN, ZAF, MAR, EGY, SAU, ARG) |
| `src/components/CarteEvenement.tsx` | carte de l'événement (style V4, positions dans le fichier de config unique) |
| `src/engine/__tests__/events.test.ts` | tests du §8 |

Tous les textes : **FR + EN**, clés dans les JSON (pas dans `fr.json`), jamais vides.

## 3. Format d'un événement (TypeScript + JSON)

```ts
interface Evenement {
  id: string;                       // ex. "cyclone_mdg"
  categorie: 'catastrophe' | 'economie' | 'politique' | 'social' | 'international' | 'securite' | 'personnel';
  pays?: string[];                  // absent = universel
  titre: NomTraduit;
  texte: NomTraduit;                // peut contenir {monnaie}, {capitale}, {parlement}, {ministre_xxx}
  conditions: ConditionsEvenement;  // §3a
  probabiliteMensuelle: number;     // 0–1, AVANT les multiplicateurs (§4)
  mois?: number[];                  // saisons (1 = janvier)
  delaiReapparitionMois: number;    // « cooldown »
  unique?: boolean;                 // une seule fois par partie
  majeur?: boolean;                 // compte dans la limite « 1 majeur par mois »
  phases?: PhaseCrise[];            // crises sur plusieurs mois (§5)
  choix: ChoixEvenement[];          // 2 à 4
  choixParDefaut: number;           // index appliqué si le joueur ne répond pas (audit, mode auto)
  contexteHistorique?: { texte: NomTraduit; source: string; dateVerification: string };
}

interface ChoixEvenement {
  texte: NomTraduit;
  coutCapital: number;              // multiplié par le multiplicateur de niveau (étape 04)
  coutTresorPctPib?: number;        // dépense ponctuelle en % du PIB
  effets: EffetsStats;              // immédiats
  effetsDifferes?: { dansMois: number; effets: EffetsStats; cause: NomTraduit }[];
  suite?: { evenementId: string; dansMois: [number, number]; probabilite: number }[];
  incertain?: ResultatIncertain;    // §6
  ministreConcerne?: string;        // utilisé à l'étape 08 (compétence)
}
```

### 3a. Conditions possibles (toutes optionnelles, toutes en ET)

`stat_min` / `stat_max` pour n'importe quelle statistique (`popularite`,
`inflation`, `tensions`, `corruption`, `soutienArmee`…), `type_systeme` (liste de
`TypeSystemePolitique`), `regime_actuel` (scénario), `mentalite_min` /
`mentalite_max` (champs de `profils_pays.json`, ex. `culture_contestation_min: 60`),
`budget_poste_variation_max` (étape 05, ex. éducation ≤ −10 %),
`evenement_passe` (id + délai), `drapeau` (marqueur posé par un choix).

## 4. Probabilités : toujours partir des données réelles

1. **Événements récurrents des profils** : utilise **exactement** les valeurs déjà
   présentes dans `profils_pays.json` → `evenements_recurrents` (mois +
   `probabilite_mensuelle`). Exemples : MDG cyclone 0,25/mois en janvier–mars ;
   FRA canicule 0,12 en juin–août ; JPN séismes 0,10/mois ; USA ouragans 0,15 en
   août–octobre ; ZAF délestages 0,15/mois. **Ne les change pas.**
2. **Mémoires historiques** : quand le déclencheur de
   `memoires_historiques[].declencheur` est atteint, applique ses multiplicateurs
   (ex. MDG `crises_place_13_mai` : `probabilite_manifestation_x 2.5` si
   `infrastructures ≤ 35`). Affiche son texte FR/EN dans le contexte historique.
3. **Multiplicateur de mentalité** pour les événements sociaux :
   `× (0,5 + culture_contestation / 100)` → de ×0,5 (0) à ×1,5 (100).
4. **Plafond** [réglage de jeu] : 2 événements par mois au maximum, dont 1
   « majeur » au maximum. Si plus d'événements sont tirés : garde les majeurs
   d'abord, puis la probabilité la plus forte ; les autres sont **perdus** (pas
   reportés).
5. Ordre de tirage stable (tri par `id`) pour que le même `seed` donne le même
   résultat.

## 5. Crises sur plusieurs mois : le cyclone à Madagascar (modèle à suivre)

Données réelles pour calibrer (à mettre en commentaire avec les sources) :

| Fait | Valeur | Source |
|---|---|---|
| Cyclones Fytia (31/01/2026) + Gezani (10/02/2026) | pertes = **3,4 % du PIB** ; > 632 000 personnes à aider ; 70 % des logements de Toamasina touchés | Banque mondiale, cité par Agence Ecofin, 08/07/2026 ; OCHA |
| 4 tempêtes de 2022 (Ana, Batsirai, Dumako, Emnati) | dégâts **658 M$ = 4,8 % du PIB** ; 455 000 déplacés ; 10 800 salles de classe détruites ; agriculture 42 % des pertes | Banque mondiale GRADE, rapport P178924, 07/07/2022 |
| Cyclone seul (Batsirai 2022) | ≈ **1 % du PIB**, 123 morts | Natural Hazards 2025 (OCHA, AON) |
| Effet moyen d'une tempête sur la croissance | **−0,1 à −0,2 point** l'année du choc ; tempête « centennale » **−0,5 point** ; le PIB reste sous la tendance 2 ans | FMI WP/26/106 (Nguyen, Raissi, Versailles, Zhang, 2026) |

Réglages de `cyclone_mdg` : `probabiliteMensuelle` 0,25 (profil), `mois` [1, 2, 3],
`delaiReapparitionMois` **1** (deux cyclones dans la même saison restent
possibles, comme Fytia et Gezani en 2026), `majeur` vrai.

Tirage de la gravité (au moment de l'impact) : ordinaire 70 % (dégâts 1 % du PIB),
fort 25 % (3,4 %), extrême 5 % (4,8 %). [réglage de jeu pour les parts ; les trois
niveaux de dégâts sont réels.]

| Phase | Moment | Choix | Effets |
|---|---|---|---|
| 1. Alerte | mois de l'événement | Évacuer (coût 0,05 % du PIB, capital 5) / Attendre | Évacuer : victimes ÷ 3 dans la phase 2 |
| 2. Impact | même mois | — (automatique) | infrastructures −(dégâts × 0,8) points ; croissance −0,15 (ordinaire), −0,3 (fort), −0,5 (extrême) étalé sur 12 mois ; agriculture → prix alimentaires (inflation +0,3 à +0,8 sur 6 mois, pondéré par `sensibilite_prix_alimentaires`) |
| 3. Urgence | mois 1–2 | Aide nationale (0,2 % du PIB) / Demander l'aide internationale (FRA, UE, ONU, CHN, Banque mondiale) / Les deux | aide internationale : trésor + (dégâts × 0,3) **mais** dépendance ↑ (flag pour l'étape 11) |
| 4. Distribution | mois 2–4 | Contrôle strict (capital 10) / Laisser faire | si laisser faire : risque de détournement = corruption / 100 → événement « scandale de l'aide » |
| 5. Reconstruction | mois 3–24 | À l'identique (dégâts × 0,5 du PIB, 12 mois) / Résistant (dégâts × 0,8, 24 mois) | résistant : gravité du prochain cyclone −1 niveau pendant 10 ans |

Chaque phase est une carte, avec sa cause dans le rapport « pourquoi ».

## 6. Résultat incertain

```
chanceSucces = base + Σ (facteur × (stat − 50) / 50)    // borné entre 0,05 et 0,95
```
Exemple « Envoyer les forces de l'ordre » : base 0,5 ; `soutienArmee` × 0,3 ;
`liberte` × −0,2 ; `culture_contestation` × −0,2. Le joueur voit
**« Risque : faible / moyen / élevé »** (Découverte : le pourcentage exact ;
Impitoyable : rien). Le tirage utilise le flux « evenements ».

## 7. Liste des 43 événements de l'étape

Chaque événement a 2 à 4 choix, chacun avec au moins **un effet négatif** (pilier 1).
Les effets chiffrés sur la popularité sont un **[réglage de jeu]** : ±1 à ±5 points
par choix, jamais plus de ±8 au total dans le mois.

### 7a. Universels (20)

| id | Condition principale | Choix (résumé) |
|---|---|---|
| `greve_enseignants` | budget éducation ≤ 0 % ou inflation > habituelle + 3 | Céder 20 % / Négocier 10 % (2 mois) / Refuser → chaîne §7c |
| `greve_medecins` | suite de `greve_enseignants` cédée (30 %, 1–3 mois) | idem |
| `scandale_ministre` | corruption ≥ 40 | Limoger (capital 10) / Couvrir (corruption +2, risque de presse) / Enquête indépendante |
| `manifestation_vie_chere` | inflation > habituelle + 3 | Baisser des taxes / Subventions / Ignorer |
| `penurie_carburant` | pays importateurs, Trésor < 2 mois | Importer d'urgence / Rationner / Hausser les prix |
| `crise_bancaire` | dette > tolérance marchés + 20 | Sauver la banque (1 % du PIB) / Laisser faire |
| `investisseur_etranger` | stabilité ≥ 50 | Accepter avec exonérations / Négocier / Refuser |
| `decouverte_ressource` | `unique` | Exploiter vite / Fonds souverain / Attendre une étude |
| `epidemie` | santé ≤ 45 | Confinement local / Campagne de vaccination / Minimiser |
| `secheresse` | pays agricoles (emploi agricole ≥ 20 %, §7d) | Aide aux agriculteurs / Importer / Rien |
| `inondations` | saison du pays | Aide d'urgence / Aide internationale |
| `canicule` | saison du pays | Plan canicule / Rien |
| `journaliste_arrete` | liberte ≤ 50 | Libérer / Procès / Silence |
| `rumeur_sante_president` | âge ≥ 65 | Démentir / Bulletin médical / Ignorer |
| `cyberattaque` | universel, 0,01/mois | Payer / Reconstruire / Accuser un pays |
| `refugies_frontiere` | voisin en crise | Accueillir / Fermer / Demander de l'aide |
| `sommet_international` | 2 fois par an | Y aller (capital 5) / Envoyer un ministre |
| `record_sportif` | positif | Fête nationale (coût) / Simple message |
| `criminalite_en_hausse` | criminalite ≥ 55 | Police renforcée / Prévention / Rien |
| `motion_parlement` | `parlement_peut_renverser` et soutienParlement ≤ 35 | Négocier / Remaniement / Passer en force |

### 7b. Par pays (23, au moins 1 par pays)

Les déclencheurs reprennent les profils. Contexte historique **obligatoire** pour
ceux-ci, avec la source ci-dessous.

| Pays | id | Contexte historique (source) |
|---|---|---|
| MDG | `cyclone_mdg` (§5) | Fytia et Gezani 2026, Banque mondiale |
| MDG | `delestages_jirama` | coupures d'eau et d'électricité, déclencheur du mouvement de septembre-octobre 2025 (TV5Monde, 21/10/2025) |
| MDG | `kere_grand_sud` | famine du Grand Sud (profil `kere_grand_sud`) |
| MDG | `dahalo_vols_zebus` | vols de zébus (profil) |
| MDG | `rassemblement_13_mai` | 1972, 1991, 2002, 2009, 2025 (mémoire `crises_place_13_mai`) |
| FRA | `greve_generale_fra` | culture de contestation (mémoire `culture_contestation_1789`) |
| FRA | `colere_agricole` | profil `colere_agricole` |
| FRA | `taxe_carburant_gilets_jaunes` | 2018 : hausse de la taxe carburant → mouvement des gilets jaunes (mémoire `gilets_jaunes_2018`) |
| USA | `ouragan_usa` | profil `ouragans` |
| USA | `fusillade_de_masse` | profil `fusillades_de_masse` |
| CHN | `faillite_promoteur` | profil `faillites_promoteurs` |
| RUS | `nouvelles_sanctions` | profil `nouvelles_sanctions` |
| BRA | `incendies_amazonie` | profil `incendies_amazonie` |
| NGA | `fin_subvention_carburant` | mai 2023 : prix de l'essence de 185 à environ 500–600 nairas le litre ; inflation de 22,4 % (mai 2023) à 28,9 % (décembre 2023) (NBS Nigeria) |
| NGA | `enlevement_de_masse` | profil `enlevements_de_masse` |
| IND | `prix_oignons` | mémoire `politique_des_oignons` |
| DEU | `crise_automobile` | profil `crise_automobile` |
| JPN | `seisme_japon` | profil `seismes` |
| ZAF | `delestages_eskom` | mémoire `delestages_2021_emeutes` |
| MAR | `genz_212` | mouvement GenZ 212 de 2025 (mémoire `genz_212_2025`) |
| EGY | `prix_du_pain` | émeutes du pain de 1977 (mémoire `emeutes_pain_1977`) |
| SAU | `choc_prix_petrole` | profil `choc_prix_petrole` (60,1 % des recettes publiques viennent du pétrole, tableau R de l'étape 05) |
| ARG | `crise_de_change` | mémoire `corralito_2001` |

### 7c. La chaîne « grève des enseignants » (modèle)

```
greve_enseignants
 ├─ Céder 20 %   → trésor −(masse salariale éducation × 0,2) ; 30 % : greve_medecins dans 1–3 mois
 ├─ Négocier 10 % → 2 mois → accord (chance 0,6 + effets de capacité de l'État) ou échec = Refuser
 └─ Refuser     → greve_longue (1 mois)
       ├─ si culture_contestation ≥ 60 : greve_generale (proba 0,5)
       │     ├─ Céder tard → popularité −, crédibilité − (flag pour l'étape 10)
       │     └─ Forces de l'ordre → incertain (§6) ; échec = « victime » → crise nationale
       └─ sinon : le mouvement s'essouffle (tensions −2 en 2 mois)
```
La masse salariale de l'éducation vient du poste Éducation de l'étape 05
(tableau D), jamais d'un chiffre inventé.

### 7d. Données réelles utiles aux conditions (Banque mondiale, consultée le 07/12/2026)

| Pays | Emploi agricole % (SL.AGR.EMPL.ZS, 2025) | Population urbaine % (SP.URB.TOTL.IN.ZS, 2025) | Internet % (IT.NET.USER.ZS) |
|---|---|---|---|
| MDG | 69,2 | 32,9 | 18,7 |
| FRA | 2,3 | 78,8 | 88,7 |
| USA | 1,5 | 80,2 | 94,7 |
| CHN | 21,7 | 66,3 | 91,6 |
| RUS | 5,1 | 75,3 | 94,4 |
| BRA | 7,6 | 88,2 | 84,5 |
| NGA | 33,5 | 63,8 | 41,2 |
| IND | 41,6 | 35,7 | 70,0 |
| DEU | 1,1 | 82,1 | 93,5 |
| JPN | 2,8 | 92,3 | 85,5 |
| ZAF | 5,4 | 63,8 | 78,4 |
| MAR | 27,9 | 63,1 | 91,2 |
| EGY | 17,5 | 42,9 | 74,6 |
| SAU | 2,5 | 84,6 | 100 |
| ARG | 7,0 | 92,4 | 89,7 |

Ajoute ces 3 colonnes dans `profils_pays.json` → `indicateurs_realisme`
(`emploi_agricole`, `population_urbaine`, `internet`), avec source et date.

## 8. Écran et interface

- La carte s'ouvre **en pause** (règle de l'étape 04). Titre, texte, image
  facultative, 2 à 4 boutons de choix. Sous chaque choix : coût en capital,
  coût en trésor, **risque** (§6). Bouton « Contexte historique » s'il existe.
- Effets différés affichés en clair : « Dans 6 mois : … ».
- Les événements passés vont dans **Dossiers** (12 derniers mois), avec le choix fait.
- Choix impossible (pas assez de capital ou de trésor) : grisé avec la raison.

## 9. Sauvegarde (étape 06)

Ajoute à `GameState` : `evenements: { enCours: EvenementEnCours[]; historique:
{ id; date; choix }[]; derniereApparition: Record<string, number>; drapeaux:
string[] }`. **Version de sauvegarde + 1** avec migration (anciennes parties →
listes vides). Le hasard n'est pas sauvegardé (recréé par `seed + tour`).

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : `evenementsActifs = false` → 15 pays × 120 mois identiques
   à l'audit de fin d'étape 06 (±0,01).
2. **Flux séparé** : avec événements actifs, le sondage du mois 1 à 120 est
   **identique** à celui sans événements (même seed) tant qu'aucun effet
   d'événement n'a touché la popularité (vérifier sur un pays sans événement au
   mois 1, ex. DEU).
3. **Fréquence cyclone MDG** : 1 000 parties × 120 mois, seed 1 à 1 000 → nombre
   moyen d'apparitions de `cyclone_mdg` compatible avec 0,25 × 3 mois × 10 ans
   moins l'effet du délai de réapparition : **entre 5,0 et 7,5**.
   Jamais en avril–décembre.
4. **Saisons** : FRA `canicule` jamais hors juin–août ; IND mousson jamais hors juin–septembre.
5. **Plafond** : jamais plus de 2 événements dans un mois, jamais 2 majeurs.
6. **Délai de réapparition et `unique`** respectés (15 pays × 1 000 parties).
7. **Mémoire** : MDG avec `infrastructures ≤ 35` → probabilité de manifestation
   × 2,5 (± 0,01).
8. **Chaîne** : refuser `greve_enseignants` en FRA (contestation 80) mène à
   `greve_generale` dans **40 à 60 %** des 1 000 parties ; en JPN (contestation
   faible) dans **0 %**.
9. **Cyclone extrême MDG** : infrastructures −3,8 ± 0,1 point à l'impact ;
   croissance annuelle −0,5 ± 0,05 point par rapport à sans événement.
10. **Incertain** : `chanceSucces` toujours entre 0,05 et 0,95.
11. **Pas de choix gratuit** : chaque choix de chaque événement a au moins un
    effet négatif ou un coût (test sur tous les JSON).
12. **Textes** : FR et EN non vides partout ; chaque événement par pays a un
    `contexteHistorique` avec `source` et `dateVerification`.
13. **Causes** : somme des causes = variation du mois (±0,05), 15 pays × 120 mois,
    événements actifs avec `choixParDefaut`.
14. **Déterminisme** : sauvegarder au mois 37, recharger → mêmes événements aux
    mois 38 à 120 que sans sauvegarde.

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) événements désactivés = baseline 06 ;
  (b) événements actifs avec `choixParDefaut` ; (c) actifs avec le choix le plus
  coûteux. Tableau dans le `JOURNAL.md` + nombre d'événements par pays et par
  catégorie.
- Captures d'écran 360×640 : une carte simple, une carte de crise (phase 3 du
  cyclone), un choix grisé.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
