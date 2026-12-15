# Étape 15B — Encyclopédie intégrée

> Fichier de plan. Lis-le en entier avant de coder. Les faits réels ci-dessous
> sont **déjà choisis** : garde-les. Applique le protocole de
> `docs/feuille_de_route.md` §1 (2 sources, date de vérification) à chaque fiche
> et écris le rapport `docs/recherches/etape-15B.md`. Si un fait te semble faux,
> écris-le dans `a_verifier.md` et ne publie pas ce texte.
> **[réglage de jeu]** = choix de jeu, pas une donnée réelle : à garder tel quel.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Le joueur **apprend en jouant** : 80 fiches courtes et sourcées (pays,
organisations, institutions, notions), ouvertes d'un toucher depuis les écrans
et les événements, **sans jamais quitter la partie**.

## 1. Règle d'or : non-régression

1. L'encyclopédie **ne change aucune statistique** et ne tire jamais au hasard :
   l'audit 10 ans × 15 pays est **IDENTIQUE** (au centième) à celui de fin d'étape 15.
2. Elle fonctionne **hors ligne** : tout est dans le dépôt, aucun lien internet
   n'est nécessaire pour lire une fiche.

## 2. Fichiers

| Fichier | Contenu |
|---|---|
| `src/data/encyclopedie/pays/XXX.json` | 15 fiches pays (§4) |
| `src/data/encyclopedie/organisations.json` | 23 fiches (§5) |
| `src/data/encyclopedie/institutions.json` | 12 fiches (§6) |
| `src/data/encyclopedie/notions.json` | 30 fiches (§7) |
| `src/engine/encyclopedie.ts` | chargement, recherche, liens (§8) |
| `src/screens/Encyclopedie.tsx`, `src/ui/LienFiche.tsx` | écran et petit lien « ? » |
| `src/engine/__tests__/encyclopedie.test.ts` | tests du §10 |

Format d'une fiche :

```json
{
  "id": "org_ua",
  "type": "organisation",
  "titre": { "fr": "...", "en": "..." },
  "resume": { "fr": "3 à 5 phrases", "en": "..." },
  "sections": [{ "titre": {...}, "texte": {...} }],
  "liens": ["pays_MDG", "inst_banque_centrale"],
  "sources": [{ "nom": "...", "url": "...", "date_verification": "2026-12" }],
  "statut": "verifie"
}
```

Règles d'écriture (`docs/feuille_de_route.md` §5) : court, vulgarisé (niveau
lycée), neutre, **aucun nom de dirigeant vivant ou récent**, au moins 2 sources
par fiche, « réel » bien séparé du « jeu ».

## 3. Le compte (vérifié)

| Type | Nombre |
|---|---|
| Pays | 15 |
| Organisations | 23 |
| Institutions | 12 |
| Notions | 30 |
| **Total** | **80** |

## 4. Fiches pays (15)

Sections de chaque fiche : **Le régime** (repris de `profils_pays.json`),
**Les institutions** (Parlement : chambres et sièges **repris de l'étape 09**,
`src/data/parlements.ts` ; cour constitutionnelle ; banque centrale),
**Grandes dates** (tableau ci-dessous, au moins 5), **Économie et ressources**
(repris des données de l'étape 03C, avec leurs sources), **Régions principales**
(5 au plus, sources officielles), **Dans votre partie** (statistiques actuelles).
Ne recopie aucun chiffre à la main : lis-les dans les fichiers de données.

| Pays | Grandes dates (faits réels) |
|---|---|
| MDG | 26/06/1960 indépendance ; mai 1972 manifestations et fin de la Ire République ; 1991 grandes manifestations, puis Constitution de 1992 ; 17/11/2010 référendum sur la Constitution de la IVe République ; octobre 2025 l'armée prend le pouvoir après les manifestations de la génération Z, transition en cours |
| FRA | 14/07/1789 prise de la Bastille ; 1848 suffrage universel masculin ; 1944 droit de vote des femmes ; 04/10/1958 Constitution de la Ve République ; 1962 élection du président au suffrage universel direct ; 2000 référendum sur le quinquennat |
| USA | 04/07/1776 déclaration d'indépendance ; 17/09/1787 signature de la Constitution ; 1865 13e amendement (abolition de l'esclavage) ; 1920 19e amendement (vote des femmes) ; 1951 22e amendement (2 mandats) ; 1964 loi sur les droits civiques |
| CHN | 01/10/1949 proclamation de la République populaire ; décembre 1978 « réforme et ouverture » ; 01/07/1997 rétrocession de Hong Kong ; 11/12/2001 entrée à l'OMC ; mars 2018 suppression de la limite des mandats présidentiels |
| RUS | décembre 1991 fin de l'URSS ; 12/12/1993 Constitution ; août 1998 crise du rouble et défaut ; 2014 annexion de la Crimée (non reconnue par l'Assemblée générale de l'ONU, résolution 68/262) ; 2020 révision constitutionnelle ; 24/02/2022 invasion à grande échelle de l'Ukraine |
| BRA | 07/09/1822 indépendance ; 1964–1985 régime militaire ; 05/10/1988 Constitution ; 1994 Plan Real (nouvelle monnaie) ; 2016 destitution de la présidente par le Sénat |
| NGA | 01/10/1960 indépendance ; 1967–1970 guerre du Biafra ; 29/05/1999 retour au pouvoir civil, Constitution de 1999 ; 2015 première alternance par les urnes ; 2023 fin de la subvention sur l'essence |
| IND | 15/08/1947 indépendance ; 26/01/1950 Constitution ; 1975–1977 état d'urgence ; 1991 libéralisation économique ; mai 1998 essais nucléaires |
| DEU | 23/05/1949 Loi fondamentale ; 09/11/1989 chute du mur de Berlin ; 03/10/1990 réunification ; 01/01/2002 billets en euros ; 2009 frein à l'endettement dans la Loi fondamentale |
| JPN | 03/05/1947 Constitution ; 1964 Jeux olympiques de Tokyo et premier train à grande vitesse ; 1990–1991 éclatement de la bulle financière ; 11/03/2011 séisme, tsunami et accident de Fukushima ; 01/05/2019 début de l'ère Reiwa |
| ZAF | 1948 début de l'apartheid ; 1990 libération des prisonniers politiques et fin de l'interdiction des partis ; 27/04/1994 premières élections multiraciales ; 1996 Constitution ; 2024 l'ANC perd la majorité absolue, gouvernement d'unité nationale |
| MAR | 02/03/1956 indépendance ; 06/11/1975 Marche verte ; 2004 nouveau code de la famille (Moudawana) ; 01/07/2011 référendum constitutionnel ; 30/01/2017 retour dans l'Union africaine |
| EGY | 23/07/1952 révolution des Officiers libres ; 26/07/1956 nationalisation du canal de Suez ; 26/03/1979 traité de paix avec Israël ; 2011 révolution ; 03/07/2013 l'armée destitue le président ; 2014 Constitution (amendée en 2019) |
| SAU | 23/09/1932 unification du royaume ; 1938 découverte du pétrole ; septembre 1960 cofondatrice de l'OPEP ; 1992 Loi fondamentale ; 2006 Conseil d'allégeance ; 2016 « Vision 2030 » ; 24/06/2018 les femmes peuvent conduire |
| ARG | 09/07/1816 indépendance ; 1853 Constitution ; 1976–1983 dictature militaire ; 1982 guerre des Malouines ; 1994 réforme constitutionnelle ; décembre 2001 crise et « corralito » |

## 5. Fiches organisations (23)

Membres parmi les 15 pays : **lis-les dans `src/data/organisations.ts`**
(étape 11, membres réels au 07/12/2026), ne les recopie pas.
Les 19 organisations de l'étape 11 : ONU, UA, SADC, CEDEAO, UE, OTAN, G7, G20,
BRICS, OCS, Ligue arabe, OPEP, Mercosur, OIF, Commonwealth, OCI, Quad, COI, CCG.
**Plus 4** : FMI, Banque mondiale, OMS, OMC.

Faits à mettre (au moins) :
- ONU : 5 membres permanents au Conseil de sécurité, droit de veto.
- UA : MDG suspendu le 15/10/2025 jusqu'à une élection présidentielle ; MAR revenu en 2017.
- OMS : retrait des USA (effet 22/01/2026) ; retrait annoncé de l'ARG (validité discutée : `a_verifier`, étape 11).
- OPEP : SAU cofondatrice (1960) ; RUS dans l'OPEP+ seulement.
- BRICS : EGY membre depuis le 01/01/2024 ; ARG a refusé (décembre 2023) ; SAU `a_verifier`.
- FMI : ce qu'est un programme (prêt contre réformes), lien avec l'étape 11.

## 6. Fiches institutions (12)

Chacune explique le principe, puis **le cas de chacun des 15 pays** (lu dans
les données des étapes 09 et 13 : pouvoirs, délais, chambres).

| id | Sujet | Exemples réels |
|---|---|---|
| `inst_parlement` | Parlement, 1 ou 2 chambres | Congrès des USA ; Bundestag et Bundesrat |
| `inst_cour_constitutionnelle` | contrôle des lois | MDG Haute Cour constitutionnelle ; FRA Conseil constitutionnel ; DEU Cour de Karlsruhe ; USA Cour suprême ; CHN et SAU : pas de cour constitutionnelle (à expliquer) |
| `inst_banque_centrale` | taux d'intérêt, monnaie | Banque centrale de Madagascar ; Fed ; BCE pour FRA et DEU |
| `inst_commission_electorale` | organisation des élections | CENI à MDG ; INEC au NGA |
| `inst_premier_ministre` | chef du gouvernement | régimes semi-présidentiels et parlementaires |
| `inst_motion_censure` | renverser le gouvernement | FRA 1962 et 2024 |
| `inst_referendum` | vote direct du peuple | FRA 1962, 2000 ; MDG 2010 ; MAR 2011 |
| `inst_etat_urgence` | pouvoirs exceptionnels | FRA 2005, 2015 ; IND 1975–1977 |
| `inst_veto` | refus de signer une loi | USA (le Congrès peut passer outre aux 2/3) |
| `inst_limite_mandats` | combien de mandats | USA 22e amendement ; données de l'étape 13 |
| `inst_succession` | qui remplace le chef de l'État | tableau de l'étape 13 §9 |
| `inst_monarchie` | monarchie constitutionnelle / absolue | MAR Constitution de 2011 ; SAU Loi fondamentale de 1992 et Conseil d'allégeance |

## 7. Fiches notions (30)

PIB · croissance · inflation · hyperinflation · chômage · loi d'Okun · dette
publique · déficit · taux d'intérêt de la dette · notation souveraine ·
impôts directs et indirects · subventions · Trésor public · balance commerciale ·
taux de change et dévaluation · programme du FMI · capital politique (jeu) ·
sondage et marge d'erreur · liberté de la presse (classement RSF) · État de droit
(indice WJP) · corruption (indice de Transparency International) · coup d'État ·
espérance de vie · tables de mortalité de l'OMS · cohabitation · coalition ·
majorité parlementaire · décret · piliers du pouvoir (jeu) · effets différés (jeu).

Compte : **30** ✔. Les notions marquées « (jeu) » expliquent une règle du jeu
et le disent clairement. Pour les indices (RSF, WJP, TI), donne la catégorie
et la source, jamais un avis.

Exemples de formules réelles à expliquer simplement :
- loi d'Okun : coefficients du jeu (étape 03C : USA −0,48, DEU −0,28,
  JPN −0,17, FRA −0,3, ZAF −0,33, RUS −0,15, pays en développement −0,2) ;
- marge d'erreur : ±3 points ≈ 1 067 personnes interrogées (étape 14).

## 8. Où l'encyclopédie s'ouvre

- Petit lien **« ? »** (44 px de zone touchable) à côté de chaque mot clé :
  barres du haut (popularité → `sondage`, trésor → `tresor_public`), écran
  Budget, Lois, Parlement, Diplomatie (chaque organisation), Armée, Élections,
  Santé du dirigeant, Statistiques.
- Dans un événement : bouton **« En savoir plus »** sous le contexte historique,
  qui ouvre la fiche pays ou notion liée (champ `fichesLiees` de l'événement).
- La fiche s'ouvre **par-dessus** l'écran : le jeu est en pause pendant la
  lecture et reprend à la fermeture.
- Écran Encyclopédie (menu) : 4 onglets (Pays, Organisations, Institutions,
  Notions), **recherche** par mot (sans accents ni majuscules : « etat » trouve
  « État »), fiches lues marquées ✓ (compte pour le succès `encyclopediste`).

## 9. Sauvegarde

Fiches lues : dans le **profil joueur** (comme les succès), pas dans la partie.
Pas de changement de version de la sauvegarde de partie.

## 10. Tests obligatoires (Vitest)

1. **Non-régression** : audit identique à la fin de l'étape 15 (±0,01).
2. **Compte** : 80 fiches ; 15 / 23 / 12 / 30 par type.
3. **Sources** : chaque fiche a au moins 2 sources avec `date_verification`.
4. **Liens** : chaque id de `liens` et de `fichesLiees` (événements) existe.
5. **Traductions** : chaque fiche a FR et EN, aucun texte vide.
6. **Organisations** : la fiche UA affiche MDG « suspendu » (lu dans
   `organisations.ts`) ; la fiche BRICS affiche EGY membre.
7. **Pas de copie** : les sièges affichés dans la fiche DEU sont ceux de
   `parlements.ts` (si on change la donnée, la fiche change).
8. **Recherche** : « etat » trouve `inst_etat_urgence` ; « fmi » trouve `org_fmi`.
9. **Pause** : ouvrir une fiche met le jeu en pause ; la fermer le remet comme avant.
10. **Noms** : aucun texte ne contient un nom de la liste interdite
    `src/data/noms_interdits.json` (dirigeants vivants ou récents des 15 pays,
    liste écrite par toi à partir de ta recherche).

## 11. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays : identique à 15 (tableau dans le `JOURNAL.md`).
- Rapport `docs/recherches/etape-15B.md` : chaque fiche, ses sources, ce qui
  reste incertain ; fiches MDG et sujets sensibles signalés pour **relecture
  par le propriétaire**.
- Captures 360 × 640 : fiche MDG, fiche UA, recherche « fmi », dans
  `docs/captures/etape-15B/`.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
