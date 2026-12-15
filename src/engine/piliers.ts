import {
  actualiserPiliers as actualiser,
  initialiserPiliers as initialiser,
  poidsPiliersDepart,
} from "../data/piliers";
import { profilPaysParId } from "../data/profils";
import type {
  EtatGroupes,
  EtatPiliers,
  GameState,
  IdGroupe,
  Statistiques,
} from "./types";
import { borne } from "./helpers";

export { poidsPiliersDepart };

/**
 * Construit la satisfaction initiale des piliers depuis statistiques et groupes;
 * les poids de base sont normalisés à 100 dans les données. Plan étape 10, §4 :
 * initialiser une structure de pouvoir partagée par moteur et sauvegarde.
 */
export function initialiserPiliers(
  etat: Pick<GameState, "pays" | "statistiques" | "loyautePolice">,
  groupes: EtatGroupes,
): EtatPiliers {
  const profil = profilPaysParId(etat.pays.id);
  if (!profil) throw new Error(`profil_piliers_absent:${etat.pays.id}`);
  const influenceRiches = groupes.groupes.riches.influence;
  const groupesPourInitialisation = Object.fromEntries(
    Object.entries(groupes.groupes).map(([id, groupe]) => [
      id,
      { satisfaction: groupe.satisfaction },
    ]),
  ) as Record<IdGroupe, { satisfaction: number }>;
  return initialiser(
    etat.pays.id,
    profil,
    { ...etat.statistiques, loyautePolice: etat.loyautePolice },
    groupesPourInitialisation,
    influenceRiches,
    ["MDG", "EGY", "ARG"].includes(etat.pays.id),
  );
}

/**
 * Remplace chaque satisfaction par son indicateur courant (peuple = popularité,
 * armée = soutien, police = loyauté, élites/religieux = satisfaction de groupe,
 * parti = soutien parlementaire), puis recalcule poids lâché et crise. Plan étape
 * 10, §4 : ne pas laisser les piliers figés sur leurs valeurs de départ.
 */
export function synchroniserPiliers(
  ancien: EtatPiliers,
  statistiques: Statistiques,
  groupes: EtatGroupes,
  loyautePolice: number,
): EtatPiliers {
  const piliers = ancien.piliers.map((pilier) => {
    let satisfaction = pilier.satisfaction;
    if (pilier.id === "peuple") satisfaction = statistiques.popularite;
    else if (pilier.id === "armee") satisfaction = statistiques.soutienArmee;
    else if (pilier.id === "police") satisfaction = loyautePolice;
    else if (pilier.id === "elites")
      satisfaction = groupes.groupes.riches.satisfaction;
    else if (pilier.id === "religieux")
      satisfaction = groupes.groupes.religieux.satisfaction;
    else if (pilier.id === "parti")
      satisfaction = statistiques.soutienParlement;
    return { ...pilier, satisfaction: borne(satisfaction, 0, 100) };
  });
  return actualiser({ ...ancien, piliers });
}
