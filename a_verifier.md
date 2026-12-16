# Points à vérifier — moteur décisions IA3

## Partie A — Négociation

- Le dossier Drive demandé contient bien les 10 fichiers; la recherche globale par nom n'a trouvé aucune copie supplémentaire.
- Les contenus extraits de `negociation_cartes.json` et des maquettes HTML ont été tronqués dans les réponses du connecteur avant que les 34 définitions de curseur soient toutes disponibles. La logique générique issue de `neg.js` est isolée dans un moteur pur, mais les définitions complètes des 34 cartes et le test de correspondance JSON↔TypeScript restent bloqués. Ne pas inventer ni compléter les expressions manquantes.
- L'interface de navigation disponible dans cette session ne permet pas d'ouvrir et de jouer 10 minutes à la simulation HTML; le parcours manuel niveau Réaliste demandé n'a pas été vérifié.

## Partie B — Parlement 09C

- La copie exacte et complète de `lois_valeurs.ts` n'a pas pu être récupérée depuis la réponse tronquée du connecteur. Ne pas reconstituer ou modifier les valeurs réelles depuis des sources partielles. Le moteur d'horloge est indépendant; les valeurs pays, lois à curseur et tests d'intégration restent à compléter après récupération du fichier complet.
- Le plan complet a été consulté, mais les extraits rendus de `parl.js` et des maquettes ne sont pas complets. L'implémentation d'une simulation politique MDG complète (coût, enquête, engagements et vote) doit attendre les références intégrales.

## Partie C — Cabinet

- L'extraction de `cabinet_president.html` a tronqué les données au milieu. Les 10 définitions agent par agent (missions, déblocages, effets des niveaux) ne peuvent pas être copiées fidèlement à partir des seuls extraits visibles. Ne pas inventer ces tables. Le calcul isolé du bonus Dircab et le moteur générique de missions restent possibles.

## Partie D — Flouze

- Les valeurs plafond 400 et prix d'amélioration 130/260/390/520 ne sont pas confirmées par le propriétaire. Elles sont regroupées dans `REGLAGES_FLOUZE` pour pouvoir les changer à un seul endroit.
