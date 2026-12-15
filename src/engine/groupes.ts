import {
  DONNEES_GROUPES,
  GROUPES_INFLUENCE,
  GROUPES_POPULATION,
  calculerPoidsGroupes,
} from "../data/groupes";
import { profilPaysParId } from "../data/profils";
import type {
  EtatGroupe,
  EtatGroupes,
  GameState,
  IdGroupe,
  Statistiques,
} from "./types";
import type { RegistreCauses } from "./causes";
import { borne } from "./helpers";

export type { EtatGroupe, EtatGroupes, IdGroupe } from "./types";
const bornerSatisfaction = (valeur: number): number => borne(valeur, 0, 100);

/**
 * Initialise les groupes : satisfaction = popularité + écart de départ, bornée 0–100;
 * les poids/influences viennent des données nationales. Plan étape 10, §3 : établir
 * les sept groupes électoraux et quatre groupes d'influence propres au pays.
 */
export function initialiserGroupes(
  paysId: string,
  statistiques: Pick<
    Statistiques,
    "chomage" | "popularite" | "soutienParlement"
  >,
  profil = profilPaysParId(paysId),
): EtatGroupes {
  if (!profil || !DONNEES_GROUPES[paysId])
    throw new Error(`profil_groupes_absent:${paysId}`);
  const poids = calculerPoidsGroupes(paysId, profil, statistiques);
  const groupes = {} as Record<IdGroupe, EtatGroupe>;

  for (const id of [...GROUPES_POPULATION, ...GROUPES_INFLUENCE]) {
    const ecartDepart = poids.ecartDepart[id] ?? 0;
    groupes[id] = {
      satisfaction: bornerSatisfaction(statistiques.popularite + ecartDepart),
      poidsElectoral: poids.poidsElectoral[id] ?? 0,
      influence: poids.influence[id] ?? 0,
      ecartDepart,
      reactions: {},
    };
  }
  return { groupes };
}

/**
 * Ajoute/remplace une réaction nommée : nouvelles valeurs bornées ±10, cumulées
 * par cause dans ±100 (les réactions de loi gardent leur amplitude calculée).
 * Plan étape 10, §4 : rendre chaque décision sociale traçable dans le temps.
 */
export function ajouterReaction(
  etat: GameState,
  groupe: IdGroupe,
  valeur: number,
  cause: string,
): GameState {
  const etatGroupes = etat.groupes;
  const groupeEtat = etatGroupes?.groupes[groupe];
  if (!etatGroupes || !groupeEtat || !Number.isFinite(valeur)) return etat;

  const ancienneReaction = groupeEtat.reactions[cause] ?? 0;
  const nouvelleReaction = cause.startsWith("loi:")
    ? valeur
    : borne(valeur, -10, 10);
  return {
    ...etat,
    groupes: {
      ...etatGroupes,
      groupes: {
        ...etatGroupes.groupes,
        [groupe]: {
          ...groupeEtat,
          reactions: {
            ...groupeEtat.reactions,
            [cause]: borne(ancienneReaction + nouvelleReaction, -100, 100),
          },
        },
      },
    },
  };
}

/** Applique une série de réactions sociales avec leur cause (§4). */
export function appliquerReactions(
  etat: GameState,
  entrees: Array<{ groupe: IdGroupe; valeur: number; cause: string }>,
): GameState {
  return entrees.reduce(
    (courant, entree) =>
      ajouterReaction(courant, entree.groupe, entree.valeur, entree.cause),
    etat,
  );
}

function moyenneReaction(etat: EtatGroupes): number {
  return GROUPES_POPULATION.reduce((somme, id) => {
    const groupe = etat.groupes[id];
    const totalReactions = Object.values(groupe.reactions).reduce(
      (total, valeur) => total + valeur,
      0,
    );
    return somme + (groupe.poidsElectoral * totalReactions) / 100;
  }, 0);
}

/**
 * Applique réaction(t+1) = réaction(t) × 0,95, cause par cause.
 * Plan étape 10, §4 : les effets politiques des groupes s'estompent de 5 % par mois.
 */
export function decroitreReactions(ancien: EtatGroupes): EtatGroupes {
  const groupes = {} as Record<IdGroupe, EtatGroupe>;
  for (const id of [...GROUPES_POPULATION, ...GROUPES_INFLUENCE]) {
    const groupe = ancien.groupes[id];
    const reactions = Object.fromEntries(
      Object.entries(groupe.reactions).map(([cause, valeur]) => [
        cause,
        valeur * 0.95,
      ]),
    );
    groupes[id] = { ...groupe, reactions };
  }
  return { groupes };
}

/**
 * Actualise la popularité par Σ(poids électoral × variation de réaction / 100),
 * puis satisfaction = popularité + écart de départ + réactions (bornes 0–100).
 * Plan étape 10, §4 : synchroniser les groupes et expliquer la variation mensuelle.
 */
export function actualiserGroupes(
  statistiques: Statistiques,
  courant: EtatGroupes,
  registre: RegistreCauses,
  avant: EtatGroupes = courant,
): { groupes: EtatGroupes; stats: Statistiques } {
  const groupes: EtatGroupes = { groupes: {} as Record<IdGroupe, EtatGroupe> };
  for (const id of [...GROUPES_POPULATION, ...GROUPES_INFLUENCE]) {
    const groupe = courant.groupes[id];
    groupes.groupes[id] = { ...groupe, reactions: { ...groupe.reactions } };
  }

  const moyenneAvant = moyenneReaction(avant);
  const moyenneApres = moyenneReaction(groupes);
  const deltaPopularite = moyenneApres - moyenneAvant;
  const populariteAvant = statistiques.popularite;
  statistiques.popularite = bornerSatisfaction(
    populariteAvant + deltaPopularite,
  );

  const causes = new Set<string>();
  for (const id of GROUPES_POPULATION) {
    for (const cause of Object.keys(avant.groupes[id].reactions))
      causes.add(cause);
    for (const cause of Object.keys(groupes.groupes[id].reactions))
      causes.add(cause);
  }
  for (const cause of causes) {
    const contribution = GROUPES_POPULATION.reduce((somme, id) => {
      const ancienne = avant.groupes[id].reactions[cause] ?? 0;
      const nouvelle = groupes.groupes[id].reactions[cause] ?? 0;
      return (
        somme + (avant.groupes[id].poidsElectoral * (nouvelle - ancienne)) / 100
      );
    }, 0);
    registre.ajouter("popularite", cause, contribution);
  }
  if (statistiques.popularite !== populariteAvant + deltaPopularite) {
    registre.ajouter(
      "popularite",
      "groupe:limite",
      statistiques.popularite - populariteAvant - deltaPopularite,
    );
  }

  for (const id of [...GROUPES_POPULATION, ...GROUPES_INFLUENCE]) {
    const groupe = groupes.groupes[id];
    const sommeReactions = Object.values(groupe.reactions).reduce(
      (somme, valeur) => somme + valeur,
      0,
    );
    groupe.satisfaction = bornerSatisfaction(
      statistiques.popularite + groupe.ecartDepart + sommeReactions,
    );
  }
  return { groupes, stats: statistiques };
}

/**
 * Renvoie Σ(poids électoral × somme des réactions du groupe / 100).
 * Plan étape 10, §4 : exposer le delta total produit par le système social.
 */
export function reactionsPonderees(etat: EtatGroupes): number {
  return moyenneReaction(etat);
}

/**
 * Applique Δpopularité = perte × (0,5 + influence médias / 100), avec bornes
 * de popularité et inscription de la cause au registre. Plan étape 10, §8 :
 * préparer l'effet de scandale sans le brancher aux événements avant l'étape 08.
 */
export function appliquerScandale(
  etat: GameState,
  registre: RegistreCauses,
  perte: number,
  cause: string,
): GameState {
  const influenceMedias = etat.groupes?.groupes.medias.influence ?? 50;
  const variation = perte * (0.5 + influenceMedias / 100);
  const anciennePopularite = etat.statistiques.popularite;
  const popularite = bornerSatisfaction(anciennePopularite + variation);
  registre.ajouter("popularite", cause, popularite - anciennePopularite);
  return { ...etat, statistiques: { ...etat.statistiques, popularite } };
}

/**
 * Calcule les réactions du delta budgétaire ÷ 5 (TVA et IR inversés), bornées
 * ±10, et ne produit rien si le budget n'a pas changé. Plan étape 10, §4/P7 :
 * appliquer les réactions seulement à l'adoption, une fois, sans doublonner les lois.
 */
export function reactionsBudget(
  ancien: GameState["budget"],
  nouveau: GameState["budget"],
): Array<{ groupe: IdGroupe; valeur: number; cause: string }> {
  const reactions: Array<{ groupe: IdGroupe; valeur: number; cause: string }> =
    [];
  const deltaPoste = (
    cle: keyof GameState["budget"]["variationsPostes"],
  ): number => nouveau.variationsPostes[cle] - ancien.variationsPostes[cle];
  const deltaImpot = (
    cle: keyof GameState["budget"]["variationsImpots"],
  ): number => nouveau.variationsImpots[cle] - ancien.variationsImpots[cle];
  const ajouter = (groupe: IdGroupe, valeur: number, cause: string): void => {
    if (valeur !== 0)
      reactions.push({ groupe, valeur: borne(valeur, -10, 10), cause });
  };

  ajouter("pauvres", deltaPoste("sante") / 5, "budget:sante");
  ajouter("jeunes", deltaPoste("education") / 5, "budget:education");
  ajouter("armee", deltaPoste("defense") / 5, "budget:defense");
  const variationSociale = deltaPoste("social") / 5;
  ajouter("pauvres", variationSociale, "budget:social");
  ajouter("agriculteurs", variationSociale, "budget:social");
  ajouter("riches", -deltaImpot("ir") / 5, "budget:ir");
  ajouter("pauvres", -deltaImpot("tva") / 5, "budget:tva");
  return reactions;
}

/**
 * Convertit la réaction de loi × 5 puis soustrait sa moyenne pondérée électorale
 * aux groupes de population; les groupes d'influence gardent leur réaction brute.
 * Plan étape 10, §4 : une loi redistribue le soutien sans bonus global artificiel.
 */
export function reactionsLoi(
  reactions: Record<string, number>,
  groupes: EtatGroupes,
): Array<{ groupe: IdGroupe; valeur: number; cause: string }> {
  const brutes = Object.entries(reactions).map(
    ([groupe, valeur]) => [groupe as IdGroupe, valeur * 5] as const,
  );
  const moyenne = brutes
    .filter(([groupe]) =>
      GROUPES_POPULATION.includes(
        groupe as (typeof GROUPES_POPULATION)[number],
      ),
    )
    .reduce(
      (somme, [groupe, valeur]) =>
        somme + ((groupes.groupes[groupe]?.poidsElectoral ?? 0) * valeur) / 100,
      0,
    );
  return brutes.map(([groupe, valeur]) => ({
    groupe,
    valeur: GROUPES_POPULATION.includes(
      groupe as (typeof GROUPES_POPULATION)[number],
    )
      ? valeur - moyenne
      : valeur,
    cause: "loi",
  }));
}

/**
 * Filtre les impacts d'événement aux groupes connus et borne chaque valeur à ±10.
 * Plan étape 10, §4 : accepter des effets sociaux optionnels, sans imposer de
 * schéma obligatoire aux événements déjà existants.
 */
export function registreEvenementGroupes(
  effets?: Record<string, number>,
): Array<{ groupe: IdGroupe; valeur: number; cause: string }> {
  if (!effets) return [];
  return Object.entries(effets)
    .filter(
      ([groupe]) =>
        GROUPES_POPULATION.includes(
          groupe as (typeof GROUPES_POPULATION)[number],
        ) ||
        GROUPES_INFLUENCE.includes(
          groupe as (typeof GROUPES_INFLUENCE)[number],
        ),
    )
    .map(([groupe, valeur]) => ({
      groupe: groupe as IdGroupe,
      valeur: borne(valeur, -10, 10),
      cause: "evenement",
    }));
}
