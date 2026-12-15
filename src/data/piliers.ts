import type { ProfilPays } from '../engine/types';
import type { IdGroupe } from './groupes';
export type IdPilier='peuple'|'armee'|'police'|'elites'|'religieux'|'parti'|'etranger'|'royal';
export const NOMS_PILIERS:Record<IdPilier,{fr:string;en:string}>={
 peuple:{fr:'Peuple / rue',en:'People / street'},armee:{fr:'Armée',en:'Military'},police:{fr:'Police',en:'Police'},elites:{fr:'Élites économiques',en:'Economic elites'},
 religieux:{fr:'Religieux',en:'Religious groups'},parti:{fr:'Parti / coalition',en:'Party / coalition'},etranger:{fr:'Partenaires étrangers / FMI',en:'Foreign partners / IMF'},royal:{fr:'Famille royale',en:'Royal family'},
};
export interface Pilier { id:IdPilier; satisfaction:number; poids:number; }
export interface EtatPiliers { piliers: Pilier[]; poidsLache:number; moisPoidsLache:number; criseRegime:boolean; renverse:boolean; }
export function poidsPiliersDepart(paysId:string,profil:ProfilPays,riches:number):Record<IdPilier,number>{
 const raw:Record<IdPilier,number>={peuple:profil.mentalite.culture_contestation,armee:profil.mentalite.role_politique_armee,
  police:100-profil.mentalite.attente_libertes,elites:riches,religieux:profil.mentalite.poids_religion,
  parti:['CHN','DEU','JPN','IND','ZAF'].includes(paysId)?80:40,etranger:['MDG','EGY','ARG'].includes(paysId)?70:20,royal:['SAU','MAR'].includes(paysId)?90:0};
 if(raw.royal===0) delete (raw as Partial<typeof raw>).royal;
 const total=Object.values(raw).reduce((s,x)=>s+x,0);
 for(const k of Object.keys(raw) as IdPilier[])raw[k]=raw[k]/total*100;
 return raw;
}
export function initialiserPiliers(paysId:string,profil:ProfilPays,stats:{popularite:number;soutienArmee:number;soutienParlement:number;loyautePolice?:number},groupes:Record<IdGroupe,{satisfaction:number}>,poidsRiches:number,programFmi:boolean):EtatPiliers{
 const w=poidsPiliersDepart(paysId,profil,poidsRiches);
 const satisfaction:Record<IdPilier,number>={peuple:stats.popularite,armee:stats.soutienArmee,police:stats.loyautePolice??Number(profil.indicateurs_realisme.loyaute_police.valeur),
  elites:groupes.riches?.satisfaction??50,religieux:groupes.religieux?.satisfaction??50,parti:stats.soutienParlement,etranger:programFmi?70:50,royal:70};
 const piliers=(Object.keys(w) as IdPilier[]).map(id=>({id,satisfaction:satisfaction[id],poids:w[id]}));
 return {piliers,poidsLache:0,moisPoidsLache:0,criseRegime:false,renverse:false};
}
export function actualiserPiliers(etat:EtatPiliers):EtatPiliers{
 const poidsLache=etat.piliers.filter(p=>p.satisfaction<30).reduce((s,p)=>s+p.poids,0);
 const moisPoidsLache=poidsLache>=66?etat.moisPoidsLache+1:0;
 return {...etat,poidsLache,moisPoidsLache,criseRegime:poidsLache>=50,renverse:moisPoidsLache>=3};
}
