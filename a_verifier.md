# À vérifier — Étape 05 (budget détaillé)

Points à vérifier par le propriétaire concernant les données du budget détaillé
(étape 05, plan `etape-05.md`). Les données sont sourcees et vérifiées au
07/12/2026 (voir commentaires de `src/data/budget_pays.ts`), mais certains
points méritent une confirmation externe.

## 1. Maroc — recettes non fiscales à 0

- **Point** : au Maroc, les recettes OCDE (29,5 % du PIB) dépassent les
  recettes FMI (26,6 % du PIB). La part « Non fiscal » du tableau R est donc
  **à 0** pour le MAR.
- **Conséquence** : la ligne « Recettes non fiscales » est grisée (non
  modifiable) dans l'écran Budget. C'est un choix de modélisation (part
  non fiscale négative impossible), mais la vraie recette non fiscale marocaine
  n'est pas nulle.
- **À vérifier** : confirmer la part non fiscale réelle du Maroc et, si elle
  est significative, ajuster la source (écart OCDE vs FMI).

## 2. Sécurité — Nigeria, Inde, Argentine (fédérale seulement)

- **Point** : pour le **NGA, IND et ARG**, le poste « Sécurité » ne compte que la
  police **fédérale / nationale**. Les dépenses de sécurité locales (états,
  provinces) ne sont pas incluses.
- **Conséquence** : la part « Sécurité » est faible pour ces pays (NGA 7,6 %,
  IND 1,6 %, ARG ~0,4 % du PIB) et la ligne reste modifiable. Les effets
  « sécurité +30 % » sur la criminalité sont donc calculés sur une base
  fédérale seule.
- **À vérifier** : confirmer que la définition fédérale est intentionnelle
  (cohérence avec les autres pays) et noter l'écart avec la sécurité totale
  (fédérale + locales).

## 3. Nigeria — consommation des ménages (moyenne régionale)

- **Point** : la **consommation des ménages (`CONSO_MENAGES`)** pour le Nigeria
  n'est pas disponible directement. La valeur utilisée (**82,6 % du PIB**) est
  une **moyenne de l'Afrique subsaharienne 2025** (code SSF).
- **Conséquence** : le choc de prix de la TVA/accises (§4c) pour le NGA est
  calculé avec cette moyenne. Si la consommation réelle du Nigeria est
  différente, le choc de prix est proportionnellement inversé.
- **À vérifier** : trouver la consommation des ménages réelle du Nigeria
  (Banque mondiale / FMI) et remplacer la moyenne régionale.

## 4. Lignes à 0 (grisées)

Les lignes suivantes sont à 0 (grisées, non modifiables) et reflètent des
choix de comptabilité :

- **RUS** : accises, douane et autres impôts sont comptés dans « Non fiscal »
  (les lignes sont à 0).
- **IND** : douane et accises sont dans « Autres impôts » (lignes à 0).
- **SAU** : pas d'impôt sur le revenu des personnes (ligne IR à 0) ;
  « Autres impôts » = zakat + taxe sur les travailleurs étrangers.

Ces points sont documentés dans `src/data/budget_pays.ts` et ne nécessitent pas
d'action, mais sont listés pour transparence.
