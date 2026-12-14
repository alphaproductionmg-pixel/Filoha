# Étape 09 — Recherche institutionnelle et parlementaire

**Date de mise en œuvre : 2026-12-11.** Les données de sièges, les outils constitutionnels, les seuils, les délais et les cas réels ci-dessous sont repris **à l’identique** du plan déjà recherché `docs/plan/etape-09.md` (§§3–9, données vérifiées le 07/12/2026). Conformément à l’avertissement du plan, aucune valeur n’a été recherchée à nouveau, recalibrée ou remplacée.

## Périmètre et sources consignées dans le plan

- **Compositions parlementaires et seuils :** sources nationales et parlementaires citées dans le tableau §3 du plan (Assemblée nationale, clerk.house.gov et senate.gov, Bundeswahlleiterin, Nippon.com et Asahi, duma.gov.ru, Agência Senado et camara.leg.br, Daily Trust, Commission électorale indienne, IEC/SAnews, IPU Parline, Ahram/SIS, ámbito, RFI et Madagascar-Tribune, npc.gov.cn/NPC Observer, textes saoudiens de 1992).
- **Constitutions, outils, contre-pouvoirs :** règles et articles référencés au §4 du plan; aucune règle supplémentaire n’a été introduite.
- **Calendriers budgétaires :** tableau du §5 du plan, notamment l’exercice américain octobre–septembre, les exercices avril–mars et juillet–juin indiqués pour les pays concernés, ainsi que les règles de blocage prescrites.
- **Familles politiques :** `src/data/parlements.ts` garde une source de classement par parti (« programme officiel / page encyclopédique ») et une source de composition par chambre. Les classements délicats sont inscrits dans `a_verifier.md`, sans prétendre les avoir vérifiés séparément.
- **Cas historiques :** les faits listés au §7 du plan sont restitués dans les données de lois/institutions sans ajout de chiffres ou de faits non prévus.

## Écarts avec les documents de conception

- La feuille de route et le cahier des charges décrivent les fonctionnalités en termes généraux; l’étape 09 applique les seuils, règles de vote, exceptions et listes d’exclusion plus précises de son plan détaillé.
- Madagascar conserve l’exception de transition; Chine et Arabie saoudite conservent l’exception « pas de blocage » prescrite.
- Le soutien du Parlement est calculé à partir des sièges pour les pays où cette chambre peut bloquer, avec les cinq valeurs de contrôle prescrites (DEU 52,1; ZAF 71,8; FRA 36,6; IND 54,0; MAR 68,4). Les exceptions du plan restent inchangées.

## Points incertains transmis

1. Japon : détail des 63 sièges « autres » à documenter.
2. Brésil : composition actualisée issue des données décrites au plan à vérifier avant un usage encyclopédique détaillé.
3. Certaines familles politiques et certains partis agrégés (« autres », indépendants, coalitions) demandent une validation parti par parti.
4. La source de composition fournie pour chaque ligne n’est pas toujours une source primaire de classification idéologique; le libellé de famille reste donc explicitement vérifiable.

Voir `docs/recherches/a_verifier.md`. Aucun changement réel du plan n’a été effectué.

## Audit de jeu reproductible (seed 42, 120 tours)

- Sans loi/action institutionnelle : comparaison active/inactive du parlement sur **15 pays × 120 tours** à ±0,01, hors soutien parlementaire, réussie; l’audit de référence complet sera conservé dans `docs/verification/audit_actuel.txt`.
- Trois propositions de lois à rythme annuel pendant 10 ans (vote sur le flux parlementaire dédié) : résultat de fin de partie :

| Pays | Lois en vigueur au tour 120 | Popularité | Dette / PIB |
|---|---:|---:|---:|
| FRA | 19 | 46,9 | 122,7 % |
| USA | 15 | 47,8 | 150,4 % |
| DEU | 23 | 47,6 | 82,3 % |
| JPN | 23 | 46,7 | 185,6 % |
| RUS | 28 | 47,2 | 35,9 % |
| BRA | 25 | 48,7 | 100,9 % |
| NGA | 21 | 48,4 | 25,0 % |
| IND | 27 | 53,9 | 66,9 % |
| ZAF | 27 | 44,1 | 75,4 % |
| MAR | 27 | 49,8 | 61,3 % |
| EGY | 28 | 50,1 | 43,0 % |
| ARG | 24 | 48,2 | 30,7 % |
| MDG | 23 | 49,7 | 43,8 % |
| CHN | 31 | 50,0 | 118,2 % |
| SAU | 31 | 50,2 | 58,2 % |

  Le compteur inclut les lois déjà actives au départ (NGA, CHN, SAU, RUS, EGY); trois textes sont proposés par année, 30 au total. Les résultats restent soumis aux votes aléatoires dédiés.
- France : **10** recours au 49.3 non budgétaires sur 10 sessions; le vote de censure et le renouvellement du Premier ministre simple restent enregistrés; populaire 46,8, dette/PIB 122,7 %.
- États-Unis après les midterms : scénario de contrôle de la Chambre basculé au camp d’opposition (les effectifs exacts après l’élection ne figurant pas dans le plan, aucune composition postélectorale nouvelle n’est inventée); **252/1000** votes de l’exemple de loi neutre sont adoptés; la simulation progresse encore 120 tours et conserve 435 sièges.

Ces résultats sont des résultats de réglages de jeu sur la graine d’audit; ils ne modifient ni les chiffres de départ ni les règles réelles consignées dans le plan.
