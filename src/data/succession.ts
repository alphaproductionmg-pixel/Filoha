/** Succession et transition simplifiée, plan étape 13 §9. */
export const SUCCESSION: Record<
  string,
  { successeur: string; ageHeritier?: number; transition: string }
> = {
  USA: { successeur: "vice_president", transition: "fin_mandat" },
  BRA: { successeur: "vice_president", transition: "fin_mandat" },
  ARG: { successeur: "vice_president", transition: "fin_mandat" },
  NGA: { successeur: "vice_president", transition: "fin_mandat" },
  CHN: { successeur: "vice_president_etat", transition: "parti_choisit_chef" },
  FRA: { successeur: "president_senat", transition: "election_20_35_jours" },
  RUS: { successeur: "premier_ministre", transition: "election_3_mois" },
  EGY: { successeur: "president_chambre", transition: "election_90_jours" },
  MDG: { successeur: "president_senat", transition: "election" },
  DEU: {
    successeur: "vice_chancelier",
    transition: "bundestag_elit_chancelier",
  },
  JPN: {
    successeur: "gouvernement_demissionne",
    transition: "diete_designe_premier_ministre",
  },
  IND: {
    successeur: "chef_parti_majoritaire",
    transition: "nomination_president",
  },
  ZAF: { successeur: "vice_president", transition: "assemblee_30_jours" },
  MAR: {
    successeur: "heritier",
    ageHeritier: 22,
    transition: "regence_si_moins_de_18",
  },
  SAU: {
    successeur: "prince_heritier",
    ageHeritier: 40,
    transition: "conseil_allegeance",
  },
};
