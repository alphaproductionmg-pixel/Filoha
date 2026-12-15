import { it } from "vitest";
import { PAYS } from "../../src/data/countries";
import { profilPaysParId } from "../../src/data/profils";
import { INSTITUTIONS } from "../../src/data/institutions";
import { etatPour } from "../../src/engine/__tests__/helpers";
import { initialiserGroupes } from "../../src/engine/groupes";
import { initialiserPiliers } from "../../src/engine/piliers";
import {
  creerParlementPays,
  soutienParlementDepart,
} from "../../src/engine/parlement";
import { promesseInitiale } from "../../src/engine/promesses";
import { rueInitiale, reprimer } from "../../src/engine/rue";
import { nextTurn, validerBudget } from "../../src/engine/simulation";
import { budgetVide } from "../../src/engine/budget";
import { risquesRenversement } from "../../src/engine/politics";
import type { EtatPromesses, GameState } from "../../src/engine/types";

const SEEDS = Array.from({ length: 10 }, (_, i) => 4100 + i * 7919);
const paysAvecRisqueCoupPositif = new Set<string>();
function initial(
  id: string,
  seed: number,
  scenario: "none" | "repression" | "promises" | "vat",
): GameState {
  let e = etatPour(id, {
    seed,
    evenementsActifs: false,
    parlement: creerParlementPays(id),
  });
  const support = soutienParlementDepart(id);
  if (support !== undefined) e.statistiques.soutienParlement = support;
  const profile = profilPaysParId(id)!;
  e.groupes = initialiserGroupes(id, e.statistiques, profile);
  e.loyautePolice = Number(profile.indicateurs_realisme.loyaute_police.valeur);
  e.promesses = promesseInitiale(
    id,
    0,
    profile.mentalite.confiance_institutions,
  );
  e.rue = rueInitiale();
  e.piliers = initialiserPiliers(e, e.groupes);
  if (scenario === "promises") {
    const p: EtatPromesses = {
      credibilite: e.promesses.credibilite,
      electionsTenues: false,
      enCours: [
        { id: "chomage", faiteAuTour: 0, echeanceTour: 12, reference: -100 },
        { id: "electricite", faiteAuTour: 0, echeanceTour: 12, reference: 100 },
        { id: "corruption", faiteAuTour: 0, echeanceTour: 12, reference: -100 },
      ],
    };
    e.promesses = p;
  }
  if (scenario === "vat") {
    const moisBudget = INSTITUTIONS[id]?.budgetMois;
    if (!moisBudget || !e.parlement)
      throw new Error(`audit_budget_institutionnel_absent:${id}`);
    e.date = { ...e.date, mois: moisBudget };
    e.parlement = {
      ...e.parlement,
      chambres: e.parlement.chambres.map((chambre) => ({
        ...chambre,
        partis: chambre.partis.map((parti) => ({
          ...parti,
          camp: "gouvernement" as const,
        })),
      })),
    };
    const nouveauBudget = budgetVide();
    nouveauBudget.variationsImpots.tva = 5;
    const validation = validerBudget(e, nouveauBudget);
    if (!validation.accepte || !validation.etat)
      throw new Error(`audit_budget_non_valide:${id}:${validation.raison}`);
    e = validation.etat;
  }
  return e;
}
function run(
  id: string,
  seed: number,
  scenario: "none" | "repression" | "promises" | "vat",
) {
  let e = initial(id, seed, scenario);
  for (let m = 0; m < 120; m++) {
    if (
      ["FRA", "DEU", "JPN", "USA"].includes(id) &&
      e.statistiques.soutienArmee >= 30
    ) {
      const role = profilPaysParId(id)!.mentalite.role_politique_armee;
      if (
        risquesRenversement(e.statistiques, e.difficulte, role).probaCoupDetat >
        0
      )
        paysAvecRisqueCoupPositif.add(id);
    }
    if (
      scenario === "repression" &&
      (e.rue?.manifestationEnCours || e.rue?.greveEnCours) &&
      e.capitalPolitique >= 20
    ) {
      const action = reprimer(e);
      if (action.ok && action.etat) e = action.etat;
    }
    e = nextTurn(e).etat;
    if (
      scenario === "vat" &&
      m === 0 &&
      e.parlement?.budgetReference.variationsImpots.tva !== 5
    )
      throw new Error(`audit_budget_non_vote:${id}`);
  }
  return {
    popularite: e.statistiques.popularite,
    tensions: e.statistiques.tensions,
    credibilite: e.promesses?.credibilite ?? 0,
    satisfactionPauvres: e.groupes?.groupes.pauvres.satisfaction ?? 0,
    manifestations: e.rue?.manifestations ?? 0,
    greves: e.rue?.greves ?? 0,
    crises: e.rue?.crisesRegime ?? 0,
    chute: e.piliers?.renverse ?? false,
  };
}
const moyenne = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
it(
  "audit étape 10 — scénarios sociaux, 10 seeds × 15 pays et rue sans action 30 × 120 mois",
  { timeout: 600000 },
  () => {
    const lignes = [
      "DÉPART DES 11 PAYS HORS MDG/FRA/USA/CHN",
      "Pays | popularité | tensions | soutien armée | satisfaction pauvre | loyauté police",
    ];
    for (const id of PAYS.map((pays) => pays.id).filter(
      (paysId) => !["MDG", "FRA", "USA", "CHN"].includes(paysId),
    )) {
      const depart = initial(id, 4100, "none");
      lignes.push(
        `${id} | ${depart.statistiques.popularite.toFixed(2)} | ${depart.statistiques.tensions.toFixed(2)} | ${depart.statistiques.soutienArmee.toFixed(2)} | ${(depart.groupes?.groupes.pauvres.satisfaction ?? 0).toFixed(2)} | ${(depart.loyautePolice ?? 0).toFixed(2)}`,
      );
    }
    lignes.push(
      "SCENARIOS (moyennes de 10 graines, chacun 120 mois)",
      "Pays | Action | popularité | tensions | crédibilité | satisfaction pauvres finale | manifestations | grèves | crises régime | renversé/10",
    );
    const all: Record<string, ReturnType<typeof run>[]> = {};
    for (const id of PAYS.map((p) => p.id))
      for (const scenario of ["repression", "promises", "vat"] as const) {
        const r = SEEDS.map((seed) => run(id, seed, scenario));
        all[`${id}:${scenario}`] = r;
        lignes.push(
          `${id} | ${scenario} | ${moyenne(r.map((x) => x.popularite)).toFixed(2)} | ${moyenne(r.map((x) => x.tensions)).toFixed(2)} | ${moyenne(r.map((x) => x.credibilite)).toFixed(2)} | ${moyenne(r.map((x) => x.satisfactionPauvres)).toFixed(2)} | ${moyenne(r.map((x) => x.manifestations)).toFixed(2)} | ${moyenne(r.map((x) => x.greves)).toFixed(2)} | ${moyenne(r.map((x) => x.crises)).toFixed(2)} | ${r.filter((x) => x.chute).length}/10`,
        );
      }
    lignes.push(
      "RUE SANS ACTION (30 graines × 120 mois; événements désactivés)",
      "Pays | manifestations totales / 3600 mois | grèves totales / 3600 mois | moyenne par partie de 120 mois",
    );
    const rue: Record<string, { manif: number; greves: number }> = {};
    for (const id of PAYS.map((p) => p.id)) {
      const r = Array.from({ length: 30 }, (_, i) =>
        run(id, 9001 + i * 3571, "none"),
      );
      const manif = r.reduce((s, x) => s + x.manifestations, 0),
        greves = r.reduce((s, x) => s + x.greves, 0);
      rue[id] = { manif, greves };
      lignes.push(
        `${id} | ${manif} | ${greves} | ${((manif + greves) / 30).toFixed(2)}`,
      );
    }
    const anomalies = ["DEU", "JPN"].filter(
      (id) => rue[id].manif > Math.max(rue.FRA.manif, rue.ARG.manif),
    );
    lignes.push(
      `Pays calme DEU/JPN avec plus de manifestations que FRA/ARG : ${anomalies.length ? anomalies.join(", ") : "aucun"}`,
    );
    lignes.push(
      `Règle P9, risque de coup positif avec soutien armée ≥30 (FRA/DEU/JPN/USA) : ${paysAvecRisqueCoupPositif.size ? [...paysAvecRisqueCoupPositif].join(", ") : "aucun pays touché"}`,
    );
    console.log(
      ["DEBUT_AUDIT_ETAPE10", ...lignes, "FIN_AUDIT_ETAPE10"].join("\n"),
    );
  },
);
