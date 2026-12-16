import { profilPaysParId } from "../data/profils";
import { initialiserGroupes } from "./groupes";
import { initialiserPiliers } from "./piliers";
import { promesseInitiale } from "./promesses";
import { rueInitiale } from "./rue";
import type {
  EtatGroupes,
  EtatPiliers,
  EtatPromesses,
  EtatRue,
  GameState,
} from "./types";

/**
 * Blocs sociaux créés de façon identique par le moteur, le store et la migration.
 * Plan étape 10, §3–§6 : centraliser les groupes, piliers, promesses, rue et
 * loyauté policière, en réutilisant les données et formules communes.
 */
export interface EtatSocialInitial {
  groupes: EtatGroupes;
  piliers: EtatPiliers;
  promesses: EtatPromesses;
  rue: EtatRue;
  loyautePolice: number;
}

/**
 * Initialise les groupes, piliers, promesses, rue et loyauté policière à partir
 * des statistiques et du profil pays; les piliers consomment les groupes initiaux.
 * Plan étape 10, §3–§6 et §9 : garder un point d'entrée unique pour démarrage,
 * store et migration afin d'éviter des états sociaux différents.
 */
export function initialiserSociete(
  etat: Pick<GameState, "pays" | "statistiques" | "tour"> &
    Partial<Pick<GameState, "loyautePolice" | "promesses">>,
): EtatSocialInitial {
  const profil = profilPaysParId(etat.pays.id);
  if (!profil) throw new Error(`profil_societe_absent:${etat.pays.id}`);

  const loyautePolice =
    etat.loyautePolice ??
    Number(profil.indicateurs_realisme.loyaute_police.valeur);
  const groupes = initialiserGroupes(etat.pays.id, etat.statistiques, profil);
  const promesses =
    etat.promesses ??
    promesseInitiale(
      etat.pays.id,
      etat.tour,
      profil.mentalite.confiance_institutions,
    );
  const piliers = initialiserPiliers(
    { pays: etat.pays, statistiques: etat.statistiques, loyautePolice },
    groupes,
  );

  return { groupes, piliers, promesses, rue: rueInitiale(), loyautePolice };
}
