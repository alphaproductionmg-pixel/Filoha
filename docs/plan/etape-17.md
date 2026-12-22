# Étape 17 — Application Android construite par GitHub (Capacitor)

> Fichier de plan. Lis-le en entier avant de coder. Les versions et règles
> ci-dessous sont **déjà vérifiées** (documentation officielle) : ne les change
> pas. Si une valeur te semble fausse, écris-le dans `a_verifier.md` et garde
> quand même la valeur du plan.
> **[réglage de jeu]** = choix de jeu, pas une donnée réelle : à garder tel quel.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Un **APK** se télécharge depuis GitHub, s'installe sur un téléphone Android et
fonctionne **hors ligne**, sans que le propriétaire ait Android Studio ; un
**AAB signé** est prêt pour Google Play à chaque version (tag `v*`).

## 1. Règle d'or : non-régression

1. Le moteur ne change pas : l'audit 10 ans × 15 pays est **IDENTIQUE** (au
   centième) à celui de fin d'étape 16.
2. La version web (GitHub Pages, adresse `/Filoha/`) continue de marcher.
3. Une sauvegarde faite dans la version web d'avant cette étape se charge
   toujours (dans le navigateur) ; dans l'application, les sauvegardes passent
   par `@capacitor/preferences` (§4).

## 2. Versions à utiliser (npm, vérifiées le 07/12/2026)

| Paquet | Version |
|---|---|
| `@capacitor/core`, `@capacitor/android`, `@capacitor/cli` | **9.1.0** |
| `@capacitor/preferences` | 9.0.2 |
| `@capacitor/app` | 9.0.2 |
| `@capacitor/splash-screen` | 9.0.2 |
| `@capacitor/haptics` | 9.0.0 |
| `@capacitor/assets` (outil, en `devDependencies`) | 4.0.0 |

Exigences officielles de Capacitor 9 (capacitorjs.com, « Updating to 9.0 » et
« Setting Android Target SDK ») :
- **Node.js 24 ou plus** (le CLI 9 refuse Node 22) ;
- **JDK 21** ;
- Android : `minSdkVersion = 26` (Android 8.0), `compileSdkVersion = 37`,
  `targetSdkVersion = 37` (Capacitor 9.x = SDK cible 37 ; ne le change pas).

Exigence de Google Play (developer.android.com, « target API level ») : depuis
le **31/08/2026**, toute nouvelle application doit viser **au moins l'API 36**.
Le SDK 37 de Capacitor 9 respecte donc la règle.

Configuration (`capacitor.config.ts`) : `appId: 'mg.alphaproduction.filoha'`,
`appName: 'Filoha'`, `webDir: 'dist'`.

## 3. Deux builds web

- `npm run build` : version GitHub Pages, `base: '/Filoha/'` (inchangée).
- `npm run build:android` : `vite build --mode android` avec `base: './'`
  (sinon l'application affiche un écran vide), puis `npx cap sync android`.
- Aucun appel réseau : vérifie qu'aucune police, image ou script ne vient
  d'internet (les polices `@fontsource` sont déjà locales).

## 4. Sauvegarde dans l'application

- Adaptateur unique `src/store/stockage.ts` : `lire`, `ecrire`, `effacer`.
  Sur le web → `localStorage` ; dans l'application → `@capacitor/preferences`.
- **Migration au premier lancement** de l'application : si `localStorage`
  contient des sauvegardes et que Preferences est vide, les copier, relire
  pour vérifier, puis seulement ensuite marquer `migrationFaite = true`
  (ne jamais effacer avant la vérification).
- Profil joueur (succès, fiches lues, réglages) : même adaptateur.

## 5. Comportement Android

- **Bouton retour** (`App.addListener('backButton')`) — ordre :
  1. une fenêtre ou une fiche est ouverte → la fermer ;
  2. un écran secondaire → revenir à l'écran précédent ;
  3. écran principal d'une partie → mettre en pause et demander « Quitter le jeu ? »
     (la partie est sauvegardée avant) ;
  4. menu principal → demander « Quitter ? » puis `App.exitApp()`.
  Écris cette logique comme une **fonction pure** testable (`decisionRetour(etat)`).
- Android 16 et plus (cible ≥ 36), règles officielles à respecter :
  - **affichage bord à bord obligatoire** : le contenu passe sous la barre
    d'état et la barre de navigation → applique les marges de sécurité
    (`env(safe-area-inset-*)` ou la solution de la doc Capacitor 9) ; aucune
    barre du haut ne doit être cachée ;
  - **retour prédictif activé par défaut** : vérifie que le §5 marche quand même ;
  - sur grands écrans (≥ 600 dp), le blocage d'orientation est ignoré **sauf
    pour les jeux** → ajoute `android:appCategory="game"` dans le manifeste.
- Orientation : **portrait**.
- **Vibrations** : remplace `navigator.vibrate` par `@capacitor/haptics` dans
  l'application (le paramètre de l'étape 16 reste le même).
- **Arrière-plan** : `App.addListener('pause')` → sauvegarde automatique et
  musique coupée ; `resume` → reprise **en pause** (le joueur relance le temps).

## 6. Icône et écran de démarrage

- Icône : fond **ciel → sable** et symbole **FILOHA** (style illustré V5, logo
  de la maquette `#f-chargement`), aucun texte. Génère toutes les tailles avec
  `@capacitor/assets` à partir de
  `assets/icone.png` (1024 × 1024) et `assets/demarrage.png` (2732 × 2732).
- Si le propriétaire n'a pas encore fourni l'image, fais une icône simple en
  SVG avec les couleurs du style V5 et signale-le dans la PR.
- Écran de démarrage : fond ciel, logo FILOHA, au plus 2 s.

## 7. GitHub Actions : `.github/workflows/android.yml`

Machine `ubuntu-latest`, Node 24, JDK 21 (Temurin), SDK Android installé par
l'action officielle ; utilise les versions majeures actuelles des actions.

| Déclencheur | Ce que fait le workflow |
|---|---|
| chaque push sur `main` | tests + `npm run build:android` + `./gradlew assembleDebug` → **APK de test** en artifact `filoha-debug-apk` (gardé 30 jours) |
| chaque PR | même chose (le propriétaire peut tester avant de fusionner) |
| tag `v*` | APK + **AAB signé** (`./gradlew bundleRelease`) dans une **Release** GitHub |

- `versionName` = le tag sans « v » ; `versionCode` = `majeur × 10000 +
  mineur × 100 + correctif` (exemple : v1.2.3 → 10203), toujours croissant.
- Signature (tag seulement) avec les secrets : `ANDROID_KEYSTORE_BASE64`,
  `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
  Si un secret manque : le job s'arrête avec un message clair en français.
- **Ne crée PAS de clé de signature dans GitHub Actions** : le dépôt est public
  et les artifacts peuvent être téléchargés par d'autres. La clé est préparée
  à part par le propriétaire (avec son assistant) et ajoutée aux secrets.
  Ne demande jamais un mot de passe dans le chat ; ne l'écris jamais dans un fichier.
- Capacitor 9 active R8 (réduction du code) en version release : vérifie que
  l'AAB démarre bien (test du §9, point 7).

## 8. Guide du propriétaire (`docs/android.md`, clic par clic, en français simple)

1. **Télécharger l'APK** : GitHub → onglet « Actions » → dernière ligne avec ✅
   → en bas « Artifacts » → `filoha-debug-apk` → décompresser le zip.
2. **Installer** : ouvrir le fichier `.apk` sur le téléphone → autoriser
   « Installer des applis inconnues » pour l'application utilisée (Fichiers ou
   Chrome) → Installer.
3. **Mettre à jour** : installer le nouvel APK par-dessus (les sauvegardes restent).
4. **Ajouter les 4 secrets** : dépôt → Settings → Secrets and variables →
   Actions → « New repository secret » (nom exact, valeur collée).
5. **Créer une version** : onglet « Releases » → « Draft a new release » →
   tag `v1.0.0` → Publish ; attendre le ✅ ; télécharger l'AAB.
6. Note réelle (developer.android.com, « Android developer verification ») :
   depuis le 30/09/2026, Google exige un développeur vérifié pour installer des
   applications au Brésil, en Indonésie, à Singapour et en Thaïlande ; Google a
   annoncé l'extension à tous les pays en 2027. Le compte Google Play de
   l'étape 18 sert à cette vérification.

## 9. Tests obligatoires

1. **Non-régression** : audit identique à la fin de l'étape 16 (±0,01).
2. **Retour** : `decisionRetour` donne le bon résultat pour les 4 cas du §5.
3. **Stockage** : avec un faux Preferences, sauvegarder puis charger une partie
   de 120 mois donne un état identique.
4. **Migration** : `localStorage` avec 2 sauvegardes → copiées puis vérifiées ;
   si la relecture échoue, rien n'est effacé.
5. **Base** : le `index.html` du build Android utilise des chemins relatifs
   (`./assets/…`) ; celui du build web utilise `/Filoha/`.
6. **CI** : le workflow réussit sur la PR et produit `filoha-debug-apk`.
7. **Démarrage** : dans la CI, un émulateur Android (API 36 ou plus) installe
   l'APK de test et l'application démarre sans plantage (test de fumée de
   60 s maximum) [réglage de jeu].
8. **Hors ligne** : le build ne contient aucune adresse `http://` ou `https://`
   chargée au démarrage (recherche dans `dist/`, hors liens des crédits).

## 10. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` et
  `npm run build:android` OK, workflow ✅ sur la PR.
- Audit 10 ans × 15 pays : identique à 16 (tableau dans le `JOURNAL.md`).
- Dans le `JOURNAL.md` : taille de l'APK de test, durée du workflow.
- Lien direct vers l'artifact `filoha-debug-apk` de la PR dans le message final.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
