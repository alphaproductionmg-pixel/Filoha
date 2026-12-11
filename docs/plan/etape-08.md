# Étape 08 — Ministres (nominations, compétence, loyauté, corruption)

> Fichier de plan. Lis-le en entier avant de coder. Les chiffres et règles réels
> ci-dessous sont **déjà recherchés et sourcés** : ne cherche pas d'autres chiffres,
> ne change aucune valeur. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = limite d'équilibrage, pas une donnée réelle : à garder telle quelle.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Le joueur nomme **16 ministres** en choisissant parmi **3 candidats** ; chaque
ministre a une **compétence**, une **loyauté** et une **corruption** (1 à 10) qui
changent vraiment le résultat de son ministère, et les règles de nomination
suivent **la constitution du pays**.

## 1. Règle d'or : non-régression

1. Au début de la partie, chaque poste a un ministre « neutre » : compétence 5,5,
   loyauté 5,5, corruption = valeur neutre du pays (§4). **Avec ces ministres
   neutres et sans action**, l'audit 10 ans × 15 pays est **IDENTIQUE** (au
   centième) à celui de fin d'étape 07 (événements désactivés).
2. Les candidats sont tirés avec **leur propre flux de hasard** :
   `creerGenerateur(melangerSeed(seed, 'ministres') + tour)`.
3. Chaque effet d'un ministre est une **cause nommée** dans le rapport
   « pourquoi » (ex. « Ministre de la Santé peu compétent : −0,1 santé »).

## 2. Fichiers à créer

| Fichier | Contenu |
|---|---|
| `src/data/names.json` | prénoms (hommes et femmes) et noms de famille par pays (§3) |
| `src/data/ministeres.ts` | les 16 ministères, leur lien avec le budget (§5) |
| `src/data/regles_nomination.ts` | règles de nomination par pays (§6) |
| `src/engine/ministres.ts` | génération des candidats, effets, embellissement des chiffres, scandales |
| `src/screens/Ministres.tsx` | écran Ministres (le bouton n'est plus « Pas encore disponible ») |
| `src/engine/__tests__/ministres.test.ts` | tests du §10 |

## 3. Les noms (`names.json`)

- **Noms de famille** : prendre les **50 premiers** de la page Forebears du pays
  (`https://forebears.io/<pays>/surnames`, ex. `forebears.io/madagascar/surnames`).
  Mettre la source et la date de consultation dans le fichier.
- **Madagascar** (déjà relevé le 07/12/2026, Forebears) : Rakotomalala,
  Rakotonirina, Rakotoarisoa, Rafanomezantsoa, Rakoto, Rakotoniaina, Randrianasolo,
  Razafindrakoto, Raharimalala, Rakotoarimanana, Ranaivoson, Ratsimbazafy,
  Randrianantenaina, Randrianarisoa, Rakotoarison, Randrianarison, Andrianantenaina,
  Rakotovao, Rakotoson, Rakotoarivelo, Nomenjanahary, Razafimandimby, Raharison,
  Ramaroson, Ramanantsoa, Andrianirina, Razafimahatratra, Randriamanantena,
  Ramamonjisoa, Raveloson, Rajaonarison, Rasoarimalala, Randrianarivelo,
  Raharinirina, Rakotobe, Rakotomanana, Rakotondramanana, Rakotondrasoa,
  Rakotoarivony, Rakotozafy, Fanomezantsoa, Razafimanantsoa, Andriamihaja,
  Rasoanirina, Rajaonarivelo, Rakotomanga, Raharisoa, Ratolojanahary,
  Rabemanantsoa, Raharimanana, Andrianasolo.
  **Retire « Randrianirina » et « Rajaonarivelo »** (noms du chef de l'État et du
  Premier ministre réels de la transition, voir §3 règle 2).
- **Pays à plusieurs groupes** : NGA (haoussa, yoruba, igbo), IND (nord et sud),
  ZAF (zoulou, xhosa, sotho, afrikaans, anglais), MAR (arabe et amazigh) :
  garder le groupe dans le fichier, pour l'étape 10 (équilibre régional).
- **Prénoms** : 30 hommes + 30 femmes par pays, prénoms courants du pays.

Règles :
1. Un nom affiché = prénom + nom tirés au hasard ; jamais deux ministres avec le
   même nom complet dans une partie.
2. **Personnages fictifs** : un test vérifie qu'aucun nom complet généré n'est
   égal à celui d'un chef d'État ou de gouvernement réel en fonction au
   07/12/2026 (liste dans `src/data/noms_interdits.ts`, 2 noms par pays au minimum).
3. **Portraits** : à cette étape, un **médaillon avec les initiales** (couleur du
   parti), pas de visage dessiné.

## 4. Les candidats : partir des données réelles du pays

### 4a. Part des femmes parmi les candidats (donnée réelle)

Probabilité qu'un candidat soit une femme = part réelle des femmes ministres.
Source : UN Women / UIP, *Women in politics: 2025* (situation au 1er janvier 2025).

| Pays | % | Pays | % | Pays | % |
|---|---|---|---|---|---|
| MDG | 42,3 | BRA | 32,3 | JPN | 10,0 |
| ZAF | 43,8 | MAR | 26,3 | RUS | 9,5 |
| DEU | 46,2 | ARG | 25,0 | NGA | 8,8 |
| FRA | 40,0 | EGY | 13,3 | CHN | 8,3 |
| USA | 40,0 | IND | 5,6 | SAU | 0,0 |

(Le personnage joué reste un homme : décision du propriétaire. Ceci concerne
uniquement les ministres.)

### 4b. Compétence, loyauté, corruption (1 à 10, entiers)

```
corruptionNeutre(pays) = 1 + 9 × statistiques.corruption / 100     // valeur de départ du pays
competenceMoyenne(pays) = 1 + 9 × capacite_etat / 100              // indicateurs_realisme.capacite_etat
candidat.corruption = arrondi(normale(corruptionNeutre, écart 2)), borné 1–10
candidat.competence = arrondi(normale(competenceMoyenne + 1, écart 2)), borné 1–10
candidat.loyaute    = arrondi(normale(5,5, écart 2)), borné 1–10
```
Les 3 candidats d'un poste sont **différents** : un « fidèle » (loyauté +3,
compétence −1), un « technocrate » (compétence +2, loyauté −1), un « allié
politique » (parti partenaire si coalition, §6 ; sinon notable du parti).
[réglage de jeu pour les +/−]

## 5. Les 16 ministères et ce qu'ils changent

Liste du cahier des charges : Économie et Finances · Intérieur · Défense ·
Affaires étrangères · Justice · Santé · Éducation · Agriculture · Industrie et
Commerce · Énergie et Mines · Transports et Infrastructures · Environnement ·
Travail et Emploi · Culture et Sport · Communication et Numérique · Tourisme.

| Ministère | Ce que la **compétence** change | Lien étape 05 |
|---|---|---|
| Économie et Finances | rendement des impôts : recettes × (1 + (comp − 5,5) × 0,004) | toutes les recettes |
| Intérieur | effet du poste Sécurité sur `criminalite` | poste Sécurité |
| Défense | effet du poste Défense sur `soutienArmee` | poste Défense |
| Santé | effet du poste Santé | poste Santé |
| Éducation | effet du poste Éducation | poste Éducation |
| Transports et Infrastructures | effet du poste Infrastructures | poste Infrastructures |
| Justice | baisse lente de `corruption` si comp ≥ 7 et corruption du ministre ≤ 3 | — |
| Affaires étrangères | relations (étape 11) | — |
| Agriculture | gravité des sécheresses et des hausses de prix alimentaires (étape 07) | — |
| Énergie et Mines | probabilité des délestages (MDG, ZAF, NGA) | — |
| Travail et Emploi | durée des grèves (étape 07) | — |
| Environnement | `environnement` | — |
| Industrie et Commerce, Tourisme, Culture et Sport, Communication et Numérique | effets d'événements (étape 07) | — |

Règle commune pour les postes de dépenses :
```
efficacitePoste = capaciteEtat_pays × (1 + (competence − 5,5) × 0,02)      // [réglage de jeu] ±9 %
                                    × (1 − (corruptionMinistre − corruptionNeutre) × 0,02)
```
Avec un ministre neutre, `efficacitePoste = capaciteEtat_pays` : rien ne change
(§1). Repère réel du document de gameplay §3.3 : sur 100 investis, Madagascar en
réalise 50 à 60, l'Allemagne 90 à 95.

## 6. Qui nomme qui : la constitution du pays (règles réelles)

| Pays | Règle | Effet dans le jeu |
|---|---|---|
| USA | Les secrétaires sont confirmés par le **Sénat** (Constitution, art. II, §2) | vote du Sénat : rejet possible si l'opposition contrôle le Sénat |
| NGA | Les ministres sont confirmés par le **Sénat** (Constitution 1999, s. 147) ; au moins **1 ministre par État** (s. 147(3)) | contrainte d'équilibre régional (groupes de `names.json`) |
| RUS | Depuis 2020, la **Douma approuve** les ministres, sauf les ministères de force nommés par le Président après consultation du Conseil de la Fédération (Constitution, art. 83 et 112) | Défense, Intérieur, Affaires étrangères, Justice : sans vote |
| EGY | Le Président nomme le gouvernement, **approbation de la Chambre** ; Défense, Intérieur, Affaires étrangères, Justice choisis par le Président après consultation du Premier ministre (Constitution 2014, art. 146) | idem RUS |
| CHN | Les ministres du Conseil des affaires d'État sont approuvés par l'**ANP** sur proposition du Premier ministre (Constitution, art. 62) | approbation quasi automatique (parti unique) |
| IND | Un ministre doit devenir **député dans les 6 mois** (Constitution, art. 75(5)) | technocrate hors parlement : départ forcé après 6 mois sauf élection partielle |
| JPN | La **majorité** des ministres doivent être membres de la Diète (Constitution, art. 68) | max 7 technocrates sur 16 |
| ZAF | Au plus **2 ministres** pris hors de l'Assemblée nationale (Constitution, s. 91(3)(c)) ; gouvernement d'unité nationale de 2024 : **32 ministres = ANC 20, DA 6, IFP 2, PA 1, FF+ 1, PAC 1, GOOD 1** (Reuters, BusinessTech, 01/07/2024) | les partenaires exigent leur part |
| DEU | Gouvernement Merz (mai 2025) : **17 ministres = CDU 7, SPD 7, CSU 3** (accord de coalition) | renvoyer un ministre SPD sans accord = crise de coalition |
| MAR | Le Roi nomme les ministres sur proposition du Chef du gouvernement (Constitution 2011, art. 47) ; ministères « de souveraineté » proches du Palais | Intérieur, Affaires étrangères, Défense, Affaires islamiques : choix du Palais |
| SAU | Le Roi est Premier ministre ; nominations par décret royal | aucune approbation |
| FRA | Le Président nomme le Premier ministre ; les ministres sur proposition du Premier ministre (Constitution, art. 8) | sans majorité : censure possible (étape 09) |
| BRA, ARG | Le Président nomme librement | coalition (BRA) : partenaires à satisfaire |
| MDG | Le chef de l'État nomme le Premier ministre ; les ministres sur proposition du Premier ministre (Constitution 2010) ; **transition depuis octobre 2025** : Premier ministre nommé le 20/10/2025 | pas de vote de l'Assemblée pendant la transition |

## 7. Loyauté : des chiffres embellis (information imparfaite)

- Si loyauté ≤ 5, l'indicateur du ministère affiché au joueur est **embelli** :
  `affiché = réel + (6 − loyauté) × 0,5` points [réglage de jeu], plafonné à +2,5.
  L'écart n'apparaît **pas** dans la cause affichée.
- Chaque mois, chance que la vérité sorte = `liberte_presse / 100 × 0,05`
  (`indicateurs_realisme.liberte_presse`, RSF 2026 : ex. MDG 50,95). Alors :
  événement « Chiffres truqués » (étape 07), popularité −, et le vrai chiffre
  est affiché.
- **Découverte** : les chiffres ne sont jamais embellis (aide du niveau).

## 8. Corruption : le risque de scandale

Chaque mois, pour chaque ministre : chance de scandale
`= (corruptionMinistre / 10)² × 0,01 × (liberte_presse / 50)` [réglage de jeu],
qui déclenche `scandale_ministre` (étape 07) avec son nom.

## 9. Actions et capital (constantes dans `COUTS_ACTIONS`)

| Action | Coût en capital (× multiplicateur de niveau) |
|---|---|
| Nommer un ministre (poste vide) | 5 |
| Renvoyer un ministre | 10 ; 20 si loyauté ≥ 8 (réseau fidèle) ou partenaire de coalition |
| Remaniement (jusqu'à 5 postes) | 25 |
| Entretien avec un ministre (loyauté +1, max 1 par mois) | 3 |

**Écran Ministres** : 16 cartes (style V4, positions dans le fichier de config
unique), chacune : médaillon, nom, parti, 3 jauges. Toucher → fiche + bouton
« Remplacer » → 3 candidats côte à côte avec leurs jauges. Si une approbation est
nécessaire (§6), afficher la chance d'être approuvé (Découverte : exacte ; sinon
« Probable / Incertain / Peu probable »).

**Sauvegarde (étape 06)** : `ministres: Record<idMinistere, Ministre>` et
`candidatsEnCours`. Version + 1, migration = ministres neutres.

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : ministres neutres, sans action → 15 pays × 120 mois
   identiques à la fin de l'étape 07 (événements désactivés), ±0,01.
2. **Part des femmes** : 10 000 candidats par pays → part entre (valeur du §4a
   − 2 points) et (valeur + 2 points) ; SAU : 0.
3. **Bornes** : compétence, loyauté, corruption toujours entières entre 1 et 10.
4. **Corruption de départ** : moyenne de 10 000 candidats NGA > moyenne DEU.
5. **Santé** (MDG) : ministre de la Santé compétence 10 contre 1, budget santé
   +20 % pendant 24 mois → `sante` plus haute avec 10 ; écart entre 0,5 et 3 points.
6. **Économie et Finances** : compétence 10 → recettes +1,8 % (±0,05) par
   rapport à neutre.
7. **Embellissement** : loyauté 2 → affiché = réel + 2,0 ; Découverte → affiché = réel.
8. **Règles du §6** : USA avec Sénat d'opposition → rejet possible ; RUS Défense
   → pas de vote ; IND technocrate → part au mois 7 ; JPN → impossible de
   nommer un 8e technocrate ; ZAF → les partenaires gardent au moins 12 postes
   sur 32 sauf crise de coalition.
9. **Noms** : 10 000 noms générés par pays → aucun dans `noms_interdits.ts` ;
   jamais deux fois le même nom complet dans une partie.
10. **Causes** : somme des causes = variation du mois (±0,05), 15 pays × 120 mois,
    avec 16 ministres tirés au hasard.
11. **Capital** : renvoyer coûte 10 × multiplicateur (20 si loyauté ≥ 8) ;
    impossible sous ce seuil.

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : (a) ministres neutres = baseline ; (b) 16 ministres
  compétence 9 ; (c) 16 ministres corruption 9. Tableau dans le `JOURNAL.md`.
- `a_verifier.md` : noter chaque pays où la page Forebears n'a pas donné 50 noms.
- Captures 360×640 : écran Ministres, choix entre 3 candidats, scandale.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
