# Points à vérifier — moteur décisions IA3

## Partie A — Négociation

- Les 8 morceaux Drive ont été concaténés dans l'ordre, sans séparateurs. `src/data/negociation_cartes.ts` fait 32 932 octets et son SHA-256 est `39604871361b7b2acc9036f8da8d486b448f91ebb5050389c18b9855b11387f9`.
- Un adaptateur relie maintenant les champs du catalogue (dont `okV`, `capCout`, `attente`, `etal`, `option`, effets différés, risque et rupture) au noyau pur. Tests ajoutés pour les 34 bornes et deux parcours reproductibles N6.
- Restent à intégrer/vérifier les assertions numériques exactes qui figuraient dans la demande initiale et à compléter le parcours grève selon le cahier IA3; les tests présents couvrent l'accord au 2e essai et rupture au 3e.

## Partie B — Parlement 09C

- Les 3 morceaux Drive ont été concaténés dans l'ordre, sans séparateurs. `src/data/lois_valeurs.ts` fait 12 470 octets et son SHA-256 est `5e7104e8046ae484abd7c5bde376466e2e2073ca7e175b70190ce0c637e6158d`.
- Les tests d'intégration des trois lois à curseur, des cas P3/P4/P8 et le parcours P10 restent à réaliser.

## Partie C — Cabinet

- Les 2 morceaux Drive ont été concaténés dans l'ordre, sans séparateurs. `src/data/cabinet_agents.ts` fait 8 472 octets et son SHA-256 est `6e4d933c61b6e32ffa7ed65b686f662743a97251207544bcea69d8a8daebff1e`.
- Le branchement générique de `AGENTS_CABINET` / `DEBLOCAGE_AGENTS` et les tests C1–C3 restent à réaliser.

## Partie D — Flouze

- Les valeurs plafond 400 et prix d'amélioration 130/260/390/520 ne sont pas confirmées par le propriétaire. Elles sont regroupées dans `REGLAGES_FLOUZE` pour pouvoir les changer à un seul endroit.
