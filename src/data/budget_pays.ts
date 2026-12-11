/**
 * Budget detaille (etape 05) : structure REELLE des recettes et des depenses
 * publiques des 15 pays. Valeurs recherchees et sourcees par le verificateur
 * (donnees verifiees le 07/12/2026). NE PAS MODIFIER : si une valeur semble
 * fausse, l'ecrire dans a_verifier.md.
 *
 * Sources :
 * - OCDE, Revenue Statistics (base DF_RSGLOBAL), annee 2024 (JPN : 2023) :
 *   structure des impots de MDG, FRA, USA, CHN, BRA, NGA, DEU, JPN, ZAF, MAR, EGY, ARG.
 * - OCDE, Revenue Statistics in Africa 2025, note Nigeria : recettes non fiscales
 *   6,7 % du PIB dont rentes et redevances 5,9 %.
 * - FMI Fiscal Monitor (recettes GGR et depenses 2024) : part "Non fiscal" =
 *   recettes FMI - impots OCDE.
 * - Arabie saoudite, ministere des Finances : rapport d'execution budgetaire 2024
 *   (recettes 1 259,1 Mds SAR dont petrole 756,6) et budget 2024 par secteur
 *   (total 1 251 Mds SAR).
 * - Russie : Minfin (budget consolide 2024 : recettes 70 941 Mds RUB) et Service
 *   federal des impots via Interfax (21/01/2025 et 26/02/2025).
 * - Inde : Union Budget 2025-26 (impots bruts du Centre 2024-25 : 37,96 lakh crore),
 *   Press Information Bureau (GST 2024-25 : 22,08 lakh crore, 30/06/2025),
 *   CAG State Finances 2024-25, MHA Demande n. 51 (police 2023-24 : 1,28 lakh crore).
 * - FMI GFS COFOG (depenses par fonction) : FRA 2023 ; USA, CHN, BRA, DEU, JPN, ZAF 2024 ; RUS 2020.
 * - OIT, World Social Protection Report 2024-26, annexe 6 (protection sociale hors sante).
 * - Banque mondiale : sante publique SH.XPD.GHED.GD.ZS (2023), education
 *   SE.XPD.TOTL.GD.ZS, defense MS.MIL.XPND.GD.ZS (2025, SIPRI),
 *   consommation des menages NE.CON.PRVT.ZS (2025 ; CHN, JPN, USA : 2024).
 * - Madagascar : loi de finances initiale 2025 (DG Tresor France, 11/12/2025).
 * - Nigeria : loi de finances 2024 (BudgIT).
 * - Maroc : projet de loi de finances 2025.
 * - Egypte : exercice 2024/25 (ministre des Finances, aout 2025) ; Human Rights Watch 27/01/2025.
 * - Argentine : Gasto Publico Consolidado 2024 ; budget national 2024.
 *
 * Notes :
 * - USA : pas de TVA ; la colonne TVA = taxes de vente des Etats (sales tax).
 * - SAU : pas d'impot sur le revenu des personnes ; "Autres impots" = zakat +
 *   taxe sur les travailleurs etrangers.
 * - RUS : "Petrole" = impot sur l'extraction (NDPI) ; accises, douane et foncier
 *   sont comptes dans "Non fiscal" (lignes a 0, grisees).
 * - IND : douane et accises sont dans "Autres impots" (lignes a 0, grisees).
 * - MAR : impots OCDE (29,5 % du PIB) > recettes FMI (26,6 %) : "Non fiscal" = 0.
 * - Depenses : HORS interets de la dette (calcules par le moteur).
 * - NGA, IND, ARG : securite = police federale/nationale seulement (trop bas).
 * - SAU : "Social" bas car les retraites (GOSI) sont hors budget de l'Etat.
 * - RUS : defense = 7,5 % du PIB (SIPRI 2025) ; autres postes = COFOG 2020.
 * - NGA consommation : pas de donnee, moyenne Afrique subsaharienne 2025 (code SSF).
 */
import type { ClePoste, CleRecette } from '../engine/types';

/** Tableau R : part de chaque recette, en % des recettes publiques (somme = 100). */
export const PARTS_RECETTES: Record<string, Record<CleRecette, number>> = {
  MDG: { ir: 9.6, is: 11.8, cotisations: 5.1, tva: 35.3, accises: 5.1, douane: 11.0, autresImpots: 3.7, petrole: 0.0, nonFiscal: 18.4 },
  FRA: { ir: 18.2, is: 4.5, cotisations: 32.6, tva: 13.9, accises: 4.1, douane: 0.2, autresImpots: 11.5, petrole: 0.0, nonFiscal: 15.0 },
  USA: { ir: 34.6, is: 7.4, cotisations: 20.1, tva: 7.0, accises: 2.0, douane: 1.0, autresImpots: 13.8, petrole: 0.0, nonFiscal: 14.1 },
  CHN: { ir: 4.3, is: 11.7, cotisations: 25.3, tva: 19.1, accises: 5.8, douane: 0.8, autresImpots: 8.9, petrole: 0.0, nonFiscal: 24.1 },
  RUS: { ir: 11.8, is: 11.4, cotisations: 18.0, tva: 19.1, accises: 0.0, douane: 0.0, autresImpots: 0.0, petrole: 17.8, nonFiscal: 21.9 },
  BRA: { ir: 13.7, is: 9.4, cotisations: 22.1, tva: 30.2, accises: 2.3, douane: 1.8, autresImpots: 6.1, petrole: 0.0, nonFiscal: 14.4 },
  NGA: { ir: 3.8, is: 25.0, cotisations: 2.6, tva: 11.5, accises: 0.6, douane: 10.3, autresImpots: 3.2, petrole: 37.8, nonFiscal: 5.2 },
  IND: { ir: 16.8, is: 14.5, cotisations: 0.0, tva: 31.3, accises: 0.0, douane: 0.0, autresImpots: 26.2, petrole: 0.0, nonFiscal: 11.2 },
  DEU: { ir: 21.9, is: 4.8, cotisations: 32.3, tva: 14.9, accises: 3.2, douane: 0.2, autresImpots: 5.0, petrole: 0.0, nonFiscal: 17.7 },
  JPN: { ir: 15.8, is: 14.4, cotisations: 37.2, tva: 14.1, accises: 3.4, douane: 0.3, autresImpots: 9.9, petrole: 0.0, nonFiscal: 4.9 },
  ZAF: { ir: 35.2, is: 15.4, cotisations: 2.2, tva: 22.3, accises: 10.6, douane: 3.7, autresImpots: 9.9, petrole: 0.0, nonFiscal: 0.7 },
  MAR: { ir: 13.6, is: 17.3, cotisations: 21.7, tva: 27.1, accises: 7.8, douane: 3.7, autresImpots: 8.8, petrole: 0.0, nonFiscal: 0.0 },
  EGY: { ir: 12.7, is: 25.3, cotisations: 9.5, tva: 20.3, accises: 6.3, douane: 3.2, autresImpots: 5.1, petrole: 0.0, nonFiscal: 17.6 },
  SAU: { ir: 0.0, is: 2.5, cotisations: 0.0, tva: 14.8, accises: 5.0, douane: 1.9, autresImpots: 6.0, petrole: 60.1, nonFiscal: 9.7 },
  ARG: { ir: 4.8, is: 8.6, cotisations: 16.2, tva: 35.9, accises: 3.2, douane: 2.2, autresImpots: 16.8, petrole: 0.0, nonFiscal: 12.3 },
};

/** Tableau D : part de chaque poste, en % des depenses HORS interets (somme = 100). */
export const PARTS_DEPENSES: Record<string, Record<ClePoste, number>> = {
  MDG: { sante: 6.5, education: 19.4, defense: 3.9, securite: 4.8, social: 13.5, economie: 31.1, administration: 20.8 },
  FRA: { sante: 16.0, education: 9.1, defense: 3.3, securite: 3.1, social: 42.3, economie: 11.4, administration: 14.8 },
  USA: { sante: 28.3, education: 15.4, defense: 8.6, securite: 4.9, social: 21.4, economie: 9.2, administration: 12.2 },
  CHN: { sante: 10.5, education: 10.6, defense: 4.2, securite: 3.7, social: 27.0, economie: 29.9, administration: 14.1 },
  RUS: { sante: 4.6, education: 7.6, defense: 20.5, securite: 4.8, social: 29.2, economie: 9.6, administration: 23.7 },
  BRA: { sante: 13.4, education: 13.6, defense: 1.3, securite: 7.9, social: 44.1, economie: 6.0, administration: 13.7 },
  NGA: { sante: 7.2, education: 11.6, defense: 11.4, securite: 7.6, social: 3.2, economie: 17.1, administration: 41.9 },
  IND: { sante: 5.3, education: 16.8, defense: 9.4, securite: 1.6, social: 16.4, economie: 23.2, administration: 27.3 },
  DEU: { sante: 15.8, education: 9.3, defense: 2.8, securite: 3.4, social: 42.3, economie: 11.2, administration: 15.2 },
  JPN: { sante: 20.5, education: 8.3, defense: 3.4, securite: 3.1, social: 42.4, economie: 11.1, administration: 11.2 },
  ZAF: { sante: 11.7, education: 22.4, defense: 2.1, securite: 8.0, social: 14.2, economie: 18.9, administration: 22.7 },
  MAR: { sante: 12.0, education: 21.1, defense: 12.3, securite: 9.4, social: 24.3, economie: 8.3, administration: 12.6 },
  EGY: { sante: 11.3, education: 12.1, defense: 4.3, securite: 14.2, social: 26.8, economie: 24.0, administration: 7.3 },
  SAU: { sante: 15.1, education: 15.6, defense: 21.5, securite: 9.0, social: 2.0, economie: 16.2, administration: 20.6 },
  ARG: { sante: 21.2, education: 17.1, defense: 2.0, securite: 1.4, social: 36.9, economie: 11.3, administration: 10.1 },
};

/** Tableau C : consommation des menages, en % du PIB (Banque mondiale NE.CON.PRVT.ZS). */
export const CONSO_MENAGES: Record<string, number> = {
  MDG: 72.8, FRA: 54.1, USA: 67.9, CHN: 40.0, RUS: 51.3, BRA: 63.4, NGA: 82.6, IND: 56.7, DEU: 53.2, JPN: 53.1, ZAF: 65.8, MAR: 59.3, EGY: 93.4, SAU: 46.2, ARG: 70.0,
};
