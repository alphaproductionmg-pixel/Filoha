/**
 * Société du pays : santé, éducation, infrastructures, environnement,
 * criminalité et population (cahier des charges, parties 2.2 et 2.3).
 * Module pur TypeScript : aucun import React, testable seul.
 */

import {
  BORNES,
  CIBLE_CRIMINALITE_BASE,
  CIBLE_CRIMINALITE_EFFET_CHOMAGE,
  CIBLE_CRIMINALITE_EFFET_CORRUPTION,
  CIBLE_CRIMINALITE_EFFET_EDUCATION,
  CIBLE_CRIMINALITE_SEUIL_CHOMAGE,
  CIBLE_EDUCATION_BONUS,
  CIBLE_ENVIRONNEMENT_BASE,
  CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE,
  CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION,
  CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE,
  CIBLE_ENVIRONNEMENT_SEUIL_CROISSANCE,
  CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES,
  CIBLE_INFRASTRUCTURES_BASE,
  CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION,
  CIBLE_INFRASTRUCTURES_EFFET_DEPENSES,
  CIBLE_SANTE_BASE,
  CIBLE_SANTE_EFFET_CORRUPTION,
  CIBLE_SANTE_EFFET_DEPENSES,
  CRIMINALITE_CONVERGENCE,
  POPULATION_CROISSANCE_BASE,
  POPULATION_CROISSANCE_MAX,
  POPULATION_CROISSANCE_MIN,
  POPULATION_EFFET_SANTE,
  SOCIETE_CONVERGENCE,
  SOCIETE_VARIATION_MAX,
} from './constants';
import { borne, bruit, variationLimitee } from './helpers';
import type { GenerateurNombre } from './random';
import type { Statistiques } from './types';

/**
 * Avance la société du pays d'un mois (modifie `stats`, copie préparée par le
 * module de simulation). Les indices sociaux convergent lentement vers une
 * cible qui dépend des dépenses publiques et de la corruption : sans action,
 * ils bougent doucement, jamais de saut brutal.
 */
export function majSociete(
  stats: Statistiques,
  depensesPubliquesPourcentPib: number,
  gen: GenerateurNombre,
): void {
  // 1. Cibles du mois (calculées avec les valeurs actuelles).
  const cibleSante = borne(
    CIBLE_SANTE_BASE +
      depensesPubliquesPourcentPib * CIBLE_SANTE_EFFET_DEPENSES -
      stats.corruption * CIBLE_SANTE_EFFET_CORRUPTION,
    BORNES.sante.min,
    BORNES.sante.max,
  );
  const cibleEducation = borne(
    cibleSante + CIBLE_EDUCATION_BONUS,
    BORNES.education.min,
    BORNES.education.max,
  );
  const cibleInfrastructures = borne(
    CIBLE_INFRASTRUCTURES_BASE +
      depensesPubliquesPourcentPib * CIBLE_INFRASTRUCTURES_EFFET_DEPENSES -
      stats.corruption * CIBLE_INFRASTRUCTURES_EFFET_CORRUPTION,
    BORNES.infrastructures.min,
    BORNES.infrastructures.max,
  );
  const cibleEnvironnement = borne(
    CIBLE_ENVIRONNEMENT_BASE -
      stats.corruption * CIBLE_ENVIRONNEMENT_EFFET_CORRUPTION -
      Math.max(stats.croissance - CIBLE_ENVIRONNEMENT_SEUIL_CROISSANCE, 0) *
        CIBLE_ENVIRONNEMENT_EFFET_CROISSANCE +
      (depensesPubliquesPourcentPib < CIBLE_ENVIRONNEMENT_SEUIL_DEPENSES
        ? CIBLE_ENVIRONNEMENT_BONUS_BUDGET_FAIBLE
        : 0),
    BORNES.environnement.min,
    BORNES.environnement.max,
  );
  const cibleCriminalite = borne(
    CIBLE_CRIMINALITE_BASE +
      stats.corruption * CIBLE_CRIMINALITE_EFFET_CORRUPTION +
      Math.max(stats.chomage - CIBLE_CRIMINALITE_SEUIL_CHOMAGE, 0) *
        CIBLE_CRIMINALITE_EFFET_CHOMAGE -
      (stats.education - 50) * CIBLE_CRIMINALITE_EFFET_EDUCATION,
    BORNES.criminalite.min,
    BORNES.criminalite.max,
  );

  // 2. Convergence lente vers les cibles, avec un léger aléa.
  const converge = (valeur: number, cible: number): number =>
    variationLimitee((cible - valeur) * SOCIETE_CONVERGENCE, SOCIETE_VARIATION_MAX) +
    bruit(gen, 0.05);
  stats.sante = borne(
    stats.sante + converge(stats.sante, cibleSante),
    BORNES.sante.min,
    BORNES.sante.max,
  );
  stats.education = borne(
    stats.education + converge(stats.education, cibleEducation),
    BORNES.education.min,
    BORNES.education.max,
  );
  stats.infrastructures = borne(
    stats.infrastructures + converge(stats.infrastructures, cibleInfrastructures),
    BORNES.infrastructures.min,
    BORNES.infrastructures.max,
  );
  stats.environnement = borne(
    stats.environnement + converge(stats.environnement, cibleEnvironnement),
    BORNES.environnement.min,
    BORNES.environnement.max,
  );
  // La criminalité réagit un peu plus vite (convergence 0.05).
  stats.criminalite = borne(
    stats.criminalite +
      variationLimitee(
        (cibleCriminalite - stats.criminalite) * CRIMINALITE_CONVERGENCE,
        SOCIETE_VARIATION_MAX,
      ),
    BORNES.criminalite.min,
    BORNES.criminalite.max,
  );

  // 3. Population : croissance naturelle plus forte dans les pays peu développés.
  const croissanceAnnuelle = borne(
    POPULATION_CROISSANCE_BASE - POPULATION_EFFET_SANTE * (stats.sante / 100) ** 1.5,
    POPULATION_CROISSANCE_MIN,
    POPULATION_CROISSANCE_MAX,
  );
  stats.population = Math.max(
    1,
    Math.round(stats.population * Math.exp(croissanceAnnuelle / 1200)),
  );
}
