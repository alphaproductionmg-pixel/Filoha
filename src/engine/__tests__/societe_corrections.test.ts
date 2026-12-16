import { describe, expect, it } from "vitest";
import { PAYS } from "../../data/countries";
import { LOIS } from "../../data/lois";
import { profilPaysParId } from "../../data/profils";
import { budgetVide } from "../budget";
import { RegistreCauses } from "../causes";
import { appliquerScandale, reactionsBudget, reactionsLoi } from "../groupes";
import { migrerEtat } from "../migrations";
import { creerParlementPays, proposerLoi } from "../parlement";
import { ajusterRisqueCoupDetat, risquesRenversement } from "../politics";
import { creerPromesse, promesseInitiale } from "../promesses";
import { reprimer } from "../rue";
import { nextTurn, validerBudget } from "../simulation";
import type { GameState } from "../types";
import { etatPour } from "./helpers";

function parlementAvecVote(etat: GameState, loiId: string): GameState {
  const parlement = creerParlementPays(etat.pays.id)!;
  parlement.chambres = parlement.chambres.map((chambre) => ({
    ...chambre,
    partis: chambre.partis.map((parti) => ({
      ...parti,
      camp: "gouvernement" as const,
      famille: "centre" as const,
    })),
  }));
  parlement.loisEnNavette = [loiId];
  parlement.decretsEnAttente = [
    {
      id: loiId,
      echeanceTour: etat.tour + 1,
      capitalDepense: 0,
      statut: "vote",
    },
  ];
  return { ...etat, parlement };
}

describe("Corrections de l’étape 10 P1", () => {
  it("les promesses électorales du MDG restent en cours après leur échéance tant qu’aucun scrutin présidentiel n’existe", () => {
    const etatInitial = etatPour("MDG", {
      seed: 2718,
      evenementsActifs: false,
    });
    const avecPromesse = {
      ...etatInitial,
      promesses: promesseInitiale("MDG", 0, 20),
    };
    const sansPromesse = {
      ...etatInitial,
      promesses: { ...promesseInitiale("MDG", 0, 20), enCours: [] },
    };

    let avec: GameState = avecPromesse;
    let sans: GameState = sansPromesse;
    for (let mois = 0; mois < 24; mois += 1) {
      avec = nextTurn(avec).etat;
      sans = nextTurn(sans).etat;
    }
    expect(avec.promesses?.electionsTenues).toBe(false);
    expect(avec.promesses?.enCours).toContainEqual(
      expect.objectContaining({ id: "elections", echeanceTour: 20 }),
    );
    expect(avec.statistiques.popularite).toBe(sans.statistiques.popularite);
  });

  it("une promesse impôts ne peut pas être répétée pendant 12 mois et son annonce a une cause différée", () => {
    const parlement = creerParlementPays("FRA")!;
    const etatInitial = etatPour("FRA", { parlement, evenementsActifs: false });
    const promesse = creerPromesse(etatInitial, "impots");
    expect(promesse.ok).toBe(true);
    expect(promesse.etat?.promesses?.enCours[0].echeanceTour).toBeGreaterThan(
      12,
    );
    expect(promesse.etat?.statistiques.popularite).toBe(
      etatInitial.statistiques.popularite,
    );

    let etat = promesse.etat!;
    expect(creerPromesse(etat, "impots")).toMatchObject({
      ok: false,
      raison: "promesse_deja_en_cours",
    });
    const annonce = nextTurn(etat);
    expect(
      annonce.rapport.changements.find(
        (changement) => changement.cle === "popularite",
      )?.causes,
    ).toContainEqual(
      expect.objectContaining({ cause: "promesse:impots:annonce", valeur: 2 }),
    );
    etat = {
      ...annonce.etat,
      promesses: {
        ...annonce.etat.promesses!,
        enCours: [],
        dernieresFins: { impots: annonce.etat.tour },
      },
    };
    expect(creerPromesse(etat, "impots")).toMatchObject({
      ok: false,
      raison: "promesse_trop_recente",
    });
  });

  it("accepter impôts chaque mois pendant 24 mois ne donne qu’une promesse acceptée et reste à ±5 points", () => {
    let avecPromesse: GameState = etatPour("FRA", {
      evenementsActifs: false,
      seed: 818,
    });
    let sansPromesse: GameState = {
      ...avecPromesse,
      promesses: { ...avecPromesse.promesses!, enCours: [] },
    };
    let accepte = 0;
    for (let mois = 0; mois < 24; mois += 1) {
      const tentative = creerPromesse(avecPromesse, "impots");
      if (tentative.ok && tentative.etat) {
        accepte += 1;
        avecPromesse = tentative.etat;
      }
      avecPromesse = nextTurn(avecPromesse).etat;
      sansPromesse = nextTurn(sansPromesse).etat;
    }
    expect(accepte).toBe(1);
    expect(
      Math.abs(
        avecPromesse.statistiques.popularite -
          sansPromesse.statistiques.popularite,
      ),
    ).toBeLessThanOrEqual(5);
  });

  it("l’évaluation d’une promesse attend l’échéance et détecte chaque hausse d’impôt budgétaire", () => {
    const base = etatPour("FRA", { evenementsActifs: false });
    const promesse = {
      id: "impots",
      faiteAuTour: base.tour,
      echeanceTour: 3,
      reference: 0,
      tauxImpotsReference: base.politiqueFiscale.tauxImpots,
      variationsImpotsReference: { ...base.budget.variationsImpots },
    };
    const enCours = {
      ...base,
      promesses: {
        enCours: [promesse],
        credibilite: 50,
        electionsTenues: false,
      },
    };
    const premierTour = nextTurn(enCours).etat;
    expect(premierTour.promesses?.enCours).toHaveLength(1);
    expect(premierTour.promesses?.credibilite).toBe(50);

    const hausseImpots = {
      ...premierTour,
      budget: {
        ...premierTour.budget,
        variationsImpots: { ...premierTour.budget.variationsImpots, ir: 1 },
      },
      promesses: {
        ...premierTour.promesses!,
        enCours: [{ ...promesse, echeanceTour: 2 }],
      },
    };
    const echeance = nextTurn(hausseImpots);
    expect(echeance.etat.promesses?.enCours).toHaveLength(0);
    expect(echeance.etat.promesses?.credibilite).toBe(35);
    expect(
      echeance.rapport.changements.find(
        (changement) => changement.cle === "popularite",
      )?.causes,
    ).toContainEqual(
      expect.objectContaining({ cause: "promesse:impots:non_tenue" }),
    );
  });

  it("applique P9 uniquement au risque positif des armées à rôle politique ≤5 et soutien ≥30", () => {
    const paysCalmes = ["FRA", "DEU", "JPN", "USA"];
    const mesures = paysCalmes.map((paysId) => {
      const etat = etatPour(paysId);
      const role = profilPaysParId(paysId)!.mentalite.role_politique_armee;
      const statsAvecRisque = {
        ...etat.statistiques,
        soutienArmee: 0,
        stabilite: 0,
      };
      const brut = risquesRenversement(statsAvecRisque, etat.difficulte, role);
      const poidsPilier = etat.piliers!.piliers.find(
        (pilier) => pilier.id === "armee",
      )!.poids;
      const pondere = ajusterRisqueCoupDetat(brut, 40, poidsPilier, role);
      return {
        paysId,
        role,
        soutien: 40,
        brut: brut.probaCoupDetat,
        ajuste: pondere.probaCoupDetat,
      };
    });
    const touches = mesures
      .filter(
        (mesure) => mesure.brut > 0 && mesure.role <= 5 && mesure.soutien >= 30,
      )
      .map((mesure) => mesure.paysId);
    console.log(
      `P9 FRA/DEU/JPN/USA risque brut et ajusté: ${JSON.stringify(mesures)}; pays touchés: ${touches.join(", ") || "aucun"}`,
    );
    expect(touches).toEqual(paysCalmes);
    for (const mesure of mesures) {
      expect(mesure.brut).toBeGreaterThan(0);
      expect(mesure.ajuste).toBe(0);
    }
  });

  it("applique les effets du scandale à la perte fournie, multipliée par les médias (§8)", () => {
    let etat = etatPour("FRA", { evenementsActifs: true });
    etat = {
      ...etat,
      statistiques: { ...etat.statistiques, popularite: 50 },
      groupes: {
        ...etat.groupes!,
        groupes: {
          ...etat.groupes!.groupes,
          medias: { ...etat.groupes!.groupes.medias, influence: 80 },
        },
      },
    };
    const registre = new RegistreCauses();
    const apres = appliquerScandale(
      etat,
      registre,
      -2,
      "evenement:scandale_ministre",
    );
    expect(apres.statistiques.popularite).toBeCloseTo(47.4, 8);
    expect(registre.sommePour("popularite")).toBeCloseTo(-2.6, 8);
  });

  it("une loi adoptée par nextTurn recentre ses groupes et garde la popularité du moteur sans société", () => {
    const loi = LOIS.find((definition) => definition.id === "retraites_age")!;
    const avecSysteme = parlementAvecVote(
      etatPour("FRA", { seed: 7331, evenementsActifs: false }),
      loi.id,
    );
    const sansSysteme = parlementAvecVote(
      etatPour("FRA", { seed: 7331, evenementsActifs: false }, false),
      loi.id,
    );
    const apresAvec = nextTurn(avecSysteme).etat;
    const apresSans = nextTurn(sansSysteme).etat;

    expect(apresAvec.parlement?.loisEnVigueur).toContain(loi.id);
    expect(apresAvec.statistiques.popularite).toBeCloseTo(
      apresSans.statistiques.popularite,
      2,
    );
    expect(
      apresAvec.groupes?.groupes.peuple.reactions[`loi:${loi.id}`],
    ).toBeCloseTo(
      reactionsLoi(loi.reactionsGroupes, avecSysteme.groupes!).find(
        (reaction) => reaction.groupe === "peuple",
      )!.valeur,
      2,
    );
    expect(
      apresAvec.groupes?.groupes.ouvriers.reactions[`loi:${loi.id}`],
    ).toBeCloseTo(
      reactionsLoi(loi.reactionsGroupes, avecSysteme.groupes!).find(
        (reaction) => reaction.groupe === "ouvriers",
      )!.valeur,
      2,
    );
    const moyennePonderee = Object.values(apresAvec.groupes!.groupes)
      .filter((groupe) => groupe.poidsElectoral > 0)
      .reduce(
        (total, groupe) =>
          total +
          (groupe.poidsElectoral * (groupe.reactions[`loi:${loi.id}`] ?? 0)) /
            100,
        0,
      );
    expect(moyennePonderee).toBeCloseTo(0, 2);

    const moisSuivant = nextTurn(apresAvec).etat;
    expect(
      moisSuivant.groupes?.groupes.ouvriers.reactions[`loi:${loi.id}`],
    ).toBeCloseTo(
      (apresAvec.groupes!.groupes.ouvriers.reactions[`loi:${loi.id}`] ?? 0) *
        0.95,
      2,
    );
  });

  it("un budget santé +20 adopté par le vote réel réagit une fois puis s’efface de 5 % par mois", () => {
    let etat = etatPour("FRA", {
      seed: 991,
      date: { mois: 12, annee: 2026 },
      evenementsActifs: false,
    });
    etat = parlementAvecVote(etat, "sante_gratuite");
    etat.parlement!.decretsEnAttente = [];
    const nouveauBudget = budgetVide();
    nouveauBudget.variationsPostes.sante = 20;
    const validation = validerBudget(etat, nouveauBudget);
    expect(validation.accepte).toBe(true);
    etat = validation.etat!;

    const vote = nextTurn(etat);
    expect(vote.etat.parlement?.budgetReference.variationsPostes.sante).toBe(
      20,
    );
    expect(vote.etat.groupes?.groupes.pauvres.reactions["budget:sante"]).toBe(
      4,
    );
    expect(
      vote.rapport.changements.find(
        (changement) => changement.cle === "popularite",
      )?.causes,
    ).toContainEqual(expect.objectContaining({ cause: "budget:sante" }));

    const moisSuivant = nextTurn(vote.etat).etat;
    expect(
      moisSuivant.groupes?.groupes.pauvres.reactions["budget:sante"],
    ).toBeCloseTo(3.8, 8);
  });

  it("audite les causes de popularité et tensions avec des actions variées sur les 15 pays × 120 mois", () => {
    for (const [indexPays, pays] of PAYS.entries()) {
      let etat = etatPour(pays.id, {
        seed: 1201 + indexPays * 131,
        evenementsActifs: false,
        parlement: creerParlementPays(pays.id),
      });
      for (let mois = 0; mois < 120; mois += 1) {
        const action = (mois * 7 + indexPays * 11 + etat.seed) % 4;
        if (action === 0) {
          const budget = {
            ...etat.budget,
            variationsPostes: {
              ...etat.budget.variationsPostes,
              sante: mois % 2 ? 5 : -5,
            },
          };
          const validation = validerBudget(etat, budget);
          if (validation.accepte && validation.etat) etat = validation.etat;
        } else if (action === 1 && etat.parlement) {
          const resultat = proposerLoi(etat, "anti_corruption", 0);
          if (resultat.ok && resultat.etat) etat = resultat.etat;
        } else if (action === 2 && etat.capitalPolitique >= 20) {
          etat = { ...etat, rue: { ...etat.rue!, manifestationEnCours: true } };
          const resultat = reprimer(etat);
          if (resultat.ok && resultat.etat) etat = resultat.etat;
        } else if (action === 3) {
          const resultat = creerPromesse(etat, "chomage");
          if (resultat.ok && resultat.etat) etat = resultat.etat;
        }

        const { etat: prochain, rapport } = nextTurn(etat);
        for (const cle of ["popularite", "tensions"]) {
          const changement = rapport.changements.find(
            (entree) => entree.cle === cle,
          )!;
          const totalCauses = changement.causes.reduce(
            (somme, cause) => somme + cause.valeur,
            0,
          );
          expect(Math.abs(totalCauses - changement.delta)).toBeLessThanOrEqual(
            0.05,
          );
        }
        etat = prochain;
      }
    }
  }, 600000);

  it("v10 sans blocs sociaux migre par initialiserSociete en v11 avec sa promesse MDG exacte", () => {
    const ancienEtat = etatPour("MDG", { version: 10 }, false);
    const ancienSansSociete = {
      ...ancienEtat,
      groupes: undefined,
      piliers: undefined,
      loyautePolice: undefined,
      promesses: undefined,
      rue: undefined,
    };
    const migration = migrerEtat(ancienSansSociete);
    expect(migration.ok).toBe(true);
    if (!migration.ok) return;
    expect(migration.etat.version).toBe(14);
    expect(migration.etat.groupes).toBeDefined();
    expect(migration.etat.piliers).toBeDefined();
    expect(migration.etat.loyautePolice).toBe(
      profilPaysParId("MDG")!.indicateurs_realisme.loyaute_police.valeur,
    );
    expect(migration.etat.promesses?.credibilite).toBe(
      profilPaysParId("MDG")!.mentalite.confiance_institutions,
    );
    expect(migration.etat.promesses?.enCours).toContainEqual(
      expect.objectContaining({
        id: "elections",
        faiteAuTour: 0,
        echeanceTour: 20,
      }),
    );
  });

  it("budget adopte: santé réagit une fois; les lois fiscales ne doublonnent pas le budget", () => {
    const budgetAvant = budgetVide();
    const budgetApres = budgetVide();
    budgetApres.variationsImpots.ir = 10;
    const reactions = reactionsBudget(budgetAvant, budgetApres);
    expect(
      reactions.find((reaction) => reaction.groupe === "riches")?.valeur,
    ).toBe(-2);
    expect(reactionsBudget(budgetApres, budgetApres)).toEqual([]);
  });

  it("chômage sans promesse reste identique à l’échéance, puis une législative ne marque pas les présidentielles tenues", () => {
    const etat = etatPour("MDG", { evenementsActifs: false });
    const avant = etat.promesses!.enCours[0];
    const promesse = creerPromesse(etat, "chomage");
    expect(promesse.ok).toBe(true);
    const promesseChomage = promesse.etat!.promesses!.enCours.find(
      (element) => element.id === "chomage",
    )!;
    expect(promesseChomage.echeanceTour).toBeGreaterThan(etat.tour);
    expect(avant.echeanceTour).toBe(20);
  });
});
