# Étape 18 — Préparation Google Play : publicités, consentement, documents, vérification finale

> Fichier de plan. Lis-le en entier avant de coder. Les règles réelles
> ci-dessous (Google Play, AdMob, pays du propriétaire) sont **déjà vérifiées** :
> ne les change pas. Si une valeur te semble fausse, écris-le dans
> `a_verifier.md` et garde quand même la valeur du plan.
> **[réglage de jeu]** = choix de jeu, pas une donnée réelle : à garder tel quel.
> Données vérifiées le 07/12/2026.

---

## 0. Le but en une phrase

Tout est **prêt pour Google Play** : publicités AdMob (identifiants de **test**),
écran de consentement, politique de confidentialité, fiche de la boutique en FR
et EN, guides clic par clic pour le propriétaire, et une **vérification finale**
où plus aucune donnée n'est « à vérifier ».

## 1. Règle d'or : non-régression

1. Les publicités **ne changent aucune donnée réelle** ni aucun calcul du moteur.
   Publicités coupées, l'audit 10 ans × 15 pays est **IDENTIQUE** (au centième)
   à celui de fin d'étape 17.
2. La version web (GitHub Pages) n'affiche **aucune** publicité.
3. Le jeu reste jouable **hors ligne** : sans internet, pas de publicité, et
   rien n'est bloqué.

## 2. Décisions du propriétaire

Elles sont écrites dans le message d'envoi de cette étape : licence du code et
des contenus, nom de l'application sur Google Play, adresse e-mail de contact
publique, public cible (âge). **Ne commence pas** si une de ces réponses manque :
demande-la.

## 3. Pas d'achat intégré (règle réelle)

Google Play ne permet **pas** l'enregistrement d'un compte marchand à
**Madagascar** (Play Console Help, « Supported locations for developer and
merchant registration » : Madagascar = enregistrement développeur ✔, marchand ✘).
Sans compte marchand, impossible de vendre un achat intégré.
- **N'installe aucune bibliothèque d'achat** (ni `cordova-plugin-purchase`, ni
  autre). Pas de bouton « Supprimer les publicités ».
- Corrige la ligne de l'étape 18 dans `AGENTS.md` (« Achat intégré… ») avec
  cette règle et sa source.

## 4. Publicités AdMob

- Plugin : `@capacitor-community/admob` **9.0.0** (compatible Capacitor 9, Node 24).
- **Identifiants de TEST de Google** (tant que le propriétaire n'a pas fourni
  les vrais) :
  - application Android : `ca-app-pub-3940256099942544~3347511713`
  - interstitiel : `ca-app-pub-3940256099942544/1033173712`
  - récompensée : `ca-app-pub-3940256099942544/5224354917`
  Mets-les dans **un seul fichier** `src/pub/identifiants.ts` (les vrais
  remplaceront ces lignes, rien d'autre).
- **Pas de bannière** : l'écran V4 n'a pas de place prévue.

### 4.1 Publicité récompensée (choisie par le joueur)

- Récompense : **+10 de capital politique**, au plus **1 fois par mois de jeu**
  [réglage de jeu].
- Jamais d'argent dans le trésor, jamais d'annulation d'un événement ou d'une
  crise : le réalisme est la priorité du jeu (les vraies données ne bougent pas
  pour une publicité).
- Bouton visible seulement si une publicité est chargée.

### 4.2 Publicité entre les tours (interstitiel)

- Au plus **1 toutes les 5 minutes** (règle d'AGENTS).
- Seulement à une **pause naturelle** : après la fermeture du rapport mensuel.
- **Jamais** : pendant le tutoriel, pendant les 10 premières minutes de la
  toute première partie [réglage de jeu], pendant un événement, une crise, une
  élection, une guerre, ou quand une fenêtre est ouverte.
- Le jeu est en pause pendant la publicité et reprend en pause.

## 5. Consentement (RGPD et confidentialité)

- Google exige une plateforme de consentement certifiée pour les utilisateurs
  de l'Espace économique européen, du Royaume-Uni et de la Suisse : utilise le
  **formulaire UMP de Google** fourni par le plugin (`requestConsentInfo`, puis
  `showConsentForm` si nécessaire).
- Aucune publicité avant la fin de ce parcours. Refus = publicités non
  personnalisées.
- Bouton **« Options de confidentialité »** dans les Paramètres quand le
  plugin indique qu'il est requis.
- L'identifiant publicitaire (`AD_ID`) est ajouté par le SDK Google : à
  déclarer dans la fiche « Sécurité des données » (§7).

## 6. `app-ads.txt`

AdMob vérifie un fichier `app-ads.txt` à la **racine du site du développeur**
indiqué sur Google Play. Le site actuel (`/Filoha/`) n'est pas une racine :
- explique au propriétaire comment créer le dépôt
  `alphaproductionmg-pixel.github.io` avec `app-ads.txt` à sa racine ;
- contenu : la ligne fournie par AdMob une fois le compte créé (ne l'invente pas) ;
- point à confirmer dans la documentation AdMob (sous-domaine `github.io`) :
  écris le résultat dans le rapport.

## 7. Documents à créer

| Fichier | Contenu |
|---|---|
| `docs/politique-de-confidentialite.md` (publiée sur GitHub Pages, FR et EN) | aucun compte, aucun serveur ; parties et réglages restent sur le téléphone ; ce que collectent AdMob et UMP (selon la page officielle de Google sur les données du SDK Google Mobile Ads, citée) ; comment refuser ; contact |
| `docs/securite-des-donnees.md` | réponses au formulaire « Sécurité des données » de Play Console, une par question, avec la source Google |
| `docs/fiche-google-play.md` | FR et EN : titre (≤ **30** caractères), description courte (≤ **80**), longue (≤ **4 000**), mots-clés ; « personnages fictifs, données réelles sourcées (FMI, Banque mondiale, OMS…) » ; aucun nom de dirigeant réel |
| `docs/images-google-play.md` | liste et fichiers : icône **512 × 512** PNG, image de présentation **1024 × 500**, au moins **2** captures téléphone (portrait) faites avec Playwright |
| `docs/google-play.md` | guide clic par clic du compte Play Console (§8) |
| `docs/admob.md` | guide clic par clic du compte AdMob (§8) |

## 8. Guides pour le propriétaire (français simple, clic par clic)

**Google Play Console** (règles officielles) :
- ⚠️ **Payant** : frais d'inscription **unique de 25 dollars US**, par carte
  Visa ou Mastercard (les cartes **prépayées sont refusées**). Le guide le dit
  en premier, en gras.
- Vérification d'identité (pièce d'identité) du compte personnel.
- Compte personnel créé après le 13/11/2023 : **test fermé avec au moins
  12 testeurs inscrits pendant 14 jours de suite** avant de pouvoir publier
  en production. Le guide explique comment inviter les testeurs (liste
  d'e-mails, lien d'inscription).
- Envoi de l'**AAB** (Release de l'étape 17) ; signature des applications par
  Google Play (« Play App Signing ») : la clé de l'étape 17 sert de clé d'envoi.
- Questionnaire de classification du contenu (IARC), public cible, « contient
  des annonces : oui », accès à l'application (aucun compte), pays.

**AdMob** :
- Création du compte, ajout de l'application, création des 2 blocs
  (interstitiel, récompensée), où trouver les vrais identifiants.
- Paiement : à Madagascar, AdMob paie par **virement bancaire** (AdMob Help,
  « Add your payment method » : Madagascar = virement ✔, chèque ✘) ;
  informations fiscales demandées par Google.

## 9. Vérification finale des données (feuille de route, étape 18)

- `docs/recherches/a_verifier.md` : **0 point ouvert**. Pour chaque point :
  vérifié (2 sources) → valeur gardée ou corrigée ; impossible à vérifier →
  la donnée est retirée du jeu ou remplacée par une donnée vérifiée, avec une
  ligne dans le rapport.
- Aucune donnée réelle avec `"statut": "a_verifier"` dans `src/data/`.
- Toutes les `date_verification` présentes.
- Aucun nom de la liste `src/data/noms_interdits.json` dans les textes.
- Rapport `docs/recherches/etape-18.md`.

## 10. Version 1.0.0

- `package.json` version `1.0.0` ; écran Paramètres affiche « 1.0.0 ».
- Licence : celle choisie par le propriétaire (§2), dans `LICENSE` et le README.
- README : section « Installer » et « Confidentialité » (lien vers la page publiée).
- **Ne crée pas le tag** `v1.0.0` toi-même : le propriétaire le fera après la
  vérification (guide de l'étape 17).

## 11. Tests obligatoires

1. **Non-régression** : publicités coupées → audit identique à la fin de 17 (±0,01).
2. **Web** : le build GitHub Pages ne charge pas le plugin AdMob.
3. **Intervalle** : sur 60 minutes simulées, jamais 2 interstitiels à moins de
   5 minutes ; aucun pendant le tutoriel ni dans les 10 premières minutes.
4. **Moments interdits** : aucun interstitiel pendant un événement, une
   élection, une guerre ou une fenêtre ouverte.
5. **Récompense** : +10 capital, au plus 1 fois par mois de jeu ; trésor et
   statistiques inchangés.
6. **Consentement** : aucune demande de publicité avant la fin du parcours UMP
   (faux plugin).
7. **Hors ligne** : sans réseau, le jeu tourne 120 mois sans erreur.
8. **Pas d'achat** : aucun paquet d'achat dans `package.json`.
9. **Fiche** : longueurs du titre (≤ 30), description courte (≤ 80) et longue
   (≤ 4 000) respectées en FR et EN.
10. **Données** : 0 point dans `a_verifier.md` ; 0 `"a_verifier"` dans `src/data/`.

## 12. Fin d'étape (règles AGENTS 21 et 22)

- `npx tsc --noEmit` = 0 erreur, tous les tests verts, `npm run build` et
  `npm run build:android` OK, workflow ✅.
- Audit complet 10 ans × 15 pays + actions du joueur (tableau final dans le `JOURNAL.md`).
- Parcours Playwright de tous les écrans en FR et EN, captures dans `docs/captures/etape-18/`.
- Pousser sur la branche, ouvrir la PR, donner le **lien de la PR et le commit**.
  Ne pas écrire « terminé » avant le push.
