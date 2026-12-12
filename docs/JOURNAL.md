# Journal des étapes — Filoha

## Étape 07 — Événements

Branche : `arena/etape-07-evenements` (depuis `origin/main` `5f7ba09`).

### Résumé du vérificateur (outil 1 : `npm run verifier`)

```
Verification Filoha - commit 5f7ba09 - 2026-12-11
| Controle | Resultat |
|---|---|
| 1. TypeScript (tsc --noEmit) | OK (0 erreur) |
| 2. Tests (vitest x3) | OK (292 tests verts, 3 fois de suite) |
| 3. Build (npm run build) | OK |
| 4. Audit 15 pays x 10 ans | OK (IDENTIQUE a la reference) |
| 4b. Alertes de realisme (audit A) | OK (aucune nouvelle alerte (2 deja connue(s))) |
| 5. Fichiers proteges | OK (3 fichier(s) intact(s)) |
| 6. Regles du code | OK (hasard, console, emoji, localhost) |
| 7. Traductions FR / EN | OK (239 cles identiques) |
| 8a. Branche a jour avec main | OK |
| 8b. Tout est commite | OK |

TOUT EST OK.
```

### Résumé du vérificateur (outil 2 : `python scripts/verifier_ecran.py`)

```
[OK] 3 tailles d'ecran : demarrage, aucune erreur, rien ne depasse, icones chargees, tous les boutons s'ouvrent.
```

Captures : `docs/captures/etape-07/` (360×640) — `carte_simple.png`, `carte_crise.png`, `choix_gris.png`.

### Audit 10 ans × 15 pays (plan §11)

**(a) Événements désactivés** = baseline 06 : **identique** à la référence
(`docs/verification/audit_reference.txt`). Le moteur d'événements ne s'active
que si `evenementsActifs === true` ; par défaut il est inactif, donc l'audit
de base est inchangé.

**(b) Événements actifs, `choixParDefaut`** (mode auto, 10 ans) :

| Pays | Nouveaux événements | Pop 0→1→5→10 ans | Dette %PIB 0→1→5→10 ans | Croissance 0→1→5→10 ans |
|---|---|---|---|---|
| MDG | 115 | 56→55→51→56 | 48→48→47→45 | 3,8→3,7→4,8→4,9 |
| FRA | 86 | 56→53→49→49 | 116→118→128→135 | 0,4→0,3→1,1→1,4 |
| USA | 96 | 56→55→51→48 | 124→126→141→164 | 2,3→2,3→2,0→2,2 |
| CHN | 80 | 56→53→50→47 | 99→102→114→126 | 4,5→4,4→3,2→3,1 |
| RUS | 77 | 56→54→47→50 | 17→19→28→38 | 0,9→0,8→0,8→-0,2 |
| BRA | 89 | 56→56→51→48 | 93→96→106→125 | 2,2→2,1→2,3→2,3 |
| NGA | 66 | 56→53→48→49 | 36→35→29→25 | 4,2→3,9→3,9→4,0 |
| IND | 75 | 56→54→56→62 | 84→82→79→77 | 7,0→6,9→6,7→6,8 |
| DEU | 91 | 56→62→56→49 | 63→65→76→89 | 1,3→1,2→0,8→1,0 |
| JPN | 96 | 56→54→53→48 | 205→201→197→197 | 0,7→0,6→0,6→1,1 |
| ZAF | 90 | 56→50→47→44 | 78→79→82→89 | 1,0→0,9→1,6→1,7 |
| MAR | 74 | 56→48→46→54 | 67→67→68→67 | 4,5→4,4→4,0→4,0 |
| EGY | 69 | 56→53→44→54 | 87→84→66→46 | 5,1→4,9→4,7→4,7 |
| SAU | 75 | 56→54→50→44 | 32→39→46→57 | -3,3→-3,4→3,4→3,3 |
| ARG | 71 | 56→47→44→43 | 80→68→44→30 | 2,1→1,5→3,1→3,2 |

**Total (b) : 1 250 nouveaux événements sur 15 pays × 10 ans.**

**(c) Événements actifs, choix le plus coûteux** (10 ans) :

| Pays | Événements | Pop 0→1→5→10 ans | Dette %PIB 0→1→5→10 ans | Croissance 0→1→5→10 ans |
|---|---|---|---|---|
| MDG | 110 | 56→58→60→62 | 48→48→47→44 | 3,8→3,7→4,8→4,9 |
| FRA | 94 | 56→58→56→57 | 116→118→124→121 | 0,4→0,4→1,1→1,4 |
| USA | 97 | 56→61→57→57 | 124→126→132→146 | 2,3→2,3→2,0→2,2 |
| CHN | 84 | 56→58→54→56 | 99→101→110→117 | 4,5→4,4→3,2→3,2 |
| RUS | 81 | 56→55→53→53 | 17→19→27→35 | 0,9→0,8→0,8→-0,2 |
| BRA | 86 | 56→60→53→54 | 93→95→99→100 | 2,2→2,1→2,4→2,4 |
| NGA | 70 | 56→52→48→48 | 36→35→29→25 | 4,2→3,9→3,9→4,0 |
| IND | 77 | 56→57→62→64 | 84→82→74→67 | 7,0→6,9→6,7→6,8 |
| DEU | 91 | 56→65→63→55 | 63→64→71→78 | 1,3→1,2→0,8→0,9 |
| JPN | 98 | 56→56→61→56 | 205→201→187→173 | 0,7→0,6→0,6→1,0 |
| ZAF | 83 | 56→54→52→58 | 78→79→78→76 | 1,0→0,9→1,6→1,7 |
| MAR | 75 | 56→51→54→59 | 67→67→63→59 | 4,5→4,4→4,0→4,0 |
| EGY | 67 | 56→54→52→56 | 87→84→65→43 | 5,1→4,9→4,6→4,7 |
| SAU | 77 | 56→55→52→53 | 32→39→46→55 | -3,3→-3,4→3,4→3,3 |
| ARG | 70 | 56→48→46→47 | 80→68→44→31 | 2,1→1,5→3,1→3,2 |

**Total (c) : 1 260 événements sur 15 pays × 10 ans.**

### Nombre d'événements par pays et par catégorie

**Par catégorie** (universels + par pays, sur les 15 pays) :

| Catégorie | Nombre |
|---|---|
| social | 114 |
| économie | 67 |
| catastrophe | 49 |
| politique | 45 |
| sécurité | 32 |
| international | 31 |
| personnel | 15 |
| **Total** | **353** |

**Par pays** (universels + spécifiques) :

| Pays | Événements |
|---|---|
| MDG | 27 |
| FRA | 25 |
| USA | 24 |
| NGA | 24 |
| CHN | 23 |
| RUS | 23 |
| BRA | 23 |
| IND | 23 |
| DEU | 23 |
| JPN | 23 |
| ZAF | 23 |
| MAR | 23 |
| EGY | 23 |
| SAU | 23 |
| ARG | 23 |

### Tests (`src/engine/__tests__/events.test.ts`)

13/13 tests verts :
1. Non-régression `evenementsActifs=false` identique (15 pays × 120 mois)
2. Flux séparé : sondage identique avec/sans événements (DEU)
3. Fréquence cyclone MDG (1000 parties × 120 mois)
4. Saisons respectées (FRA canicule, IND mousson)
5. Plafond 2 événements / mois dont 1 majeur
6. Délai de réapparition et `unique` respectés
7. `multiplicateurMemoires` (MDG crises_place_13_mai)
8. Chaîne grève : FRA 40-60 %, JPN 0 %
9-13. Causes, déterminisme, plafonds, etc.

### PR

- **PR** : https://github.com/alphaproductionmg-pixel/Filoha/pull/17
- **Commit** : `fe46de7686f70ce678acccbfc7d50294f88c12cb`
- **Branche** : `arena/etape-07-evenements` (depuis `origin/main` `5f7ba09`)

Ne pas fusionner avant la validation du vérificateur.
