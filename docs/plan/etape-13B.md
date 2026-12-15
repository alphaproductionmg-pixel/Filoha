# Étape 13B — Vie du dirigeant (santé, stress, agenda) et dauphin complet

> Partie 1 = §1–§8 ; partie 2 = §9–§15.

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.
>
> Cette étape suit l'étape 13 (élections, âge, fins de partie). Elle ajoute
> l'entretien du personnage (11 points validés par le propriétaire) et le
> système complet du dauphin (7 phases, exigences, pacte de transition).

---

## 0. Le but en une phrase

**Le pays fixe la base, le joueur fait la différence** : la durée de vie part
des vraies tables de l'OMS (étape 13), puis l'hygiène de vie, le stress, les
médecins et le repos la modifient ; et pour continuer après son dernier mandat,
le joueur prépare un **dauphin** qui deviendra son nouveau personnage.

## 1. Règle d'or : non-régression

1. Avec `vieDetailleeActive = false` et `dauphinActif = false`, l'audit 10 ans ×
   15 pays est **IDENTIQUE** (au centième) à celui de fin d'étape 13.
2. Hasard : flux `melangerSeed(seed, 'vie')` (déjà créé à l'étape 13) et
   `melangerSeed(seed, 'dauphin')`.
3. Les tables de l'OMS ne changent **jamais**, à aucun niveau de jeu.

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/sante_pays.ts` | données du §3 |
| `src/engine/sante.ts` | santé, stress, habitudes, risque (§4–§6) |
| `src/engine/agenda.ts` | rythmes de vie (§7) |
| `src/engine/dauphin.ts` | vivier, préparation, validation, campagne, passation (§9–§13) |
| `src/engine/pacte.ts` | exigences et pacte de transition (§14) |
| `src/screens/SanteDirigeant.tsx`, `Succession.tsx` | écrans |
| `src/engine/__tests__/sante.test.ts`, `dauphin.test.ts` | tests du §17 |

## 3. Données réelles par pays

| Pays | Hommes qui fument (%, 2024) | Médecins pour 1 000 habitants | Dépenses de santé (% du PIB) |
|---|---|---|---|
| MDG | 41,8 | 0,2 (2022) | 3,4 |
| FRA | 35,9 | 3,3 (2022) | 11,5 (2024) |
| USA | 20,0 | 3,7 (2022) | 16,7 |
| CHN | 44,2 | 3,1 (2022) | 5,9 |
| RUS | 35,4 | 5,1 (2022) | 7,0 |
| BRA | 15,4 | 2,4 (2023) | 9,7 |
| NGA | 5,8 | 0,4 (2023) | 4,2 |
| IND | 35,6 | 0,7 (2020) | 3,3 |
| DEU | 24,3 | 4,5 (2022) | 12,3 (2024) |
| JPN | 26,2 | 2,6 (2022) | 10,7 |
| ZAF | 39,0 | 0,8 (2022) | 8,9 |
| MAR | 23,8 | 0,7 (2021) | 6,1 |
| EGY | 49,6 | 0,7 (2020) | 4,9 |
| SAU | 25,8 | 3,4 (2023) | 5,7 |
| ARG | 27,1 | 5,1 (2023) | 10,3 |

Sources : Banque mondiale `SH.PRV.SMOK.MA`, `SH.MED.PHYS.ZS`,
`SH.XPD.CHEX.GD.ZS` (dernière valeur, 2023 sauf mention), API consultée le 07/12/2026.

**Études scientifiques utilisées (valeurs exactes)** :
- **Li et al., *Circulation*, 2018** : à 50 ans, un homme qui respecte les 5
  bonnes habitudes (jamais fumé, poids normal, activité physique ≥ 3,5 h par
  semaine, alimentation saine, alcool modéré) vit **12,2 ans de plus** qu'un
  homme qui n'en respecte aucune ; risque de décès 5 habitudes contre 0 :
  **rapport de risque 0,26**.
- **Jha et al., *NEJM*, 2013** : risque de décès d'un fumeur = **2,8 fois** celui
  d'un non-fumeur (hommes) ; il perd **plus de 10 ans** d'espérance de vie.
  Arrêter entre 25 et 34 ans fait gagner environ **10 ans**, entre 35 et 44 ans
  **9 ans**, entre 45 et 54 ans **6 ans**, entre 55 et 64 ans **4 ans**. Arrêter
  avant 40 ans supprime environ **90 %** de l'excès de risque ; vers 45–54 ans,
  environ **2/3**.

## 4. Les habitudes en multiplicateur de risque (méthode exacte)

On ne rajoute pas des années inventées : on **multiplie le risque mensuel de
l'étape 13** par un rapport de risque, **ramené à la moyenne du pays** (la table
de l'OMS est une moyenne qui contient déjà des fumeurs).

```
Tabac :
  RR_fumeur = 2,8   RR_jamais = 1
  RR_ancien = 1 + 1,8 × 0,10  (arrêt avant 40 ans)
            = 1 + 1,8 × 0,33  (arrêt à 40–54 ans)
            = 1 + 1,8 × 0,60  (arrêt à 55 ans ou plus) [réglage de jeu : Jha donne seulement « +4 ans »]
  moyennePays = p × 2,8 + (1 − p) × 1      (p = hommes qui fument, §3)
  multTabac = RR / moyennePays

Les 4 autres habitudes (poids, sport, alimentation, alcool) :
  les 5 habitudes ensemble = 0,26 (Li) et le tabac seul = 1 / 2,8
  → les 4 autres ensemble = 0,26 × 2,8 = 0,728
  → chacune = 0,728^(1/4) ≈ 0,9237 si elle est bonne (dans le code : `0.728 ** 0.25`, pas d'arrondi), 1 si elle est mauvaise
  [réglage de jeu : partage égal entre les 4 habitudes, Li ne donne pas le détail]
  moyenne de référence = 2 bonnes habitudes sur 4 [réglage de jeu]
  multHabitudes = h^(nombre de bonnes) / h^2   avec h = 0.728 ** 0.25
```

- `multVie = multTabac × multHabitudes × multSante (§5) × multSoins (§6)`.
- **Plafonds validés par le propriétaire** : l'effet total affiché reste entre
  **+8 ans et −15 ans** par rapport à la fin naturelle de la table (étape 13) ;
  si le calcul dépasse, on borne `multVie`.
- L'écran affiche « Espérance de vie du pays : X ans » et « Espérance de vie de
  votre dirigeant : Y ans » (Y calculé en appliquant `multVie` à la table).
- **Changer prend du temps** : une habitude qui change n'agit qu'après 12 mois de
  suite [réglage de jeu] ; arrêter de fumer = 3 étapes, avec rechute possible si
  le stress dépasse 70.

## 5. Santé (0–100) et stress (0–100)

| Jauge | Départ | Monte | Baisse | Effets |
|---|---|---|---|---|
| Santé | 100 − (âge − 40) × 0,5 − 5 par mauvaise habitude, bornée 40–95 [réglage de jeu] | repos, sport régulier, bons médecins, traitement réussi | stress > 70 pendant plusieurs mois, âge, mauvaises habitudes, maladie | < 40 : capital politique −1 par mois ; < 25 : absences, rumeurs, l'opposition parle d'« incapacité » |
| Stress | 30 | crises, guerre, popularité < 25, menace de coup ou de destitution, trop de travail | repos, vacances, famille, période calme, victoire électorale | > 70 pendant 3 mois : santé −1 par mois ; > 90 : risque d'événement grave (malaise) |

`multSante` (sur le risque de décès) **[réglage de jeu]** : santé 100 → × 0,5 ;
50 → × 1 ; 20 → × 3 ; interpolation linéaire entre ces points ; santé 0 → crise
médicale obligatoire.

## 6. Médecin, soins et secret médical

- **Médecin personnel** = personnage (comme un ministre) : compétence 1–5, coût,
  loyauté 0–100.
- **Bilans** : fréquents (détection tôt, petit risque de fuite à chaque visite) ou rares.
- **Maladie grave** : chance mensuelle = risqueMensuel (étape 13) × multVie × 3
  [réglage de jeu]. Détectée tôt (bilans fréquents, bon médecin) → guérison
  probable ; tard → risque × 3 pendant 12 mois.
- **Qualité des soins dans le pays** (`multSoins`) : départ selon les médecins
  pour 1 000 habitants du §3 ; ≥ 3 → × 0,9 ; 1 à 3 → × 1 ; < 1 → × 1,2
  [réglage de jeu]. Le budget Santé (étape 05) peut améliorer cet indice.
- **Se soigner à l'étranger** : soins au niveau × 0,9, mais popularité −5 (−10 si
  `mentalite.nationalisme` ≥ 70) et absence du pays : risque de coup × 1,5
  pendant ce mois [réglage de jeu].
- **Secret médical** : annoncer (popularité −3, parfois sympathie +2) ou cacher
  (chaque mois, risque de fuite = (100 − loyauté du médecin)/1000 + liberté de la
  presse/2000 [réglage de jeu]). Fuite → confiance −30, popularité −15, et
  l'opposition peut lancer la **procédure d'incapacité réelle** : USA, 25e
  amendement (vice-président + majorité du gouvernement) ; FRA, « empêchement »
  constaté par le Conseil constitutionnel (art. 7). Exemple réel : en France, le
  cancer d'un président a été caché de 1981 à 1992.

## 7. Agenda : un rythme de vie permanent (décision du propriétaire)

| Rythme | Travail | Repos | Sport | Famille | Effet |
|---|---|---|---|---|---|
| ⚖️ Équilibré (défaut) | 6 | 2 | 1 | 1 | stable |
| 🔥 Bourreau de travail | 8 | 1 | 0 | 1 | capital +1 par mois, stress +3 par mois |
| 🛡️ Mode crise | 9 | 1 | 0 | 0 | capital +2 par mois, stress +5 par mois |
| 🌿 Ressourcement | 5 | 3 | 1 | 1 | stress −4 par mois, santé +0,5 ; interdit pendant une crise grave |
| ✏️ Personnalisé | libre | libre | libre | libre | travail ≥ minimum obligatoire |

**[réglage de jeu]** pour tous les effets. Minimum de travail : 5, relevé à 7
pendant une crise (guerre, émeutes, catastrophe). Sous le minimum : « président
absent », popularité −2 par mois. Le sport ne compte comme « activité physique »
(§4) qu'après 12 mois avec au moins 1 créneau. Le rythme reste actif jusqu'à ce
que le joueur le change ; le jeu prévient quand il faut changer.

## 8. Repos, famille, sécurité (points 7 à 9)

- **Vacances** : courtes (stress −10) ou longues (stress −25, santé +2). Pendant
  une crise : scandale, popularité −8. Lieu luxueux ou à l'étranger dans un pays
  où la pauvreté (étape 10) dépasse 30 % : popularité −3 [réglage de jeu].
- **Famille** (choisie à la création : conjoint, enfants, avec un trait :
  soutien, ambition ou discrétion) : stress −1 par mois si elle est soutenue ;
  événements possibles (scandale, népotisme, menaces), au plus 1 par an.
- **Sécurité** : faible / normale / renforcée. Risque d'attentat mensuel =
  0,0002 × (1 + tensions/50) × (2 / 1 / 0,5 selon le niveau) [réglage de jeu].
  Coût du niveau renforcé : 0,01 % du PIB par an ; image « coupé du peuple » en
  démocratie (popularité −1).
- **Niveaux de jeu** : en Découverte, un attentat peut blesser mais jamais tuer,
  et la mort naturelle est toujours annoncée par 2 alertes médicales 6 à 12 mois
  avant ; en Impitoyable, l'écran montre des niveaux (« Excellente / Bonne /
  Fragile / Critique ») au lieu des chiffres.

## 9. Dauphin — phase 1 : le vivier

Candidats **fictifs** issus du gouvernement (étape 08) ou générés. Chacun a :
compétence, charisme, popularité, loyauté, ambition, réseau, intégrité (0–100),
âge et **les mêmes règles de vie** (âge minimum de la constitution, tables OMS),
ligne politique (continuité ou rupture).

Origines possibles selon le régime : ministre, Premier ministre ou
vice-président, chef du parti, militaire (si `role_politique_armee` ≥ 50),
membre de la famille (§15), figure nouvelle.

## 10. Phase 2 : préparer (2 à 5 ans)

| Action | Effet [réglage de jeu] | Risque |
|---|---|---|
| Poste clé | préparation +10, réseau +5 | ambition +5 |
| Mission (crise, sommet, grand projet) | popularité du dauphin +5 si réussite | échec : −5 |
| Partager le mérite | dauphin +3 | votre popularité −1 |
| Médiatiser | notoriété +5 | les rivaux l'attaquent |
| Tester discrètement | révèle sa vraie loyauté et son intégrité | s'il le découvre : loyauté −15 |

Jauge **préparation** 0–100 : < 40 → peu connu ; > 70 → crédible. Plus il est
fort, plus son ambition monte.

## 11. Phase 3 : annoncer (le dilemme du moment)

- **Tôt** (2 à 3 ans avant) : dauphin préparé, mais effet « canard boiteux » :
  capital −1 par mois jusqu'au vote [réglage de jeu].
- **Tard** (moins de 6 mois avant) : vous gardez le pouvoir, mais le dauphin est
  peu connu (−5 au score) et les rivaux réagissent à chaud.
- **Rivaux déçus** : selon loyauté et ambition, ils se rallient, boudent,
  sabotent ou **font scission** (cas réel : Mexique 1988). Compensation possible :
  poste, ambassade, promesse (coût en capital).

## 12. Phase 4 : la validation (procédures réelles)

| Pays | Qui valide | Règle dans le jeu |
|---|---|---|
| USA | primaires et caucus, puis convention du parti | réussite si popularité du dauphin dans le parti ≥ 50 [réglage de jeu] |
| FRA | pas de primaire obligatoire ; **500 parrainages d'élus** | réussite si réseau ≥ 30 |
| BRA | **convention du parti** (du 20 juillet au 5 août de l'année électorale) | réseau ≥ 40 |
| ARG | primaires (PASO, suspendues en 2025 : statut pour 2027 → `a_verifier`) | popularité dans le parti ≥ 50 |
| NGA | primaires du parti (délégués) ; **alternance Nord–Sud informelle** (pas dans la constitution) | malus −10 si le dauphin vient de la même région que vous |
| DEU, IND | le parti désigne le candidat ; changement possible **en cours de mandat** par un vote du Parlement | réseau ≥ 50 et soutien du groupe parlementaire |
| JPN | élection du président du PLD (députés et adhérents) | réseau ≥ 50 ; peut aussi arriver en cours de mandat |
| ZAF | **conférence élective de l'ANC** tous les 5 ans (prochaine en décembre 2027) | réseau ≥ 50 |
| CHN | congrès du Parti (2027-10, puis tous les 5 ans) ; norme informelle de retraite à 68 ans pour le Comité permanent | préparation ≥ 70 depuis au moins 5 ans et pilier Parti ≥ 60 |
| RUS, EGY | les élites (piliers armée, élites économiques, police de l'étape 10) | moyenne de ces piliers ≥ 60 |
| MAR | **Constitution, art. 43** : le fils aîné, sauf si le roi désigne un autre fils ; régence avant 18 ans (art. 44) | héritier automatique ; pas de campagne |
| SAU | **Conseil d'allégeance** (loi de 2006) : le roi propose jusqu'à 3 candidats ; le Conseil peut voter | réseau ≥ 60 |
| MDG | transition : règles de la future constitution → `a_verifier` | comme FRA en attendant |

Échec de la validation : le dauphin est écarté, un rival du parti devient candidat
(personnage du jeu, pas joué).

## 13. Phases 5 à 7 : campagne, passation, continuer

- **Campagne** : S_dauphin = 50 + 0,5 × (votre popularité − 50) + 0,3 ×
  (charisme − 50) + 0,2 × (compétence − 50) + campagne + usure + bruit
  [réglage de jeu] ; même mode de scrutin que l'étape 13. Le dauphin peut
  **prendre ses distances** (+3 au score si vous êtes impopulaire, loyauté −10).
- **Usure du parti** (seulement là où l'alternance par les urnes existe ;
  ailleurs, elle devient des tensions) : cas réels — le PRI mexicain a perdu en
  2000 après 71 ans ; l'ANC a perdu sa majorité absolue en 2024 après 30 ans.
- **Passation** : courte séquence écrite (cérémonie, dernier discours), puis
  l'ancien dirigeant choisit son rôle : retraite, sage, chef du parti, exil.
  « Gouverner dans l'ombre » sera un scénario spécial de l'étape 15.
- **Continuer** : le joueur **devient le dauphin** (nouvel âge, nouvelle santé,
  ses caractéristiques). Gardés : pays, lois, dettes, relations, crises,
  gouvernement (modifiable), promesses du parti. Nouvelle lune de miel, réduite
  de moitié si c'est la continuité du même parti [réglage de jeu].
- **Succession forcée** (mort ou incapacité, tableau de l'étape 13 §9) : si le
  dauphin préparé est le **successeur légal** (vice-président, prince héritier,
  chef élu par le parti), la partie continue avec lui ; sinon intérim, puis
  élection où le dauphin peut se présenter.

## 14. Exigences du dauphin et pacte de transition (validé)

- Une exigence au plus tous les 3 mois pendant la préparation, puis chaque mois
  pendant la campagne et la transition [réglage de jeu].
- 3 réponses : **Accepter** (loyauté +10, ambition +5 si c'est du pouvoir, coût
  pour vous), **Négocier** (issue selon son caractère), **Refuser** (loyauté −10 ;
  ambition ≥ 70 → risque de rupture).
- Exigences selon le caractère : ambitieux (postes, mains libres), idéaliste
  (réformes, refus du « sale travail »), corrompu (argent, protection), loyal
  (reconnaissance), militaire (budget de défense, services de sécurité).
- **Exigences illégales** : utiliser les moyens de l'État pour la campagne est
  interdit à Madagascar (Constitution de 2010, art. 46). Risque de scandale =
  liberté de la presse / 200 par mois [réglage de jeu].
- **Transition** (durée réelle de l'étape 13 §3) : coopérer (bonus d'héritage +5),
  bloquer (loyauté −20), nominations de dernière minute (cas réel : États-Unis
  1801, « juges de minuit »), « sale travail » à sa place (sa loyauté +15, votre
  héritage −5).
- **Pacte** (liste visible dans le journal) : l'ancien dirigeant peut demander
  une protection (cas réels : Russie 31/12/1999, premier décret de garanties pour
  l'ancien président ; révision russe de 2020 : immunité à vie des anciens
  présidents), ses réformes, des postes, la protection de sa famille, un rôle ;
  le dauphin peut demander les mains libres, son gouvernement, le départ de
  certains proches, le silence, des finances propres.
- **Après la passation, le pacte vous suit** : l'ancien dirigeant (joué par le
  jeu) réclame ce qui a été promis. Le rompre : popularité +5 chez ceux qui
  voulaient le changement, mais conflit avec ses fidèles (modèle réel : Angola 2017).

## 15. Dauphin de la famille (validé, avec conditions)

Possible seulement si : âge et conditions de la constitution respectés ;
validation du §12 réussie. Contre-pouvoirs forts (liberté ≥ 60) : popularité −10
(népotisme) ; contre-pouvoirs faibles : tensions avec les élites (pilier Élites −10)
[réglage de jeu]. Cas réels pour les textes : Argentine 2007, Gabon 2009, Togo 2005.
Monarchies : c'est déjà la règle (§12).

## 16. Sauvegarde

`sante`, `stress`, `habitudes`, `rythme`, `medecin`, `secretMedical`, `famille`,
`securite`, `dauphin`, `vivier`, `exigences`, `pacte`, `anciensDirigeants`.
Version + 1 ; migration : santé et stress de départ du §5, rythme « Équilibré »,
habitudes = 2 bonnes sur 4 et non-fumeur, pas de dauphin.

## 17. Tests obligatoires (Vitest)

1. **Non-régression** : vie détaillée et dauphin coupés → identique à la fin de l'étape 13 (±0,01).
2. **Tabac** : en NGA (p = 5,8 %), `multTabac` d'un fumeur entre 2,5 et 2,7 ; en
   EGY (p = 49,6 %), entre 1,45 et 1,55.
3. **Habitudes** : 4 bonnes contre 0 → rapport des multiplicateurs = 0,728 (±0,001).
4. **Plafonds** : effet total jamais au-delà de +8 ans ni en dessous de −15 ans (10 000 dirigeants).
5. **Moyenne** : 10 000 dirigeants FRA de 60 ans, habitudes moyennes (2 sur 4,
   tabagisme du pays), santé 50 → âge moyen de mort entre 82 et 86 ans (proche de
   l'étape 13 ; les soins français, × 0,9, l'allongent un peu).
6. **Agenda** : « Ressourcement » impossible pendant une guerre ; sous le minimum
   de travail → popularité en baisse.
7. **Validation** : MAR → héritier automatique ; USA → primaires ; CHN → refusé
   si préparation < 5 ans ; NGA → malus si même région.
8. **Continuer** : dauphin élu → le joueur a l'âge et la santé du dauphin, et la
   dette du pays est inchangée.
9. **Succession forcée** : USA, mort du président avec dauphin vice-président →
   la partie continue ; FRA → intérim puis élection.
10. **Découverte** : sur 10 000 parties, aucune mort sans 2 alertes avant.

## 18. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) tout coupé = baseline ; (b) dirigeant MDG fumeur
  de 65 ans en « Mode crise » permanent ; (c) dirigeant JPN de 45 ans, 5 bonnes
  habitudes ; (d) FRA : dauphin préparé, élu en 2032, la partie continue ;
  (e) USA : mort en cours de mandat avec vice-président dauphin. Tableau dans le
  `JOURNAL.md`.
- `a_verifier.md` : PASO en ARG pour 2027 ; règles MDG de la transition.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
