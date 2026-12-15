# 📘 CAHIER DES CHARGES — Simulateur de Président (document de référence)

> Ce document décrit TOUT le jeu. Les agents IA doivent s'y référer pour chaque tâche.

---

## 🎮 PARTIE 2 — DESCRIPTION DU JEU (Game Design)

### 2.1 Déroulement d'une partie
1. Écran titre → Nouvelle partie / Continuer / Paramètres
2. Choix du pays (liste avec drapeau et difficulté)
3. Choix du nom du président, du parti, de l'idéologie (gauche / centre / droite / autoritaire)
4. Écran principal (tableau de bord)
5. Le joueur prend des décisions puis appuie sur **« Mois suivant »**
6. Le jeu calcule les conséquences, affiche des événements, un rapport mensuel
7. Tous les 4 ou 5 ans : élections (si démocratie)
8. Fin de partie si défaite → écran de bilan avec score

### 2.2 Les statistiques principales du pays (variables)
| Variable | Valeur | Description |
|---|---|---|
| Popularité | 0–100 % | Opinion du peuple sur le président |
| Stabilité | 0–100 | Risque de révolte / coup d'État si bas |
| PIB | en milliards $ | Richesse du pays |
| Croissance | % par an | Évolution du PIB |
| Budget (trésor) | en milliards $ | Argent disponible |
| Dette | en milliards $ et % du PIB | |
| Inflation | % | Hausse des prix |
| Chômage | % | |
| Corruption | 0–100 | |
| Sécurité / criminalité | 0–100 | |
| Santé | 0–100 | Qualité du système de santé |
| Éducation | 0–100 | |
| Infrastructures | 0–100 | Routes, électricité, internet |
| Environnement | 0–100 | |
| Puissance militaire | score | Calculée selon troupes et équipement |
| Liberté / démocratie | 0–100 | |
| Soutien de l'armée | 0–100 | Si bas → risque de coup d'État |
| Soutien du parlement | 0–100 | Nécessaire pour voter les lois |
| Population | nombre | |

### 2.3 Formules de base (simplifiées — l'IA peut les améliorer)
- **Recettes mensuelles** = PIB × taux d'impôt moyen ÷ 12 × (1 − corruption/200)
- **Dépenses mensuelles** = somme des budgets des ministères + intérêts de la dette
- **Trésor** = trésor + recettes − dépenses (si négatif → la dette augmente)
- **Intérêts dette** = dette × taux d'intérêt ÷ 12 (taux plus élevé si dette > 90 % du PIB)
- **Croissance** dépend de : impôts (bas = +), infrastructures, éducation, stabilité, corruption (−), sanctions (−), commerce (+)
- **Inflation** augmente si on imprime de l'argent ou si les dépenses dépassent beaucoup les recettes
- **Popularité** évolue chaque mois selon : chômage (−), inflation (−), impôts élevés (−), santé/éducation (+), sécurité (+), scandales (−), lois populaires (+), propagande/médias (+)
- **Stabilité** dépend de : popularité, chômage, soutien de l'armée, liberté, criminalité
- **Risque de coup d'État** = élevé si soutien de l'armée < 30 et stabilité < 30
- **Risque de révolution** = élevé si popularité < 15 et stabilité < 20
- Les valeurs changent **doucement** (jamais de saut de +50 en un mois), pour que le jeu soit réaliste.

### 2.4 Niveaux de difficulté
- Facile : pays riche et stable
- Normal : pays moyen
- Difficile : pays pauvre, endetté, instable
- Option « Mode bac à sable » : argent illimité

---

## 📱 PARTIE 3 — LISTE DES ÉCRANS

1. **Écran de chargement / logo**
2. **Menu principal** : Nouvelle partie, Continuer, Paramètres, Crédits
3. **Choix du pays** : liste + recherche + drapeau + statistiques + difficulté
4. **Création du président** : nom, sexe, portrait, parti, idéologie
5. **Tableau de bord (écran principal)** : date, popularité, trésor, PIB, stabilité, bouton « Mois suivant », raccourcis vers les ministères
6. **Budget** : sliders pour le budget de chaque ministère, recettes vs dépenses
7. **Impôts** : impôt sur le revenu, sur les sociétés, TVA, douanes
8. **Ministères** : liste des ministres, leur compétence, leur loyauté, possibilité de les renvoyer / nommer
9. **Lois et Parlement** : proposer, amender, voter, promulguer, contester/ratifier et abroger des lois; sièges, coalition, seuils et outils constitutionnels propres au pays (étape 09 : `docs/plan/etape-09.md`)
10. **Diplomatie** : carte / liste des pays, relations (−100 à +100), actions
11. **Armée** : effectifs, équipement, budget, déclarer la guerre, missions
12. **Économie** : graphiques (PIB, chômage, inflation, dette) sur plusieurs années
13. **Société** : santé, éducation, sécurité, environnement
14. **Événements** : fenêtre pop-up avec texte + 2 à 4 choix
15. **Rapport mensuel** : résumé des changements (+/−)
16. **Élections** : campagne, sondages, résultats animés
17. **Actualités / journal** : fil d'infos du pays et du monde
18. **Succès / trophées**
19. **Paramètres** : langue, son, musique, vitesse, réinitialiser
20. **Fin de partie** : cause de la défaite, durée au pouvoir, score, rejouer

---

## 🏛️ PARTIE 4 — LISTES DE CONTENU

### 4.1 Ministères
Économie et Finances · Intérieur · Défense · Affaires étrangères · Justice · Santé · Éducation · Agriculture · Industrie et Commerce · Énergie et Mines · Transports et Infrastructures · Environnement · Travail et Emploi · Culture et Sport · Communication et Numérique · Tourisme

Chaque ministre a : nom, portrait, compétence (1–10), loyauté (1–10), corruption (1–10), parti.

### 4.2 Lois (exemples — au moins 40 à créer)
**Économie** : baisser/augmenter les impôts · salaire minimum · privatisation des entreprises publiques · nationalisation · zone économique spéciale · contrôle des prix · aide aux agriculteurs · subventions carburant
**Société** : santé gratuite · école gratuite et obligatoire · retraites · allocations chômage · lutte contre la pauvreté · logements sociaux
**Justice / sécurité** : loi anti-corruption · police renforcée · peine de mort (abolir/rétablir) · couvre-feu · réforme de la justice
**Libertés** : liberté de la presse · censure d'internet · droit de manifester · état d'urgence · limitation des mandats présidentiels
**Armée** : service militaire obligatoire · augmentation de l'armée · armée professionnelle
**Environnement** : protection des forêts · énergies renouvelables · taxe carbone · interdiction du plastique
**Politique** : référendum · changement de constitution · dissolution du parlement · décentralisation

Chaque loi a : nom, description, coût, effets (sur chaque variable), soutien nécessaire au parlement, réaction des groupes (peuple, armée, riches, pauvres, religieux, étrangers).

### 4.3 Actions diplomatiques
Envoyer un ambassadeur · Visite officielle · Accord commercial · Alliance militaire · Demander une aide financière · Prêt au FMI / Banque mondiale · Sanctions économiques · Embargo · Rompre les relations · Ultimatum · Déclarer la guerre · Proposer la paix · Rejoindre une organisation (ONU, Union africaine, UE, OTAN, BRICS, etc.)

### 4.4 Groupes sociaux (factions)
Peuple / classe moyenne · Pauvres · Riches / entrepreneurs · Armée · Religieux · Jeunes · Agriculteurs · Ouvriers / syndicats · Opposition · Médias · Investisseurs étrangers
→ Chaque groupe a un niveau de satisfaction 0–100.

### 4.5 Données de chaque pays (fichier countries.json)
```
{
  "id": "MDG",
  "nom": { "fr": "Madagascar", "en": "Madagascar" },
  "drapeau": "flags/mdg.png",
  "continent": "Afrique",
  "population": 30000000,
  "pib_milliards": 16,
  "croissance": 4.0,
  "dette_pourcent_pib": 55,
  "inflation": 7,
  "chomage": 2,
  "corruption": 70,
  "regime": "république",
  "duree_mandat": 5,
  "puissance_militaire": 15,
  "ressources": ["vanille", "nickel", "graphite", "tourisme"],
  "allies": [],
  "difficulte": "difficile"
}
```
👉 Commencer avec **10 à 20 pays**, puis ajouter les autres (environ 195).

### 4.6 Format d'un événement (fichier events.json)
```
{
  "id": "greve_enseignants",
  "titre": { "fr": "Grève des enseignants", "en": "Teachers' strike" },
  "texte": { "fr": "Les enseignants réclament une hausse de salaire de 20 %.", "en": "..." },
  "conditions": { "education_min": 0, "budget_education_max": 40 },
  "probabilite": 0.05,
  "choix": [
    { "texte": "Accepter (+20 % salaires)", "effets": { "tresor": -0.5, "popularite": 3, "education": 2 } },
    { "texte": "Négocier 10 %", "effets": { "tresor": -0.25, "popularite": 1 } },
    { "texte": "Refuser", "effets": { "popularite": -4, "stabilite": -3 } }
  ]
}
```

### 4.7 Idées d'événements (au moins 150 à écrire)
Catastrophes : cyclone, inondation, sécheresse, séisme, épidémie, incendie de forêt
Économie : crise mondiale, découverte de pétrole/minerai, effondrement de la monnaie, hausse du prix du riz, investisseur étranger, faillite d'une banque
Politique : scandale de corruption d'un ministre, démission, motion de censure, manifestation, grève générale, tentative de coup d'État, journaliste arrêté, attentat
International : un pays voisin demande de l'aide, menace d'invasion, réfugiés, sommet international, sanctions, visite d'un chef d'État
Société : record sportif, découverte scientifique, festival, criminalité en hausse, pénurie d'électricité
Personnels : rumeur sur le président, problème de santé, tentative d'assassinat, famille du président dans un scandale

### 4.8 Succès (trophées)
Rester au pouvoir 10 ans · Dette à zéro · Popularité à 90 % · Gagner une guerre · Réélu 3 fois · Croissance à 10 % · Corruption sous 10 · Survivre à un coup d'État · Devenir une superpuissance · etc.

---

## 🎨 PARTIE 5 — LISTE DES IMAGES ET SONS

### Images
- Logo du jeu
- Icône de l'application (512 × 512 px)
- Fond d'écran du menu (palais présidentiel la nuit)
- ~195 drapeaux (gratuits : bibliothèque « flag-icons » ou « country-flag-icons »)
- Carte du monde simple (SVG gratuit)
- 30 icônes de statistiques (popularité, argent, armée, santé…) → bibliothèque gratuite **Lucide** ou **Phosphor Icons**
- 16 icônes de ministères
- 20 à 40 portraits de personnages (ministres, président) — style illustration, pas de vraies personnes
- 20 illustrations d'événements (cyclone, manifestation, sommet…)
- Captures d'écran pour Google Play

**Exemple de prompt pour IA d'images :**
```
Flat vector illustration, mobile game style, dark navy blue background with gold accents,
[SUJET : presidential palace at night / crowd protesting / cyclone hitting a coastal city],
clean, minimal, no text
```

### Sons
- Musique du menu (solennelle, orchestrale)
- Musique de jeu (calme, ambiance « bureau présidentiel »)
- Sons : clic, mois suivant, notification d'événement, victoire électorale, défaite, alarme (crise)

⚠️ N'utilisez pas de vraies photos de présidents réels ni de musiques protégées par des droits d'auteur.

---

## 🛠️ PARTIE 6 — ARCHITECTURE TECHNIQUE (pour l'IA)

```
/src
  /data          → countries.json, laws.json, events.json, ministers.json, achievements.json
  /i18n          → fr.json, en.json
  /engine        → simulation.ts (calcul du tour), economy.ts, politics.ts, diplomacy.ts,
                   military.ts, events.ts, elections.ts, ai.ts (IA des autres pays)
  /store         → gameStore.ts (Zustand)
  /screens       → un fichier par écran
  /components    → boutons, cartes, jauges, graphiques, pop-ups
  /assets        → images, sons
```
- Le **moteur de simulation** doit être séparé de l'interface (testable seul).
- Graphiques : bibliothèque **Recharts**.
- Sauvegarde automatique à chaque tour + 3 emplacements de sauvegarde.
- Générateur de nombres aléatoires avec « seed » pour pouvoir reproduire une partie.

---

## ✅ PARTIE 8 — LISTE DE VÉRIFICATION (tests)

- [ ] Le jeu démarre sans erreur
- [ ] On peut choisir un pays et commencer
- [ ] « Mois suivant » fonctionne et les chiffres changent de façon logique
- [ ] Augmenter les impôts → plus d'argent mais moins de popularité
- [ ] La sauvegarde fonctionne après avoir fermé l'application
- [ ] Les événements apparaissent et les choix ont des effets
- [ ] Les élections arrivent au bon moment
- [ ] On peut perdre (coup d'État, révolution, faillite…)
- [ ] Le jeu n'est ni trop facile ni impossible (jouer 3 parties complètes)
- [ ] Les textes sont traduits en français et en anglais
- [ ] Le jeu marche sur un vieux téléphone Android
- [ ] Pas de faute d'orthographe dans les textes

---

## 🚀 PARTIE 9 — LISTE POUR LA PUBLICATION

- [ ] Nom du jeu unique (vérifier qu'il n'existe pas déjà sur Google Play)
- [ ] Compte Google Play Console (25 $ une seule fois, carte Visa/Mastercard internationale)
- [ ] Icône 512 × 512 px
- [ ] Bannière 1024 × 500 px
- [ ] 4 à 8 captures d'écran
- [ ] Description courte (80 caractères) et longue (4000 caractères) — demandez à une IA de l'écrire
- [ ] Politique de confidentialité (page web, obligatoire) — une IA peut la rédiger
- [ ] Classification du contenu (questionnaire Google)
- [ ] Fichier AAB signé
- [ ] Test fermé avec au moins 12 testeurs pendant 14 jours (obligatoire pour les nouveaux comptes personnels Google Play)
- [ ] Compte pour recevoir les paiements (banque, ou Payoneer)

---

## 💡 PARTIE 10 — CONSEILS IMPORTANTS

1. **Commencez petit** : terminez les étapes 1 à 7 avant tout le reste. C'est déjà un vrai mini-jeu.
2. **Sauvegardez** le projet sur GitHub (demandez à l'IA de vous expliquer comment).
3. **Ne changez pas de technologie** en cours de route, même si une IA vous le propose.
4. Si une IA tourne en rond sur un bug, **ouvrez une nouvelle conversation**, recollez le PROMPT PRINCIPAL et expliquez le problème.
5. **Démarquez-vous** : par exemple, un mode « Afrique » ou « Madagascar » détaillé (régions, cyclones, vanille, riz…) que les autres jeux n'ont pas.
6. Faites tester par des amis et écoutez leurs avis.
