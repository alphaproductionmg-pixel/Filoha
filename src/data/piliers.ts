import type { ProfilPays } from "../engine/types";
import type { EtatPiliers, IdGroupe, IdPilier, Pilier } from "../engine/types";

/** Libellés des piliers du pouvoir, en français et en anglais. */
export const NOMS_PILIERS: Record<IdPilier, { fr: string; en: string }> = {
  peuple: { fr: "Peuple / rue", en: "People / street" },
  armee: { fr: "Armée", en: "Military" },
  police: { fr: "Police", en: "Police" },
  elites: { fr: "Élites économiques", en: "Economic elites" },
  religieux: { fr: "Religieux", en: "Religious groups" },
  parti: { fr: "Parti / coalition", en: "Party / coalition" },
  etranger: { fr: "Partenaires étrangers / FMI", en: "Foreign partners / IMF" },
  royal: { fr: "Famille royale", en: "Royal family" },
};

/**
 * Calcule les poids normalisés : poids brut du pilier ÷ somme des poids bruts × 100.
 * Les poids bruts viennent du rôle de l'armée, de la contestation, des libertés,
 * des riches, de la religion et des soutiens institutionnels. Plan étape 10, §4 :
 * représenter les bases du pouvoir et exclure le pilier royal lorsqu'il n'existe pas.
 */
export function poidsPiliersDepart(
  paysId: string,
  profil: ProfilPays,
  poidsRiches: number,
): Record<IdPilier, number> {
  const poidsBruts: Partial<Record<IdPilier, number>> = {
    peuple: profil.mentalite.culture_contestation,
    armee: profil.mentalite.role_politique_armee,
    police: 100 - profil.mentalite.attente_libertes,
    elites: poidsRiches,
    religieux: profil.mentalite.poids_religion,
    parti: ["CHN", "DEU", "JPN", "IND", "ZAF"].includes(paysId) ? 80 : 40,
    etranger: ["MDG", "EGY", "ARG"].includes(paysId) ? 70 : 20,
    royal: ["SAU", "MAR"].includes(paysId) ? 90 : 0,
  };
  if (poidsBruts.royal === 0) delete poidsBruts.royal;

  const total = Object.values(poidsBruts).reduce(
    (somme, valeur) => somme + (valeur ?? 0),
    0,
  );
  return Object.fromEntries(
    Object.entries(poidsBruts).map(([id, valeur]) => [
      id,
      ((valeur ?? 0) / total) * 100,
    ]),
  ) as Record<IdPilier, number>;
}

/**
 * Initialise la satisfaction des piliers à partir des statistiques nationales,
 * des groupes sociaux, du programme FMI et de la loyauté policière. Plan étape 10,
 * §4 : les piliers doivent partir d'un état cohérent avec les données de société.
 */
export function initialiserPiliers(
  paysId: string,
  profil: ProfilPays,
  statistiques: {
    popularite: number;
    soutienArmee: number;
    soutienParlement: number;
    loyautePolice?: number;
  },
  groupes: Record<IdGroupe, { satisfaction: number }>,
  poidsRiches: number,
  programmeFmi: boolean,
): EtatPiliers {
  const poids = poidsPiliersDepart(paysId, profil, poidsRiches);
  const satisfactions: Record<IdPilier, number> = {
    peuple: statistiques.popularite,
    armee: statistiques.soutienArmee,
    police:
      statistiques.loyautePolice ??
      Number(profil.indicateurs_realisme.loyaute_police.valeur),
    elites: groupes.riches.satisfaction,
    religieux: groupes.religieux.satisfaction,
    parti: statistiques.soutienParlement,
    etranger: programmeFmi ? 70 : 50,
    royal: 70,
  };
  const piliers: Pilier[] = (Object.keys(poids) as IdPilier[]).map((id) => ({
    id,
    satisfaction: satisfactions[id],
    poids: poids[id],
  }));
  return {
    piliers,
    poidsLache: 0,
    moisPoidsLache: 0,
    criseRegime: false,
    renverse: false,
  };
}

/**
 * Calcule le poids lâché = somme des poids des piliers à satisfaction < 30;
 * crise si ce poids atteint 50, renversement après 3 mois consécutifs à 66 ou plus.
 * Plan étape 10, §5 : suivre les crises et chutes de régime de façon déterministe.
 */
export function actualiserPiliers(etat: EtatPiliers): EtatPiliers {
  const poidsLache = etat.piliers
    .filter((pilier) => pilier.satisfaction < 30)
    .reduce((somme, pilier) => somme + pilier.poids, 0);
  const moisPoidsLache = poidsLache >= 66 ? etat.moisPoidsLache + 1 : 0;
  return {
    ...etat,
    poidsLache,
    moisPoidsLache,
    criseRegime: poidsLache >= 50,
    renverse: moisPoidsLache >= 3,
  };
}
