import { describe, expect, it } from "vitest";
import { etatPour } from "./helpers";
import { VERSION_ETAT } from "../constants";
import { migrerEtat } from "../migrations";
import { nextTurn } from "../simulation";

describe("Migrations de sauvegardes (étape 06)", () => {
  it("complète les champs absents sans remplacer les valeurs déjà enregistrées", () => {
    const ancien = etatPour("MDG");
    ancien.version = VERSION_ETAT - 1;
    ancien.statistiques = { popularite: 72 } as typeof ancien.statistiques;
    ancien.politiqueFiscale = {
      tauxImpots: 19,
    } as typeof ancien.politiqueFiscale;
    ancien.reperes = { tauxImpots: 17 } as typeof ancien.reperes;
    delete (ancien as Partial<typeof ancien>).capitalPolitique;
    delete (ancien as Partial<typeof ancien>).dernierDiscoursMois;
    delete (ancien as Partial<typeof ancien>).budget;
    delete (ancien as Partial<typeof ancien>).chocsPrix;
    delete (ancien as Partial<typeof ancien>).chocPrixApplique;
    delete (ancien as Partial<typeof ancien>).effetsDifferes;

    const resultat = migrerEtat(ancien);
    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.etat.version).toBe(VERSION_ETAT);
    expect(resultat.etat.statistiques.popularite).toBe(72);
    expect(resultat.etat.statistiques.pib).toBeGreaterThan(0);
    expect(resultat.etat.politiqueFiscale.tauxImpots).toBe(19);
    expect(
      resultat.etat.politiqueFiscale.depensesPubliquesPourcentPib,
    ).toBeGreaterThan(0);
    expect(resultat.etat.reperes.tauxImpots).toBe(17);
    expect(resultat.etat.reperes.recettesPourcent).toBeGreaterThan(0);
    expect(resultat.etat.capitalPolitique).toBe(30);
    expect(resultat.etat.dernierDiscoursMois).toBe(-1);
    expect(resultat.etat.budget.variationsImpots.tva).toBe(0);
    expect(resultat.etat.chocsPrix).toEqual([]);
    expect(resultat.etat.chocPrixApplique).toBe(0);
    expect(resultat.etat.effetsDifferes).toEqual([]);
  });

  it("migration v14 vers v15 initialise de façon déterministe le groupe du président NGA", () => {
    const ancien = etatPour("NGA", { version: 14 });
    delete ancien.president.groupe;
    const a = migrerEtat(ancien);
    const b = migrerEtat(ancien);
    expect(a.ok).toBe(true);
    expect(b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(a.etat.president.groupe).toMatch(/^(haoussa|yoruba|igbo)$/);
      expect(a.etat.president.groupe).toBe(b.etat.president.groupe);
    }
  });

  it("refuse une version future sans exception et reconnait les données essentielles manquantes", () => {
    const future = { ...etatPour("FRA"), version: VERSION_ETAT + 1 };
    expect(migrerEtat(future)).toEqual({ ok: false, raison: "trop_recente" });
    expect(migrerEtat(null)).toEqual({ ok: false, raison: "abimee" });
    expect(migrerEtat({ ...etatPour("FRA"), seed: undefined })).toEqual({
      ok: false,
      raison: "abimee",
    });
  });

  it("une ancienne sauvegarde migrée active les systèmes et reste jouable après la reprise", () => {
    const ancien = etatPour("FRA");
    ancien.version = 12;
    delete (ancien as Partial<typeof ancien>).budget;
    delete (ancien as Partial<typeof ancien>).capitalPolitique;
    const migration = migrerEtat(ancien);
    expect(migration.ok).toBe(true);
    if (!migration.ok) return;
    expect(migration.etat.electionsActives).toBe(true);
    expect(migration.etat.ageActif).toBe(true);
    let etat = migration.etat;
    for (
      let mois = 0;
      mois < 24 && !etat.fin && !etat.finMandatEnAttente;
      mois += 1
    )
      etat = nextTurn(etat).etat;
    expect(etat.tour).toBeGreaterThan(0);
    expect(etat.version).toBe(VERSION_ETAT);
  });

  it("migration v12 en 2028 active élections/âge et saute les dates de scrutin passées", () => {
    const ancien = etatPour("FRA", {
      version: 12,
      date: { mois: 1, annee: 2028 },
      electionsActives: false,
      ageActif: false,
    });
    const statsCourantes = { ...ancien.statistiques };
    const resultat = migrerEtat(ancien);
    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.etat.electionsActives).toBe(true);
    expect(resultat.etat.ageActif).toBe(true);
    expect(resultat.etat.calendrierElections?.[0].date).toBe("2032-04");
    expect(resultat.etat.statsDepart).toEqual(resultat.etat.statistiques);
    expect(resultat.etat.statsDepart?.popularite).toBe(
      statsCourantes.popularite,
    );
    expect(resultat.etat.moisJoues).toBe(0);
  });

  it("migration v12 sans ministres vers v15 : crée les ministres, active la vie détaillée et conserve les données", () => {
    const resultats = [
      {
        date: "2027-09",
        mode: "direct_2_tours" as const,
        scoreCamp: 58,
        scoreAffiche: 58,
        partSieges: 58,
        gagne: true,
        secondTour: false,
        type: "dirigeant",
      },
    ];
    const ancien = etatPour("FRA", {
      version: 12,
      resultatsElections: resultats,
    });
    delete (ancien as Partial<typeof ancien>).ministres;
    delete (ancien as Partial<typeof ancien>).candidatsEnCours;

    const migration = migrerEtat(ancien);
    expect(migration.ok).toBe(true);
    if (!migration.ok) return;
    expect(migration.etat.version).toBe(VERSION_ETAT);
    expect(Object.values(migration.etat.ministres ?? {})).toHaveLength(16);
    expect(migration.etat.resultatsElections).toEqual(resultats);
    expect(migration.etat.vieDetailleeActive).toBe(true);
    expect(migration.etat.stress).toBe(30);
    expect(migration.etat.rythme).toBe("equilibre");
    expect(migration.etat.habitudes?.fumeur).toBe(false);
    expect(migration.etat.habitudes?.poidsNormal).toBe(true);
    expect(migration.etat.famille).toEqual({ conjoint: true, enfants: 2, trait: "soutien", soutenue: true });
    expect(migration.etat.securite).toBe("normale");
  });

  it("migration v9 → v11 : initialise le Parlement et recalcule le soutien présidentiel", () => {
    const ancien = etatPour("FRA");
    ancien.version = 9;
    delete (ancien as Partial<typeof ancien>).parlement;

    const migration = migrerEtat(ancien);
    expect(migration.ok).toBe(true);
    if (!migration.ok) return;

    expect(migration.etat.version).toBe(VERSION_ETAT);
    expect(migration.etat.parlement?.chambres[0].total).toBe(577);
    expect(migration.etat.statistiques.soutienParlement).toBe(36.6);
    expect(migration.etat.parlement?.budgetReference).toEqual(
      migration.etat.budget,
    );
    expect(migration.etat.parlement?.budgetMoisBloquesConsecutifs).toBe(0);
    expect(migration.etat.parlement?.vetosEnAttente).toEqual([]);
    expect(migration.etat.evenementsActifs).toBe(false);
  });

  it("migration v10 sans ministres : crée les 16 ministres neutres et conserve le budget", () => {
    // La version cible de la migration est VERSION_ETAT (14).
    const ancien = etatPour("FRA");
    ancien.version = 10;
    delete (ancien as Partial<typeof ancien>).ministres;
    delete (ancien as Partial<typeof ancien>).candidatsEnCours;
    ancien.budget.variationsImpots.ir = 15;
    const parlement = { ...ancien.parlement! } as Partial<
      NonNullable<typeof ancien.parlement>
    >;
    delete parlement.budgetReference;
    delete parlement.budgetCause;
    delete parlement.budgetMoisBloquesConsecutifs;
    delete parlement.effetsFiscauxLois;
    delete parlement.vetosEnAttente;
    ancien.parlement = parlement as NonNullable<typeof ancien.parlement>;
    const migration = migrerEtat(ancien);
    expect(migration.ok).toBe(true);
    if (!migration.ok) return;
    expect(migration.etat.version).toBe(VERSION_ETAT);
    expect(migration.etat.budget.variationsImpots.ir).toBe(15);
    expect(migration.etat.parlement?.budgetReference.variationsImpots.ir).toBe(
      15,
    );
    expect(migration.etat.parlement?.budgetCause).toBeNull();
    expect(migration.etat.parlement?.vetosEnAttente).toEqual([]);
    // v10 sans ministres → 16 ministres neutres (rôle 'neutre', tourNomination = tour)
    const ministres = Object.values(migration.etat.ministres ?? {});
    expect(ministres.length).toBe(16);
    expect(ministres.every((m) => m.role === 'neutre')).toBe(true);
    expect(migration.etat.candidatsEnCours).toEqual({});
  });

  it("migration v8 → v10 : conserve l’état événements et initialise les sièges", () => {
    const ancien = etatPour("MDG");
    ancien.version = 8;
    const soutienAvant = ancien.statistiques.soutienParlement;
    delete (ancien as Partial<typeof ancien>).parlement;
    delete (ancien as Partial<typeof ancien>).evenements;
    delete (ancien as Partial<typeof ancien>).evenementsActifs;
    const migration = migrerEtat(ancien);
    expect(migration.ok).toBe(true);
    if (!migration.ok) return;
    expect(migration.etat.version).toBe(VERSION_ETAT);
    expect(migration.etat.evenements).toEqual({
      enCours: [],
      historique: [],
      derniereApparition: {},
      drapeaux: [],
      forcesEnAttente: [],
    });
    expect(migration.etat.evenementsActifs).toBe(true);
    expect(
      migration.etat.parlement?.chambres[0].partis.reduce(
        (sum, parti) => sum + parti.sieges,
        0,
      ),
    ).toBe(163);
    expect(migration.etat.statistiques.soutienParlement).toBe(soutienAvant);
  });
});
