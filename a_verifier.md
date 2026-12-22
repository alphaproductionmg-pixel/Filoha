# Points à vérifier — moteur décisions IA3

## Partie A — Négociation

- Les 8 morceaux Drive ont été concaténés dans l'ordre, sans séparateurs. `src/data/negociation_cartes.ts` fait 32 932 octets et son SHA-256 est `39604871361b7b2acc9036f8da8d486b448f91ebb5050389c18b9855b11387f9`.
- Un adaptateur relie maintenant les champs du catalogue (dont `okV`, `capCout`, `attente`, `etal`, `option`, effets différés, risque et rupture) au noyau pur. Tests ajoutés pour les 34 bornes et deux parcours reproductibles N6.
- Restent à intégrer/vérifier les assertions numériques exactes qui figuraient dans la demande initiale et à compléter le parcours grève selon le cahier IA3; les tests présents couvrent l'accord au 2e essai et rupture au 3e.

## Partie B — Parlement 09C

- Les 3 morceaux Drive ont été concaténés dans l'ordre, sans séparateurs. `src/data/lois_valeurs.ts` fait 12 470 octets et son SHA-256 est `5e7104e8046ae484abd7c5bde376466e2e2073ca7e175b70190ce0c637e6158d`.
- Le helper de lecture/préparation/adoption conserve l'unité et la valeur initiale sans inventer d'effet économique. Tests P10 réalisés : MDG, salaire minimum proposé à 350 000 Ar, 5 enquêtes, 5 rendez-vous, vote nominatif (114 pour, 49 contre).
- Les scénarios P3/P4/P8 restent à faire; leurs critères détaillés de la demande initiale ne figurent pas dans le contexte de reprise disponible.

## Partie C — Cabinet

- Les 2 morceaux Drive ont été concaténés dans l'ordre, sans séparateurs. `src/data/cabinet_agents.ts` fait 8 472 octets et son SHA-256 est `6e4d933c61b6e32ffa7ed65b686f662743a97251207544bcea69d8a8daebff1e`.
- Ajout de l'adaptateur qui initialise les agents et déblocages, actualise la progression et convertit les missions depuis `AGENTS_CABINET` / `DEBLOCAGE_AGENTS`; tests ciblés passent. Les critères exacts C1–C3 de la demande initiale ne figurent pas dans le contexte repris, donc les tests actuels valident les structures, déblocages et missions source, mais ne prétendent pas reproduire des critères chiffrés manquants.

## Partie D — Flouze

- Les valeurs plafond 400 et prix d'amélioration 130/260/390/520 ne sont pas confirmées par le propriétaire. Elles sont regroupées dans `REGLAGES_FLOUZE` pour pouvoir les changer à un seul endroit.

## Enquêtes — correctif ciblé

- Fiabilité désormais `min(95, 60 + 8 × niveau)` et plafond d'enquêtes simultanées borné par le niveau (1–5) du chef Fidy ou la compétence (1–5) du ministre de l'Intérieur; tests pour Fidy niveau 2 et ministre compétence 3. Le reste du calcul des enquêtes est inchangé.
- Les critères numériques exacts des cas D de la demande initiale n'étant pas dans le contexte repris, les valeurs ci-dessus sont les règles couvertes par les tests, pas une affirmation qu'elles reproduisent des scénarios supplémentaires non visibles.
