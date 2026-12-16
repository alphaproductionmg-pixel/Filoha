/** Migration pure et défensive des sauvegardes (étape 06). */
import { budgetVide } from "./budget";
import { VERSION_ETAT } from "./constants";
import { initialiserPartie } from "./simulation";
import { genererGouvernementNeutre } from "./ministres";
import { NOMS } from "../data/noms";
import { paysParId } from "../data/countries";
import { creerParlementPays, soutienParlementDepart } from "./parlement";
import { initialiserSociete } from "./societe";
import {
  calendrierInitial,
  ELECTIONS,
  ELECTIONS_PAR_DEFAUT,
  AGE_PAR_DEFAUT,
  type ElectionCalendrier,
} from "../data/elections";
import { ageInitial } from "./vie";
import { creerGenerateur, melangerSeed } from "./random";
import { HABITUDES_PAR_DEFAUT, VIE_DIRIGEANT_PAR_DEFAUT, santeInitiale } from "./sante";
import type { GameState, ModeDepart, RapportMensuel } from "./types";

export type RaisonMigration = "abimee" | "trop_recente";
export type ResultatMigration =
  | { ok: true; etat: GameState; rapports: RapportMensuel[] }
  | { ok: false; raison: RaisonMigration };

const estObjet = (valeur: unknown): valeur is Record<string, unknown> =>
  typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);

function dateValide(valeur: unknown): boolean {
  if (!estObjet(valeur)) return false;
  return (
    Number.isInteger(valeur.mois) &&
    Number(valeur.mois) >= 1 &&
    Number(valeur.mois) <= 12 &&
    Number.isInteger(valeur.annee) &&
    Number(valeur.annee) >= 1
  );
}

function dateNumero(date: string): number {
  const [annee, mois] = date.split("-").map(Number);
  return annee * 12 + mois;
}

function avancerCalendrierMigre(
  calendrier: ElectionCalendrier[],
  datePartie: { mois: number; annee: number },
  paysId: string,
): ElectionCalendrier[] {
  const maintenant = datePartie.annee * 12 + datePartie.mois;
  return calendrier.map((election) => {
    const cadence =
      election.periodiciteAns ||
      ELECTIONS[paysId]?.calendrier.find(
        (candidate) =>
          candidate.date === election.date && candidate.type === election.type,
      )?.periodiciteAns ||
      ELECTIONS[paysId]?.mandatAns ||
      5;
    let date = election.date;
    while (dateNumero(date) < maintenant) {
      const [annee, mois] = date.split("-").map(Number);
      date = `${annee + cadence}-${String(mois).padStart(2, "0")}`;
    }
    return { ...election, date, periodiciteAns: cadence };
  });
}

/** Convertit une sauvegarde vers la version courante. Ne lève jamais d'exception. */
export function migrerEtat(objet: unknown): ResultatMigration {
  try {
    if (!estObjet(objet)) return { ok: false, raison: "abimee" };
    const source = objet;
    const version = Number(source.version);
    if (!Number.isInteger(version) || version < 1)
      return { ok: false, raison: "abimee" };
    if (version > VERSION_ETAT) return { ok: false, raison: "trop_recente" };

    if (
      !estObjet(source.pays) ||
      typeof source.pays.id !== "string" ||
      !source.pays.id ||
      !estObjet(source.statistiques) ||
      !Number.isFinite(source.seed) ||
      !Number.isInteger(source.tour) ||
      !dateValide(source.date) ||
      !estObjet(source.president) ||
      typeof source.president.nom !== "string"
    )
      return { ok: false, raison: "abimee" };

    const pays = paysParId(source.pays.id) ?? source.pays;
    const modeDepart: ModeDepart =
      source.modeDepart === "reel_2026" ? "reel_2026" : "classique";
    const valeursInitiales = initialiserPartie(
      pays as unknown as GameState["pays"],
      modeDepart,
    );
    const statistiques = {
      ...valeursInitiales.statistiques,
      ...source.statistiques,
    } as GameState["statistiques"];

    // Correction étape 08 : refuse les statistiques non finies (NaN/Infini).
    // Une sauvegarde abîmée peut contenir des valeurs NaN qui passeraient
    // le test « est un objet » ; on refuse pour ne pas propager NaN.
    const valeursStats = Object.values(statistiques);
    const statsNonFinies = valeursStats.some((v) => typeof v === 'number' && !Number.isFinite(v));
    if (statsNonFinies) return { ok: false, raison: 'abimee' };
    const reperes = {
      ...valeursInitiales.reperes,
      ...(estObjet(source.reperes) ? source.reperes : {}),
    } as GameState["reperes"];
    const politiqueFiscale = {
      ...valeursInitiales.politiqueFiscale,
      ...(estObjet(source.politiqueFiscale) ? source.politiqueFiscale : {}),
    } as GameState["politiqueFiscale"];
    const paysId = (pays as unknown as { id: string }).id;
    const parlementInitial = creerParlementPays(paysId);
    const budgetSource = estObjet(source.budget) ? source.budget : undefined;
    const budgetReferenceHistorique =
      budgetSource &&
      estObjet(budgetSource.variationsImpots) &&
      estObjet(budgetSource.variationsPostes)
        ? {
            variationsImpots: budgetSource.variationsImpots,
            variationsPostes: budgetSource.variationsPostes,
          }
        : parlementInitial?.budgetReference;
    const budgetReferenceBase =
      budgetReferenceHistorique ?? parlementInitial?.budgetReference;
    const budgetReferenceSource =
      estObjet(source.parlement) && estObjet(source.parlement.budgetReference)
        ? source.parlement.budgetReference
        : undefined;
    const budgetReferenceMigree = budgetReferenceBase
      ? {
          variationsImpots: {
            ...budgetReferenceBase.variationsImpots,
            ...(budgetReferenceSource &&
            estObjet(budgetReferenceSource.variationsImpots)
              ? budgetReferenceSource.variationsImpots
              : {}),
          },
          variationsPostes: {
            ...budgetReferenceBase.variationsPostes,
            ...(budgetReferenceSource &&
            estObjet(budgetReferenceSource.variationsPostes)
              ? budgetReferenceSource.variationsPostes
              : {}),
          },
        }
      : undefined;
    const parlement =
      estObjet(source.parlement) && parlementInitial
        ? {
            ...parlementInitial,
            ...source.parlement,
            budgetReference: budgetReferenceMigree,
            budgetMoisBloquesConsecutifs:
              source.parlement.budgetMoisBloquesConsecutifs ?? 0,
            budgetCause: source.parlement.budgetCause ?? null,
            effetsFiscauxLois: source.parlement.effetsFiscauxLois ?? {},
            vetosEnAttente: source.parlement.vetosEnAttente ?? [],
          }
        : version < 13 && parlementInitial
          ? {
              ...parlementInitial,
              budgetReference:
                budgetReferenceMigree ?? parlementInitial.budgetReference,
            }
          : undefined;
    const soutienInitial =
      version < 13 && !estObjet(source.parlement)
        ? soutienParlementDepart(paysId)
        : undefined;
    if (soutienInitial !== undefined)
      statistiques.soutienParlement = soutienInitial;
    const ageMigre = Number.isFinite(source.age)
      ? Number(source.age)
      : ageInitial(
          paysId,
          Number(
            source.president &&
              (source.president as Record<string, unknown>).age,
          ) || 50,
        );
    const dateNaissanceSource = source.date as Record<string, unknown>;
    const dateNaissance = dateValide(source.dateNaissance)
      ? source.dateNaissance
      : {
          mois: Number(dateNaissanceSource.mois),
          annee: Number(dateNaissanceSource.annee) - ageMigre,
        };
    const calendrierSource = Array.isArray(source.calendrierElections)
      ? (source.calendrierElections.filter(
          (item): item is Record<string, unknown> =>
            estObjet(item) &&
            typeof item.date === "string" &&
            typeof item.type === "string",
        ) as unknown as ElectionCalendrier[])
      : calendrierInitial(paysId);
    const calendrierElections =
      version < 13
        ? avancerCalendrierMigre(
            calendrierSource,
            source.date as { mois: number; annee: number },
            paysId,
          )
        : calendrierSource;

    const presidentMigre = { ...source.president } as unknown as GameState["president"];
    if (pays.id === "NGA" && !presidentMigre.groupe) {
      const groupe = ["haoussa", "yoruba", "igbo"] as const;
      presidentMigre.groupe = groupe[creerGenerateur(melangerSeed(Number(source.seed), "dauphin")).entier(0, groupe.length - 1)];
    }
    const etatBase = {
      ...source,
      version: VERSION_ETAT,
      pays,
      president: presidentMigre,
      date: source.date,
      modeDepart,
      statistiques,
      reperes,
      politiqueFiscale,
      capitalPolitique: source.capitalPolitique ?? 30,
      dernierDiscoursMois: source.dernierDiscoursMois ?? -1,
      budget: source.budget ?? budgetVide(),
      chocsPrix: source.chocsPrix ?? [],
      chocPrixApplique: source.chocPrixApplique ?? 0,
      effetsDifferes: source.effetsDifferes ?? [],
      // Étape 07 : ajout du bloc événements (vide) + moteur activé. Une
      // sauvegarde ancienne n'a pas d'événements : on crée un état vide.
      evenements: estObjet(source.evenements)
        ? source.evenements
        : { enCours: [], historique: [], derniereApparition: {}, drapeaux: [], forcesEnAttente: [] },
      evenementsActifs: source.evenementsActifs ?? true,
      electionsActives:
        version < 13
          ? true
          : typeof source.electionsActives === "boolean"
            ? source.electionsActives
            : ELECTIONS_PAR_DEFAUT,
      ageActif:
        version < 13
          ? true
          : typeof source.ageActif === "boolean"
            ? source.ageActif
            : AGE_PAR_DEFAUT,
      calendrierElections,
      resultatsElections: Array.isArray(source.resultatsElections)
        ? source.resultatsElections
        : [],
      mandatsEffectues: Number.isInteger(source.mandatsEffectues)
        ? Number(source.mandatsEffectues)
        : 1,
      mandatsConsecutifs: Number.isInteger(source.mandatsConsecutifs)
        ? Number(source.mandatsConsecutifs)
        : 1,
      populariteDepart: Number.isFinite(source.populariteDepart)
        ? Number(source.populariteDepart)
        : valeursInitiales.statistiques.popularite,
      statsDepart:
        version < 13 || !estObjet(source.statsDepart)
          ? { ...statistiques }
          : (source.statsDepart as unknown as GameState["statistiques"]),
      croissanceCumulee: Number.isFinite(source.croissanceCumulee)
        ? Number(source.croissanceCumulee)
        : 0,
      moisJoues: Number.isInteger(source.moisJoues)
        ? Number(source.moisJoues)
        : Number(source.tour),
      age: ageMigre,
      dateNaissance,
      failliteMois: Number.isInteger(source.failliteMois)
        ? Number(source.failliteMois)
        : 0,
      ...(parlement ? { parlement } : {}),
    };
    const etat = etatBase as unknown as GameState;
    // Migration étape 13B : toutes les sauvegardes ≤ v13 reçoivent les valeurs
    // initiales documentées; une option absente dans une v14 reste désactivée.
    const habitudesMigrees = estObjet(source.habitudes)
      ? source.habitudes as unknown as GameState["habitudes"]
      : HABITUDES_PAR_DEFAUT;
    const vieActive = typeof source.vieDetailleeActive === "boolean" ? source.vieDetailleeActive : version < 14;
    if (version < 14 || vieActive) {
      etat.vieDetailleeActive = vieActive;
      etat.habitudes = habitudesMigrees;
      etat.santeDirigeant = Number.isFinite(source.santeDirigeant)
        ? Number(source.santeDirigeant)
        : santeInitiale(ageMigre, habitudesMigrees ?? HABITUDES_PAR_DEFAUT);
      etat.stress = Number.isFinite(source.stress) ? Number(source.stress) : VIE_DIRIGEANT_PAR_DEFAUT.stress;
      etat.stressMoisEleve = Number.isInteger(source.stressMoisEleve) ? Number(source.stressMoisEleve) : 0;
      if (estObjet(source.habitudesSouhaitees)) etat.habitudesSouhaitees = source.habitudesSouhaitees as unknown as GameState["habitudesSouhaitees"];
      etat.moisHabitudesEnAttente = Number.isInteger(source.moisHabitudesEnAttente) ? Number(source.moisHabitudesEnAttente) : 0;
      etat.rythme = typeof source.rythme === "string" ? source.rythme as GameState["rythme"] : VIE_DIRIGEANT_PAR_DEFAUT.rythme;
      etat.travailPersonnalise = Number.isFinite(source.travailPersonnalise) ? Number(source.travailPersonnalise) : VIE_DIRIGEANT_PAR_DEFAUT.travailPersonnalise;
      etat.reposPersonnalise = Number.isFinite(source.reposPersonnalise) ? Number(source.reposPersonnalise) : VIE_DIRIGEANT_PAR_DEFAUT.reposPersonnalise;
      etat.sportPersonnalise = Number.isFinite(source.sportPersonnalise) ? Number(source.sportPersonnalise) : VIE_DIRIGEANT_PAR_DEFAUT.sportPersonnalise;
      etat.familleHeures = Number.isFinite(source.familleHeures) ? Number(source.familleHeures) : VIE_DIRIGEANT_PAR_DEFAUT.familleHeures;
      etat.medecin = estObjet(source.medecin) ? source.medecin as unknown as NonNullable<GameState["medecin"]> : null;
      etat.bilansFrequents = typeof source.bilansFrequents === "boolean" ? source.bilansFrequents : false;
      etat.secretMedical = source.secretMedical === "cache" ? "cache" : "annonce";
      etat.famille = estObjet(source.famille) ? source.famille as unknown as GameState["famille"] : VIE_DIRIGEANT_PAR_DEFAUT.famille;
      etat.securite = source.securite === "faible" || source.securite === "renforcee" ? source.securite : "normale";
      if (source.soinsEtrangerCeMois === true) etat.soinsEtrangerCeMois = true;
    } else if (typeof source.vieDetailleeActive === "boolean") {
      etat.vieDetailleeActive = false;
    }
    // Migration étape 13B partie 2 : v14 et antérieures activent le système
    // complet, avec vivier vide (généré seulement à la première ouverture).
    etat.dauphinActif = typeof source.dauphinActif === "boolean" ? source.dauphinActif : version < 15;
    etat.vivier = Array.isArray(source.vivier) ? source.vivier as unknown as GameState["vivier"] : [];
    etat.exigences = Array.isArray(source.exigences) ? source.exigences as unknown as GameState["exigences"] : [];
    etat.pacte = Array.isArray(source.pacte) ? source.pacte as unknown as GameState["pacte"] : [];
    etat.anciensDirigeants = Array.isArray(source.anciensDirigeants) ? source.anciensDirigeants as unknown as GameState["anciensDirigeants"] : [];
    if (version < VERSION_ETAT && source.dauphin === undefined) etat.dauphin = undefined;
    if (version < VERSION_ETAT && source.dauphinPhase === undefined) etat.dauphinPhase = undefined;

    if (version < VERSION_ETAT) {
      const social = initialiserSociete(etat);
      etat.groupes = estObjet(source.groupes)
        ? (source.groupes as unknown as GameState["groupes"])
        : social.groupes;
      etat.piliers = estObjet(source.piliers)
        ? (source.piliers as unknown as GameState["piliers"])
        : social.piliers;
      etat.promesses = estObjet(source.promesses)
        ? (source.promesses as unknown as GameState["promesses"])
        : social.promesses;
      etat.rue = estObjet(source.rue)
        ? (source.rue as unknown as GameState["rue"])
        : social.rue;
      etat.loyautePolice = Number.isFinite(source.loyautePolice)
        ? Number(source.loyautePolice)
        : social.loyautePolice;
    }

    // Étape 08 : migration 10 → 11 — une sauvegarde v10 sans ministres
    // (créée avant l'étape 08) reçoit 16 ministres NEUTRES (plan §1, §9.3).
    // Avec eux, l'audit est identique à la fin de l'étape 07 (non-régression).
    if (!estObjet(etat.ministres)) {
      etat.ministres = genererGouvernementNeutre(NOMS, etat.pays.id, etat.statistiques, etat.seed, etat.tour);
    }
    if (!estObjet(etat.candidatsEnCours)) {
      etat.candidatsEnCours = {};
    }

    if (
      !Number.isFinite(etat.capitalPolitique) ||
      !Number.isFinite(etat.dernierDiscoursMois) ||
      !Array.isArray(etat.effetsDifferes) ||
      !Array.isArray(etat.chocsPrix)
    )
      return { ok: false, raison: "abimee" };

    const rapports = Array.isArray(source.rapports)
      ? (source.rapports
          .filter(estObjet)
          .slice(0, 12) as unknown as RapportMensuel[])
      : [];
    return { ok: true, etat, rapports };
  } catch {
    return { ok: false, raison: "abimee" };
  }
}
