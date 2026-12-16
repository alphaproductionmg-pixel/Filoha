<div align="center">

# 🏛️ FILOHA
### Simulateur de Président — Jeu mobile de stratégie politique

*« Filoha » signifie « Président » en malgache.*

![Plateforme](https://img.shields.io/badge/plateforme-Android%20%7C%20iOS%20%7C%20Web-0b1a33?style=for-the-badge)
![Statut](https://img.shields.io/badge/statut-en%20développement-d4af37?style=for-the-badge)
![Langues](https://img.shields.io/badge/langues-FR%20%7C%20EN-0b1a33?style=for-the-badge)

**[🎮 Jouer à la version de test](https://alphaproductionmg-pixel.github.io/Filoha/)** · **[🗺️ Feuille de route](#️-feuille-de-route)** · **[🐞 Signaler un bug](https://github.com/alphaproductionmg-pixel/Filoha/issues)**

</div>

---

## 📖 Présentation

**Filoha** est un jeu mobile de simulation politique : **vous devenez le président d'un pays** et vous devez le diriger.

Fixez les impôts, votez les lois, nommez vos ministres, gérez l'armée, négociez avec les autres nations et affrontez les crises : cyclones, grèves, scandales, coups d'État… Chaque décision a des conséquences.

🎯 **Objectif :** rester au pouvoir le plus longtemps possible et rendre votre pays **prospère, stable et puissant**.

💀 **Vous perdez si :** vous perdez les élections, l'armée fait un coup d'État, le peuple se révolte, le pays fait faillite ou vous perdez une guerre.

---

## ✨ Fonctionnalités

| | Système | Description |
|---|---|---|
| 🌍 | **15 pays jouables** | Des profils complets et réalistes : Madagascar, France, États-Unis, Chine, Russie, Brésil, Nigéria, Inde, Allemagne, Japon, Afrique du Sud, Maroc, Égypte, Arabie saoudite, Argentine |
| 💰 | **Économie** | PIB, croissance, inflation, chômage, dette, budget, impôts, TVA, douanes |
| 🏛️ | **Ministres** | Nommez et renvoyez 16 ministres selon leur compétence, leur loyauté et leur corruption — compétence influence l'efficacité du poste, loyauté embelli les chiffres (et la vérité finit par sortir), corruption déclenche des scandales |
| 📜 | **Lois et Parlement** | Proposer, faire voter, ratifier ou abroger des lois; sièges ordonnés par familles, coalitions, procédures constitutionnelles, vote budgétaire automatique et shutdown limité avec reconduction |
| 👥 | **Groupes sociaux** | Peuple, armée, entrepreneurs, jeunes, religieux, syndicats… chacun réagit à vos choix |
| 🤝 | **Diplomatie** | Alliances, accords commerciaux, sanctions, aide internationale, FMI, ONU, Union africaine |
| ⚔️ | **Armée** | Effectifs, équipement, guerres, traités de paix |
| ⚡ | **Événements** | Plus de 150 événements aléatoires : catastrophes, crises, scandales, découvertes |
| 🗳️ | **Élections** | Campagnes, sondages, débats, résultats en direct |
| 📊 | **Statistiques** | Graphiques de l'évolution du pays et journal d'actualités |
| 🏆 | **Succès** | Trophées à débloquer |
| 💾 | **Sauvegarde** | Sauvegarde automatique et 3 emplacements manuels |
| 📴 | **Hors-ligne** | Se joue sans connexion internet |

---

## 🎮 Comment jouer

1. **Choisissez un pays** (facile, normal ou difficile)
2. **Créez votre président** : nom, parti, idéologie
3. **Gérez votre pays** depuis le tableau de bord présidentiel
4. Appuyez sur **« Mois suivant »** pour faire avancer le temps
5. **Répondez aux événements** et surveillez votre **popularité** et votre **stabilité**
6. **Gagnez les élections** et restez au pouvoir !

---

## 📲 Télécharger

| Plateforme | Disponibilité |
|---|---|
| 🌐 **Navigateur (version de test)** | [alphaproductionmg-pixel.github.io/Filoha](https://alphaproductionmg-pixel.github.io/Filoha/) |
| 🤖 **Android (APK de test)** | Bientôt disponible dans [Releases](https://github.com/alphaproductionmg-pixel/Filoha/releases) |
| ▶️ **Google Play** | Bientôt disponible |
| 🍎 **App Store** | Prévu plus tard |

---

## 🗺️ Feuille de route

- [x] **Étape 00** — Préparation du dépôt
- [x] **Étape 01** — Création du projet et mise en ligne automatique
- [x] **Étape 02** — Choix du pays et création du président
- [x] **Étape 03** — Moteur de simulation
- [x] **Étape 03B** — Réalisme : profils des pays
- [x] **Étape 03C** — Fondations du réalisme (recherche FMI ✅, architecture scénarios ✅, système politique §2.3 ✅, variables §2.4 ✅, capacité de l'État + effets différés ✅, PIB nominal ✅, séparation difficulté du pays / niveau de jeu ✅, lune de miel + usure ✅, tensions sociales ✅, soldes budgétaires réels ✅, réaction fiscale ✅, **corrections : dette détachée de la croissance nominale ✅, popularité ZAF ✅, 3 bugs effets différés ✅, données recherche actualisées (RSF 2026 / CPI 2025 / WJP 2025) ✅, dette réaliste (taux nominal + dette devises indexée + plafond intérêts) ✅, chômage sur l'écart ✅, bornes/délai effets différés ✅, soldes restaurés aux vraies données ✅, intérêts de départ = tableau recherche (taux implicite + évolution progressive + dépréciation devises, indexation locale supprimée) ✅, chômage renforcé (1–3 pts/pt + asymétrie) ✅, règle AGENTS.md données de recherche jamais modifiées ✅, taux d'intérêt corrigé (variation depuis le départ, pas de double-compte de l'inflation/risque) ✅, déficit financé par emprunt dès le mois 1 (trésor stable, crise si marchés ne prêtent plus) ✅, **corrections audit (6 problèmes) : crise des marchés plus au départ + double-comptage supprimé ✅, trajectoires FMI WEO inflation/croissance ✅, recettes/dépenses de départ = FMI Fiscal Monitor ✅, baisse d’impôts réduit recettes + plafond sur hausses ✅, multiplicateurs budgétaires + loi d’Okun (décisions changent croissance/chômage) ✅, stabilité de départ = WGI 2024 ✅, règles 19–22 AGENTS.md + test règle 21 ✅**, **audit 03C : 5 défauts du moteur ✅, budget et taux sans action = trajectoires FMI + données 2025 FMI ✅****)
- [x] **Étape 04** — Tableau de bord et rapport mensuel (écran principal · bandeau · barre popularité · indicateurs · contrôle temps ⏸▶⏩ · briefing chef de cabinet · capital politique + Discours à la nation · sondage avec marge · panneaux détail « pourquoi » · rapport mensuel) ✅ — **corrections A–F** : fin du plantage au démarrage, temps à la bonne vitesse (×1000), **disposition V4** (7 zones : barre du haut / bande / colonnes / centre / gros + petits boutons), formatage français + polices, **somme exacte des causes** (pas de reste), 3 alertes + inflation FMI dans le briefing, marges de sondage **par pays**, **vraie popularité jamais affichée**, Discours à la nation **dès le mois 1** (+1/−0,5/−0,5), icônes provisoires (pas de reprises de l'image) ✅ — **23 icônes images** à la place des émojis ✅
- [x] **Étape 05** — Budget et impôts (écran Budget : 9 recettes et 7 postes de dépenses aux vraies parts de chaque pays, boutons −5 % / +5 % de −50 % à +50 %, aperçu du solde · effets différents selon la ligne : santé, éducation, sécurité, armée, social · choc de prix de la TVA pendant 12 mois · valider coûte 10 de capital politique) ✅
- [x] **Étape 06** — Sauvegarde et chargement (auto à chaque mois · 3 emplacements manuels · migrations version 8 · import/export · reprise exacte avec rapports) ✅
- [ ] **Étape 07** — Événements aléatoires
- [ ] **Étape 08** — Ministres
- [x] **Étape 09** — Lois et Parlement (sièges, coalitions, lois et procédures institutionnelles, vote budgétaire, écrans FR/EN, migration v9→v10) ✅
- [x] **Étape 09B — Apparence illustrée** — refonte visuelle style illustré V5 (fond ciel → sable, panneaux crème bordés d'or, police Nunito), parcours d'ouverture (chargement · conseiller · décor), écran principal V5 en 8 zones, bulles « i » §7B, tutoriel + « À faire ce mois-ci » §7C, paramètres §8 — moteur inchangé ✅ (captures : `docs/captures/etape-09B/`)
- [ ] **Étape 10 partie 1 (moteur)** — Groupes sociaux, piliers, rue, répression et promesses en cours; l’écran Société viendra en partie 2 après l’étape Apparence.
- [ ] **Étape 13 — partie 1 (moteur, données, store, tests)** — en cours; sans écrans. La partie 2 ajoutera l’interface après Apparence.
- [ ] **Étape 13B** — Vie du dirigeant (santé, stress, agenda) et dauphin
- [ ] **Étape 11** — Diplomatie et intelligence artificielle des pays
- [ ] **Étape 12** — Armée et guerre
- [ ] **Étape 14** — Graphiques et journal d'actualités
- [ ] **Étape 15** — Contenu complet des 15 pays : 150 événements, succès
- [ ] **Étape 15B** — Encyclopédie intégrée
- [ ] **Étape 16** — Sons, animations, tutoriel
- [ ] **Étape 17** — Application Android
- [ ] **Étape 18** — Préparation Google Play, publicités et achats

📄 Le **plan détaillé de chaque étape** (données réelles, sources, règles et tests) est dans [`docs/plan/`](docs/plan/).

---

## 🛠️ Technologies

| Rôle | Outil |
|---|---|
| Interface | React 18 + TypeScript |
| Compilation | Vite |
| Design | Tailwind CSS |
| État du jeu | Zustand |
| Graphiques | Recharts |
| Application mobile | Capacitor (Android / iOS) |
| Tests | Vitest |
| Hébergement de la version de test | GitHub Pages + GitHub Actions |

### Lancer le projet en local (développeurs)

```bash
git clone https://github.com/alphaproductionmg-pixel/Filoha.git
cd Filoha
npm install
npm run dev      # lancer le jeu en mode développement
npm test         # lancer les tests
npm run build    # compiler la version finale
```

### Réalisme

Chaque pays est joué comme le vrai pays : profil complet par pays dans `src/data/profils_pays.json` (économie structurelle, mentalité, démographie, secteur informel, tolérance de dette, rôle politique de l'armée), d'après le document de référence [`docs/profils_pays.md`](docs/profils_pays.md) et des sources officielles récentes (FMI, Banque mondiale, ONU…). Sans action du joueur, chaque pays reste lui-même. Au moment de créer son président, le joueur choisit le mode de départ : **Situation réelle 2026** ou **Classique**.

### Organisation du code

```
src/
  data/        Données du jeu (pays, profils, lois, événements, ministres, succès) en JSON
  i18n/        Traductions (fr.json, en.json)
  engine/      Moteur de simulation (économie, politique, diplomatie, armée, élections, IA)
  store/       État du jeu
  screens/     Écrans du jeu
  components/  Composants d'interface réutilisables
  assets/      Images et sons
```

---

## 🤖 Instructions pour les contributeurs et les agents IA

> Ce projet est développé avec l'aide d'agents IA qui codent directement dans ce dépôt.
>
> 📘 **Instructions complètes et toutes les étapes : [`AGENTS.md`](AGENTS.md)** · 📖 Cahier des charges : [`docs/cahier_des_charges.md`](docs/cahier_des_charges.md) · 📝 Historique : [`JOURNAL.md`](JOURNAL.md)

**Règles obligatoires :**
1. Lire ce README en entier avant toute modification.
2. **Ne pas changer de technologie** : React, TypeScript, Vite, Tailwind, Zustand, Capacitor.
3. **Toutes les données** (pays, lois, événements, textes) vont dans des fichiers **JSON** (`src/data/`), jamais en dur dans le code.
4. **Tous les textes** passent par les traductions (`src/i18n/fr.json` et `en.json`).
5. Le **moteur de simulation** (`src/engine/`) n'utilise pas React et il est testé avec Vitest.
6. Les statistiques changent de façon **progressive et réaliste**.
7. Avant chaque envoi : `npm run build` et `npm test` doivent **réussir**.
8. Ne jamais casser une fonctionnalité qui marche déjà.
9. À chaque étape terminée, **cocher la case** correspondante dans la [feuille de route](#️-feuille-de-route).
10. Le propriétaire du projet **ne sait pas programmer** : chaque commit doit avoir un message clair en français.

**Style visuel :** style **illustré V5** (maquette validée le 14/12/2026 : fond ciel → sable, panneaux crème bordés d'or, boutons en relief ; couleurs dans `src/ui/theme.ts`, police Nunito incluse). Format téléphone en mode portrait, gros boutons, interface lisible.

**Mise en ligne :** chaque envoi sur la branche `main` doit publier automatiquement le jeu sur GitHub Pages (`vite.config.ts` → `base: '/Filoha/'`).

---

## 🐞 Signaler un bug ou proposer une idée

Ouvrez une [Issue](https://github.com/alphaproductionmg-pixel/Filoha/issues) en expliquant :
- ce que vous avez fait,
- ce qui s'est passé,
- ce que vous attendiez,
- une capture d'écran si possible.

---

## 📜 Licence

© 2026 **Alpha Production MG** — Tous droits réservés.
Le code est visible publiquement, mais il est interdit de le copier, le modifier ou le redistribuer sans autorisation.

Les pays, drapeaux et données sont utilisés à des fins de simulation et de divertissement. Tous les personnages du jeu sont fictifs.

---

<div align="center">
</div>
