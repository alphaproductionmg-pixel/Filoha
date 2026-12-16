# Étape 06 — Sauvegarde et chargement

> Fichier de plan. Lis-le en entier avant de coder. Pas de recherche à faire :
> tout est décidé ici. Si un point te semble impossible, écris-le dans
> `a_verifier.md` et propose une solution, sans changer le reste.

---

## 0. Le but en une phrase

Le joueur peut **fermer le jeu et reprendre exactement où il était**, avec la
**même suite d'événements** (même hasard), sur ordinateur aujourd'hui et sur
téléphone plus tard.

## 1. Une seule porte d'entrée : `src/utils/storage.ts`

Tout le jeu passe par ce fichier (personne d'autre n'appelle `localStorage`).
API **asynchrone** (avec `Promise`) pour pouvoir brancher Capacitor Preferences
à l'étape 17 sans toucher au reste du code :

```ts
export type Emplacement = 'auto' | 'slot1' | 'slot2' | 'slot3';

export interface ResumeSauvegarde {
  emplacement: Emplacement;
  paysId: string;           // ex. « MDG »
  nomPresident: string;
  dateJeu: string;          // ex. « Mars 2027 »
  tour: number;
  popularite: number;       // arrondi à l'unité
  dateReelle: string;       // ISO, moment de la sauvegarde
}

sauvegarder(emplacement, etat: GameState): Promise<void>
charger(emplacement): Promise<ResultatChargement>     // { ok: true, etat } | { ok: false, raison }
listerSauvegardes(): Promise<ResumeSauvegarde[]>
supprimer(emplacement): Promise<void>
possedeSauvegarde(): Promise<boolean>                  // vrai si « auto » existe
```

Clés : `filoha:sauvegarde:auto`, `filoha:sauvegarde:slot1` … `slot3`.
Les réglages (`settingsStore`) restent à part, sans changement.

## 2. Format du fichier

```json
{
  "format": "filoha-sauvegarde",
  "version": 2,
  "resume": { ...ResumeSauvegarde },
  "etat": { ...GameState complet }
}
```

- `GameState` **complet** : statistiques, `politiqueFiscale`, `budget` (étape 05),
  capital politique, historique des sondages, historique du briefing, causes,
  effets différés, `seed`, `tour`, date, président, niveau de jeu, mode de départ.
- Le hasard est déjà recréé par `creerGenerateur(seed + tour)` : il suffit de
  sauvegarder `seed` et `tour`, rien d'autre.
- `GameState.version` passe à la valeur actuelle + 1 (utilise une constante
  `VERSION_ETAT` dans `constants.ts`).
- Taille maximale : **200 Ko** par sauvegarde après 120 mois (les historiques
  restent plafonnés : 12 mois pour le briefing comme à l'étape 04).

## 3. Migrations (anciennes sauvegardes)

- Fonction pure `migrerEtat(objet: unknown): ResultatChargement` dans
  `src/engine/migrations.ts`.
- Si `version` < `VERSION_ETAT` : appliquer les migrations **une par une**
  (v1 → v2 → …). Chaque migration ajoute les champs manquants avec leur valeur
  de départ (ex. `budget` tout à 0, capital = 30).
- Si `version` > `VERSION_ETAT` (sauvegarde d'une version plus récente) :
  refuser avec le message « Sauvegarde créée avec une version plus récente du jeu ».
- Si le JSON est illisible ou s'il manque des champs essentiels (`pays.id`,
  `statistiques`, `seed`, `tour`, `date`) : refuser avec « Sauvegarde abîmée ».
  **Ne jamais planter.** Garder une copie sous `filoha:sauvegarde:corrompue`
  pour l'analyse, et ne pas effacer l'original.

## 4. Quand sauvegarder

1. **Automatique** (`auto`) :
   - à la fin de chaque mois simulé ;
   - quand l'application passe en arrière-plan (`document.visibilitychange` →
     `hidden`) ;
   - quand le joueur revient au menu.
2. **Manuelle** : bouton **Sauvegarder** dans le menu pause → choix d'un des 3
   emplacements. Si l'emplacement est occupé : « Remplacer la sauvegarde de
   [pays], [date] ? » Oui / Non.
3. Pendant la sauvegarde, la simulation ne doit pas avancer (pas de demi-mois).

## 5. Écrans

- **Menu principal** :
  - « Continuer » = actif seulement si `auto` existe → charge `auto` ;
  - « Charger une partie » = liste des 4 emplacements (auto + 3), chaque carte
    montre drapeau, président, date du jeu, tour, popularité, date réelle.
    Boutons Charger / Supprimer (avec confirmation).
- **Menu pause** (en jeu) : Reprendre · Sauvegarder · Charger · Menu principal.
- **Nouvelle partie** quand `auto` existe : avertir « La partie automatique en cours
  sera remplacée. » Oui / Non.
- **Exporter la partie** (dans Charger, petit bouton) : télécharge le fichier
  `.json` de la sauvegarde. **Importer** : choisir un fichier `.json` → passe par
  `migrerEtat`. (Utile pour envoyer une partie à vérifier.)
- Thème sombre bleu nuit et or, polices V3, testé à **320×568, 360×640 et
  412×915**, cibles touchables ≥ 44 px. Positions dans `src/ui/disposition.ts`.
- Textes en français ET dans le fichier de langue anglais (i18n déjà en place).

## 6. Tests obligatoires (Vitest)

1. **Reprise identique** : MDG, FRA et NGA (seed fixe). Jouer 37 mois → sauvegarder
   → charger → jouer 83 mois. Résultat **strictement identique** (égalité
   profonde de `GameState`) à 120 mois joués sans interruption. Pareil avec un
   budget modifié (TVA +10 %, santé +20 %) au mois 10.
2. **Auto-sauvegarde** : après chaque mois, `auto` contient le bon `tour`.
3. **Arrière-plan** : un faux `visibilitychange` → `hidden` déclenche une sauvegarde.
4. **JSON abîmé** : texte au hasard → `{ ok: false, raison: 'abimee' }`, pas
   d'exception, l'original n'est pas effacé, la copie `corrompue` existe.
5. **Version trop récente** : `version: 999` → refus avec le bon message.
6. **Migration** : une sauvegarde de l'ancienne version (sans `budget`, sans
   capital) se charge avec `budget` à 0 et capital à 30, puis la partie continue
   sans erreur pendant 24 mois.
7. **Taille** : après 120 mois, la sauvegarde fait < 200 Ko.
8. **Emplacements** : 3 manuels + auto ; remplacement demandé seulement si occupé ;
   supprimer vide bien l'emplacement.
9. **Menu** : « Continuer » grisé sans `auto`, actif avec `auto`.
10. **Export / import** : exporter puis importer redonne le même `GameState`.
11. **Non-régression** : l'audit 10 ans × 15 pays sans action donne les mêmes
    chiffres qu'à la fin de l'étape 05 (±0,01).

## 7. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` OK.
- Audit 10 ans × 15 pays, tableau dans le `JOURNAL.md`, avec une ligne
  « reprise après sauvegarde identique : oui/non » pour les 15 pays.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.

## Précisions du vérificateur

- `src/engine/constants.ts` exporte `VERSION_ETAT = 8`, `TAILLE_MAX_SAUVEGARDE_OCTETS = 200000` et `RAPPORTS_GARDES = 12`. La constante privée de `gameStore.ts` est supprimée.
- Chaque fichier contient aussi `rapports`, les 12 derniers rapports du store (briefing, Dossiers et sondages). Ils font partie de la reprise identique.
- `resume.dateJeu` est `{ mois, annee }` et s'affiche au format `03/2026`.
- `storage.ts` est l'unique porte d'entrée du stockage. Son support interchangeable asynchrone expose `{ lire, ecrire, effacer }` et `definirSupport()` (préparation Capacitor étape 17). `JSON.stringify` est exécuté avant tout `await`. `sauvegarder` renvoie `Promise<boolean>` et retourne `false` si le stockage refuse ou si une exception survient.
- `charger` renvoie `vide` si la clé est absente ; `abimee` pour une sauvegarde illisible/invalide, en déposant une copie sous `filoha:sauvegarde:corrompue` sans effacer l'original ; `trop_recente` si la version est supérieure à 8.
- `src/engine/migrations.ts` : `migrerEtat` ne lance jamais d'exception. Pour toute version < 8, il ajoute sans écraser les autres données : champs de `initialiserPartie(pays, modeDepart)` manquants (statistiques, `reperes`, `politiqueFiscale`), capital 30, `dernierDiscoursMois: -1`, `budget: budgetVide()`, `chocsPrix: []`, `chocPrixApplique: 0`, `effetsDifferes: []`.
- Le store expose `chargerPartie(etat, rapports)`, `sauvegarderAuto()` et `sauvegarderDans(emplacement)`. `avancerTour` sauvegarde `auto` après chaque mois. Le bouton « Commencer à gouverner » sauvegarde `auto`.
- Le menu principal propose Nouvelle partie · Continuer · Charger une partie · Paramètres. Si `auto` existe, Nouvelle partie demande « La partie automatique en cours sera remplacée. » avec Oui / Non.
- Le panneau ⚙️ remplace « Quitter la partie » et offre Langue, Reprendre, Sauvegarder, Charger et Menu principal. Son ouverture met le temps en pause. Charger et Menu principal sauvegardent d'abord `auto`. Le retour au menu ne laisse jamais un écran noir.
- Les choix d'emplacement tiennent sur deux lignes : « Emplacement 1 », puis en petit « Madagascar · 03/2026 » ou « Emplacement vide ».
- L'écran « Charger une partie » affiche 4 cartes. Charger / Exporter / Supprimer sont des boutons texte sans icône, d'au moins 44 px, lisibles à 320 px. Supprimer demande « Supprimer cette sauvegarde ? » Oui / Non. Après les cartes : Importer un fichier `.json`, puis Retour (à la partie si elle existe, sinon au menu).
- Quand `document.visibilitychange` passe à `hidden`, le jeu se met en pause et sauvegarde `auto`.
- `Briefing.tsx` traduit les libellés via `t(ligne.libelle)` au lieu d'afficher une clé brute ; la variation de population utilise un séparateur de milliers (ex. `+60 335`).
- Textes FR/EN à clés identiques. Textes français exacts : « Sauvegarde abîmée » et « Sauvegarde créée avec une version plus récente du jeu ».
- Ne jamais modifier `src/engine/__tests__/helpers.ts` (fichier utilisé par l'audit).
- Tests additionnels obligatoires : reprise état **et rapports** identiques après 37 mois + sauvegarde/chargement + 83 mois sur chacun des 15 pays ; même test avec TVA +10 % et santé +20 % au mois 10 pour MDG, FRA et NGA ; test Briefing qui interdit la chaîne `indicateurs.` ; parcours jouer 2 mois → Menu principal → Continuer avec même tour et même seed.
