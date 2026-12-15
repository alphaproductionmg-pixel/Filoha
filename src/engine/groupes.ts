import { DONNEES_GROUPES, GROUPES_INFLUENCE, GROUPES_POPULATION, calculerPoidsGroupes, type IdGroupe } from '../data/groupes';
import { profilPaysParId } from '../data/profils';
import type { GameState } from './types';
import type { Statistiques } from './types';
import type { RegistreCauses } from './causes';
import { borne } from './helpers';

export interface GroupeEtat { satisfaction:number; poidsElectoral:number; influence:number; ecartDepart:number; reactions:Record<string,number>; }
export interface EtatGroupes { groupes:Record<string,GroupeEtat>; }
const bornes=(v:number)=>borne(v,0,100);
export function initialiserGroupes(paysId:string,stats:Pick<Statistiques,'chomage'|'popularite'|'soutienParlement'>,profil=profilPaysParId(paysId)) : EtatGroupes {
 if(!profil||!DONNEES_GROUPES[paysId])throw new Error(`profil_groupes_absent:${paysId}`);
 const poid=calculerPoidsGroupes(paysId,profil,stats);
 const groupes={} as Record<string,GroupeEtat>;
 for(const id of [...GROUPES_POPULATION,...GROUPES_INFLUENCE]){
  const ecart=poid.ecartDepart[id]??0, influence=poid.influence[id]??0;
  groupes[id]={satisfaction:bornes(stats.popularite+ecart),poidsElectoral:poid.poidsElectoral[id]??0,influence,ecartDepart:ecart,reactions:{}};
 }
 return {groupes};
}
/** Ajoute une réaction nommée et bornée par source à une jauge sociale. */
export function ajouterReaction(etat:GameState,groupe:IdGroupe,valeur:number,cause:string):GameState {
 const source=etat.groupes;if(!source||!source.groupes[groupe]||!Number.isFinite(valeur))return etat;
 const g=source.groupes[groupe], ancien=g.reactions[cause]??0;
  const reaction= cause.startsWith('loi:') ? valeur : borne(valeur,-10,10);
  return {...etat,groupes:{...source,groupes:{...source.groupes,[groupe]:{...g,reactions:{...g.reactions,[cause]:borne(ancien+reaction,-100,100)}}}}};
}
export function appliquerReactions(etat:GameState,entries:{groupe:IdGroupe;valeur:number;cause:string}[]):GameState{
 return entries.reduce((e,x)=>ajouterReaction(e,x.groupe,x.valeur,x.cause),etat);
}
function moyenneReaction(groups:EtatGroupes):number {
 return GROUPES_POPULATION.reduce((sum,id)=>{
  const g=groups.groupes[id];return sum+g.poidsElectoral*Object.values(g.reactions).reduce((a,b)=>a+b,0)/100;
 },0);
}
/** Décroissance mensuelle, satisfaction, moyenne électorale et registre de causes. */
export function decroitreReactions(ancien:EtatGroupes):EtatGroupes{
 const groupes={} as Record<string,GroupeEtat>;
 for(const id of [...GROUPES_POPULATION,...GROUPES_INFLUENCE]){
  const old=ancien.groupes[id], reactions=Object.fromEntries(Object.entries(old.reactions).map(([k,v])=>[k,v*.95]));
  groupes[id]={...old,reactions};
 }
 return {groupes};
}
export function actualiserGroupes(stats:Statistiques,courant:EtatGroupes,registre:RegistreCauses,avant:EtatGroupes=courant):{groupes:EtatGroupes;stats:Statistiques}{
 const groupes={groupes:{} as Record<string,GroupeEtat>};
 for(const id of [...GROUPES_POPULATION,...GROUPES_INFLUENCE]){
  const current=courant.groupes[id];
  groupes.groupes[id]={...current,reactions:{...current.reactions},satisfaction:current.satisfaction};
 }
 const avantMoyenne=moyenneReaction(avant),apresMoyenne=moyenneReaction(groupes);
 const deltaPop=apresMoyenne-avantMoyenne;
 const oldPop=stats.popularite;stats.popularite=bornes(oldPop+deltaPop);
 // Chaque réaction/effacement garde sa cause d'origine dans le registre.
 const causeIds=new Set<string>();
 for(const id of GROUPES_POPULATION){for(const c of Object.keys(avant.groupes[id].reactions))causeIds.add(c);for(const c of Object.keys(groupes.groupes[id].reactions))causeIds.add(c);}
 for(const cause of causeIds){
  const poids=GROUPES_POPULATION.reduce((sum,id)=>sum+avant.groupes[id].poidsElectoral*((groupes.groupes[id].reactions[cause]??0)-(avant.groupes[id].reactions[cause]??0))/100,0);
  if(poids)registre.ajouter('popularite',cause,poids);
 }
 if(stats.popularite!==oldPop+deltaPop)registre.ajouter('popularite','groupe:limite',stats.popularite-oldPop-deltaPop);
 for(const id of [...GROUPES_POPULATION,...GROUPES_INFLUENCE]){
  const g=groupes.groupes[id];
  g.satisfaction=bornes(stats.popularite+g.ecartDepart+Object.values(g.reactions).reduce((a,b)=>a+b,0));
 }
 return {groupes,stats};
}
export function reactionsPonderees(etat:EtatGroupes):number{return moyenneReaction(etat);}
/** Effet médiatique d’un scandale; réutilisable par les événements et les ministres. */
export function appliquerScandale(etat:GameState,registre:RegistreCauses,cause='scandale'):GameState{
 const influence=etat.groupes?.groupes.medias.influence??50,avant=etat.statistiques.popularite;
 const popularite=borne(avant-avant*(.5+influence/100),0,100);
 registre.ajouter('popularite',cause,popularite-avant);
 return {...etat,statistiques:{...etat.statistiques,popularite}};
}
export function reactionsBudget(ancien:GameState['budget'],nouveau:GameState['budget']):Array<{groupe:IdGroupe;valeur:number;cause:string}>{
 const out:Array<{groupe:IdGroupe;valeur:number;cause:string}>=[];
 const delta=(section:'variationsPostes'|'variationsImpots',key:string)=>(nouveau[section] as Record<string,number>)[key]-(ancien[section] as Record<string,number>)[key];
 const add=(groupe:IdGroupe,value:number,cause:string)=>{if(value)out.push({groupe,valeur:borne(value,-10,10),cause});};
 add('pauvres',delta('variationsPostes','sante')/5,'budget:sante');add('jeunes',delta('variationsPostes','education')/5,'budget:education');
 add('armee',delta('variationsPostes','defense')/5,'budget:defense');const social=delta('variationsPostes','social')/5;
 add('pauvres',social,'budget:social');add('agriculteurs',social,'budget:social');
 add('riches',-delta('variationsImpots','ir')/5,'budget:ir');add('pauvres',-delta('variationsImpots','tva')/5,'budget:tva');
 return out;
}
export function reactionsLoi(reactions:Record<string,number>,groups:EtatGroupes):Array<{groupe:IdGroupe;valeur:number;cause:string}>{
 const raw=Object.entries(reactions).map(([g,v])=>[g as IdGroupe,v*5] as const);
 const mean=raw.filter(([g])=>GROUPES_POPULATION.includes(g as never)).reduce((s,[g,v])=>s+(groups.groupes[g]?.poidsElectoral??0)*v/100,0);
 return raw.map(([g,v])=>({groupe:g,valeur:GROUPES_POPULATION.includes(g as never)?v-mean:v,cause:'loi'}));
}
export function registreEvenementGroupes(effets?:Record<string,number>):Array<{groupe:IdGroupe;valeur:number;cause:string}>{
 if(!effets)return [];
 return Object.entries(effets).filter(([k])=>GROUPES_POPULATION.includes(k as never)||GROUPES_INFLUENCE.includes(k as never)).map(([groupe,valeur])=>({groupe:groupe as IdGroupe,valeur:borne(valeur,-10,10),cause:'evenement'}));
}
