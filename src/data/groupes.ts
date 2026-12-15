import type { ProfilPays } from '../engine/types';
import { PARLEMENTS_DEPART } from './parlements';

/** Données sources de population mentionnées au plan §3a (pas des taux d'influence). */
export interface DonneesGroupePays {
  pauvrete: { valeur: number; annee: number; source: string };
  jeunes: { valeur: number; annee: number; source: string };
  emploiAgricole: { valeur: number; annee: number; source: string };
  emploiIndustriel: { valeur: number; annee: number; source: string };
  revenusRiches: { valeur: number; annee: number; source: string } | null;
  chomageJeunes: { valeur: number; annee: number; source: string };
  syndicalisation: { valeur: number; annee: number; source: string };
}
const bm='Banque mondiale';
const donnees = (pauvrete:number, annee:number, jeunes:number, agricole:number, industriel:number, riches:number|null, chomageJeunes:number, syndicalisation:number):DonneesGroupePays => ({
  pauvrete:{valeur:pauvrete,annee,source:bm+' SI.POV.SOPO'}, jeunes:{valeur:jeunes,annee:2025,source:bm+' SP.POP.1519 + SP.POP.2024 (calcul) / 2'},
  emploiAgricole:{valeur:agricole,annee:2025,source:bm+' SL.AGR.EMPL.ZS'}, emploiIndustriel:{valeur:industriel,annee:2025,source:bm+' SL.IND.EMPL.ZS'},
  revenusRiches:riches===null?null:{valeur:riches,annee,source:bm+' SI.DST.10TH.10'}, chomageJeunes:{valeur:chomageJeunes,annee:2025,source:bm+' SL.UEM.1524.ZS'},
  syndicalisation:{valeur:syndicalisation,annee:2025,source:'OIT ILOSTAT ILR_TUMT_NOC_RT_A'},
});
export const DONNEES_GROUPES: Record<string,DonneesGroupePays> = {
 MDG:donnees(69.2,2021,20.1,69.2,9.9,29.6,5.2,7.2), FRA:donnees(13.2,2023,12.5,2.3,19.3,25,18.9,8.9),
 USA:donnees(20.2,2024,13.2,1.5,18.9,30.7,9.3,10.3), CHN:donnees(19.7,2022,11.5,21.7,31.8,28.4,15.8,44.2),
 RUS:donnees(13.7,2023,10.9,5.1,25.8,25.1,7.6,27.5), BRA:donnees(26.2,2024,14.2,7.6,20.2,39.3,14,13),
 NGA:donnees(41.8,2022,20.9,33.5,17,26.3,5.3,9.9), IND:donnees(17.4,2023,17.5,41.6,25.8,20.5,16,19.8),
 DEU:donnees(13.3,2022,9.5,1.1,26,26.2,6.9,16.3), JPN:donnees(15.4,2020,9.6,2.8,23.2,24.3,3.9,16.8),
 ZAF:donnees(33.8,2022,16.3,5.4,20.8,42.1,59.9,29.1), MAR:donnees(23.1,2013,16.1,27.9,23.8,31.9,21.9,10.9),
 EGY:donnees(16.3,2021,17.7,17.5,29.4,24.6,18.3,23.8), SAU:donnees(5,2025,15.4,2.5,23.1,null,10,0),
 ARG:donnees(24.1,2024,15.4,7,21.2,31.2,19.2,27.7),
};
DONNEES_GROUPES.SAU.pauvrete.source='Profil pays Filoha — estimation, absence de valeur Banque mondiale comparable (voir docs/recherches/a_verifier.md)';
DONNEES_GROUPES.SAU.syndicalisation.source='OIT : syndicats interdits, taux retenu à 0 (voir docs/plan/etape-10.md §3a)';
export const GROUPES_POPULATION = ['peuple','pauvres','riches','jeunes','agriculteurs','ouvriers','religieux'] as const;
export const GROUPES_INFLUENCE = ['armee','opposition','medias','investisseurs_etrangers'] as const;
export type IdGroupe = typeof GROUPES_POPULATION[number] | typeof GROUPES_INFLUENCE[number];
export const NOMS_GROUPES: Record<IdGroupe,{fr:string;en:string}> = {
 peuple:{fr:'Peuple / classe moyenne',en:'People / middle class'},pauvres:{fr:'Pauvres',en:'Poor'},riches:{fr:'Riches / entrepreneurs',en:'Wealthy / entrepreneurs'},
 jeunes:{fr:'Jeunes',en:'Young people'},agriculteurs:{fr:'Agriculteurs',en:'Farmers'},ouvriers:{fr:'Ouvriers / syndicats',en:'Workers / unions'},religieux:{fr:'Religieux',en:'Religious groups'},
 armee:{fr:'Armée',en:'Military'},opposition:{fr:'Opposition',en:'Opposition'},medias:{fr:'Médias',en:'Media'},investisseurs_etrangers:{fr:'Investisseurs étrangers',en:'Foreign investors'},
};
export interface PoidsGroupes { poidsElectoral: Partial<Record<IdGroupe,number>>; influence: Partial<Record<IdGroupe,number>>; ecartDepart: Partial<Record<IdGroupe,number>>; }
/** Calcul des sept poids démographiques et influences suivant le §3 du plan. */
export function calculerPoidsGroupes(paysId:string,profil:ProfilPays,stats:{chomage:number;popularite:number;soutienParlement:number}):PoidsGroupes {
 const d=DONNEES_GROUPES[paysId];
 if(!d) throw new Error(`donnees_groupes_absentes:${paysId}`);
 const tauxEmploi=1-stats.chomage/100;
 const pauvres=d.pauvrete.valeur, riches=10;
 const raw={peuple:Math.max(0,100-pauvres-riches),pauvres,riches,jeunes:d.jeunes.valeur,agriculteurs:d.emploiAgricole.valeur*tauxEmploi*.5,ouvriers:d.emploiIndustriel.valeur*tauxEmploi*.5,religieux:profil.mentalite.poids_religion*.3};
 const total=Object.values(raw).reduce((a,b)=>a+b,0);
 const poidsElectoral=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,v/total*100])) as Partial<Record<IdGroupe,number>>;
 const incomes=d.revenusRiches?.valeur ?? 30;
 const ecarts:Partial<Record<IdGroupe,number>>={
  jeunes:-.3*(d.chomageJeunes.valeur-stats.chomage),pauvres:-.1*(pauvres-20),riches:.1*(incomes-30),
  peuple:0,agriculteurs:0,ouvriers:0,religieux:0,
  armee:0,opposition:0,medias:0,investisseurs_etrangers:0,
 };
 const moyenne=GROUPES_POPULATION.reduce((s,g)=>s+(poidsElectoral[g]??0)*(ecarts[g]??0),0)/100;
 for(const g of GROUPES_POPULATION) ecarts[g]=(ecarts[g]??0)-moyenne;
 const depart=PARLEMENTS_DEPART[paysId];
 const soutienDepart=depart&&!depart.transition?Math.round(depart.chambres[0].partis.filter(p=>depart.campPresidentiel.includes(p.id)).reduce((sum,p)=>sum+p.sieges,0)/depart.chambres[0].total*1000)/10:stats.soutienParlement;
 const opposition=(paysId==='CHN'||paysId==='SAU')?5:paysId==='MDG'?100-stats.soutienParlement:Math.max(5,100-soutienDepart);
 const ide:Record<string,number>={MDG:4.5,EGY:4.2,BRA:3.4,SAU:2.6,DEU:1.9,FRA:1.8,MAR:1.8,NGA:1.4,USA:1,JPN:1,IND:1,ARG:.6,CHN:.4,RUS:.4,ZAF:-.5};
 const influence:Partial<Record<IdGroupe,number>>={armee:profil.mentalite.role_politique_armee,opposition,medias:Number(profil.indicateurs_realisme.liberte_presse.valeur),investisseurs_etrangers:Math.min(80,20+10*(ide[paysId]??0)),riches:incomes};
 return {poidsElectoral,influence,ecartDepart:ecarts};
}
