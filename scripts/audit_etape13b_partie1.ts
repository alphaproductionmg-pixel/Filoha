import { PAYS } from "../src/data/countries";
import { etatPour } from "../src/engine/__tests__/helpers";
import { nextTurn } from "../src/engine/simulation";
import { esperanceDirigeant } from "../src/engine/sante";
import { HABITUDES_PAR_DEFAUT } from "../src/engine/sante";

function simuler(id: string, age: number, habitudes: typeof HABITUDES_PAR_DEFAUT, rythme: "equilibre" | "crise") {
  let etat = etatPour(id, {
    ageActif: true, electionsActives: false, evenementsActifs: false,
    vieDetailleeActive: true, age, president: { ...etatPour(id).president, age },
    niveauDeJeu: "réaliste", habitudes, rythme,
    santeDirigeant: Math.max(40, 100 - (age - 40) * 0.5 - (5 - [!habitudes.fumeur, habitudes.poidsNormal, habitudes.sportRegulier, habitudes.alimentationSaine, habitudes.alcoolModere].filter(Boolean).length) * 5),
    stress: 30,
  });
  const debut = etat.age ?? age;
  let sommeSante = 0; let sommeStress = 0; let mois = 0;
  for (; mois < 120 && !etat.fin; mois += 1) {
    etat = nextTurn(etat).etat;
    sommeSante += etat.santeDirigeant ?? 0;
    sommeStress += etat.stress ?? 0;
    if (etat.age !== undefined) {
      // L'audit s'arrête à 10 ans même si un nouveau mandat continue.
    }
  }
  return {
    resultat: etat.fin ? `mort à ${etat.age ?? debut} ans` : `âge à dix ans: ${etat.age ?? debut} ans`,
    esperance: Math.round(esperanceDirigeant(etat)),
    santeMoyenne: Number((sommeSante / Math.max(1, mois)).toFixed(1)),
    stressMoyen: Number((sommeStress / Math.max(1, mois)).toFixed(1)),
  };
}
const toutCoupe: Record<string, unknown>[] = [];
for (const pays of PAYS) {
  let sansChamp = etatPour(pays.id, { ageActif: false, electionsActives: false, evenementsActifs: false });
  let explicite = etatPour(pays.id, { ageActif: false, electionsActives: false, evenementsActifs: false, vieDetailleeActive: false });
  for (let i = 0; i < 120; i += 1) { sansChamp = nextTurn(sansChamp).etat; explicite = nextTurn(explicite).etat; }
  toutCoupe.push({ pays: pays.id, identique: JSON.stringify(sansChamp.statistiques) === JSON.stringify(explicite.statistiques) });
}
const mdg = simuler("MDG", 65, { ...HABITUDES_PAR_DEFAUT, fumeur: true }, "crise");
const jpn = simuler("JPN", 45, { ...HABITUDES_PAR_DEFAUT, fumeur: false, poidsNormal: true, sportRegulier: true, alimentationSaine: true, alcoolModere: true }, "equilibre");
console.log("| Audit | Résultat | Espérance affichée | Santé moyenne | Stress moyen |");
console.log("|---|---|---:|---:|---:|");
console.log(`| MDG, fumeur 65 ans, mode crise permanent | ${mdg.resultat} | ${mdg.esperance} | ${mdg.santeMoyenne} | ${mdg.stressMoyen} |`);
console.log(`| JPN, 45 ans, cinq bonnes habitudes | ${jpn.resultat} | ${jpn.esperance} | ${jpn.santeMoyenne} | ${jpn.stressMoyen} |`);
const nbIdentiques = toutCoupe.filter((ligne) => ligne.identique === true).length;
console.log(`| Tout coupé, 15 pays × 10 ans | ${nbIdentiques}/15 pays identiques (vie absente = vie désactivée) | — | — | — |`);
