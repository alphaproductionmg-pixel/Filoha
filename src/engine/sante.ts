import { donneesSantePays } from "../data/sante_pays";
import { finNaturelleAffichee, risqueMortMensuel } from "./vie";
import { creerGenerateur, melangerSeed } from "./random";
import type { ChangementStat, GameState } from "./types";

export interface HabitudesVie {
  fumeur: boolean; poidsNormal: boolean; sportRegulier: boolean;
  alimentationSaine: boolean; alcoolModere: boolean;
  /** Nombre d'étapes de sevrage achevées (0 à 3). */ etapeArretTabac: number;
}
export type RythmeVie = "equilibre" | "bourreau" | "crise" | "ressourcement" | "personnalise";
export type NiveauSecurite = "faible" | "normale" | "renforcee";
export interface FamilleDirigeant { conjoint: boolean; enfants: number; trait: "soutien" | "ambition" | "discretion"; soutenue: boolean }
export interface EtatSanteDirigeant {
  santeDirigeant: number; stress: number; stressMoisEleve: number;
  habitudes: HabitudesVie; habitudesSouhaitees?: HabitudesVie; moisHabitudesEnAttente: number;
  rythme: RythmeVie; travailPersonnalise: number; reposPersonnalise: number;
  sportPersonnalise: number; familleHeures: number;
  medecin: { competence: number; cout: number; loyaute: number } | null;
  bilansFrequents: boolean; secretMedical: "annonce" | "cache";
  famille: FamilleDirigeant; securite: NiveauSecurite;
  vacancesEnCours?: { moisRestants: number; type: "courtes" | "longues"; lieu?: "locale" | "luxueuse" | "etranger" };
  maladieGraveMoisRestants?: number; incapaciteEnCours?: boolean;
}
export const HABITUDES_PAR_DEFAUT: HabitudesVie = { fumeur: false, poidsNormal: true, sportRegulier: false, alimentationSaine: true, alcoolModere: false, etapeArretTabac: 0 };
export const VIE_DIRIGEANT_PAR_DEFAUT: EtatSanteDirigeant = {
  santeDirigeant: 95, stress: 30, stressMoisEleve: 0, habitudes: HABITUDES_PAR_DEFAUT,
  moisHabitudesEnAttente: 0, rythme: "equilibre", travailPersonnalise: 6, reposPersonnalise: 2,
  sportPersonnalise: 1, familleHeures: 1, medecin: null, bilansFrequents: false,
  secretMedical: "annonce", famille: { conjoint: true, enfants: 2, trait: "soutien", soutenue: true }, securite: "normale",
};
export function santeInitiale(age: number, habitudes = HABITUDES_PAR_DEFAUT): number {
  const bonnes = [habitudes.poidsNormal, habitudes.sportRegulier, habitudes.alimentationSaine, habitudes.alcoolModere, !habitudes.fumeur].filter(Boolean).length;
  return Math.max(40, Math.min(95, 100 - (age - 40) * 0.5 - (5 - bonnes) * 5));
}
export function multTabac(pays: string, habitudes: HabitudesVie, age = 50): number {
  const p = donneesSantePays(pays).tabagismeHommes / 100;
  const moyennePays = p * 2.8 + (1 - p);
  let rr = habitudes.fumeur ? 2.8 : 1;
  if (!habitudes.fumeur && habitudes.etapeArretTabac > 0 && habitudes.etapeArretTabac < 3) rr = 2.8 - 0.6 * habitudes.etapeArretTabac;
  if (habitudes.etapeArretTabac >= 3 && !habitudes.fumeur) rr = 1 + 1.8 * (age < 40 ? 0.1 : age < 55 ? 0.33 : 0.6);
  return rr / moyennePays;
}
export function multHabitudes(h: HabitudesVie): number {
  const bonnes = [h.poidsNormal, h.sportRegulier, h.alimentationSaine, h.alcoolModere].filter(Boolean).length;
  return (0.728 ** 0.25) ** (bonnes - 2);
}
export function multSante(sante: number): number {
  if (sante <= 0) return Number.POSITIVE_INFINITY;
  if (sante >= 100) return 0.5;
  if (sante >= 50) return 0.5 + (100 - sante) * 0.01;
  if (sante >= 20) return 1 + (50 - sante) * (2 / 30);
  return 3 + (20 - sante) * 0.15;
}
export function multSoins(pays: string, bonusMedecins = 0): number {
  const medecins = donneesSantePays(pays).medecinsPourMille + bonusMedecins;
  return medecins >= 3 ? 0.9 : medecins >= 1 ? 1 : 1.2;
}
const risquesMensuelsParAge = new Map<string, number[]>();
const esperancesDeReference = new Map<string, number>();
function risquesMensuels(pays: string, age: number): number[] {
  const cle = `${pays}:${age}`;
  const caches = risquesMensuelsParAge.get(cle);
  if (caches) return caches;
  const risques = Array.from({ length: Math.max(0, Math.ceil((100 - age) * 12)) }, (_, k) => risqueMortMensuel(pays, age + k / 12));
  risquesMensuelsParAge.set(cle, risques);
  return risques;
}
export function esperanceAvecMultiplicateur(pays: string, age: number, multiplicateur: number): number {
  let survie = 1;
  let anneesRestantes = 0;
  for (const risqueBase of risquesMensuels(pays, age)) {
    const risque = Math.min(1, risqueBase * multiplicateur);
    survie *= 1 - risque;
    anneesRestantes += survie / 12;
    if (survie === 0) break;
  }
  return age + anneesRestantes;
}
function multVieBrut(etat: GameState): number {
  const vie = etat as GameState & Partial<EtatSanteDirigeant>;
  const habitudes = vie.habitudes ?? HABITUDES_PAR_DEFAUT;
  return multTabac(etat.pays.id, habitudes, etat.age ?? 50) * multHabitudes(habitudes) * multSante(vie.santeDirigeant ?? 100) * multSoins(etat.pays.id) * (etat.soinsEtrangerCeMois ? 0.9 : 1) * ((etat.maladieGraveMoisRestants ?? 0) > 0 ? 3 : 1);
}
function ecartEsperance(pays: string, age: number, multiplicateur: number): number {
  const cle = `${pays}:${age}`;
  let reference = esperancesDeReference.get(cle);
  if (reference === undefined) {
    reference = esperanceAvecMultiplicateur(pays, age, 1);
    esperancesDeReference.set(cle, reference);
  }
  return esperanceAvecMultiplicateur(pays, age, multiplicateur) - reference;
}
function multVieBorne(etat: GameState): number {
  const age = etat.age ?? etat.president.age ?? 50;
  const pays = etat.pays.id;
  const brut = multVieBrut(etat);
  if (ecartEsperance(pays, age, brut) >= -15 && ecartEsperance(pays, age, brut) <= 8) return brut;
  const cible = ecartEsperance(pays, age, brut) < -15 ? -15 : 8;
  let bas = 0;
  let haut = Number.isFinite(brut) ? Math.max(1, brut) : 1;
  while (ecartEsperance(pays, age, haut) > cible && haut < 1e12) haut *= 2;
  for (let i = 0; i < 40; i += 1) {
    const milieu = (bas + haut) / 2;
    if (ecartEsperance(pays, age, milieu) > cible) bas = milieu;
    else haut = milieu;
  }
  return (bas + haut) / 2;
}
/** Unique calcul pur d'espérance; partagé par le moteur et l'écran. */
export function esperanceDirigeant(etat: GameState): number {
  const base = finNaturelleAffichee(etat.pays.id, etat.age ?? etat.president.age ?? 50);
  if (!etat.vieDetailleeActive) return base;
  const multiplicateur = multVieBorne(etat);
  return base + ecartEsperance(etat.pays.id, etat.age ?? etat.president.age ?? 50, multiplicateur);
}
/** Le moteur convertit la même espérance affichée en multiplicateur de risque. */
export function multVie(etat: GameState): number {
  if (!etat.vieDetailleeActive) return 1;
  return multVieBorne(etat);
}
export function risqueMortDirigeant(etat: GameState): number {
  const base = risqueMortMensuel(etat.pays.id, etat.age ?? 50);
  if (!etat.vieDetailleeActive) return base;
  if ((etat as GameState & Partial<EtatSanteDirigeant>).santeDirigeant === 0) return 1;
  return Math.min(1, base * multVie(etat));
}
/** Une modification d'habitude attend douze mois complets; le sevrage se fait en trois étapes. */
export function appliquerHabitudesDuMois<T extends GameState & Partial<EtatSanteDirigeant>>(etat: T): T {
  const habitudes = etat.habitudes ?? HABITUDES_PAR_DEFAUT;
  const souhaitees = etat.habitudesSouhaitees;
  if (!etat.vieDetailleeActive || !souhaitees) return etat;
  const mois = (etat.moisHabitudesEnAttente ?? 0) + 1;
  if ((etat.stress ?? 0) > 70 && !habitudes.fumeur && habitudes.etapeArretTabac > 0 && habitudes.etapeArretTabac < 3)
    return { ...etat, habitudes: { ...habitudes, fumeur: true, etapeArretTabac: 0 }, habitudesSouhaitees: undefined, moisHabitudesEnAttente: 0 };
  if (mois < 12) return { ...etat, moisHabitudesEnAttente: mois };
  const veutArreter = habitudes.fumeur && !souhaitees.fumeur;
  const etape = veutArreter ? Math.min(3, habitudes.etapeArretTabac + 1) : (souhaitees.fumeur ? 0 : habitudes.etapeArretTabac);
  return { ...etat, habitudes: { ...souhaitees, fumeur: souhaitees.fumeur, etapeArretTabac: etape }, habitudesSouhaitees: etape >= 3 || !veutArreter ? undefined : souhaitees, moisHabitudesEnAttente: 0 };
}
/** Ajustements mensuels simples du personnage; tous les tirages utilisent le flux « vie ». */
export function appliquerSanteMensuelle<T extends GameState & Partial<EtatSanteDirigeant>>(etat: T): { etat: T; changements: ChangementStat[]; messages: string[] } {
  if (!etat.vieDetailleeActive) return { etat, changements: [], messages: [] };
  const messages: string[] = [];
  const changements: ChangementStat[] = [];
  const stats = { ...etat.statistiques };
  const pop0 = stats.popularite;
  const tresor0 = stats.tresor;
  const capital0 = etat.capitalPolitique;
  let stress = etat.stress ?? 30;
  let sante = etat.santeDirigeant ?? 95;
  const santeAvantAge = sante;
  const referenceSante = santeInitiale(etat.age ?? etat.president.age ?? 50, etat.habitudes ?? HABITUDES_PAR_DEFAUT);
  sante += (referenceSante - sante) * 0.1;
  const santeApresAge = sante;
  const tensionsHaute = stats.tensions >= 70;
  if (tensionsHaute) stress += 2;
  if (stats.popularite < 25) stress += 2;
  const heures = etat.rythme === "bourreau" ? 8 : etat.rythme === "crise" ? 9 : etat.rythme === "equilibre" ? 6 : etat.rythme === "ressourcement" ? 5 : (etat.travailPersonnalise ?? 6);
  if (heures > 7) stress += 1;
  if (etat.famille?.soutenue) stress -= 1;
  stress = Math.max(0, Math.min(100, stress));
  const stressMoisEleve = stress > 70 ? (etat.stressMoisEleve ?? 0) + 1 : 0;
  if (stressMoisEleve >= 3) sante -= 1;
  if (etat.medecin && etat.medecin.competence >= 4 && etat.bilansFrequents) sante += 0.5;
  if (etat.rythme === "ressourcement") sante += 0.5;
  if (etat.habitudes?.sportRegulier && heures > 0) sante += 0.15;
  if ((etat.maladieGraveMoisRestants ?? 0) > 0) sante -= 1;
  sante = Math.max(0, Math.min(100, sante));
  if (sante === 0) messages.push("crise_medicale_obligatoire");
  if (sante < 25) messages.push("incapacite_menace");
  if (stress > 90 && creerGenerateur(melangerSeed(etat.seed, "vie") + etat.tour + 0x51a7).probabilite(0.05)) { sante = Math.max(0, sante - 10); messages.push("malaise_medical"); }
  const facteurSecurite = etat.securite === "faible" ? 2 : etat.securite === "renforcee" ? 0.5 : 1;
  const risqueAttentat = 0.0002 * (1 + stats.tensions / 50) * facteurSecurite;
  if (creerGenerateur(melangerSeed(etat.seed, "vie") + etat.tour + 0xa77e).probabilite(risqueAttentat)) { sante = Math.max(0, sante - 5); messages.push("attentat_blessure"); }
  const risqueMaladie = Math.min(1, risqueMortMensuel(etat.pays.id, etat.age ?? 50) * multVie(etat) * 3);
  if (!etat.maladieGraveMoisRestants && creerGenerateur(melangerSeed(etat.seed, "vie") + etat.tour + 0x6a11).probabilite(risqueMaladie)) {
    if (etat.bilansFrequents && (etat.medecin?.competence ?? 0) >= 4) { sante = Math.min(100, sante + 5); messages.push("maladie_detectee_tot"); }
    else { etat = { ...etat, maladieGraveMoisRestants: 12 }; messages.push("maladie_detectee_tard"); }
  }
  if (etat.secretMedical === "cache" && etat.medecin) {
    const fuite = (100 - etat.medecin.loyaute) / 1000 + stats.liberte / 2000;
    if (creerGenerateur(melangerSeed(etat.seed, "vie") + etat.tour + 0x5ec2).probabilite(fuite)) {
      const ancien = stats.popularite; stats.popularite = Math.max(0, ancien - 15);
      changements.push({ cle: "popularite", ancien, nouveau: stats.popularite, delta: stats.popularite - ancien, causes: [{ statistique: "popularite", cause: "Fuite du secret médical", valeur: -15 }] });
      stats.stabilite = Math.max(0, stats.stabilite - 30); messages.push("fuite_secret_medical");
      if ((etat.pays.id === "USA" || etat.pays.id === "FRA") && sante < 25) {
        etat = { ...etat, incapaciteEnCours: true };
        messages.push("procedure_incapacite");
      }
    }
  }
  if (etat.securite === "renforcee") {
    stats.tresor -= stats.pib * 0.0001 / 12;
    if (stats.liberte >= 60) {
      const avantSecurite = stats.popularite;
      stats.popularite = Math.max(0, stats.popularite - 1);
      if (stats.popularite !== avantSecurite) changements.push({ cle: "popularite", ancien: avantSecurite, nouveau: stats.popularite, delta: stats.popularite - avantSecurite, causes: [{ statistique: "popularite", cause: "Sécurité renforcée : image de dirigeant coupé du peuple", valeur: stats.popularite - avantSecurite }] });
    }
  }
  const ajout = (cle: string, ancien: number, nouveau: number, cause: string) => {
    if (ancien !== nouveau) changements.push({ cle, ancien, nouveau, delta: nouveau - ancien, causes: [{ statistique: cle, cause, valeur: nouveau - ancien }] });
  };
  ajout("stress", etat.stress ?? 30, stress, "Santé et stress du dirigeant");
  const santeAvantMois = etat.santeDirigeant ?? 95;
  if (santeAvantMois !== sante) {
    const causes: ChangementStat["causes"] = [];
    if (santeApresAge !== santeAvantAge) causes.push({ statistique: "santeDirigeant", cause: "Âge et hygiène de vie", valeur: santeApresAge - santeAvantAge });
    if (sante !== santeApresAge) causes.push({ statistique: "santeDirigeant", cause: "Santé du dirigeant", valeur: sante - santeApresAge });
    changements.push({ cle: "santeDirigeant", ancien: santeAvantMois, nouveau: sante, delta: sante - santeAvantMois, causes });
  }
  if (sante < 40) etat = { ...etat, capitalPolitique: Math.max(0, etat.capitalPolitique - 1) };
  if ((etat.famille?.soutenue ?? false) && (etat.tour + 1) % 12 === 0) {
    const gen = creerGenerateur(melangerSeed(etat.seed, "vie") + etat.tour + 0xfa11);
    if (gen.probabilite(0.1)) messages.push("evenement_famille");
  }
  if (pop0 !== stats.popularite && !changements.some((c) => c.cle === "popularite")) ajout("popularite", pop0, stats.popularite, "Sécurité renforcée");
  ajout("tresor", tresor0, stats.tresor, "Sécurité renforcée (0,01 % du PIB annuel)");
  ajout("capitalPolitique", capital0, etat.capitalPolitique, "Santé fragile du dirigeant");
  return { etat: { ...etat, statistiques: stats, stress, stressMoisEleve, santeDirigeant: sante, maladieGraveMoisRestants: Math.max(0, (etat.maladieGraveMoisRestants ?? 0) - 1) } as T, changements, messages };
}
