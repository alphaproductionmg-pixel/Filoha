# Étape 09 — Recherche institutionnelle et parlementaire

**Date de mise en œuvre : 2026-12-11.** Les données de sièges, les outils constitutionnels, les seuils, les délais et les cas réels ci-dessous sont repris **à l’identique** du plan déjà recherché `docs/plan/etape-09.md` (§§3–9, données vérifiées le 07/12/2026). Conformément à l’avertissement du plan, aucune valeur n’a été recherchée à nouveau, recalibrée ou remplacée.

## Périmètre et sources consignées dans le plan

- **Compositions parlementaires et seuils :** sources nationales et parlementaires citées dans le tableau §3 du plan (Assemblée nationale, clerk.house.gov et senate.gov, Bundeswahlleiterin, Nippon.com et Asahi, duma.gov.ru, Agência Senado et camara.leg.br, Daily Trust, Commission électorale indienne, IEC/SAnews, IPU Parline, Ahram/SIS, ámbito, RFI et Madagascar-Tribune, npc.gov.cn/NPC Observer, textes saoudiens de 1992).
- **Constitutions, outils, contre-pouvoirs :** règles et articles référencés au §4 du plan; aucune règle supplémentaire n’a été introduite.
- **Calendriers budgétaires :** tableau du §5 du plan, notamment l’exercice américain octobre–septembre, les exercices avril–mars et juillet–juin indiqués pour les pays concernés, ainsi que les règles de blocage prescrites.
- **Familles politiques :** `src/data/parlements.ts` garde un lien vers la page du pays de la liste des partis pour chaque siège (Arabie saoudite : page Politics of Saudi Arabia). Ces pages donnent une référence nationale, sans prétendre valider séparément chaque affiliation.
- **Cas historiques :** les faits listés au §7 du plan sont restitués dans les données de lois/institutions sans ajout de chiffres ou de faits non prévus.

## Écarts avec les documents de conception

- La feuille de route et le cahier des charges décrivent les fonctionnalités en termes généraux; l’étape 09 applique les seuils, règles de vote, exceptions et listes d’exclusion plus précises de son plan détaillé.
- Madagascar conserve l’exception de transition; Chine et Arabie saoudite conservent l’exception « pas de blocage » prescrite.
- Le soutien du Parlement est calculé à partir des sièges pour les pays où cette chambre peut bloquer, avec les cinq valeurs de contrôle prescrites (DEU 52,1; ZAF 71,8; FRA 36,6; IND 54,0; MAR 68,4). Les exceptions du plan restent inchangées.

## Points incertains transmis

1. Japon : détail des 63 sièges « autres » à documenter.
2. Brésil : composition actualisée issue des données décrites au plan à vérifier avant un usage encyclopédique détaillé.
3. Certaines familles politiques et certains partis agrégés (« autres », indépendants, coalitions) demandent une validation parti par parti.
4. EGY : la composition agrégée reste à affiner; les « autres » restent à valider parti par parti.

Voir `docs/recherches/a_verifier.md`. Aucun changement réel du plan n’a été effectué.

## Audit de jeu reproductible (seed 42, 120 tours)

Le scénario de base utilise le démarrage `reel_2026` et crée le Parlement/soutien avec les mêmes fonctions que `gameStore` (`creerParlementPays` et `soutienParlementDepart`). Les événements aléatoires restent désactivés pour comparer à la référence de simulation sans action d7344e8.

| Pays | Lois à 10 ans | Popularité avec lois | Dette/PIB avec lois | Popularité sans loi (réf. d7344e8) | Dette/PIB sans loi (réf. d7344e8) |
|---|---:|---:|---:|---:|---:|
| FRA | 19 | 46,8 | 121,8 % | 46,8 | 122,8 % |
| USA | 15 | 38,3 | 149,4 % | 47,8 | 150,4 % |
| DEU | 23 | 48,5 | 83,3 % | 47,6 | 82,3 % |
| JPN | 23 | 46,9 | 184,5 % | 46,6 | 185,8 % |
| RUS | 27 | 47,6 | 36,3 % | 47,1 | 35,9 % |
| BRA | 26 | 48,3 | 100,2 % | 48,6 | 101,0 % |
| NGA | 21 | 48,0 | 24,9 % | 48,3 | 25,0 % |
| IND | 27 | 53,3 | 66,6 % | 53,8 | 66,9 % |
| ZAF | 28 | 46,1 | 76,0 % | 44,0 | 75,4 % |
| MAR | 27 | 49,4 | 61,2 % | 49,7 | 61,3 % |
| EGY | 26 | 50,0 | 42,7 % | 50,0 | 43,1 % |
| ARG | 24 | 48,0 | 30,4 % | 48,1 | 26,0 % |
| MDG | 23 | 48,8 | 43,7 % | 49,6 | 43,8 % |
| CHN | 31 | 49,5 | 117,2 % | 49,9 | 118,2 % |
| SAU | 31 | 49,6 | 57,8 % | 50,0 | 58,2 % |

Trois textes sont proposés par an; les compteurs comprennent les lois déjà en vigueur au départ (NGA, CHN, SAU, RUS, EGY). Le no-law de la colonne de référence est recalculé avec le Parlement présent et son soutien réel; il retrouve les valeurs d'audit d7344e8 à l'arrondi affiché.

- France : **10** 49.3 non budgétaires utilisés sur 10 sessions; sur ces votes déterministes, **4 motions de censure adoptées sur 10** et **4 lois rejetées** (retirées de `loisEnVigueur`/`loisActives`).
- USA après midterms : scénario de contrôle de la Chambre basculé au camp d’opposition; le test de scénario poursuit 120 tours et conserve 435 sièges.
- Test distinct de coalition réel : loi soutenue par les familles du camp gouvernemental, DEU **98,04 % (9 804/10 000)** et FRA **71,55 % (7 155/10 000)**; les deux valeurs sont dans les plages du plan.
- Comparaison active/inactive du Parlement sans loi/action : 15 pays × 120 tours, identique hors soutien parlementaire.

Ces résultats sont des réglages de jeu reproductibles sur la graine indiquée. Ils ne modifient pas les données de départ du plan. Les effets mensuels de croissance, inflation et chômage sont réappliqués après leur recalcul économique; ils ne reprogramment pas la trajectoire de référence sous-jacente.
