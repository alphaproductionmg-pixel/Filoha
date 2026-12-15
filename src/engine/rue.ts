import { DONNEES_GROUPES } from "../data/groupes";
import { profilPaysParId } from "../data/profils";
import { actualiserPiliers } from "../data/piliers";
import { depenserCapital } from "./capital";
import { creerGenerateur, melangerSeed } from "./random";
import type { EtatPiliers, EtatRue, GameState, Statistiques } from "./types";
import type { RegistreCauses } from "./causes";

const borner = (valeur: number, minimum = 0, maximum = 100): number =>
  Math.max(minimum, Math.min(maximum, valeur));

/** Construit l'état initial des manifestations et grèves (§5). */
export function rueInitiale(): EtatRue {
  return {
    manifestationEnCours: false,
    greveEnCours: false,
    martyrsJusquAuTour: -1,
    manifestations: 0,
    greves: 0,
    crisesRegime: 0,
  };
}

/**
 * Calcule p = 0,2 + 0,5 × loyauté police / 100 + 0,3 × soutien armée / 100
 * − 0,3 × culture contestation / 100, borné entre 0,05 et 0,95. Plan étape 10,
 * §7 : faire dépendre la répression des institutions et du contexte du pays.
 */
export function chanceRepression(etat: GameState): number {
  const profil = profilPaysParId(etat.pays.id);
  if (!profil) return 0.5;
  const loyautePolice =
    etat.loyautePolice ??
    Number(profil.indicateurs_realisme.loyaute_police.valeur);
  return borner(
    0.2 +
      (0.5 * loyautePolice) / 100 +
      (0.3 * etat.statistiques.soutienArmee) / 100 -
      (0.3 * profil.mentalite.culture_contestation) / 100,
    0.05,
    0.95,
  );
}

/**
 * Calcule p = max(0, (40 − soutien armée) / 40 × 0,5).
 * Plan étape 10, §7 : une armée très mécontente peut défectionner après une répression.
 */
export function chanceDefectionArmee(soutienArmee: number): number {
  return soutienArmee < 40 ? ((40 - soutienArmee) / 40) * 0.5 : 0;
}

/**
 * Si tensions > 75 et satisfaction ouvrière < 30, calcule p = syndicalisation / 100
 * × (tensions − 75) / 25; sinon p = 0. Plan étape 10, §5 : relier les grèves
 * au mécontentement ouvrier et aux données nationales de syndicalisation.
 */
export function chanceGreveGenerale(
  paysId: string,
  tensions: number,
  satisfactionOuvriers: number,
): number {
  const syndicalisation = DONNEES_GROUPES[paysId]?.syndicalisation.valeur ?? 0;
  return tensions > 75 && satisfactionOuvriers < 30
    ? (syndicalisation / 100) * ((tensions - 75) / 25)
    : 0;
}

function effetDiffere(
  etat: GameState,
  cle: string,
  delta: number,
  cause: string,
  delaiMois = 1,
): GameState {
  const id = `repression_${etat.tour}_${etat.effetsDifferes.length}_${cle}`;
  return {
    ...etat,
    effetsDifferes: [
      ...etat.effetsDifferes,
      {
        id,
        effet: { cle, delta },
        delaiMois,
        echeanceMois: etat.tour + delaiMois,
        applique: false,
        cause,
      },
    ],
  };
}

/**
 * Dépense le coût centralisé, tire le succès à la probabilité calculée et programme
 * libertés −3, effets ±10, échec de popularité selon attentes de libertés, crédibilité
 * −5 et retour de tensions +5 après trois mois en cas de succès. Plan étape 10, §7 :
 * rendre chaque conséquence de la répression différée et traçable.
 */
export function reprimer(etat: GameState): {
  ok: boolean;
  raison: string;
  etat?: GameState;
  succes?: boolean;
  chance?: number;
} {
  const rue = etat.rue;
  if (!rue?.manifestationEnCours && !rue?.greveEnCours)
    return { ok: false, raison: "repression_hors_mouvement" };

  const depense = depenserCapital(etat, "reprimer");
  if (!depense.accepte) return { ok: false, raison: "capital_insuffisant" };

  const chance = chanceRepression(etat);
  const generateur = creerGenerateur(
    melangerSeed(etat.seed, "societe") + etat.tour + 90001,
  );
  const succes = generateur.probabilite(chance);
  const profil = profilPaysParId(etat.pays.id);
  const attenteLibertes = profil?.mentalite.attente_libertes ?? 50;
  const deltas = succes
    ? [{ cle: "tensions", delta: -10, cause: "repression:succes" }]
    : [
        { cle: "tensions", delta: 10, cause: "repression:echec" },
        {
          cle: "popularite",
          delta: (-5 * attenteLibertes) / 50,
          cause: "repression:echec",
        },
      ];

  let prochain: GameState = {
    ...etat,
    capitalPolitique: depense.capital,
    rue: {
      ...rue,
      manifestationEnCours: false,
      greveEnCours: false,
      ...(!succes ? { martyrsJusquAuTour: etat.tour + 1 } : {}),
    },
  };
  prochain = effetDiffere(prochain, "liberte", -3, "repression:liberte");
  for (const effet of deltas)
    prochain = effetDiffere(prochain, effet.cle, effet.delta, effet.cause);
  prochain = {
    ...prochain,
    effetsDifferes: [
      ...prochain.effetsDifferes,
      {
        id: `repression_${etat.tour}_credibilite`,
        effet: { cle: "credibilitePromesses", delta: -5 },
        delaiMois: 1,
        echeanceMois: etat.tour + 1,
        applique: false,
        cause: "repression:credibilite",
        deltaCredibilite: -5,
      },
    ],
  };

  if (succes) {
    prochain.effetsDifferes.push({
      id: `repression_${etat.tour}_retour_tensions`,
      effet: { cle: "tensions", delta: 5 },
      delaiMois: 3,
      echeanceMois: etat.tour + 3,
      applique: false,
      cause: "repression:retour_tensions",
    });
  }

  const generateurDefection = creerGenerateur(
    melangerSeed(etat.seed, "societe") + etat.tour + 90002,
  );
  const defection = generateurDefection.probabilite(
    chanceDefectionArmee(etat.statistiques.soutienArmee),
  );
  if (defection && prochain.piliers) {
    const piliers: EtatPiliers = actualiserPiliers({
      ...prochain.piliers,
      piliers: prochain.piliers.piliers.map((pilier) =>
        pilier.id === "armee" ? { ...pilier, satisfaction: 0 } : pilier,
      ),
      criseRegime: true,
    });
    prochain = {
      ...prochain,
      statistiques: {
        ...prochain.statistiques,
        soutienArmee: 0,
        stabilite: borner(prochain.statistiques.stabilite - 15),
      },
      piliers,
    };
  }
  return { ok: true, raison: "", succes, chance, etat: prochain };
}

/**
 * Tire manifestations selon max(0, (tensions − 60) / 40 × contestation), grèves
 * selon la syndicalisation, puis applique leurs effets et compte les occurrences.
 * Plan étape 10, §5 : faire évoluer la rue à chaque mois avec graine déterministe.
 */
export function actualiserRue(
  etat: GameState,
  statistiques: Statistiques,
  registre: RegistreCauses,
): { rue: EtatRue; stats: Statistiques } {
  const ancien = etat.rue ?? rueInitiale();
  const profil = profilPaysParId(etat.pays.id);
  if (!profil) return { rue: ancien, stats: statistiques };

  const generateur = creerGenerateur(
    melangerSeed(etat.seed, "societe") + etat.tour,
  );
  const probabiliteManifestation =
    statistiques.tensions > 60
      ? borner(
          (((statistiques.tensions - 60) / 40) *
            profil.mentalite.culture_contestation) /
            100,
          0,
          1,
        )
      : 0;
  const satisfactionOuvriers =
    etat.groupes?.groupes.ouvriers.satisfaction ?? statistiques.popularite;
  const probabiliteGreve = chanceGreveGenerale(
    etat.pays.id,
    statistiques.tensions,
    satisfactionOuvriers,
  );
  const multiplicateurMartyrs = ancien.martyrsJusquAuTour >= etat.tour ? 2 : 1;
  const manifestation = generateur.probabilite(
    Math.min(1, probabiliteManifestation * multiplicateurMartyrs),
  );
  const greve = generateur.probabilite(Math.min(1, probabiliteGreve));

  if (greve) {
    const croissanceAvant = statistiques.croissance;
    statistiques.croissance = borner(croissanceAvant - 0.2, -10, 15);
    registre.ajouter(
      "croissance",
      "rue:greve_generale",
      statistiques.croissance - croissanceAvant,
    );
    const populariteAvant = statistiques.popularite;
    statistiques.popularite = borner(populariteAvant - 2);
    registre.ajouter(
      "popularite",
      "rue:greve_generale",
      statistiques.popularite - populariteAvant,
    );
  }

  const rue: EtatRue = {
    ...ancien,
    manifestationEnCours: manifestation,
    greveEnCours: greve,
    manifestations: ancien.manifestations + Number(manifestation),
    greves: ancien.greves + Number(greve),
    martyrsJusquAuTour:
      ancien.martyrsJusquAuTour >= etat.tour ? -1 : ancien.martyrsJusquAuTour,
  };
  return { rue, stats: statistiques };
}
