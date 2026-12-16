# Vérification avant de dire « fait » (règle AGENTS 23)

Ces contrôles sont **exactement ceux du vérificateur**. Fais-les toi-même et corrige
tout ce qui échoue **avant** de pousser. But : que la PR soit validée du premier coup.

## 1. Les deux outils automatiques (obligatoires)

```
npm run verifier                 # tsc, tests x3, build, audit 15 pays x 10 ans, fichiers protégés, règles du code, traductions, git
npm run build && python scripts/verifier_ecran.py   # vrai navigateur, 3 tailles de téléphone, chaque bouton
```

- Les deux doivent finir par **OK**. Un seul « ECHEC » = pas de push, pas de « fait ».
- Colle les **deux résumés** dans `JOURNAL.md` et dans la description de la PR.
- `verifier_ecran.py` demande Playwright une seule fois :
  `pip install playwright` puis `python -m playwright install --with-deps chromium`.
  Si le téléchargement de Chromium est bloqué (réseau limité, pas de droits root) :
  `sh scripts/installer_navigateur.sh` (Chromium 147 via le registre npm, rien n'est ajouté
  au projet). `verifier_ecran.py` utilise alors ce navigateur tout seul.
  Si même cela échoue, écris-le dans la PR (ne saute pas l'étape en silence).
- **Audit différent de la référence** : c'est un ECHEC, sauf si le plan de l'étape dit
  que les résultats « sans action » changent. Dans ce cas seulement :
  `npm run verifier -- --nouvelle-reference`, et explique dans `JOURNAL.md` **quelles**
  lignes changent et **pourquoi** (avec le paragraphe du plan).
- **Nouvelle alerte de réalisme** (4b) : explique-la dans `JOURNAL.md` et signale-la au propriétaire.
- **Fichiers protégés** (`docs/verification/fichiers_proteges.sha256`) : écrits par le
  vérificateur. Ne les modifie jamais.

## 2. Contrôles à faire en lisant (le vérificateur les fait aussi)

1. **Le plan, ligne par ligne** : chaque chiffre, nom, borne et texte du plan est dans le
   code **à l'identique** (cherche-les un par un avec `grep`). Rien d'ajouté qui n'est pas dans le plan.
2. **Chaque test demandé par le plan existe** avec les mêmes fourchettes. Un test ne doit
   jamais être affaibli pour passer.
3. **Pas de hasard non contrôlé** dans les tests (graine fixe) : sinon tests instables.
4. **Données réelles** : aucune valeur inventée (règles 19 et 20). Une donnée manquante va
   dans `docs/recherches/a_verifier.md`.
5. **Écran** : regarde toi-même les captures `verification_ecrans/` (320, 360, 412 px) :
   textes lisibles, rien de coupé, icônes = images (pas d'émoji), thème bleu nuit et or.
6. **Textes** : tout passe par `fr.json` et `en.json` (aucun texte en dur).
7. **JOURNAL.md** : bon numéro de PR, bon commit, tableau de l'audit, résumés des deux outils.
8. **Après la fusion** : vérifie que `main` contient bien ton dernier commit
   (`git fetch` puis `git log origin/main -1`) ; ne pousse plus rien sur l'ancienne PR.

## 3. Message au propriétaire

Donne le **lien de la PR**, le **commit**, et les **deux résumés** (copiés tels quels).
Pas de fusion avant la validation du vérificateur.
