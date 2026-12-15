import { PAYS } from "../src/data/countries";
import { etatPour } from "../src/engine/__tests__/helpers";
import { nextTurn } from "../src/engine/simulation";
import { choisirFinMandat } from "../src/engine/fin_mandat";

type Ligne = {
  pays: string;
  graines: number;
  victoires: number;
  defaites: number;
  fins: string[];
};
const lignes: Ligne[] = [];
for (const pays of PAYS) {
  let victoires = 0;
  let defaites = 0;
  const fins: string[] = [];
  for (let graine = 1; graine <= 10; graine += 1) {
    let etat = etatPour(pays.id, {
      seed: graine,
      electionsActives: true,
      ageActif: false,
      evenementsActifs: false,
    });
    for (
      let mois = 0;
      mois < 120 && !etat.fin && !etat.finMandatEnAttente;
      mois += 1
    ) {
      const resultat = nextTurn(etat);
      etat = resultat.etat;
    }
    const resultats = etat.resultatsElections ?? [];
    victoires += resultats.filter(
      (r) => r.gagne && r.type === "dirigeant",
    ).length;
    defaites += resultats.filter(
      (r) => !r.gagne && r.type === "dirigeant",
    ).length;
    fins.push(
      `${etat.date.annee}-${String(etat.date.mois).padStart(2, "0")}:${etat.fin?.code ?? (etat.finMandatEnAttente ? "choix_fin_mandat_requis" : "sans_fin")}`,
    );
  }
  lignes.push({ pays: pays.id, graines: 10, victoires, defaites, fins });
}
console.log(
  "| Pays | Victoires du dirigeant | Défaites du dirigeant | Fins par graine (date:code) |",
);
console.log("|---|---:|---:|---|");
for (const ligne of lignes)
  console.log(
    `| ${ligne.pays} | ${ligne.victoires} | ${ligne.defaites} | ${ligne.fins.join(" ; ")} |`,
  );

let fra = etatPour("FRA", {
  electionsActives: true,
  ageActif: false,
  evenementsActifs: false,
  statistiques: { ...etatPour("FRA").statistiques, popularite: 100 },
  campagne: { depensePctPib: 0.1, meetings: 4, debat: 2, promesses: 0 },
});
while (
  fra.date.annee < 2032 ||
  (fra.date.annee === 2032 && fra.date.mois <= 4)
) {
  fra = nextTurn(fra).etat;
  if (fra.fin || fra.finMandatEnAttente) break;
}
let finFRA = "aucune";
if (fra.finMandatEnAttente) {
  const choix = choisirFinMandat(fra, "partir_dignement");
  if (choix.ok) {
    fra = choix.etat;
    finFRA = fra.fin?.code ?? "aucune";
  }
}
console.log(
  `FRA réélu en 2027, choix de départ en 2032 : ${fra.date.annee}-${String(fra.date.mois).padStart(2, "0")}:${finFRA}`,
);

let rus = etatPour("RUS", {
  seed: 17,
  finMandatEnAttente: true,
  capitalPolitique: 100,
  statistiques: { ...etatPour("RUS").statistiques, soutienParlement: 100 },
});
const changement = choisirFinMandat(rus, "changer_constitution");
console.log(
  `RUS changement constitutionnel : ${changement.gagne ? "réussi" : "échoué"} (${changement.chance ?? 0})`,
);

const lignesMDG: string[] = [];
for (let graine = 1; graine <= 10; graine += 1) {
  let mdg = etatPour("MDG", {
    seed: graine,
    age: 70,
    ageActif: true,
    electionsActives: false,
    evenementsActifs: false,
    president: { ...etatPour("MDG").president, age: 70 },
  });
  for (let tour = 0; tour < 120 && !mdg.fin; tour += 1)
    mdg = nextTurn(mdg).etat;
  lignesMDG.push(
    `${mdg.date.annee}-${String(mdg.date.mois).padStart(2, "0")}:${mdg.fin?.code ?? "sans_fin"}`,
  );
}
console.log(`MDG âge 70 (10 graines) : ${lignesMDG.join(" ; ")}`);
