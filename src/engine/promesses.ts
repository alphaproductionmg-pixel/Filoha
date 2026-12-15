import type { EtatPromesses, GameState, PromesseEnCours } from './types';
import type { RegistreCauses } from './causes';
const borne=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));

export const DEFINITIONS_PROMESSES:Record<string,{delai:number;nom:{fr:string;en:string}}>= {
 chomage:{delai:24,nom:{fr:'Baisser le chômage',en:'Lower unemployment'}},impots:{delai:0,nom:{fr:'Ne pas augmenter les impôts',en:'Do not raise taxes'}},
 electricite:{delai:12,nom:{fr:"Rétablir l'électricité",en:'Restore electricity'}},elections:{delai:0,nom:{fr:'Organiser des élections',en:'Hold elections'}},
 corruption:{delai:36,nom:{fr:'Lutter contre la corruption',en:'Fight corruption'}},
};
export const NOMS_PROMESSES=Object.fromEntries(Object.entries(DEFINITIONS_PROMESSES).map(([id,x])=>[id,x.nom]));
export function promesseInitiale(paysId:string,tour:number,credibilite:number):EtatPromesses{
 const promesses:PromesseEnCours[]=[];
 if(paysId==='MDG')promesses.push({id:'elections',faiteAuTour:tour,echeanceTour:(2027-2026)*12+8,reference:0});
 return {enCours:promesses,credibilite,electionsTenues:false};
}
export function creerPromesse(etat:GameState,id:string):{ok:boolean;raison:string;etat?:GameState}{
 const definition=DEFINITIONS_PROMESSES[id],p=etat.promesses;
 if(!p||!definition)return {ok:false,raison:'promesse_indisponible'};
 if(p.enCours.length>=3)return {ok:false,raison:'promesses_maximum'};
 if(p.enCours.some(x=>x.id===id))return {ok:false,raison:'promesse_deja_en_cours'};
 const delai=id==='elections'?Math.max(1,(etat.pays.duree_mandat||2)*12):definition.delai;
 const reference=id==='chomage'?etat.statistiques.chomage:id==='electricite'?etat.statistiques.infrastructures:id==='corruption'?etat.statistiques.corruption:0;
 const promesse:PromesseEnCours={id,faiteAuTour:etat.tour,echeanceTour:etat.tour+delai,reference,...(id==='impots'?{tauxImpotsReference:etat.politiqueFiscale.tauxImpots}:{})};
 return {ok:true,raison:'',etat:{...etat,statistiques:{...etat.statistiques,popularite:borne(etat.statistiques.popularite+2*(p.credibilite/50))},promesses:{...p,enCours:[...p.enCours,promesse]}}};
}
export function noterElectionsTenues(etat:GameState):GameState{return etat.promesses?{...etat,promesses:{...etat.promesses,electionsTenues:true}}:etat;}
export function evaluerPromesses(etat:GameState,registre:RegistreCauses):{etat:GameState;stats:GameState['statistiques']} {
 const p=etat.promesses;if(!p)return {etat,stats:etat.statistiques};
 const stats={...etat.statistiques},enCours:PromesseEnCours[]=[];let credibilite=p.credibilite;
 for(const pr of p.enCours){
  const due=etat.tour+1>=pr.echeanceTour;
  let tenue=false;
  if(pr.id==='chomage')tenue=stats.chomage<pr.reference-1;
  else if(pr.id==='impots')tenue=etat.politiqueFiscale.tauxImpots<=((pr.tauxImpotsReference??etat.politiqueFiscale.tauxImpots));
  else if(pr.id==='electricite')tenue=stats.infrastructures>=pr.reference+5;
  else if(pr.id==='corruption')tenue=stats.corruption<=pr.reference-5;
  else if(pr.id==='elections')tenue=p.electionsTenues;
  if(tenue){credibilite=borne(credibilite+10);const old=stats.popularite;stats.popularite=borne(old+3*(credibilite/50));registre.ajouter('popularite',`promesse:${pr.id}:tenue`,stats.popularite-old);}
  else if(due){credibilite=borne(credibilite-15);const old=stats.popularite;stats.popularite=borne(old-4);registre.ajouter('popularite',`promesse:${pr.id}:non_tenue`,stats.popularite-old);}
  else enCours.push(pr);
 }
 return {etat:{...etat,statistiques:stats,promesses:{...p,enCours,credibilite}},stats};
}
