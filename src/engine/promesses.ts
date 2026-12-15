import type { EtatPromesses, GameState, PromesseEnCours } from "./types";
import type { RegistreCauses } from "./causes";
import { borne } from "./helpers";

/** Promesses disponibles, avec échéance générique lorsqu'elle existe. */
export const DEFINITIONS_PROMESSES: Record<
  string,
  { delai: number; nom: { fr: string; en: string } }
> = {
  chomage: {
    delai: 24,
    nom: { fr: "Baisser le chômage", en: "Lower unemployment" },
  },
  impots: {
    delai: 0,
    nom: { fr: "Ne pas augmenter les impôts", en: "Do not raise taxes" },
  },
  electricite: {
    delai: 12,
    nom: { fr: "Rétablir l'électricité", en: "Restore electricity" },
  },
  elections: {
    delai: 0,
    nom: { fr: "Organiser des élections", en: "Hold elections" },
  },
  corruption: {
    delai: 36,
    nom: { fr: "Lutter contre la corruption", en: "Fight corruption" },
  },
};

/** Noms de promesses disponibles en français et en anglais. */
export const NOMS_PROMESSES = Object.fromEntries(
  Object.entries(DEFINITIONS_PROMESSES).map(([id, definition]) => [
    id,
    definition.nom,
  ]),
);

/**
 * Initialise la crédibilité à la confiance institutionnelle et ajoute l'échéance
 * MDG au tour 20 (septembre 2027). Plan étape 10, §6 : préserver l'engagement
 * électoral initial jusqu'à l'étape 13 sans le juger prématurément.
 */
export function promesseInitiale(
  paysId: string,
  tour: number,
  credibilite: number,
): EtatPromesses {
  const enCours: PromesseEnCours[] = [];
  if (paysId === "MDG")
    enCours.push({
      id: "elections",
      faiteAuTour: tour,
      echeanceTour: 20,
      reference: 0,
    });
  return { enCours, credibilite, electionsTenues: false, dernieresFins: {} };
}

function prochaineElectionLegislative(etat: GameState): number {
  const dateElection = etat.parlement?.dateDernieresElections;
  const dureeMandat = etat.pays.duree_mandat;
  if (!dateElection || !dureeMandat || dureeMandat <= 0) return etat.tour + 48;

  const anneeProchaine = dateElection.annee + dureeMandat;
  const moisRestants =
    (anneeProchaine - etat.date.annee) * 12 +
    dateElection.mois -
    etat.date.mois;
  return etat.tour + Math.max(1, moisRestants);
}

/**
 * Ajoute la promesse à l'échéance prévue, bloque sa répétition 12 mois après la fin
 * et programme popularité +2 au tour suivant avec cause `promesse:<id>:annonce`.
 * Les promesses fiscales visent la prochaine échéance législative (48 mois sans date).
 * Plan étape 10, §6 : encadrer les engagements et leurs annonces traçables.
 */
export function creerPromesse(
  etat: GameState,
  id: string,
): { ok: boolean; raison: string; etat?: GameState } {
  const definition = DEFINITIONS_PROMESSES[id];
  const promesses = etat.promesses;
  if (!promesses || !definition)
    return { ok: false, raison: "promesse_indisponible" };
  if (promesses.enCours.length >= 3)
    return { ok: false, raison: "promesses_maximum" };
  if (promesses.enCours.some((promesse) => promesse.id === id))
    return { ok: false, raison: "promesse_deja_en_cours" };
  const finPrecedente = promesses.dernieresFins?.[id];
  if (finPrecedente !== undefined && etat.tour - finPrecedente < 12) {
    return { ok: false, raison: "promesse_trop_recente" };
  }

  const echeanceTour =
    id === "elections"
      ? etat.tour + Math.max(1, (etat.pays.duree_mandat || 2) * 12)
      : id === "impots"
        ? prochaineElectionLegislative(etat)
        : etat.tour + definition.delai;
  const reference =
    id === "chomage"
      ? etat.statistiques.chomage
      : id === "electricite"
        ? etat.statistiques.infrastructures
        : id === "corruption"
          ? etat.statistiques.corruption
          : 0;
  const promesse: PromesseEnCours = {
    id,
    faiteAuTour: etat.tour,
    echeanceTour,
    reference,
    ...(id === "impots"
      ? {
          tauxImpotsReference: etat.politiqueFiscale.tauxImpots,
          variationsImpotsReference: { ...etat.budget.variationsImpots },
        }
      : {}),
  };
  const effetAnnonce = {
    id: `promesse_${id}_${etat.tour}_annonce`,
    effet: { cle: "popularite", delta: 2 },
    delaiMois: 1,
    echeanceMois: etat.tour + 1,
    applique: false,
    cause: `promesse:${id}:annonce`,
  };
  return {
    ok: true,
    raison: "",
    etat: {
      ...etat,
      effetsDifferes: [...etat.effetsDifferes, effetAnnonce],
      promesses: { ...promesses, enCours: [...promesses.enCours, promesse] },
    },
  };
}

/** Marque une élection présidentielle comme tenue; le parlement seul ne l'appelle pas (§6). */
export function noterElectionsTenues(etat: GameState): GameState {
  return etat.promesses
    ? { ...etat, promesses: { ...etat.promesses, electionsTenues: true } }
    : etat;
}

/**
 * Juge une fois chaque promesse échue : tenue = crédibilité +10 puis popularité
 * +3 × crédibilité / 50; rompue = crédibilité −15 et popularité −4, avec bornes
 * 0–100 et causes séparées. Plan étape 10, §6 : éviter les pénalités mensuelles
 * répétées et ne juger les élections qu'après un scrutin présidentiel réel.
 */
export function evaluerPromesses(
  etat: GameState,
  registre: RegistreCauses,
): { etat: GameState; stats: GameState["statistiques"] } {
  const promesses = etat.promesses;
  if (!promesses) return { etat, stats: etat.statistiques };

  const statistiques = { ...etat.statistiques };
  const enCours: PromesseEnCours[] = [];
  const dernieresFins = { ...(promesses.dernieresFins ?? {}) };
  let credibilite = promesses.credibilite;
  const prochainTour = etat.tour + 1;

  for (const promesse of promesses.enCours) {
    if (promesse.id === "elections" && !promesses.electionsTenues) {
      // L'étape 13 n'a pas encore de scrutin présidentiel : aucune sanction automatique.
      enCours.push(promesse);
      continue;
    }
    if (prochainTour < promesse.echeanceTour) {
      enCours.push(promesse);
      continue;
    }

    let tenue = false;
    if (promesse.id === "chomage")
      tenue = statistiques.chomage < promesse.reference - 1;
    else if (promesse.id === "impots") {
      const variationInitiale = promesse.variationsImpotsReference ?? {};
      const variationsRelevees = Object.entries(
        etat.budget.variationsImpots,
      ).some(([cle, valeur]) => valeur > (variationInitiale[cle] ?? 0));
      const tauxReleve =
        etat.politiqueFiscale.tauxImpots >
        (promesse.tauxImpotsReference ?? etat.politiqueFiscale.tauxImpots);
      tenue = !variationsRelevees && !tauxReleve;
    } else if (promesse.id === "electricite")
      tenue = statistiques.infrastructures >= promesse.reference + 5;
    else if (promesse.id === "corruption")
      tenue = statistiques.corruption <= promesse.reference - 5;
    else if (promesse.id === "elections") tenue = promesses.electionsTenues;

    dernieresFins[promesse.id] = prochainTour;
    const credibiliteAvant = credibilite;
    if (tenue) {
      credibilite = borne(credibilite + 10, 0, 100);
      const populariteAvant = statistiques.popularite;
      statistiques.popularite = borne(
        populariteAvant + 3 * (credibilite / 50),
        0,
        100,
      );
      registre.ajouter(
        "popularite",
        `promesse:${promesse.id}:tenue`,
        statistiques.popularite - populariteAvant,
      );
    } else {
      credibilite = borne(credibilite - 15, 0, 100);
      const populariteAvant = statistiques.popularite;
      statistiques.popularite = borne(populariteAvant - 4, 0, 100);
      registre.ajouter(
        "popularite",
        `promesse:${promesse.id}:non_tenue`,
        statistiques.popularite - populariteAvant,
      );
    }
    registre.ajouter(
      "credibilite",
      `promesse:${promesse.id}:${tenue ? "tenue" : "non_tenue"}`,
      credibilite - credibiliteAvant,
    );
  }

  return {
    etat: {
      ...etat,
      statistiques,
      promesses: { ...promesses, enCours, credibilite, dernieresFins },
    },
    stats: statistiques,
  };
}
