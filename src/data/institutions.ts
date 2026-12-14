export type OutilInstitutionnel = 'decret'|'veto'|'dissolution'|'49_3'|'referendum'|'ordonnance'|'mesure_provisoire'|'decret_loi'|'dnu'|'dahir'|'decret_royal'|'revision_constitutionnelle'|'aucun';
export interface ReglesInstitutionnelles { outils: OutilInstitutionnel[]; dissolution: boolean; censure: boolean; cour: boolean; seuilVeto?: number; seuilCensure?: number; delaiOrdonnanceMois?: number; budgetMois: number; debutAnneeBudget: number; blocage: 'shutdown'|'ordonnance_70j'|'provisoire'|'douziemes'|'gestion_provisoire'|'vote'; confianceJustice?: number; }
const base: Record<string,ReglesInstitutionnelles> = {
 FRA:{outils:['49_3','ordonnance','dissolution','referendum','revision_constitutionnelle'],dissolution:true,censure:true,cour:true,seuilCensure:289,delaiOrdonnanceMois:1,budgetMois:12,debutAnneeBudget:1,blocage:'ordonnance_70j'},
 USA:{outils:['decret','veto','revision_constitutionnelle'],dissolution:false,censure:false,cour:true,seuilVeto:2/3,budgetMois:9,debutAnneeBudget:10,blocage:'shutdown'},
 DEU:{outils:['aucun','revision_constitutionnelle'],dissolution:true,censure:true,cour:true,budgetMois:12,debutAnneeBudget:1,blocage:'gestion_provisoire'},
 JPN:{outils:['dissolution','revision_constitutionnelle'],dissolution:true,censure:true,cour:true,budgetMois:3,debutAnneeBudget:4,blocage:'douziemes'},
 RUS:{outils:['decret','veto','revision_constitutionnelle'],dissolution:false,censure:false,cour:true,seuilVeto:2/3,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 BRA:{outils:['mesure_provisoire','veto','revision_constitutionnelle'],dissolution:false,censure:false,cour:true,seuilVeto:0.5,delaiOrdonnanceMois:4,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 ARG:{outils:['dnu','revision_constitutionnelle'],dissolution:false,censure:false,cour:true,seuilVeto:2/3,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 NGA:{outils:['veto','revision_constitutionnelle'],dissolution:false,censure:false,cour:true,seuilVeto:2/3,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 IND:{outils:['ordonnance','revision_constitutionnelle'],dissolution:false,censure:true,cour:true,delaiOrdonnanceMois:2,budgetMois:2,debutAnneeBudget:4,blocage:'douziemes'},
 ZAF:{outils:['revision_constitutionnelle'],dissolution:false,censure:true,cour:true,budgetMois:3,debutAnneeBudget:4,blocage:'douziemes'},
 MAR:{outils:['dahir','dissolution','revision_constitutionnelle'],dissolution:true,censure:true,cour:true,seuilCensure:198,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 EGY:{outils:['decret_loi','revision_constitutionnelle'],dissolution:false,censure:false,cour:true,delaiOrdonnanceMois:1,budgetMois:6,debutAnneeBudget:7,blocage:'douziemes'},
 CHN:{outils:['decret','revision_constitutionnelle'], dissolution:false,censure:false,cour:false,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 SAU:{outils:['decret_royal'],dissolution:false,censure:false,cour:false,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
 MDG:{outils:['ordonnance','referendum'],dissolution:false,censure:false,cour:true,budgetMois:12,debutAnneeBudget:1,blocage:'douziemes'},
};
/** Calendriers et outils institutionnels conformément aux règles du plan §4–5. */
export const INSTITUTIONS:Record<string,ReglesInstitutionnelles> = base;
