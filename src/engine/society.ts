/**
 * Société du pays : santé, éducation, infrastructures, environnement,
 * criminalité et population (cahier des charges, parties 2.2 et 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 *
 * Équilibrage : les cibles des indices sociaux sont RELATIVES aux valeurs de
 * départ du pays (repères) — sans action du joueur, chaque pays garde son
 * niveau propre (riche ou pauvre) au lieu de converger vers une moyenne.
 */

import {
  BORNES,
  CIBLE_CRIMINALITE_EFFET_CHOMAGE,
  CIBLE_CRIMINALITE_EFFET_CORRUPTION,
  CIBLE_CRIMINALITE_EFFET_EDUCATION,
  CIBLE_CRIMINALITE_EFFET_SECURITE,
  CIBLE_CRIMINALITE_SEUIL_CHOMAGE,
  CAPACITE_ETAT_EFFET_MAX,
  CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE,
  CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION,
  CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE,
  CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES,
  CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION,
  CIBLE_INFRASTRUCTURES_EFFET_DEPENSES,
  CIBLE_SANTE_EFFET_CORRUPTION,
  CIBLE_SANTE_EFFET_DEPENSES,
  CRIMINALITE_CONVERGENCE,
  POPULATION_CROISSANCE_MAX,
  POPULATION_CROISSANCE_MIN,
  POPULATION_EFFET_SANTE,
  SOCIETE_CONVERGENCE,
  SOCIETE_VARIATION_MAX,
} from './constants';
import { borne, bruit, variationLimitee } from './helpers';
import { RegistreCauses, enregistrerCauses, enregistrerConvergence } from './causes';
import { budgetVide, ecartEquivalentPoste } from './budget';
import type { GenerateurNombre } from './random';
import type {
  BudgetDetaille,
  ClePoste,
  EconomieStructurelle,
  PolitiqueFiscale,
  ReperesPays,
  Statistiques,
} from './types';

/**
 * Avance la société du pays d'un mois (modifie `stats`, copie préparée par le
 * module de simulation). Les indices convergent lentement vers une cible qui
 * part des repères du pays et ne bouge qu'avec les décisions (dépenses publiques,
 * corruption) et la conjoncture : jamais de convergence vers une moyenne commune.
 */
export function majSociete(
  stats: Statistiques,
  fiscale: PolitiqueFiscale,
  reperes: ReperesPays,
  economie: EconomieStructurelle,
  gen: GenerateurNombre,
  capaciteEtat = 100,
  registre: RegistreCauses = new RegistreCauses(),
  budget: BudgetDetaille = budgetVide(),
  paysId: string = '',
  // Étape 08 : efficacité per-poste des ministres (plan §5). Par défaut,
  // toutes les efficacités = capacité de l'État (ministres neutres implicites
  // ou absents) : non-régression règle d'or 1 (le facteur de capacité est
  // identique pour chaque poste). Un ministre non-neutre modulé l'efficacité
  // de son poste ; avec un ministre neutre (compétence 5,5, corruption neutre),
  // l'efficacité = capacité de l'État : rien ne change.
  efficacitesParPoste?: Partial<Record<ClePoste, number>>,
): void {
  // Écarts de politique budgétaire et de corruption par rapport au départ du pays.
  // Étape 05 : les effets sur les indices sociaux utilisent des écarts PAR
  // POSTE du budget (plan §4a). Le total n'est conservé que pour le bonus
  // environnement « budget faible » (ci-dessous).
  const ecartCorruption = stats.corruption - reperes.corruption;
  // Étape 05 : si le budget est VIDE (toutes les variations à 0 — cas des
  // appels directs sur le levier fiscale, comme les tests du moteur), on
  // conserve l'écart TOTAL des dépenses (comme avant l'étape 05) : sans
  // action, les chiffres restent identiques (règle d'or 1).
  const budgetActif = Object.values(budget.variationsPostes).some((v) => v !== 0);
  const ecartDepenses = fiscale.depensesPubliquesPourcentPib - reperes.depensesPubliques;

  // Capacité de l'État (« annoncer ≠ réaliser ») : une capacité faible réduit
  // l'efficacité des dépenses publiques sur les indices sociaux (étape 03C,
  // feuille de route §2.5). Effet maximal à capacité 0, nul à capacité 100.
  // Étape 08 : l'efficacité du poste module la capacité de l'État (plan §5).
  // Avec un ministre neutre ou absent, l'efficacité = capaciteEtat : le
  // facteur est identique (non-régression).
  // Étape 08, point 2 : le facteur est RELATIF — `efficacitePoste /
  // capaciteEtat` — MULTIPLIÉ par l'ancien facteur de capacité de l'État
  // (règle d'or 1 : un ministre neutre ou absent redonne exactement l'ancien
  // facteur). La capacité de l'État ne disparaît donc plus de ces 4 postes.
  const facteurCapacitéPour = (poste: ClePoste): number => {
    const efficacite = efficacitesParPoste?.[poste] ?? capaciteEtat;
    const facteurCapacité = 1 - (CAPACITE_ETAT_EFFET_MAX * (1 - capaciteEtat / 100));
    return facteurCapacité * (efficacite / capaciteEtat);
  };
  // Étape 08 : un facteur de capacité PAR POSTE (l'efficacité du ministre
  // remplace la capacité de l'État pour son poste). Avec des ministres neutres
  // ou absents, tous valent `facteurCapacité` (capacité de l'État) : la
  // non-régression est parfaite (règle d'or 1).
  const facteurCapSante = facteurCapacitéPour('sante');
  const facteurCapEducation = facteurCapacitéPour('education');
  const facteurCapEconomie = facteurCapacitéPour('economie');
  const facteurCapSecurite = facteurCapacitéPour('securite');

  // Écarts équivalents PAR POSTE (points de PIB, borne à [-10 ; +10]) : si
  // toutes les lignes bougent du même %, chacun vaut l'ancien écart total
  // (règle d'or). (Défense et social sont gérés dans politics.ts, plan §4a.)
  const eqSante = budgetActif ? ecartEquivalentPoste(paysId, reperes, budget, 'sante') : ecartDepenses;
  const eqEducation = budgetActif ? ecartEquivalentPoste(paysId, reperes, budget, 'education') : ecartDepenses;
  const eqEconomie = budgetActif ? ecartEquivalentPoste(paysId, reperes, budget, 'economie') : ecartDepenses;
  const eqSecurite = budgetActif ? ecartEquivalentPoste(paysId, reperes, budget, 'securite') : 0;

  // 1. Cibles du mois : niveau de départ du pays + effet des décisions et de la conjoncture.
  const cibleSante = borne(
    reperes.sante +
      eqSante * CIBLE_SANTE_EFFET_DEPENSES * facteurCapSante -
      ecartCorruption * CIBLE_SANTE_EFFET_CORRUPTION,
    BORNES.sante.min,
    BORNES.sante.max,
  );
  const cibleEducation = borne(
    reperes.education +
      eqEducation * CIBLE_SANTE_EFFET_DEPENSES * facteurCapEducation -
      ecartCorruption * CIBLE_SANTE_EFFET_CORRUPTION,
    BORNES.education.min,
    BORNES.education.max,
  );
  const cibleInfrastructures = borne(
    reperes.infrastructures +
      eqEconomie * CIBLE_INFRASTRUCTURES_EFFET_DEPENSES * facteurCapEconomie -
      ecartCorruption * CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION,
    BORNES.infrastructures.min,
    BORNES.infrastructures.max,
  );
  const cibleEnvironnement = borne(
    reperes.environnement -
      (stats.croissance - reperes.croissanceInitiale) * CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE -
      ecartCorruption * CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION +
      (fiscale.depensesPubliquesPourcentPib < CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES
        ? CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE
        : 0),
    BORNES.environnement.min,
    BORNES.environnement.max,
  );
  const cibleCriminalite = borne(
    reperes.criminalite +
      ecartCorruption * CIBLE_CRIMINALITE_EFFET_CORRUPTION +
      (Math.max(stats.chomage - 8, 0) - Math.max(reperes.chomage - 8, 0)) *
        CIBLE_CRIMINALITE_EFFET_CHOMAGE -
      (stats.education - reperes.education) * CIBLE_CRIMINALITE_EFFET_EDUCATION -
      // Étape 05 : la sécurité réduit la criminalité (plan §4a, choix de jeu).
      eqSecurite * CIBLE_CRIMINALITE_EFFET_SECURITE * facteurCapSecurite,
    BORNES.criminalite.min,
    BORNES.criminalite.max,
  );

  // 2. Convergence lente vers les cibles, avec un léger aléa.
  //    Le bruit est un vrai mécanisme : il est enregistré comme cause
  //    « bruit » (corrections série 2, point E), pas laissé dans le reste.
  const converge = (valeur: number, cible: number): { convergence: number; bruit: number } => {
    const convergence = variationLimitee(
      (cible - valeur) * SOCIETE_CONVERGENCE,
      SOCIETE_VARIATION_MAX,
    );
    const bruitValeur = bruit(gen, 0.05);
    return { convergence, bruit: bruitValeur };
  };
  const santeAvant = stats.sante;
  const santeRes = converge(stats.sante, cibleSante);
  stats.sante = borne(
    stats.sante + santeRes.convergence + santeRes.bruit,
    BORNES.sante.min,
    BORNES.sante.max,
  );
  enregistrerConvergence(
    registre,
    'sante',
    stats.sante - santeAvant,
    SOCIETE_CONVERGENCE,
    reperes.sante,
    santeAvant,
    [
      // Étape 05 : la cause budgétaire porte le nom du POSTE (plan §6).
      { cause: 'budget_sante', valeur: eqSante * CIBLE_SANTE_EFFET_DEPENSES * facteurCapSante },
      { cause: 'corruption', valeur: -ecartCorruption * CIBLE_SANTE_EFFET_CORRUPTION },
    ],
    SOCIETE_VARIATION_MAX,
    1,
    santeRes.bruit,
    // Point 5 : la borne a joué si la nouvelle valeur est égale à une borne.
    stats.sante === BORNES.sante.min || stats.sante === BORNES.sante.max,
  );
  const educationAvant = stats.education;
  const educationRes = converge(stats.education, cibleEducation);
  stats.education = borne(
    stats.education + educationRes.convergence + educationRes.bruit,
    BORNES.education.min,
    BORNES.education.max,
  );
  enregistrerConvergence(
    registre,
    'education',
    stats.education - educationAvant,
    SOCIETE_CONVERGENCE,
    reperes.education,
    educationAvant,
    [
      // Étape 05 : la cause budgétaire porte le nom du POSTE (plan §6).
      { cause: 'budget_education', valeur: eqEducation * CIBLE_SANTE_EFFET_DEPENSES * facteurCapEducation },
      { cause: 'corruption', valeur: -ecartCorruption * CIBLE_SANTE_EFFET_CORRUPTION },
    ],
    SOCIETE_VARIATION_MAX,
    1,
    educationRes.bruit,
    stats.education === BORNES.education.min || stats.education === BORNES.education.max,
  );
  const infrastructuresAvant = stats.infrastructures;
  const infrastructuresRes = converge(stats.infrastructures, cibleInfrastructures);
  stats.infrastructures = borne(
    stats.infrastructures + infrastructuresRes.convergence + infrastructuresRes.bruit,
    BORNES.infrastructures.min,
    BORNES.infrastructures.max,
  );
  enregistrerConvergence(
    registre,
    'infrastructures',
    stats.infrastructures - infrastructuresAvant,
    SOCIETE_CONVERGENCE,
    reperes.infrastructures,
    infrastructuresAvant,
    [
      // Étape 05 : la cause budgétaire porte le nom du POSTE (plan §6).
      { cause: 'budget_economie', valeur: eqEconomie * CIBLE_INFRASTRUCTURES_EFFET_DEPENSES * facteurCapEconomie },
      { cause: 'corruption', valeur: -ecartCorruption * CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION },
    ],
    SOCIETE_VARIATION_MAX,
    1,
    infrastructuresRes.bruit,
    stats.infrastructures === BORNES.infrastructures.min || stats.infrastructures === BORNES.infrastructures.max,
  );
  const environnementAvant = stats.environnement;
  const environnementRes = converge(stats.environnement, cibleEnvironnement);
  stats.environnement = borne(
    stats.environnement + environnementRes.convergence + environnementRes.bruit,
    BORNES.environnement.min,
    BORNES.environnement.max,
  );
  enregistrerConvergence(
    registre,
    'environnement',
    stats.environnement - environnementAvant,
    SOCIETE_CONVERGENCE,
    reperes.environnement,
    environnementAvant,
    [
      { cause: 'croissance', valeur: -(stats.croissance - reperes.croissanceInitiale) * CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE },
      { cause: 'corruption', valeur: -ecartCorruption * CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION },
      { cause: 'depenses', valeur: fiscale.depensesPubliquesPourcentPib < CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES ? CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE : 0 },
    ],
    SOCIETE_VARIATION_MAX,
    1,
    environnementRes.bruit,
    stats.environnement === BORNES.environnement.min || stats.environnement === BORNES.environnement.max,
  );
  // La criminalité réagit un peu plus vite (convergence 0.05).
  const criminaliteAvant = stats.criminalite;
  stats.criminalite = borne(
    stats.criminalite +
      variationLimitee(
        (cibleCriminalite - stats.criminalite) * CRIMINALITE_CONVERGENCE,
        SOCIETE_VARIATION_MAX,
      ),
    BORNES.criminalite.min,
    BORNES.criminalite.max,
  );
  enregistrerConvergence(
    registre,
    'criminalite',
    stats.criminalite - criminaliteAvant,
    CRIMINALITE_CONVERGENCE,
    reperes.criminalite,
    criminaliteAvant,
    [
      { cause: 'corruption', valeur: ecartCorruption * CIBLE_CRIMINALITE_EFFET_CORRUPTION },
      { cause: 'chomage', valeur: (Math.max(stats.chomage - CIBLE_CRIMINALITE_SEUIL_CHOMAGE, 0) - Math.max(reperes.chomage - CIBLE_CRIMINALITE_SEUIL_CHOMAGE, 0)) * CIBLE_CRIMINALITE_EFFET_CHOMAGE },
      // Correction série 2, point E3 : la cible de criminalité a été calculée
      // avec l'éducation AVANT sa mise à jour (educationAvant) ; la cause doit
      // utiliser la même valeur (pas l'éducation déjà mise à jour).
      { cause: 'education', valeur: -(educationAvant - reperes.education) * CIBLE_CRIMINALITE_EFFET_EDUCATION },
      // Étape 05 : la cause budgétaire porte le nom du POSTE (plan §6).
      { cause: 'budget_securite', valeur: -eqSecurite * CIBLE_CRIMINALITE_EFFET_SECURITE * facteurCapSecurite },
    ],
    SOCIETE_VARIATION_MAX,
    1,
    0,
    stats.criminalite === BORNES.criminalite.min || stats.criminalite === BORNES.criminalite.max,
  );

  // 3. Population : croissance démographique propre à chaque pays
  //    (docs/profils_pays.md : le Japon, la Chine et la Russie perdent des
  //    habitants ; le Nigéria et Madagascar en gagnent beaucoup), corrigée
  //    légèrement par l'écart de santé par rapport au départ du pays.
  const croissanceAnnuelle = borne(
    economie.croissance_population +
      (stats.sante - reperes.sante) * POPULATION_EFFET_SANTE,
    POPULATION_CROISSANCE_MIN,
    POPULATION_CROISSANCE_MAX,
  );
  // Pas d'arrondi mensuel : une croissance annuelle de 2 % ne donne que
  // +0,17 % par mois — un arrondi à l'entier chaque mois figerait la
  // population (238 → 238,4 → 238…). La valeur décimale est conservée ;
  // l'arrondi au rapport est fait dans arrondirStatistiques (1 décimale).
  const populationAvant = stats.population;
  stats.population = Math.max(
    1,
    stats.population * Math.exp(croissanceAnnuelle / 1200),
  );
  // La population est un nombre en millions, arrondi à l'entier par
  // `arrondirStatistiques` (affichage). La cause est la variation brute :
  // l'écart avec la variation affichée est l'arrondi d'affichage, pas un
  // « trou » dans le calcul (règle d'or : pas de cause inventée).
  enregistrerCauses(
    registre,
    'population',
    [
      { cause: 'demographie', valeur: stats.population - populationAvant },
    ],
  );
}
