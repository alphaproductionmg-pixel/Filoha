# Étape 13 — Élections, fin de mandat, âge du dirigeant et fins de partie

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.
>
> Cette étape fait : les élections, les 4 choix de fin de mandat, l'âge et la mort
> naturelle, toutes les fins de partie, le score d'héritage, l'épilogue et la
> comparaison avec la réalité. L'étape **13B** fera ensuite la vie du dirigeant
> (santé, stress, agenda) et le dauphin complet.

---

## Précisions

Les précisions ci-dessous priment sur toute formulation contradictoire du plan. Elles sont celles des instructions de l’étape 13 partie 1.

- **P1 — Non-régression :** élections et âge désactivés, audit identique à la fin de l’étape 10 (et non à une étape ultérieure).
- **P2 — Partie 1 :** `electionsActives` et `ageActif` valent `false` par défaut dans une partie normale ; l’étape 13 partie 2 les activera avec les écrans. Les tests et audits les activent explicitement.
- **P3 — NGA :** conserver le scrutin présidentiel/Assemblée nationale en `2027-01`, investir le 29 mai 2027 ; gouverneurs le 6 février 2027. Source INEC : https://www.inecnigeria.org/elections/calendar. Signaler les deux dates dans `a_verifier.md` si une source diverge, sans changer la date de jeu.
- **P4 — Coup d’État :** avant l’étape 12, tirage mensuel sur `melangerSeed(seed, 'fins') + tour`, probabilité `rapport.risques.probaCoupDetat` (déjà ajustée par l’étape 10).
- **P5 — Révolution :** seule la condition `piliers.renverse` de l’étape 10 déclenche la fin ; ne pas utiliser le drapeau `risquesRenversement.revolution`.
- **P6 — Défaite militaire :** exposer et tester le code de fin par appel direct ; aucun déclenchement moteur avant l’étape 12.
- **P7 — Programme FMI :** jusqu’à l’étape 11, considérer MDG, EGY et ARG comme ayant un programme en cours pour l’exemption de faillite.
- **P8 — Fin de mandat :** les effets diplomatiques sont des fonctions vides `effetsRelationsFinMandat` jusqu’à l’étape 11. En interne, changement constitutionnel : liberté −10, contestation +15 ; refus : risque de coup ×3 et contestation +30.
- **P9 — Dauphin :** compétence ministérielle sur 1–10 ; appliquer `(compétence × 10 − 50)` dans le score.
- **P10 — Destitution :** scandale actif = événement `scandale_ministre` résolu au cours des six derniers mois.
- **P11 — CHN :** contrôle du pilier Parti au congrès d’octobre 2027 et à l’Assemblée de mars 2028, puis tous les cinq ans ; seuil de fin <30.
- **P12 — Découverte :** une mort tirée au mois M est reportée à M+12, avec alertes à M et M+6. Réaliste et Impitoyable conservent le mois M tiré.
- **P13 — Âge :** `President.age?`, 50 ans par défaut, âge forcé au départ MAR 62 / SAU 90 ; +1 chaque 12 tours.
- **P14 — Fin :** un état ayant `fin` ne progresse plus et retourne la raison `partie_terminee`. Mort monarchique : continuer avec l’héritier (MAR 22 ans, SAU 40 ans).
- **P15 — Données préparées :** copier `tables_vie.ts` et `realite_fmi.ts` tels quels ; comparer aux tableaux §§8 et 11b et documenter « 0 différence » ou détailler les écarts dans le journal.
- **P16 — Héritage :** le terme « relations » de l’axe Puissance vaut 0 avant l’étape 11.

## 0. Le but en une phrase

Les élections arrivent **aux vraies dates** avec les **vrais modes de scrutin** ;
chaque partie a **une fin** (élection perdue, coup d'État, révolution, faillite,
défaite militaire, renversement, mort de vieillesse, départ) ; l'écran de fin
donne un **score d'héritage sur 5 axes** et compare le joueur à la **réalité prévue par le FMI**.

## 1. Règle d'or : non-régression

1. Avec `electionsActives = false` et `ageActif = false`, l'audit 10 ans × 15 pays
   est **IDENTIQUE** (au centième) à celui de fin d'étape 12.
2. Hasard : flux séparés `melangerSeed(seed, 'elections')` et `melangerSeed(seed, 'vie')`.
3. Chaque fin de partie a **un code unique** et **au moins un test** (règle ✔️ d'AGENTS).

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/elections.ts` | calendrier, modes de scrutin, limites de mandats (§3, §4) |
| `src/data/tables_vie.ts` | tables de mortalité OMS du §8 |
| `src/data/succession.ts` | successeur légal et durée de transition (§9) |
| `src/data/realite_fmi.ts` | prévisions FMI du §11 |
| `src/engine/elections.ts` | sondages, campagne, vote, résultats |
| `src/engine/fin_mandat.ts` | les 4 choix (§6) |
| `src/engine/vie.ts` | âge, risque de décès (§8) |
| `src/engine/fins.ts` | détection des fins (§10) |
| `src/engine/heritage.ts` | score, épilogue, comparaison (§11) |
| `src/screens/Campagne.tsx`, `Resultats.tsx`, `FinDePartie.tsx` | écrans |
| `src/engine/__tests__/elections.test.ts`, `fins.test.ts` | tests du §13 |

## 3. Calendrier réel des élections (à partir de janvier 2026)

Corrige `scenarios.json` avec ce tableau. Les élections suivantes se calculent en
ajoutant la durée du mandat.

| Pays | Élection qui décide du dirigeant | Autres élections dans la période | Investiture (durée de transition) |
|---|---|---|---|
| MDG | présidentielle 2027-09 (après le référendum 2027-06) | — | environ 1 mois (2023 : vote le 16/11, investiture le 16/12) |
| FRA | présidentielle 2027-04 (2 tours) | législatives seulement si dissolution (étape 09) | environ 2 semaines (2022 : 2e tour le 24/04, investiture le 07/05) |
| USA | présidentielle 2028-11 | **mi-mandat 2026-11**, puis tous les 4 ans | 20 janvier suivant |
| CHN | Assemblée nationale populaire 2028-03 | **congrès du Parti 2027-10** | immédiate |
| RUS | présidentielle 2030-03 | Douma d'État 2026-09 | environ 2 mois (2024 : vote en mars, investiture le 07/05) |
| BRA | présidentielle 2026-10 (2 tours) | — | **5 janvier** suivant (nouvelle règle de l'amendement constitutionnel n° 111 de 2021, appliquée pour la première fois le 05/01/2027 ; Agência Brasil 26/10/2026) |
| NGA | présidentielle 2027-02 | — | 29 mai suivant |
| IND | législatives 2029-04 | — | environ 1 semaine (2024 : résultats le 04/06, prestation de serment le 09/06) |
| DEU | législatives 2029-02 [date exacte non fixée : 4 ans après février 2025] | — | vote du Bundestag après la coalition (2025 : élection le 23/02, chancelier élu le 06/05) |
| JPN | législatives (chambre basse) au plus tard 2030-02 | chambre haute 2028-07 | moins de 30 jours (2026 : vote le 08/02, Premier ministre réélu mi-février) |
| ZAF | législatives 2029-05 | — | environ 3 semaines (2024 : vote le 29/05, président élu par l'Assemblée le 14/06) |
| MAR | aucune pour le roi | législatives 2026-09, puis tous les 5 ans (2031-09) | — |
| EGY | présidentielle 2029-12 [date exacte non fixée : même calendrier qu'en décembre 2023] | — | environ 4 mois (avril suivant) |
| SAU | aucune | — | — |
| ARG | **présidentielle 2027-10** (et non « élection intermédiaire » : **à corriger** dans `scenarios.json`) | mi-mandat 2029-10 | 10 décembre suivant |

**Fait réel à connaître (JPN)** : la chambre basse a été dissoute le 23/01/2026 et
le vote a eu lieu le 08/02/2026 (CSIS, 09/02/2026). Dans le jeu, cette
dissolution **n'est pas imposée** : c'est le choix du joueur (action « Dissoudre »
de l'étape 09). Le vrai résultat sert seulement à la comparaison avec la réalité.

## 4. Limites de mandats (corrections réelles)

| Pays | Valeur actuelle dans le code | Valeur réelle à mettre | Règle réelle |
|---|---|---|---|
| USA | `2_consecutifs` | **`2_a_vie`** | 22e amendement : jamais plus de 2 élections |
| NGA | `2_consecutifs` | **`2_a_vie`** | Constitution de 1999 : pas de candidature après 2 élections |
| ZAF | `2_consecutifs` | **`2_a_vie`** | Constitution de 1996 : 2 mandats au maximum |
| MDG | `2_consecutifs` | **`2_a_vie`** | Constitution de 2010 : rééligible une seule fois (constitution suspendue : `a_verifier`) |
| EGY | `illimite` | **`2_a_vie`** | révision de 2019 : 2 mandats de 6 ans au maximum |
| RUS | `illimite` | **`2_a_vie`** | révision de 2020 : 2 mandats au maximum ; compteur remis à zéro pour le président en place en 2020 |
| FRA, BRA, ARG | `2_consecutifs` | inchangé | retour possible après une pause |
| CHN | `illimite` | inchangé | limite supprimée en mars 2018 |
| DEU, JPN, IND | `illimite` | inchangé | régime parlementaire |

**Règle de jeu au départ** : le joueur reprend le **mandat en cours** ; ce mandat
compte comme son **1er mandat** [réglage de jeu, pour que chaque pays offre une
réélection]. Mode libre (option) : aucune limite.

## 5. Le vote

### 5a. Score du camp du joueur (S, en % des voix des deux camps)
```
S = 50 + 0,8 × (popularité − 50) + campagne + usure + bruit
campagne ∈ [−5 ; +5]   usure = −2 par mandat consécutif du même camp au-delà du 1er
bruit : loi normale, écart-type 2 (flux 'elections')
```
**[réglage de jeu]**, borné 5–95.

### 5b. Mode de scrutin selon le pays (règles réelles, simplifiées)

| Mode | Pays | Règle dans le jeu |
|---|---|---|
| Direct à 2 tours | FRA, BRA, RUS, EGY, MDG | 1er tour : score = S × 0,62 [réglage de jeu, d'autres candidats prennent des voix] ; élu si > 50 %, sinon 2e tour décidé par S |
| Direct à 2 tours, seuils argentins | ARG | élu au 1er tour avec ≥ 45 %, ou ≥ 40 % et 10 points d'avance sur le 2e (Constitution de 1994) ; sinon 2e tour |
| Direct à 1 tour avec répartition | NGA | le plus de voix + au moins 25 % des voix dans les 2/3 des États (Constitution de 1999). Simplification : la condition des États est remplie si S ≥ 25 % ; sinon 2e tour |
| Grands électeurs | USA | 270 grands électeurs sur 538. Simplification : élu si S > 50 |
| Parlementaire, proportionnelle | ZAF (listes bloquées), DEU (seuil de 5 %) | sièges du camp = S % |
| Parlementaire, majoritaire à 1 tour | IND (543 circonscriptions) | **loi du cube** (Kendall et Stuart, 1950) : part des sièges = S³ / (S³ + (100 − S)³) |
| Parlementaire, mixte | JPN | 289 sièges par la loi du cube + 176 sièges à la proportionnelle |
| Parti unique | CHN | reconduit si le pilier « Parti » (étape 10) ≥ 30 et pas de crise des piliers ; sinon fin « Écarté par le Parti » |
| Élection contrôlée | RUS, EGY | gagnée sauf s'il y a une crise des piliers (étape 10). Score affiché = dernier score réel + (popularité − popularité de départ) / 2, borné 50–99 : **RUS 87,3 % (mars 2024)**, **EGY 89,6 % (décembre 2023)**. Avec une crise des piliers : élection contestée, la rue se mobilise (étape 10) |
| Monarchie | MAR, SAU | pas de vote pour le roi ; au MAR, les législatives changent seulement `soutienParlement` |

- **Après une législative** : `soutienParlement` = part des sièges du camp
  (lien avec l'étape 09). Sous 50 % en régime parlementaire, il faut une
  coalition (étape 09), sinon fin « Renversé par le Parlement ».
- **Mi-mandat USA** : même calcul, avec S − 2 [réglage de jeu]. Fait réel : le
  parti du président a perdu des sièges à la Chambre dans **18 des 20 mi-mandats
  de 1946 à 2022**.

### 5c. Sondages et campagne
- Sondages **chaque mois pendant les 6 mois avant le vote**, avec la marge
  d'erreur de l'étape 04 (jamais la vraie valeur de S).
- **Campagne** (écran Campagne, les 6 derniers mois) :
  - dépenser de l'argent : +1 par 0,05 % du PIB, au maximum +2 ;
  - meetings : +0,5 chacun, coût 5 de capital, au maximum 4 ;
  - promesses : système de l'étape 10 (à tenir après) ;
  - **débat** avec 3 choix de réponse (+2, 0, −2 selon le choix et le profil du
    pays) — seulement là où les débats télévisés existent vraiment : FRA, USA,
    BRA, ARG (débat obligatoire par la loi depuis 2016).
  - Total de la campagne borné à ±5 [réglage de jeu].
- **Écran Résultats** : décompte animé des voix (ou des sièges), puis le résultat.

## 6. Fin du dernier mandat : les 4 choix (décision du propriétaire)

Quand le dernier mandat autorisé se termine, un écran propose :

| Choix | Effet dans le jeu |
|---|---|
| 🕊️ **Partir dignement** | fin « Départ volontaire », bonus d'héritage +10 en Stabilité |
| 👤 **Soutenir un dauphin** | version simple dans cette étape : choisir un ministre (étape 08) ; il fait campagne avec S_dauphin = 50 + 0,5 × (popularité − 50) + 0,2 × (compétence − 50) + bruit [réglage de jeu]. **S'il gagne, la partie continue avec lui** (nouveau personnage, même pays). La version complète vient à l'étape 13B. |
| 📜 **Changer la constitution** | chance de réussite = §6a ; en cas de réussite, un nouveau mandat devient possible |
| ⚠️ **Refuser de partir** | §6b |

### 6a. Changer la constitution (cas réels)
| Pays | Chance de base [réglage de jeu] | Cas réel qui justifie le niveau |
|---|---|---|
| USA | 0 % (impossible) | amendement : 2/3 des deux chambres puis 3/4 des États |
| FRA, DEU, JPN, IND, BRA, ARG, ZAF | 10 % | contre-pouvoirs forts |
| NGA | 15 % | le Sénat a rejeté le 3e mandat en mai 2006 |
| MDG | 30 % | nouvelle constitution en préparation |
| EGY | 70 % | révision approuvée par référendum en 2019 (88,8 % de oui) |
| RUS | 80 % | révision approuvée en juillet 2020 (77,9 % de oui) |
| CHN | 90 % | limite supprimée par l'Assemblée en mars 2018 (2 958 pour, 2 contre) |

Chance finale = base × (soutienParlement / 50), bornée 0–95 % ; 0 % reste 0 %.
Coût : référendum 30 ou révision 50 de capital (étape 09). Effets : libertés
−10, contestation +15, relations −10 avec les pays de l'UE et les USA
(étape 11) [réglage de jeu]. Échec : popularité −10.

### 6b. Refuser de partir
- Report des élections ou refus de reconnaître la défaite.
- Risque de coup d'État × 3 (étape 12), contestation +30, sanctions de l'UE et
  des USA (étape 11), suspension de l'UA pour un pays africain.
- Cas réels pour les textes (sans nommer les personnes) : Côte d'Ivoire
  2010–2011 (crise après le 2e tour), Gambie 2016–2017 (intervention de la CEDEAO).

## 7. Âge à la création du dirigeant (constitution uniquement)

| Pays | Poste | Âge minimum | Source |
|---|---|---|---|
| CHN | Président | 45 | Constitution, art. 79 |
| EGY | Président | 40 | Constitution, art. 141 |
| USA | Président | 35 | Constitution, art. II |
| BRA | Président | 35 | Constitution, art. 14 |
| NGA | Président | 35 | Constitution, section 131 (abaissé de 40 à 35 en 2018) |
| MDG | Président | 35 | Constitution de 2010 (suspendue : `a_verifier`) |
| RUS | Président | 35 | Constitution |
| ARG | Président | 30 | Constitution, art. 89 et 55 |
| IND | Premier ministre | 25 | membre de la Lok Sabha |
| JPN | Premier ministre | 25 | membre de la Diète |
| FRA | Président | 18 | Code électoral |
| DEU | Chancelier | 18 | Loi fondamentale |
| ZAF | Président | 18 | membre de l'Assemblée nationale |
| MAR | Roi | héréditaire | âge réel du roi au départ : **62 ans** ; héritier : 22 ans ; régence avant 18 ans (Constitution, art. 44) |
| SAU | Roi | héréditaire | âge réel du roi au départ : **90 ans** ; prince héritier : 40 ans |

- Aucun bonus ni malus d'âge inventé. Le bouton « hasard » choisit un âge entre
  le minimum et 75 ans.
- **Aucun vrai dirigeant n'est nommé** : seuls les âges réels des monarques sont utilisés.

## 8. Âge, espérance de vie et mort naturelle (tables réelles de l'OMS)

**Tables de mortalité des hommes, 2023** (OMS, Global Health Observatory :
`LIFE_0000000030` = probabilité de mourir dans les 5 ans, `LIFE_0000000035` =
années restantes ; API consultée le 07/12/2026). Le personnage est un homme.

Probabilité de mourir dans les 5 ans (nqx) :

| Pays | 30–34 | 35–39 | 40–44 | 45–49 | 50–54 | 55–59 | 60–64 | 65–69 | 70–74 | 75–79 | 80–84 | 85+ |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| MDG | 0,018 | 0,023 | 0,030 | 0,040 | 0,054 | 0,074 | 0,115 | 0,164 | 0,247 | 0,328 | 0,513 | 1 |
| FRA | 0,004 | 0,006 | 0,008 | 0,013 | 0,020 | 0,031 | 0,049 | 0,073 | 0,102 | 0,150 | 0,241 | 1 |
| USA | 0,011 | 0,013 | 0,016 | 0,020 | 0,029 | 0,042 | 0,062 | 0,087 | 0,122 | 0,179 | 0,288 | 1 |
| CHN | 0,006 | 0,008 | 0,011 | 0,017 | 0,028 | 0,043 | 0,069 | 0,106 | 0,171 | 0,257 | 0,419 | 1 |
| RUS | 0,028 | 0,032 | 0,048 | 0,057 | 0,068 | 0,087 | 0,126 | 0,170 | 0,233 | 0,277 | 0,395 | 1 |
| BRA | 0,013 | 0,014 | 0,018 | 0,024 | 0,034 | 0,049 | 0,069 | 0,103 | 0,148 | 0,223 | 0,334 | 1 |
| NGA | 0,012 | 0,016 | 0,021 | 0,029 | 0,042 | 0,060 | 0,099 | 0,148 | 0,233 | 0,323 | 0,496 | 1 |
| IND | 0,013 | 0,016 | 0,021 | 0,030 | 0,050 | 0,071 | 0,097 | 0,117 | 0,185 | 0,307 | 0,502 | 1 |
| DEU | 0,003 | 0,005 | 0,008 | 0,012 | 0,020 | 0,032 | 0,055 | 0,086 | 0,128 | 0,189 | 0,299 | 1 |
| JPN | 0,003 | 0,004 | 0,006 | 0,009 | 0,015 | 0,024 | 0,038 | 0,061 | 0,104 | 0,150 | 0,246 | 1 |
| ZAF | 0,033 | 0,041 | 0,052 | 0,062 | 0,080 | 0,101 | 0,146 | 0,196 | 0,258 | 0,331 | 0,416 | 1 |
| MAR | 0,008 | 0,009 | 0,012 | 0,016 | 0,025 | 0,038 | 0,063 | 0,097 | 0,155 | 0,238 | 0,393 | 1 |
| EGY | 0,006 | 0,010 | 0,012 | 0,016 | 0,036 | 0,058 | 0,111 | 0,195 | 0,260 | 0,417 | 0,622 | 1 |
| SAU | 0,004 | 0,005 | 0,007 | 0,011 | 0,017 | 0,027 | 0,045 | 0,088 | 0,123 | 0,176 | 0,313 | 1 |
| ARG | 0,007 | 0,008 | 0,012 | 0,017 | 0,028 | 0,045 | 0,072 | 0,114 | 0,172 | 0,249 | 0,371 | 1 |

Années de vie restantes au début de la tranche (ex) :

| Pays | 30 | 35 | 40 | 45 | 50 | 55 | 60 | 65 | 70 | 75 | 80 | 85 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| MDG | 40,4 | 36,1 | 31,9 | 27,8 | 23,8 | 20,0 | 16,4 | 13,2 | 10,3 | 7,9 | 5,5 | 3,7 |
| FRA | 50,8 | 46,0 | 41,2 | 36,5 | 32,0 | 27,6 | 23,4 | 19,5 | 15,8 | 12,3 | 9,0 | 6,1 |
| USA | 47,9 | 43,4 | 39,0 | 34,6 | 30,2 | 26,0 | 22,1 | 18,4 | 14,9 | 11,6 | 8,6 | 6,1 |
| CHN | 46,3 | 41,6 | 36,9 | 32,3 | 27,8 | 23,5 | 19,5 | 15,7 | 12,3 | 9,3 | 6,6 | 4,6 |
| RUS | 38,9 | 35,0 | 31,1 | 27,5 | 24,0 | 20,6 | 17,3 | 14,4 | 11,9 | 9,7 | 7,5 | 5,8 |
| BRA | 45,8 | 41,4 | 36,9 | 32,6 | 28,3 | 24,2 | 20,4 | 16,7 | 13,3 | 10,2 | 7,4 | 4,9 |
| NGA | 42,4 | 37,9 | 33,5 | 29,1 | 24,9 | 20,9 | 17,1 | 13,7 | 10,6 | 8,0 | 5,7 | 3,8 |
| IND | 42,6 | 38,1 | 33,7 | 29,3 | 25,2 | 21,4 | 17,8 | 14,5 | 11,0 | 8,0 | 5,4 | 3,3 |
| DEU | 49,6 | 44,7 | 39,9 | 35,2 | 30,6 | 26,2 | 21,9 | 18,1 | 14,5 | 11,3 | 8,4 | 5,9 |
| JPN | 51,8 | 47,0 | 42,2 | 37,4 | 32,7 | 28,2 | 23,8 | 19,6 | 15,7 | 12,3 | 9,0 | 6,1 |
| ZAF | 36,9 | 33,1 | 29,4 | 25,9 | 22,4 | 19,2 | 16,1 | 13,4 | 11,0 | 9,0 | 7,2 | 5,6 |
| MAR | 46,9 | 42,3 | 37,7 | 33,1 | 28,6 | 24,3 | 20,1 | 16,3 | 12,8 | 9,7 | 6,9 | 4,8 |
| EGY | 42,2 | 37,4 | 32,7 | 28,1 | 23,5 | 19,3 | 15,4 | 12,0 | 9,2 | 6,6 | 4,6 | 2,9 |
| SAU | 49,8 | 44,9 | 40,2 | 35,4 | 30,8 | 26,3 | 21,9 | 17,9 | 14,3 | 11,0 | 7,8 | 5,2 |
| ARG | 46,4 | 41,7 | 37,0 | 32,4 | 28,0 | 23,7 | 19,7 | 16,0 | 12,8 | 9,9 | 7,4 | 5,2 |

Pour les âges sous 30 ans (IND, JPN, FRA, DEU, ZAF), utiliser la tranche 30–34.

Règles :
```
risqueMensuel = 1 − (1 − nqx(tranche d'âge))^(1/60)        (calcul exact, pas un réglage)
finNaturelleAffichée = âge + ex (interpolation linéaire entre deux tranches)
```
- 85 ans et plus : nqx = 1 sur une tranche ouverte → utiliser `risqueMensuel = 1 / (12 × ex(85))`.
- **Âge maximal absolu : 100 ans** → fin « Mort de vieillesse » obligatoire.
- Écran de création : « Carrière possible : environ X ans » = ex à l'âge choisi.
- **Niveaux de jeu** (décision du propriétaire) : en Découverte, pas de mort
  surprise (2 alertes médicales, 6 à 12 mois avant) ; en Réaliste et
  Impitoyable, vraies probabilités. Les tables ne changent jamais.
- La santé et le stress modifieront ce risque à l'étape 13B ; ici, multiplicateur = 1.

## 9. Succession légale (en cas de mort ou d'incapacité)

| Pays | Qui remplace le dirigeant | Ensuite |
|---|---|---|
| USA, BRA, ARG, NGA | le vice-président | il finit le mandat |
| CHN | le vice-président (État) ; le Parti choisit le chef | — |
| FRA | le président du Sénat assure l'intérim | élection sous 20 à 35 jours |
| RUS | le Premier ministre assure l'intérim | élection sous 3 mois |
| EGY | le président de la Chambre des représentants assure l'intérim | élection sous 90 jours |
| MDG | Constitution de 2010 : le président du Sénat (transition en cours : `a_verifier`) | élection |
| DEU | le vice-chancelier assure l'intérim | le Bundestag élit un chancelier |
| JPN | le gouvernement démissionne | la Diète désigne un Premier ministre |
| IND | le parti majoritaire choisit un chef | le président de l'Inde le nomme |
| ZAF | le vice-président assure l'intérim | l'Assemblée élit un président sous 30 jours |
| MAR | l'héritier (fils aîné, sauf autre fils désigné : art. 43) | régence s'il a moins de 18 ans (art. 44) |
| SAU | le prince héritier, validé par le Conseil d'allégeance (loi de 2006) | — |

Dans cette étape, la mort donne la fin « Mort au pouvoir » avec épilogue.
**Exception monarchies (MAR, SAU)** : la partie continue avec l'héritier (âge
du §7). L'étape 13B ajoutera la continuation avec un dauphin préparé.

## 10. Les fins de partie (une par code)

| Code | Déclencheur | Lien |
|---|---|---|
| `defaite_electorale` | le camp du joueur perd (§5) | 13 |
| `renverse_parlement` | motion de censure ou coalition perdue (étape 09) ; DEU : vote de défiance constructif | 09 |
| `destitution` | USA : Chambre à la majorité puis Sénat aux 2/3 ; BRA : 2/3 des députés puis 2/3 des sénateurs (cas réels : 1992, 2016) ; possible seulement si `soutienParlement` < 33 et scandale actif (étape 10) | 09, 10 |
| `coup_etat` | coup réussi (étape 12) | 12 |
| `revolution` | piliers ≥ 66 % en crise pendant 3 mois (étape 10) | 10 |
| `ecarte_par_parti` | CHN : pilier Parti < 30 au congrès ou à l'Assemblée | 10 |
| `faillite` | défaut de paiement : trésor < 0 **et** intérêts > 30 % des recettes pendant 12 mois **et** aucun programme FMI (étape 11) [réglage de jeu]. Découverte : avertissement et FMI proposé, pas de fin | 03C, 11 |
| `defaite_militaire` | guerre perdue avec `score = −6` (étape 12) | 12 |
| `depart_volontaire` | choix 1 du §6, ou démission | 13 |
| `mort_au_pouvoir` | mort naturelle (§8) | 13 |
| `mort_de_vieillesse` | 100 ans atteints | 13 |
| `abdication` | MAR, SAU : le roi abdique pour l'héritier (la partie peut continuer avec lui) | 13 |

## 11. Écran de fin : héritage, épilogue, comparaison avec la réalité

### 11a. Score d'héritage sur 5 axes (0–100 chacun) [réglage de jeu]
| Axe | Calcul |
|---|---|
| Prospérité | 50 + 10 × (croissance moyenne du joueur − croissance moyenne prévue par le FMI pour les mêmes années) |
| Développement humain | 50 + (santé + éducation à la fin − au départ) / 2 |
| Stabilité | 50 + (stabilité fin − départ) ; +10 pour un départ volontaire ; −20 pour coup, révolution ou refus de partir |
| Libertés | 50 + (liberté fin − départ) |
| Puissance | 50 + (puissanceMilitaire fin − départ) / 2 + (relations moyennes fin − départ) / 4 |
Chaque axe est borné 0–100 ; score total = moyenne des 5.

### 11b. Prévisions réelles du FMI (WEO, DataMapper, consulté le 07/12/2026)

Croissance du PIB réel (%) :

| Pays | 2026 | 2027 | 2028 | 2029 | 2030 | 2031 |
|---|---|---|---|---|---|---|
| MDG | 3,8 | 4,5 | 4,6 | 4,7 | 4,8 | 4,8 |
| FRA | 0,4 | 0,7 | 1,2 | 1,1 | 1,1 | 1,1 |
| USA | 2,3 | 2,3 | 2,1 | 1,9 | 1,8 | 1,8 |
| CHN | 4,5 | 4,0 | 4,0 | 3,7 | 3,3 | 3,3 |
| RUS | 0,9 | 0,9 | 1,0 | 1,0 | 1,0 | 1,0 |
| BRA | 2,2 | 1,9 | 2,4 | 2,5 | 2,5 | 2,5 |
| NGA | 4,2 | 4,3 | 4,1 | 4,2 | 4,2 | 4,2 |
| IND | 7,0 | 7,0 | 6,9 | 6,9 | 6,8 | 6,8 |
| DEU | 1,3 | 1,1 | 1,1 | 0,9 | 0,7 | 0,6 |
| JPN | 0,7 | 0,7 | 0,6 | 0,6 | 0,6 | 0,6 |
| ZAF | 1,0 | 1,3 | 1,5 | 1,7 | 1,8 | 1,8 |
| MAR | 4,5 | 4,2 | 4,4 | 4,4 | 4,1 | 4,0 |
| EGY | 5,1 | 4,7 | 5,0 | 5,5 | 4,8 | 4,8 |
| SAU | −3,3 | 7,9 | 4,8 | 3,4 | 3,5 | 3,6 |
| ARG | 2,1 | 3,5 | 4,2 | 3,8 | 3,3 | 3,0 |

Inflation (%) :

| Pays | 2026 | 2027 | 2028 | 2029 | 2030 | 2031 |
|---|---|---|---|---|---|---|
| MDG | 8,4 | 8,0 | 6,5 | 6,0 | 5,5 | 5,0 |
| FRA | 2,4 | 2,2 | 1,9 | 1,9 | 1,9 | 1,8 |
| USA | 3,6 | 2,8 | 2,1 | 1,9 | 1,9 | 1,9 |
| CHN | 1,0 | 1,4 | 1,6 | 1,9 | 2,0 | 2,0 |
| RUS | 6,1 | 4,8 | 4,0 | 4,0 | 4,0 | 4,0 |
| BRA | 4,4 | 4,1 | 3,1 | 3,0 | 3,0 | 3,0 |
| NGA | 15,6 | 14,7 | 13,3 | 11,5 | 10,5 | 10,0 |
| IND | 5,0 | 4,4 | 3,9 | 4,0 | 4,0 | 4,0 |
| DEU | 2,7 | 3,1 | 2,0 | 2,1 | 2,1 | 2,1 |
| JPN | 2,0 | 2,6 | 2,0 | 2,0 | 2,0 | 2,0 |
| ZAF | 4,4 | 3,9 | 3,3 | 3,0 | 3,0 | 3,0 |
| MAR | 0,9 | 1,4 | 1,7 | 2,0 | 2,0 | 2,0 |
| EGY | 13,3 | 14,8 | 8,9 | 6,5 | 5,8 | 5,4 |
| SAU | 1,9 | 2,2 | 2,0 | 2,0 | 2,0 | 2,0 |
| ARG | 32,5 | 21,2 | 14,8 | 9,6 | 7,5 | 7,5 |

Après 2031 : garder la valeur de 2031. L'écran affiche « Vous » contre
« Prévision du FMI », sans nommer ni montrer de vrai dirigeant.

### 11c. Épilogue
- 3 paragraphes écrits comme un livre d'histoire, choisis selon le niveau de
  chaque axe (bas, moyen, haut) et le code de fin : 5 axes × 3 niveaux + 12 fins
  = au moins 27 textes en français et en anglais (fichiers de traduction).
- Écran de fin : cause, durée au pouvoir, score total et 5 axes, meilleures et
  pires statistiques, comparaison FMI, bouton « Rejouer ».

## 12. Sauvegarde

`calendrierElections`, `mandatsEffectues`, `campagne`, `resultatsElections`,
`age`, `dateNaissance`, `fin` (code, date). Version + 1 ; migration :
`mandatsEffectues = 1`, âge = âge choisi à la création (ou 50 si absent [réglage de jeu]).

## 13. Tests obligatoires (Vitest)

1. **Non-régression** : élections et âge coupés → identique à la fin de l'étape 12 (±0,01).
2. **Calendrier** : BRA vote en 2026-10 et investiture le 2027-01-05 ; ARG 2027-10
   est une présidentielle ; USA mi-mandat 2026-11 puis présidentielle 2028-11 ;
   RUS 2030-03 ; aucune élection du dirigeant pour MAR et SAU.
3. **Limites** : USA, NGA, ZAF, MDG, EGY, RUS = `2_a_vie` ; FRA, BRA, ARG = `2_consecutifs`.
4. **Vote** : ARG avec 41 % et 11 points d'avance → élu au 1er tour ; avec 41 %
   et 9 points → 2e tour. IND avec S = 55 → part des sièges entre 64 et 66 %.
5. **Élection contrôlée** : RUS sans crise des piliers → gagnée sur 1 000 tirages.
6. **Constitution** : USA → toujours refusé ; CHN avec `soutienParlement` 100 → ≥ 90 % de réussite sur 1 000 tirages.
7. **Âge** : création CHN à 44 ans refusée, à 45 acceptée ; ARG à 30 acceptée ;
   risque mensuel à 62 ans en NGA ≈ 1 − (1 − 0,099)^(1/60) (±0,0001).
8. **Vie** : sur 10 000 dirigeants FRA de 60 ans, âge moyen de mort entre 82 et 85 ans
   (60 + 23,4 attendu) ; personne ne dépasse 100 ans.
9. **Fins** : chacun des 12 codes du §10 est déclenché par au moins un test.
10. **Héritage** : croissance du joueur = prévision FMI → Prospérité = 50.

## 14. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) élections et âge coupés = baseline ; (b) élections
  actives sans action ; (c) FRA réélu en 2027 puis fin de mandat en 2032 avec
  choix « Partir dignement » ; (d) RUS change la constitution ; (e) dirigeant
  MDG de 70 ans (fin de vie). Tableau dans le `JOURNAL.md` avec la date et le
  code de chaque fin.
- `a_verifier.md` : constitution MDG (limites, âge, intérim), dates exactes DEU 2029 et EGY 2029.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.

## Historique des corrections — partie 2

- **P17 — A1–A7 :** corrections moteur du sondage et de la campagne, de la mortalité, du renversement parlementaire, des choix de fin de mandat, du risque de refus de départ et du calcul de l’héritage.
- **P18 — B1–B9 :** corrections d’interface de la partie 2, navigation des écrans, affichage des élections et des fins de partie, avec traductions FR/EN et tests associés.
- **P19 — Point 1 :** bilan comparatif fixe et orienté des statistiques en fin de partie, avec variations relatives signées et unités, sans population.
- **P20 — Point 2 :** risque « Refuser de partir » partagé entre moteur et écran, calculé depuis l’attente de libertés du profil pays.
- **P21 — Point 3 :** bandeau et panneau Date affichent le numéro de mandat et les mois écoulés depuis l’investiture, bornés à la durée du mandat.
