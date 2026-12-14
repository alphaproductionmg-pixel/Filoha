import { INSTITUTIONS } from '../data/institutions';
import { LOIS, LOIS_DEPART, type DefinitionLoi } from '../data/lois';
import { profilPaysParId } from '../data/profils';
import { PARLEMENTS_DEPART, creerParlementInitial } from '../data/parlements';
import { depenserCapital } from './capital';
import { borne } from './helpers';
import { creerGenerateur, melangerSeed, type GenerateurNombre } from './random';
import type { EtatParlement, GameState, LoiActive, Statistiques } from './types';
import type { RegistreCauses } from './causes';

export const DISCIPLINE_VOTE:Record<string,number>={DEU:.95,FRA:.95,IND:.95,JPN:.95,ZAF:.95,MAR:.95,USA:.9,ARG:.8,NGA:.75,BRA:.7,MDG:.7,RUS:.99,EGY:.99};
export function creerParlementPays(pays:string):EtatParlement|undefined {
 const p=creerParlementInitial(pays) as EtatParlement|undefined; if(!p)return;
 p.loisEnVigueur=[...(LOIS_DEPART[pays]??[])];
 // Les lois déjà en vigueur sont intégrées aux valeurs de départ; elles ne rejouent pas leurs effets lors de la création d'une partie.
 p.loisActives=[];
 p.ralliements={}; return p;
}
export function siegesDuCamp(chambre:EtatParlement['chambres'][number],camp:string[]){return chambre.partis.filter(x=>camp.includes(x.id)).reduce((n,x)=>n+x.sieges,0);}
export function soutienParlementDepart(pays:string):number|undefined {
 const d=PARLEMENTS_DEPART[pays]; if(!d||d.transition||pays==='CHN'||pays==='SAU')return undefined;
 return Math.round(siegesDuCamp(d.chambres[0],d.campPresidentiel)/d.chambres[0].total*1000)/10;
}
export function soutienParlementEtat(pays:string,parlement:EtatParlement):number|undefined {
 const d=PARLEMENTS_DEPART[pays];if(!d||d.transition||pays==='CHN'||pays==='SAU')return undefined;
 return Math.round(siegesDuCamp(parlement.chambres[0],d.campPresidentiel)/parlement.chambres[0].total*1000)/10;
}
export function loiDisponible(pays:string,id:string,state?:EtatParlement){const law=LOIS.find(x=>x.id===id);if(!law||law.paysExclus.includes(pays))return false;if(state?.loisEnVigueur.includes(id))return false;return true;}

export function voteMotionCensure(etat:GameState, gen:GenerateurNombre=creerGenerateur(melangerSeed(etat.seed,'parlement')+etat.tour)) {
 const chambre=etat.parlement?.chambres[0];
 if(!chambre) return {pour:0,total:0,seuil:0,adoptee:false};
 const seuil=INSTITUTIONS[etat.pays.id]?.seuilCensure??Math.floor(chambre.total/2)+1;
 const popularite=etat.statistiques.popularite;
 let pour=0;
 for(const parti of chambre.partis){
  let chance:number;
  if(parti.camp==='opposition_radicale') chance=.9;
  else if(parti.camp==='opposition') chance=.3+.5*(50-popularite)/50+(etat.parlement?.motionCensure?.cause==='49_3' ? .2 : 0);
  else if(parti.camp==='allie') chance=.05;
  else chance=.01;
  chance=borne(chance,.02,.98);
  const ligne=gen.probabilite(chance);
  const discipline=DISCIPLINE_VOTE[etat.pays.id]??.85;
  for(let seat=0;seat<parti.sieges;seat++) if(gen.probabilite(discipline)?ligne:!ligne) pour++;
 }
 return {pour,total:chambre.total,seuil,adoptee:pour>=seuil};
}
function retirerLoi(p:EtatParlement,id:string):EtatParlement {
 return {...p,loisEnVigueur:p.loisEnVigueur.filter(x=>x!==id),loisEnNavette:p.loisEnNavette.filter(x=>x!==id),loisActives:p.loisActives.filter(x=>x.id!==id),decretsEnAttente:p.decretsEnAttente.filter(x=>x.id!==id)};
}
function appliquerEffetFiscal(etat:GameState,id:string,budget:GameState['budget']=etat.budget):GameState['budget'] {
 const variations={...budget.variationsImpots};
 if(id==='ir_baisse') variations.ir=Math.max(-50,variations.ir-10);
 if(id==='ir_hausse') variations.ir=Math.min(50,variations.ir+10);
 if(id==='hausse_tva') variations.tva=Math.min(50,variations.tva+10);
 if(id==='taxe_carbone') variations.accises=Math.min(50,variations.accises+5);
 return {...budget,variationsImpots:variations};
}

export function previsionVote(etat:GameState,loi:DefinitionLoi,capitalDepense=0,gen?:GenerateurNombre){
 const p=etat.parlement; if(!p)return {pour:0,total:0,seuil:0,probabilite:0,adoptee:false};
 if(etat.pays.id==='CHN'||etat.pays.id==='SAU')return {pour:p.chambres[0].total,total:p.chambres[0].total,seuil:p.chambres[0].seuil??0,probabilite:1,adoptee:true};
 const rng=gen??creerGenerateur(melangerSeed(etat.seed,'parlement')+etat.tour);
 const result=p.chambres.map((chambre,index)=>{
  let pour=0;
  const population=etat.statistiques.popularite;
  const threshold=loi.seuil==='simple'?(chambre.seuil??Math.floor(chambre.total/2)+1):loi.seuil==='organique'?Math.floor(chambre.total/2)+1:Math.ceil(chambre.total*2/3);
  for(const parti of chambre.partis){
    const position=loi.positionFamille[parti.famille];
    const camp=parti.camp;
    const bonus=camp==='gouvernement'?.25:camp==='allie'?.1:camp==='opposition_radicale'?-.15:0;
    let chance=borne(.5+.35*position+bonus+Math.min(.15,.01*capitalDepense)+.10*(population-50)/50,.02,.98);
    // Discipline : députés rebelles votent l'inverse de la ligne du parti.
    const discipline=DISCIPLINE_VOTE[etat.pays.id]??.85;
    const ligneDuParti=rng.probabilite(chance);
    for(let seat=0;seat<parti.sieges;seat++){
      const suit=rng.probabilite(discipline);
      if(suit?ligneDuParti:!ligneDuParti)pour++;
    }
  }
  const vetoThreshold=etat.pays.id==='USA'&&loi.id.startsWith('veto:')?Math.ceil(chambre.total*2/3):threshold;
  return {pour,total:chambre.total,seuil:vetoThreshold,adoptee:pour>=vetoThreshold,index};
 });
 const passed=result.every(x=>x.adoptee);
 const primary=result[0];
 return {pour:primary.pour,total:primary.total,seuil:primary.seuil,probabilite:passed?1:0,adoptee:passed,chambres:result};
}
export function probabiliteAdoption(etat:GameState,loi:DefinitionLoi,capitalDepense=0,repetitions=120){
 if(etat.pays.id==='CHN'||etat.pays.id==='SAU')return 1;
 let ok=0;for(let i=0;i<repetitions;i++){const g=creerGenerateur(melangerSeed(etat.seed,'parlement')+etat.tour+i*7919);if(previsionVote(etat,loi,capitalDepense,g).adoptee)ok++;}
 return ok/repetitions;
}
export function proposerLoi(etat:GameState,id:string,negociation=0):{ok:boolean;raison:string;etat?:GameState;prevision?:ReturnType<typeof previsionVote>}{
 const p=etat.parlement;const loi=LOIS.find(x=>x.id===id);
 if(!p||!loi)return {ok:false,raison:'loi_inconnue'};
 if(!loiDisponible(etat.pays.id,id,p))return {ok:false,raison:'loi_indisponible'};
 if(p.loisEnNavette.includes(id)||p.decretsEnAttente.some(x=>x.id===id))return {ok:false,raison:'loi_deja_proposee'};
 const depense=depenserCapital(etat,'proposition_loi',loi.coutCapital+Math.max(0,Math.min(15,negociation)));
 if(!depense.accepte)return {ok:false,raison:depense.raison};
 const p2={...p,loisEnNavette:[...p.loisEnNavette,id],decretsEnAttente:[...p.decretsEnAttente,{id,echeanceTour:etat.tour+1,capitalDepense:Math.max(0,Math.min(15,negociation)),statut:'vote' as const}]};
 const next={...etat,capitalPolitique:depense.capital,parlement:p2};
 return {ok:true,raison:'',etat:next,prevision:previsionVote(next,loi,negociation)};
}
function effetNom(law:DefinitionLoi){return `loi:${law.id}`;}
function transmettre(loi:DefinitionLoi,p:EtatParlement){
 const active:LoiActive={id:loi.id,moisRestants:12,moisEcoules:0};
 return {...p,loisEnVigueur:[...new Set([...p.loisEnVigueur,loi.id])],loisActives:[...p.loisActives.filter(x=>x.id!==loi.id),active]};
}
function annulationConstitutionnelle(etat:GameState,loi:DefinitionLoi,rng:GenerateurNombre){
 if(etat.pays.id==='CHN'||etat.pays.id==='SAU'||!INSTITUTIONS[etat.pays.id]?.cour)return false;
 const valeur=profilPaysParId(etat.pays.id)?.indicateurs_realisme.confiance_justice.valeur;
 const confiance=typeof valeur==='number'?valeur:0;
 return rng.probabilite(loi.risqueConstitutionnel*confiance/100);
}
/** Votes échus, promulgations, coûts récurrents et effets graduels de lois (12 mois). */
export function avancerParlement(etat:GameState,stats:Statistiques,registre?:RegistreCauses):{parlement:EtatParlement|undefined;capital:number;motionAdoptee:boolean;loisPassees:string[];budget:GameState['budget']} {
 const p=etat.parlement;if(!p)return {parlement:undefined,capital:etat.capitalPolitique,motionAdoptee:false,loisPassees:[],budget:etat.budget};
 const rng=creerGenerateur(melangerSeed(etat.seed,'parlement')+etat.tour);
 let next:EtatParlement={...p,chambres:p.chambres.map(c=>({...c,partis:c.partis.map(x=>({...x}))})),loisEnVigueur:[...p.loisEnVigueur],loisEnNavette:[...p.loisEnNavette],loisActives:[...p.loisActives],decretsEnAttente:[...p.decretsEnAttente],ralliements:{...p.ralliements},loisVeto:[...p.loisVeto],loisAnnulees:[...p.loisAnnulees]};
 // Réinitialise le quota en entrant dans la session d’octobre (tour de septembre), avant toute action de la nouvelle session.
 if(etat.pays.id==='FRA'&&etat.date.mois===9)next.compteur49_3Session=0;
 const passed:string[]=[];let motionAdoptee=false;
 let budget=etat.budget;
 for(const pending of [...next.decretsEnAttente]){
  if(pending.echeanceTour>etat.tour+1)continue;
  const law=LOIS.find(x=>x.id===pending.id);if(!law)continue;
  if(pending.statut==='vote'||pending.statut==='dnu'||pending.statut==='decret_loi'){
   const result=previsionVote(etat,law,pending.capitalDepense,rng);
   if(result.adoptee&&!annulationConstitutionnelle(etat,law,rng)){
    if(pending.statut==='vote')next=transmettre(law,next);
    budget=appliquerEffetFiscal(etat,law.id,budget);
    passed.push(law.id);
   } else if(pending.statut==='dnu'||pending.statut==='decret_loi') next=retirerLoi(next,law.id);
  } else if(pending.statut==='mesure_provisoire'||pending.statut==='ordonnance'){
   if(!pending.ratifiee)next=retirerLoi(next,law.id);
  }
  next.loisEnNavette=next.loisEnNavette.filter(x=>x!==law.id);
  next.decretsEnAttente=next.decretsEnAttente.filter(x=>x.id!==law.id);
 }
 if(next.motionCensure&&next.motionCensure.echeanceTour<=etat.tour+1){
  const vote=voteMotionCensure({...etat,statistiques:stats,parlement:next},rng);
  motionAdoptee=vote.adoptee;
  const lawId=next.motionCensure.loiId;
  next.motionCensure=null;
  if(motionAdoptee){
   next.nominationRequise=true;
   if(lawId)next=retirerLoi(next,lawId);
  }
 }
 // Effets mensuels des lois: l’effet de niveau est étalé sur les douze premiers mois.
 const active:LoiActive[]=[];
 for(const lawState of next.loisActives){
  const law=LOIS.find(x=>x.id===lawState.id);if(!law)continue;
  for(const [key,annual] of Object.entries(law.effets)){
   const statsRecord=stats as unknown as Record<string,unknown>;
   if(typeof statsRecord[key]!=='number')continue;
   const old=statsRecord[key] as number;
   const bounds:Record<string,[number,number]>={popularite:[0,100],stabilite:[0,100],tensions:[0,100],sante:[10,95],education:[10,95],infrastructures:[0,100],environnement:[0,100],liberte:[0,100],criminalite:[0,100],corruption:[0,100],puissanceMilitaire:[0,100],soutienArmee:[5,95],croissance:[-10,15],inflation:[0,150],chomage:[1,55]};
   const [min,max]=bounds[key]??[0,100];
   const increment=lawState.moisEcoules<12?annual/12:0;
   const updated=borne(old+increment,min,max);
   statsRecord[key]=updated;
   registre?.ajouter(key,effetNom(law),updated-old);
  }
  const fee=(stats.pibNominal*law.coutTresor/100)/12;
  if(fee){const old=stats.tresor;stats.tresor=Math.max(0,old-fee);registre?.ajouter('tresor',effetNom(law),stats.tresor-old);}
  active.push({...lawState,moisEcoules:lawState.moisEcoules+1,moisRestants:Math.max(0,lawState.moisRestants-1)});
 }
 next.loisActives=active;
 if(next.electionAnticipee&&next.electionAnticipee.echeanceTour<=etat.tour+1){
  const election=next.electionAnticipee;
  next.chambres=next.chambres.map((chambre,index)=>index===0?{...chambre,partis:chambre.partis.map(parti=>({...parti,sieges:election.siegesParParti[parti.id]??0}))}:chambre);
  next.dateDernieresElections={mois:etat.date.mois===12?1:etat.date.mois+1,annee:etat.date.mois===12?etat.date.annee+1:etat.date.annee};
  next.electionAnticipee=null;
 }
 // Ralliement/défection: transfert d'un pour cent des sièges par mois aux seuils du plan.
 const chamber=next.chambres[0];
 const data=PARLEMENTS_DEPART[etat.pays.id];
 if(data&&!data.transition&&etat.pays.id!=='CHN'&&etat.pays.id!=='SAU'){
  const government=data.campPresidentiel;
  if(stats.popularite<30){
   const source=chamber.partis.find(x=>government.includes(x.id)&&x.sieges>1);
   const target=chamber.partis.find(x=>!government.includes(x.id)&&x.camp!=='opposition_radicale');
   if(source&&target){source.sieges--;target.sieges++;source.camp='opposition';}
  }else if(stats.popularite>65){
   const source=chamber.partis.find(x=>!government.includes(x.id)&&x.sieges>1);
   const target=chamber.partis.find(x=>government.includes(x.id));
   if(source&&target){source.sieges--;target.sieges++;target.camp='allie';}
  }
 }
 if(next.referendum&&next.referendum.echeanceTour<=etat.tour+1){
  const yes=50+(stats.popularite-50)*.6+(rng.nombre()*10-5);
  if(yes>=50){const law=LOIS.find(x=>x.id===next.referendum?.loiId);if(law){if(annulationConstitutionnelle(etat,law,rng))next.loisAnnulees.push(law.id);else{next=transmettre(law,next);budget=appliquerEffetFiscal(etat,law.id,budget);passed.push(law.id);}}}
  next.referendum=null;
 }
 const budgetModifie=Object.values(budget?.variationsImpots??{}).some(x=>x!==0)||Object.values(budget?.variationsPostes??{}).some(x=>x!==0);
 const demarreShutdown=budgetModifie&&etat.date.mois===INSTITUTIONS[etat.pays.id]?.budgetMois&&next.budgetVoteAnnee!==etat.date.annee+1;
 if(demarreShutdown){
  const blocage=INSTITUTIONS[etat.pays.id].blocage;
  next.budgetStatut=blocage==='shutdown'?'shutdown':blocage==='gestion_provisoire'?'gestion_provisoire':blocage==='ordonnance_70j'?'ordonnance_70j':blocage==='provisoire'?'provisoire':'douziemes';
 }
 if(next.budgetVoteAnnee===etat.date.annee+1&&next.budgetStatut!=='normal')next.budgetStatut='normal';
 if(etat.pays.id==='USA'&&(p.budgetStatut==='shutdown'||demarreShutdown)){
  const oldPop=stats.popularite;stats.popularite=borne(oldPop-1,0,100);registre?.ajouter('popularite','parlement:shutdown',stats.popularite-oldPop);
  const oldGrowth=stats.croissance;stats.croissance=borne(oldGrowth-.2,-10,15);registre?.ajouter('croissance','parlement:shutdown',stats.croissance-oldGrowth);
 }
 return {parlement:next,capital:etat.capitalPolitique,motionAdoptee,loisPassees:passed,budget};
}
export function lancerOutil(etat:GameState,outil:string,loiId?:string):{ok:boolean;raison:string;etat?:GameState}{
 const inst=INSTITUTIONS[etat.pays.id];const p=etat.parlement;
 if(!inst||!p||!inst.outils.includes(outil as never))return {ok:false,raison:'outil_indisponible'};
 const budget49_3=outil==='49_3'&&loiId==='budget_annuel';
 if(budget49_3&&etat.date.mois!==inst.budgetMois)return {ok:false,raison:'hors_calendrier'};
 const vetoSurLoiEnVigueur=outil==='veto'&&!!loiId&&p.loisEnVigueur.includes(loiId);
 const compteurSession=p.compteur49_3Session;
 if(outil==='49_3'&&etat.pays.id==='FRA'&&!budget49_3&&compteurSession>=1)return {ok:false,raison:'limite_49_3'};
 if((outil==='49_3'||outil==='dnu'||outil==='mesure_provisoire'||outil==='ordonnance'||outil==='decret_loi'||outil==='referendum'||outil==='decret'||outil==='decret_royal'||outil==='dahir'||outil==='revision_constitutionnelle')&&!loiId)return {ok:false,raison:'loi_indisponible'};
 if(loiId&&!budget49_3&&!vetoSurLoiEnVigueur&&!loiDisponible(etat.pays.id,loiId,p))return {ok:false,raison:'loi_indisponible'};
 if(outil==='revision_constitutionnelle'&&loiId&&LOIS.find(l=>l.id===loiId)?.seuil!=='constitutionnelle')return {ok:false,raison:'revision_seuil_requis'};
 if(outil==='veto'&&loiId&&!vetoSurLoiEnVigueur)return {ok:false,raison:'loi_absente'};
 if(loiId&&(p.loisEnNavette.includes(loiId)||p.decretsEnAttente.some(x=>x.id===loiId)))return {ok:false,raison:'loi_deja_proposee'};
 if(outil==='dnu'&&loiId&&['ir_hausse','ir_baisse','hausse_tva','taxe_carbone','fin_subventions'].includes(loiId))return {ok:false,raison:'dnu_fiscal_interdit'};
 if(outil==='dissolution'&&!dissolutionPossible(etat))return {ok:false,raison:'dissolution_delai'};
 if(outil==='veto'&&!loiId)return {ok:false,raison:'loi_indisponible'};
 const depense=depenserCapital(etat,outil);if(!depense.accepte)return {ok:false,raison:depense.raison};
 let updated={...p};
 if(outil==='49_3'&&loiId){
  if(budget49_3)updated={...updated,budgetStatut:'normal',budgetVoteAnnee:etat.date.annee+1,motionCensure:{echeanceTour:etat.tour+1,cause:'49_3'}};
  else {const law=LOIS.find(l=>l.id===loiId)!;updated=transmettre(law,{...updated,compteur49_3Session:compteurSession+1,motionCensure:{echeanceTour:etat.tour+1,cause:'49_3',loiId}});}
 }
 if(outil==='revision_constitutionnelle'&&loiId){updated={...updated,loisEnNavette:[...updated.loisEnNavette,loiId],decretsEnAttente:[...updated.decretsEnAttente,{id:loiId,echeanceTour:etat.tour+1,capitalDepense:0,statut:'vote'}]};}
 if(['dnu','mesure_provisoire','ordonnance','decret_loi','decret','decret_royal','dahir'].includes(outil)&&loiId){
  const law=LOIS.find(l=>l.id===loiId)!;
  const delay=outil==='mesure_provisoire'?4:outil==='ordonnance'?(inst.delaiOrdonnanceMois??2):outil==='decret_loi'?1:2;
  updated=transmettre(law,{...updated,loisEnNavette:[...updated.loisEnNavette,loiId],decretsEnAttente:[...updated.decretsEnAttente,{id:loiId,echeanceTour:etat.tour+delay,capitalDepense:0,statut:(outil==='dnu'?'dnu':outil==='decret_loi'?'decret_loi':outil as never)}]});
 }
 if(outil==='dissolution'){
  updated.derniereDissolution=etat.tour;
  const chamber=updated.chambres[0],camp=PARLEMENTS_DEPART[etat.pays.id]?.campPresidentiel??[];
  const blocs=[chamber.partis.filter(x=>camp.includes(x.id)),chamber.partis.filter(x=>!camp.includes(x.id))];
  const oldTotal=blocs[0].reduce((n,x)=>n+x.sieges,0);
  const target=Math.max(0,Math.min(chamber.total,Math.round(oldTotal*(.6+.8*etat.statistiques.popularite/100))));
  const siegesParParti:Record<string,number>={};
  for(const [index,bloc] of blocs.entries()){
   const quota=index===0?target:chamber.total-target;const ancien=bloc.reduce((n,x)=>n+x.sieges,0);
   let attribue=0;
   bloc.forEach((parti,i)=>{const sieges=i===bloc.length-1?quota-attribue:ancien?Math.floor(quota*parti.sieges/ancien):0;siegesParParti[parti.id]=sieges;attribue+=sieges;});
  }
  updated.electionAnticipee={echeanceTour:etat.tour+1,siegesParParti};
 }
 if(outil==='referendum'&&loiId)updated.referendum={loiId,echeanceTour:etat.tour+1};
 if(outil==='veto'&&loiId){updated={...updated,loisVeto:[...updated.loisVeto,loiId],loisEnVigueur:updated.loisEnVigueur.filter(x=>x!==loiId),loisActives:updated.loisActives.filter(x=>x.id!==loiId)};}
 const budget=loiId&&['ir_baisse','ir_hausse','hausse_tva','taxe_carbone'].includes(loiId)&&(['49_3','dnu','mesure_provisoire','ordonnance','decret_loi','decret','decret_royal','dahir'].includes(outil))?appliquerEffetFiscal(etat,loiId):etat.budget;
 return {ok:true,raison:'',etat:{...etat,budget,capitalPolitique:depense.capital,parlement:updated}};
}
export function appliquerNominationPremierMinistre(etat:GameState,nom:string):GameState{return {...etat,parlement:etat.parlement?{...etat.parlement,motionCensure:null,nominationRequise:false,premierMinistre:nom}:undefined};}

/** Annulation d'un veto : deux tiers des membres présents dans chaque chambre. */
export function vetoAnnule(pays:string,votesPour:number[],presents:number[]):boolean {
 const chambres=PARLEMENTS_DEPART[pays]?.chambres??[];
 if(!chambres.length||votesPour.length<chambres.length||presents.length<chambres.length)return false;
 return chambres.every((chambre,i)=>{
  const requis=pays==='USA'?Math.ceil(2*presents[i]/3):pays==='BRA'?Math.floor(chambre.total/2)+1:Math.ceil(2*chambre.total/3);
  return votesPour[i]>=requis;
 });
}
/** Seuil d'une révision constitutionnelle, en conservant le bicamérisme américain. */
export function revisionConstitutionnelleAdoptee(pays:string,votesPour:number[],total:number[]):boolean {
 const chambres=PARLEMENTS_DEPART[pays]?.chambres??[];
 if(!chambres.length||votesPour.length<chambres.length||total.length<chambres.length)return false;
 const requis=pays==='USA'?2/3:pays==='BRA'?3/5:2/3;
 return chambres.every((_,i)=>votesPour[i]>=Math.ceil(total[i]*requis));
}
export function dissolutionPossible(etat:GameState):boolean {
 const p=etat.parlement;if(!p||!INSTITUTIONS[etat.pays.id]?.dissolution)return false;
 if(etat.pays.id!=='FRA')return true;
 const dateCourante=etat.date.annee*12+etat.date.mois;
 if(p.dateDernieresElections&&dateCourante-(p.dateDernieresElections.annee*12+p.dateDernieresElections.mois)<12)return false;
 return p.derniereDissolution===null||etat.tour-p.derniereDissolution>=12;
}
/** Vote de crédits au mois prévu; une absence de modification budgétaire reste neutre. */
export function voterBudgetAnnuel(etat:GameState):{ok:boolean;raison:string;etat?:GameState;adopte?:boolean}{
 const p=etat.parlement;const inst=INSTITUTIONS[etat.pays.id];if(!p||!inst)return {ok:false,raison:'parlement_absent'};
 if(etat.date.mois!==inst.budgetMois&&p.budgetStatut==='normal')return {ok:false,raison:'hors_calendrier'};
 const zero={gauche_radicale:0,gauche:0,centre:0,droite:0,droite_nationaliste:0,regionaliste:0,parti_du_pouvoir:0} as const;
 const budgetLaw:DefinitionLoi={id:'budget_annuel',categorie:'politique',nom:{fr:'Budget annuel',en:'Annual budget'},description:{fr:'Vote des crédits annuels.',en:'Annual appropriations vote.'},seuil:'simple',coutCapital:0,coutTresor:0,effets:{},positionFamille:zero,risqueConstitutionnel:0,paysExclus:[],reactionsGroupes:{}};
 const adopted=previsionVote(etat,budgetLaw,0).adoptee;
 if(!adopted)return {ok:true,raison:'',etat:{...etat,parlement:{...p,budgetStatut:inst.blocage==='shutdown'?'shutdown':inst.blocage==='gestion_provisoire'?'gestion_provisoire':inst.blocage==='ordonnance_70j'?'ordonnance_70j':'douziemes'}},adopte:false};
 return {ok:true,raison:'',etat:{...etat,parlement:{...p,budgetStatut:'normal',budgetVoteAnnee:etat.date.annee+1}},adopte:true};
}
/** Abrogation simple d'une loi active par une nouvelle décision. */
export function abrogerLoi(etat:GameState,id:string):{ok:boolean;raison:string;etat?:GameState}{
 const p=etat.parlement;if(!p||!p.loisEnVigueur.includes(id))return {ok:false,raison:'loi_absente'};
 const depense=depenserCapital(etat,'proposition_loi',10);if(!depense.accepte)return {ok:false,raison:depense.raison};
 return {ok:true,raison:'',etat:{...etat,capitalPolitique:depense.capital,parlement:{...p,loisEnVigueur:p.loisEnVigueur.filter(x=>x!==id),loisActives:p.loisActives.filter(x=>x.id!==id)}}};
}

/** Ratification parlementaire d'un texte provisoire ou d'une ordonnance. */
export function ratifierLoi(etat:GameState,id:string):{ok:boolean;raison:string;etat?:GameState;adopte?:boolean}{
 const p=etat.parlement;const pending=p?.decretsEnAttente.find(x=>x.id===id);
 if(!p||!pending||pending.ratifiee||!['mesure_provisoire','ordonnance'].includes(pending.statut))return {ok:false,raison:'ratification_indisponible'};
 const law=LOIS.find(x=>x.id===id);if(!law)return {ok:false,raison:'loi_inconnue'};
 const approved=previsionVote(etat,law,pending.capitalDepense).adoptee;
 if(!approved)return {ok:true,raison:'',adopte:false,etat:{...etat,parlement:retirerLoi(p,id)}};
 return {ok:true,raison:'',adopte:true,etat:{...etat,parlement:{...p,decretsEnAttente:p.decretsEnAttente.map(x=>x.id===id?{...x,ratifiee:true}:x)}}};
}
