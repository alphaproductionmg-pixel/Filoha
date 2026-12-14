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
export const LOIS_CONTRAIRES:Record<string,string>={liberte_presse:'censure_internet',censure_internet:'liberte_presse',abolir_peine_mort:'retablir_peine_mort',retablir_peine_mort:'abolir_peine_mort',limiter_mandats:'supprimer_limite_mandats',supprimer_limite_mandats:'limiter_mandats'};
export function loiDisponible(pays:string,id:string,state?:EtatParlement){const law=LOIS.find(x=>x.id===id);if(!law)return false;if(state?.loisEnVigueur.includes(id)||state?.loisEnNavette.includes(id)||state?.decretsEnAttente.some(x=>x.id===id))return false;const contraire=LOIS_CONTRAIRES[id];if(state?.loisEnVigueur.includes(contraire))return true;return !law.paysExclus.includes(pays);}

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
function copierBudget(budget:GameState['budget']):GameState['budget'] {return {variationsImpots:{...budget.variationsImpots},variationsPostes:{...budget.variationsPostes}};}
function memeBudget(a:GameState['budget'],b:GameState['budget']) {return (Object.keys(a.variationsImpots) as Array<keyof typeof a.variationsImpots>).every(k=>a.variationsImpots[k]===b.variationsImpots[k])&&(Object.keys(a.variationsPostes) as Array<keyof typeof a.variationsPostes>).every(k=>a.variationsPostes[k]===b.variationsPostes[k]);}
function appliquerEffetFiscal(p:EtatParlement,id:string,budget:GameState['budget']):{parlement:EtatParlement;budget:GameState['budget']} {
 if(p.effetsFiscauxLois[id])return {parlement:p,budget};
 const spec:{cle:keyof GameState['budget']['variationsImpots'];delta:number}|undefined=id==='ir_baisse'?{cle:'ir',delta:-10}:id==='ir_hausse'?{cle:'ir',delta:10}:id==='hausse_tva'?{cle:'tva',delta:10}:id==='taxe_carbone'?{cle:'accises',delta:5}:undefined;
 if(!spec)return {parlement:p,budget};
 const variations={...budget.variationsImpots};const before=variations[spec.cle];variations[spec.cle]=borne(before+spec.delta,-50,50);const delta=variations[spec.cle]-before;const updated={...budget,variationsImpots:variations};
 return {budget:updated,parlement:{...p,effetsFiscauxLois:{...p.effetsFiscauxLois,[id]:{cle:spec.cle,delta}},budgetReference:copierBudget(updated)}};
}
function retirerLoiEtEffets(p:EtatParlement,id:string,budget:GameState['budget']):{parlement:EtatParlement;budget:GameState['budget']} {
 const trace=p.effetsFiscauxLois[id];let updatedBudget=budget;let traces={...p.effetsFiscauxLois};
 if(trace){const variations={...budget.variationsImpots};variations[trace.cle]=borne(variations[trace.cle]-trace.delta,-50,50);updatedBudget={...budget,variationsImpots:variations};delete traces[id];}
 const parlement=retirerLoi({...p,effetsFiscauxLois:traces},id);
 return {parlement:trace?{...parlement,budgetReference:copierBudget(updatedBudget)}:parlement,budget:updatedBudget};
}
function entrerLoi(p:EtatParlement,id:string,budget:GameState['budget']):{parlement:EtatParlement;budget:GameState['budget']} {
 let parlement=p;let updatedBudget=budget;
 const contraire=LOIS_CONTRAIRES[id];
 if(contraire&&parlement.loisEnVigueur.includes(contraire)){
  const removed=retirerLoiEtEffets(parlement,contraire,updatedBudget);parlement=removed.parlement;updatedBudget=removed.budget;
 }
 parlement=transmettre(LOIS.find(x=>x.id===id)!,parlement);
 const applied=appliquerEffetFiscal(parlement,id,updatedBudget);
 return {parlement:applied.parlement,budget:applied.budget};
}
function budgetModifie(budget:GameState['budget'],reference:EtatParlement['budgetReference']) {
 return !memeBudget(budget,reference as GameState['budget']);
}
function statutBlocage(pays:string):EtatParlement['budgetStatut'] {
 const blocage=INSTITUTIONS[pays]?.blocage;
 return blocage==='shutdown'?'shutdown':blocage==='gestion_provisoire'?'gestion_provisoire':blocage==='ordonnance_70j'?'ordonnance_70j':blocage==='provisoire'?'provisoire':'douziemes';
}
function creerLoiBudget(parlement:EtatParlement):DefinitionLoi {
 const positionFamille:DefinitionLoi['positionFamille']={gauche_radicale:0,gauche:0,centre:0,droite:0,droite_nationaliste:0,regionaliste:0,parti_du_pouvoir:0};
 for(const parti of parlement.chambres[0]?.partis??[]){
  if(parti.camp==='gouvernement'||parti.camp==='allie')positionFamille[parti.famille]=1;
  else if(parti.camp==='opposition_radicale'&&positionFamille[parti.famille]!==1)positionFamille[parti.famille]=-1;
 }
 return {id:'budget_annuel',categorie:'politique',nom:{fr:'Budget annuel',en:'Annual budget'},description:{fr:'Vote des crédits annuels.',en:'Annual appropriations vote.'},seuil:'simple',coutCapital:0,coutTresor:0,effets:{},positionFamille,risqueConstitutionnel:0,paysExclus:[],reactionsGroupes:{}};
}
function voteBudgetAdopte(etat:GameState,parlement:EtatParlement,gen?:GenerateurNombre) {
 return previsionVote({...etat,parlement},creerLoiBudget(parlement),0,gen).adoptee;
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
export function annulationConstitutionnelle(etat:GameState,loi:DefinitionLoi,rng:GenerateurNombre){
 if(etat.pays.id==='CHN'||etat.pays.id==='SAU'||!INSTITUTIONS[etat.pays.id]?.cour)return false;
 const valeur=profilPaysParId(etat.pays.id)?.indicateurs_realisme.confiance_justice.valeur;
 const confiance=typeof valeur==='number'?valeur:0;
 return rng.probabilite(loi.risqueConstitutionnel*confiance/100);
}
/** Votes échus, promulgations, coûts récurrents et effets graduels de lois (12 mois). */
export function avancerParlement(etat:GameState,stats:Statistiques,registre?:RegistreCauses):{parlement:EtatParlement|undefined;capital:number;motionAdoptee:boolean;loisPassees:string[];budget:GameState['budget']} {
 const p=etat.parlement;if(!p)return {parlement:undefined,capital:etat.capitalPolitique,motionAdoptee:false,loisPassees:[],budget:etat.budget};
 const rng=creerGenerateur(melangerSeed(etat.seed,'parlement')+etat.tour);
 let next:EtatParlement={...p,chambres:p.chambres.map(c=>({...c,partis:c.partis.map(x=>({...x}))})),loisEnVigueur:[...p.loisEnVigueur],loisEnNavette:[...p.loisEnNavette],loisActives:[...p.loisActives],decretsEnAttente:[...p.decretsEnAttente],ralliements:{...p.ralliements},loisVeto:[...p.loisVeto],loisAnnulees:[...p.loisAnnulees],budgetReference:p.budgetReference??copierBudget(etat.budget),budgetMoisBloquesConsecutifs:p.budgetMoisBloquesConsecutifs??0,budgetCause:null,effetsFiscauxLois:{...p.effetsFiscauxLois},vetosEnAttente:[...(p.vetosEnAttente??[])]};
 // Réinitialise le quota en entrant dans la session d’octobre (tour de septembre), avant toute action de la nouvelle session.
 if(etat.pays.id==='FRA'&&etat.date.mois===9)next.compteur49_3Session=0;
 const passed:string[]=[];let motionAdoptee=false;
 let budget=etat.budget;
 for(const pending of [...next.decretsEnAttente]){
  if(!next.decretsEnAttente.some(x=>x.id===pending.id)||pending.echeanceTour>etat.tour+1)continue;
  const law=LOIS.find(x=>x.id===pending.id);if(!law)continue;
  if(pending.statut==='vote'||pending.statut==='dnu'||pending.statut==='decret_loi'){
   const result=previsionVote(etat,law,pending.capitalDepense,rng);
   if(result.adoptee&&!annulationConstitutionnelle(etat,law,rng)){
    if(pending.statut==='vote'){const entered=entrerLoi(next,law.id,budget);next=entered.parlement;budget=entered.budget;}
    passed.push(law.id);
   } else if(pending.statut==='dnu'||pending.statut==='decret_loi') {const removed=retirerLoiEtEffets(next,law.id,budget);next=removed.parlement;budget=removed.budget;}
  } else if(pending.statut==='mesure_provisoire'||pending.statut==='ordonnance'){
   if(!pending.ratifiee||annulationConstitutionnelle(etat,law,rng)){
    const removed=retirerLoiEtEffets(next,law.id,budget);next=removed.parlement;budget=removed.budget;
    if(pending.ratifiee)next.loisAnnulees.push(law.id);
   }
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
   if(lawId){const removed=retirerLoiEtEffets(next,lawId,budget);next=removed.parlement;budget=removed.budget;}
  }
 }
 for(const veto of [...next.vetosEnAttente]){
  if(veto.echeanceTour>etat.tour+1)continue;
  const law=LOIS.find(x=>x.id===veto.loiId);
  if(law){
   const result=previsionVote({...etat,statistiques:stats,parlement:next},law,0,rng);
   const chambres=result.chambres??[];
   const annule=vetoAnnule(etat.pays.id,chambres.map(x=>x.pour),chambres.map(x=>x.total));
   if(annule){const entered=entrerLoi(next,law.id,budget);next=entered.parlement;budget=entered.budget;passed.push(law.id);}
  }
  next.vetosEnAttente=next.vetosEnAttente.filter(x=>x.loiId!==veto.loiId);
  next.loisVeto=next.loisVeto.filter(x=>x!==veto.loiId);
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
   const increment=lawState.moisEcoules<12?(key==='croissance'?annual:annual/12):0;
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
   if(source&&target){source.sieges--;target.sieges++;}
  }else if(stats.popularite>65){
   const source=chamber.partis.find(x=>!government.includes(x.id)&&x.sieges>1);
   const target=chamber.partis.find(x=>government.includes(x.id));
   if(source&&target){source.sieges--;target.sieges++;}
  }
 }
 if(next.referendum&&next.referendum.echeanceTour<=etat.tour+1){
  const yes=50+(stats.popularite-50)*.6+(rng.nombre()*10-5);
  if(yes>=50){const law=LOIS.find(x=>x.id===next.referendum?.loiId);if(law){if(annulationConstitutionnelle(etat,law,rng))next.loisAnnulees.push(law.id);else{const entered=entrerLoi(next,law.id,budget);next=entered.parlement;budget=entered.budget;passed.push(law.id);}}}
  next.referendum=null;
 }
 const inst=INSTITUTIONS[etat.pays.id];
 const modifie=budgetModifie(budget,next.budgetReference);
 const echeance=!!inst&&etat.date.mois===inst.budgetMois&&modifie&&next.budgetVoteAnnee!==etat.date.annee+1;
 const bloquee=next.budgetStatut!=='normal';
 let demarreBlocage=false;
 if(inst&&(echeance||bloquee)){
  const voteBudget={adoptee:voteBudgetAdopte({...etat,statistiques:stats},next,rng)};
  if(voteBudget.adoptee){
   next.budgetStatut='normal';next.budgetReference=copierBudget(budget);next.budgetMoisBloquesConsecutifs=0;next.budgetCause=null;next.budgetVoteAnnee=etat.date.annee+1;
  }else{
   demarreBlocage=!bloquee;
   next.budgetMoisBloquesConsecutifs=(next.budgetMoisBloquesConsecutifs??0)+1;
   const maximum=etat.pays.id==='USA'?2:3;
   if(next.budgetMoisBloquesConsecutifs>=maximum){
    next.budgetStatut='normal';next.budgetReference=copierBudget(budget);next.budgetMoisBloquesConsecutifs=0;next.budgetCause='parlement:budget_reconduit';next.budgetVoteAnnee=etat.date.annee+1;
   }else{
    next.budgetStatut=statutBlocage(etat.pays.id);next.budgetCause=null;
   }
  }
 }
 if(etat.pays.id==='USA'&&(p.budgetStatut==='shutdown'||demarreBlocage)){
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
 let budget=etat.budget;
 if(outil==='49_3'&&loiId){
  if(budget49_3)updated={...updated,budgetStatut:'normal',budgetVoteAnnee:etat.date.annee+1,budgetReference:copierBudget(budget),budgetMoisBloquesConsecutifs:0,motionCensure:{echeanceTour:etat.tour+1,cause:'49_3'}};
  else {updated={...updated,compteur49_3Session:compteurSession+1,motionCensure:{echeanceTour:etat.tour+1,cause:'49_3',loiId}};const entered=entrerLoi(updated,loiId,budget);updated=entered.parlement;budget=entered.budget;}
 }
 if(outil==='revision_constitutionnelle'&&loiId){updated={...updated,loisEnNavette:[...updated.loisEnNavette,loiId],decretsEnAttente:[...updated.decretsEnAttente,{id:loiId,echeanceTour:etat.tour+1,capitalDepense:0,statut:'vote'}]};}
 if(['dnu','mesure_provisoire','ordonnance','decret_loi','decret','decret_royal','dahir'].includes(outil)&&loiId){
  const delay=outil==='mesure_provisoire'?4:outil==='ordonnance'?(inst.delaiOrdonnanceMois??2):outil==='decret_loi'?1:2;
  updated={...updated,loisEnNavette:[...updated.loisEnNavette,loiId],decretsEnAttente:[...updated.decretsEnAttente,{id:loiId,echeanceTour:etat.tour+delay,capitalDepense:0,statut:(outil==='dnu'?'dnu':outil==='decret_loi'?'decret_loi':outil as never)}]};
  const entered=entrerLoi(updated,loiId,budget);updated=entered.parlement;budget=entered.budget;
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
 if(outil==='veto'&&loiId){const removed=retirerLoiEtEffets(updated,loiId,budget);updated={...removed.parlement,loisVeto:[...new Set([...removed.parlement.loisVeto,loiId])],vetosEnAttente:[...removed.parlement.vetosEnAttente.filter(x=>x.loiId!==loiId),{loiId,echeanceTour:etat.tour+1}]};budget=removed.budget;}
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
 const adopted=voteBudgetAdopte(etat,p);
 if(!adopted)return {ok:true,raison:'',etat:{...etat,parlement:{...p,budgetStatut:statutBlocage(etat.pays.id),budgetMoisBloquesConsecutifs:Math.max(1,p.budgetMoisBloquesConsecutifs??0)}},adopte:false};
 return {ok:true,raison:'',etat:{...etat,parlement:{...p,budgetStatut:'normal',budgetVoteAnnee:etat.date.annee+1,budgetReference:copierBudget(etat.budget),budgetMoisBloquesConsecutifs:0,budgetCause:null}},adopte:true};
}
/** Abrogation simple d'une loi active par une nouvelle décision. */
export function abrogerLoi(etat:GameState,id:string):{ok:boolean;raison:string;etat?:GameState}{
 const p=etat.parlement;if(!p||!p.loisEnVigueur.includes(id))return {ok:false,raison:'loi_absente'};
 const depense=depenserCapital(etat,'proposition_loi',10);if(!depense.accepte)return {ok:false,raison:depense.raison};
 const removed=retirerLoiEtEffets(p,id,etat.budget);
 return {ok:true,raison:'',etat:{...etat,capitalPolitique:depense.capital,budget:removed.budget,parlement:removed.parlement}};
}

/** Ratification parlementaire d'un texte provisoire ou d'une ordonnance. */
export function ratifierLoi(etat:GameState,id:string):{ok:boolean;raison:string;etat?:GameState;adopte?:boolean}{
 const p=etat.parlement;const pending=p?.decretsEnAttente.find(x=>x.id===id);
 if(!p||!pending||pending.ratifiee||!['mesure_provisoire','ordonnance'].includes(pending.statut))return {ok:false,raison:'ratification_indisponible'};
 const law=LOIS.find(x=>x.id===id);if(!law)return {ok:false,raison:'loi_inconnue'};
 const approved=previsionVote(etat,law,pending.capitalDepense).adoptee;
 if(!approved){const removed=retirerLoiEtEffets(p,id,etat.budget);return {ok:true,raison:'',adopte:false,etat:{...etat,budget:removed.budget,parlement:removed.parlement}};}
 return {ok:true,raison:'',adopte:true,etat:{...etat,parlement:{...p,decretsEnAttente:p.decretsEnAttente.map(x=>x.id===id?{...x,ratifiee:true}:x)}}};
}
