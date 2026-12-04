# Points à vérifier

Liste des informations réelles marquées `a_verifier` ou `estimation` : à faire vérifier par une
IA ayant accès à internet, avec ses sources. Protocole : `docs/feuille_de_route.md`, section 1.2.
Mise à jour : 2026-12-04 (étape 03C).

## En attente

- **Dette publique du Nigéria (2025)** : sources divergentes — 35,5 % du PIB (Ministère des
  Finances / DMO, IMF Fiscal Monitor avr. 2026) vs 52,5 % (Trading Economics, périmètre
  différent). Valeur utilisée dans le jeu : 36 %. *Statut : estimation.*
- **Solde budgétaire de l'Argentine (2025)** : +0,2 % du PIB (chiffre officiel du gouvernement,
  cité par AFP/Buenos Aires Times) vs −0,2 % (FMI WEO, périmètre différent). Valeur utilisée :
  +0,2 %. *Statut : estimation.*
- **Effet « lune de miel » et usure du pouvoir** : pas de donnée statistique standardisée sur la
  popularité présidentielle en fonction du mois de mandat. Modélisation utilisée : bonus de
  départ +6 décroissant sur ~5 mois, usure mensuelle modulée par la confiance dans les
  institutions. *Statut : estimation.*
- **Niveau de départ des tensions sociales par pays** : pas de série directe ; estimé à partir
  de la culture de contestation du profil, modulé par le chômage, l'inflation et la popularité.
  *Statut : estimation.*
- **Tolérance aux impôts / réaction fiscale par pays** : pas de mesure directe ; modélisation
  à partir de `tolerance_impots`. *Statut : estimation.*

## Résolus (pour traçabilité)

- Solde budgétaire 2025 des 15 pays (FMI WEO octobre 2026) : vérifié, utilisé comme point de
  départ des dépenses et des recettes (rapport `etape-03C.md`, section 1).
- Dette publique 2025 des 15 pays : vérifiée (rapport `etape-03C.md`, section 2).
