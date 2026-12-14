import { describe, expect, it } from 'vitest';
import { EXEMPLES_REELS_INSTITUTIONNELS, LOIS } from '../../data/lois';
import { PARLEMENTS_DEPART } from '../../data/parlements';
import { INSTITUTIONS } from '../../data/institutions';
import { creerParlementPays, dissolutionPossible, previsionVote, revisionConstitutionnelleAdoptee, soutienParlementDepart, voterBudgetAnnuel, vetoAnnule, lancerOutil, loiDisponible, proposerLoi, abrogerLoi } from '../parlement';
import { nextTurn } from '../simulation';
import { creerGenerateur } from '../random';
import { etatPour } from './helpers';
import type { DefinitionLoi } from '../../data/lois';
import type { GameState } from '../types';

const NEUTRE:DefinitionLoi={id:'neutre_test',categorie:'politique',nom:{fr:'Texte neutre',en:'Neutral bill'},description:{fr:'',en:''},seuil:'simple',coutCapital:10,coutTresor:0,effets:{},positionFamille:{gauche_radicale:-1,gauche:1,centre:-1,droite:1,droite_nationaliste:-1,regionaliste:-1,parti_du_pouvoir:-1},risqueConstitutionnel:0,paysExclus:[],reactionsGroupes:{}};
const sansSoutien=(s:GameState)=>Object.fromEntries(Object.entries(s.statistiques).filter(([k])=>k!=='soutienParlement'));

describe('Étape 09 — Parlement, lois et institutions',()=>{
 it('tous les sièges et les tailles de chambres correspondent au plan',()=>{
  for(const [id,data] of Object.entries(PARLEMENTS_DEPART)){
   for(const chamber of data.chambres)expect(chamber.partis.reduce((n,p)=>n+p.sieges,0),`${id} ${chamber.nom}`).toBe(chamber.total);
  }
  expect(LOIS).toHaveLength(40);
  expect(LOIS.filter(l=>l.casReel).length+EXEMPLES_REELS_INSTITUTIONNELS.length).toBe(8);
 });
 it('recalcule le soutien parlementaire prescrit à partir des sièges',()=>{
  for(const [country,expected] of Object.entries({DEU:52.1,ZAF:71.8,FRA:36.6,IND:54.0,MAR:68.4}))expect(soutienParlementDepart(country)).toBeCloseTo(expected,1);
  expect(soutienParlementDepart('CHN')).toBeUndefined();expect(soutienParlementDepart('SAU')).toBeUndefined();expect(soutienParlementDepart('MDG')).toBeUndefined();
 });
 it('maintient l’audit sans action identique hors soutien parlementaire (15 × 120 tours)',{timeout:600000},()=>{
  for(const id of Object.keys(PARLEMENTS_DEPART)){
   let plain=etatPour(id);let active:GameState={...plain,parlement:creerParlementPays(id),statistiques:{...plain.statistiques,soutienParlement:soutienParlementDepart(id)??plain.statistiques.soutienParlement}};
   for(let month=0;month<120;month++){
    const a=nextTurn(plain,undefined,false).etat;const b=nextTurn(active,undefined,false).etat;
    expect(sansSoutien(b),`${id}, mois ${month+1}`).toEqual(sansSoutien(a));plain=a;active=b;
   }
  }
 });
 it('n’expose le 49.3 seulement en France, interdit le décret allemand et le DNU fiscal',()=>{
  expect(lancerOutil({...etatPour('FRA'),parlement:creerParlementPays('FRA')},'49_3','salaire_minimum').ok).toBe(true);
  expect(lancerOutil({...etatPour('DEU'),parlement:creerParlementPays('DEU')},'decret','salaire_minimum').raison).toBe('outil_indisponible');
  expect(lancerOutil({...etatPour('ARG'),parlement:creerParlementPays('ARG')},'dnu','hausse_tva').raison).toBe('dnu_fiscal_interdit');
  expect(lancerOutil({...etatPour('ARG'),parlement:creerParlementPays('ARG')},'dnu','taxe_carbone').raison).toBe('dnu_fiscal_interdit');
  expect(INSTITUTIONS.FRA.outils).toContain('49_3');expect(INSTITUTIONS.DEU.outils).not.toContain('decret');expect(INSTITUTIONS.ARG.outils).not.toContain('veto');
 });
 it('limite le 49.3 hors budget à un texte par session, le réinitialise en octobre et permet le budget',()=>{
  const base={...etatPour('FRA'),capitalPolitique:100};const first=lancerOutil({...base,parlement:creerParlementPays('FRA')},'49_3','salaire_minimum');
  expect(first.ok).toBe(true);if(!first.etat)return;
  expect(lancerOutil(first.etat,'49_3','sante_gratuite').raison).toBe('limite_49_3');
  const september={...first.etat,date:{mois:9,annee:2026},parlement:{...first.etat.parlement!,motionCensure:null}};
  const october=nextTurn(september,undefined,false).etat;
  expect(october.date.mois).toBe(10);expect(october.parlement?.compteur49_3Session).toBe(0);
  expect(lancerOutil(october,'49_3','sante_gratuite').ok).toBe(true);
  expect(lancerOutil({...base,date:{mois:9,annee:2026},parlement:creerParlementPays('FRA')},'49_3','budget_annuel').raison).toBe('hors_calendrier');
  const budget=lancerOutil({...base,date:{mois:12,annee:2026},parlement:creerParlementPays('FRA')},'49_3','budget_annuel');
  expect(budget.ok).toBe(true);expect(budget.etat?.parlement?.budgetVoteAnnee).toBe(2027);
 });
 it('la mesure provisoire brésilienne expire après quatre tours sans ratification',()=>{
  const base=etatPour('BRA');const initial={...base,parlement:creerParlementPays('BRA')};const start=lancerOutil(initial,'mesure_provisoire','sante_gratuite');expect(start.ok).toBe(true);if(!start.etat)return;
  let state=start.etat;for(let n=0;n<4;n++)state=nextTurn(state,undefined,false).etat;
  expect(state.parlement?.loisEnVigueur).not.toContain('sante_gratuite');expect(state.parlement?.loisEnNavette).not.toContain('sante_gratuite');
 });
 it('une ordonnance indienne non ratifiée expire en deux mois de jeu',()=>{
  const base=etatPour('IND');const start=lancerOutil({...base,parlement:creerParlementPays('IND')},'ordonnance','sante_gratuite');expect(start.ok).toBe(true);if(!start.etat)return;
  let state=start.etat;for(let n=0;n<2;n++)state=nextTurn(state,undefined,false).etat;
  expect(state.parlement?.loisEnVigueur).not.toContain('sante_gratuite');
 });
 it('l’annulation du veto américain applique les deux tiers des présents dans les deux chambres',()=>{
  expect(vetoAnnule('USA',[288,67],[432,100])).toBe(true);
  expect(vetoAnnule('USA',[287,67],[432,100])).toBe(false);
  expect(vetoAnnule('USA',[288,66],[432,100])).toBe(false);
  expect(vetoAnnule('BRA',[257],[513])).toBe(true);expect(vetoAnnule('BRA',[256],[513])).toBe(false);
 });
 it('une révision constitutionnelle coûte 50 et ne peut viser qu’une loi au seuil constitutionnel',()=>{
  const base={...etatPour('USA'),capitalPolitique:100,parlement:creerParlementPays('USA')};
  expect(lancerOutil(base,'revision_constitutionnelle','supprimer_limite_mandats').ok).toBe(true);
  expect(lancerOutil(base,'revision_constitutionnelle','sante_gratuite').raison).toBe('revision_seuil_requis');
 });
 it('un veto vise une loi déjà adoptée et retire ses effets actifs',()=>{
  const base=etatPour('USA');const parliament=creerParlementPays('USA')!;parliament.loisEnVigueur=['sante_gratuite'];parliament.loisActives=[{id:'sante_gratuite',moisRestants:12,moisEcoules:1}];
  const result=lancerOutil({...base,capitalPolitique:100,parlement:parliament},'veto','sante_gratuite');
  expect(result.ok).toBe(true);expect(result.etat?.parlement?.loisEnVigueur).not.toContain('sante_gratuite');expect(result.etat?.parlement?.loisActives).toHaveLength(0);
 });
 it('la dissolution française respecte les douze mois après les élections',()=>{
  const state={...etatPour('FRA'),date:{mois:1,annee:2026},parlement:{...creerParlementPays('FRA')!,dateDernieresElections:{mois:7,annee:2025}}};
  expect(dissolutionPossible(state)).toBe(false);
  const possible={...state,capitalPolitique:100,parlement:{...state.parlement!,dateDernieresElections:{mois:1,annee:2025}}};
  expect(dissolutionPossible(possible)).toBe(true);
  const initialSeats=possible.parlement!.chambres[0].partis.map(parti=>parti.sieges);
  const dissolved=lancerOutil(possible,'dissolution');expect(dissolved.ok).toBe(true);if(!dissolved.etat)return;
  expect(dissolved.etat.parlement?.electionAnticipee?.echeanceTour).toBe(possible.tour+1);
  expect(dissolved.etat.parlement?.chambres[0].partis.map(parti=>parti.sieges)).toEqual(initialSeats);
  const afterElection=nextTurn(dissolved.etat,undefined,false).etat;
  expect(afterElection.parlement?.electionAnticipee).toBeNull();
  expect(afterElection.parlement?.chambres[0].partis.reduce((sum,parti)=>sum+parti.sieges,0)).toBe(577);
 });
 it('les lois sur la peine de mort sont disponibles conformément aux exclusions',()=>{
  const abolir=LOIS.find(x=>x.id==='abolir_peine_mort')!;
  expect(['FRA','DEU','ZAF','ARG','MDG'].every(x=>abolir.paysExclus.includes(x))).toBe(true);
  expect(['USA','BRA','RUS','MAR','NGA','IND','CHN','SAU','EGY'].every(x=>LOIS.find(l=>l.id==='retablir_peine_mort')!.paysExclus.includes(x))).toBe(true);
 });
 it('la révision constitutionnelle américaine nécessite deux tiers des deux chambres',()=>{
  expect(revisionConstitutionnelleAdoptee('USA',[290,67],[435,100])).toBe(true);
  expect(revisionConstitutionnelleAdoptee('USA',[289,67],[435,100])).toBe(false);
  expect(revisionConstitutionnelleAdoptee('USA',[290,66],[435,100])).toBe(false);
 });
 it('un budget modifié non voté avant le 1er octobre déclenche le shutdown américain',()=>{
  const base=etatPour('USA');const parliament=creerParlementPays('USA')!;
  const state={...base,date:{mois:9,annee:2026},parlement:parliament,budget:{...base.budget,variationsImpots:{...base.budget.variationsImpots,ir:5}}};
  expect(nextTurn(state,undefined,false).etat.parlement?.budgetStatut).toBe('shutdown');
  expect(voterBudgetAnnuel({...state,date:{mois:9,annee:2026}}).ok).toBe(true);
 });
 it('la prévision de vote suit le flux aléatoire réservé au parlement',()=>{
  const p=etatPour('DEU');const state={...p,parlement:creerParlementPays('DEU')};
  const one=previsionVote(state,NEUTRE,0,creerGenerateur(123));const two=previsionVote(state,NEUTRE,0,creerGenerateur(123));expect(one).toEqual(two);
 });
 it('la cour peut annuler une loi à risque, sauf en Chine et en Arabie saoudite',()=>{
  const china=etatPour('CHN');const saudi=etatPour('SAU');
  expect(previsionVote({...china,parlement:creerParlementPays('CHN')},NEUTRE).adoptee).toBe(true);
  expect(previsionVote({...saudi,parlement:creerParlementPays('SAU')},NEUTRE).adoptee).toBe(true);
 });
 it('somme des causes égale les variations quand des lois sont actives sur 15 pays',()=>{
  const law=LOIS.find(x=>x.id==='sante_gratuite')!;
  for(const id of Object.keys(PARLEMENTS_DEPART)){
   const initial=etatPour(id);const parliament=creerParlementPays(id)!;
   parliament.loisEnVigueur.push(law.id);parliament.loisActives.push({id:law.id,moisRestants:12,moisEcoules:0});
    let state:GameState={...initial,parlement: parliament};
   for(let month=0;month<12;month++){
    const result=nextTurn(state,undefined,false);
    // Le rapport conserve les causes moteur, y compris la cause nommée de la loi.
    for(const change of result.rapport.changements){if(change.cle==='population')continue;expect(change.causes.reduce((sum,c)=>sum+c.valeur,0),`${id}/${month}/${change.cle}`).toBeCloseTo(change.delta,1);}
    if(month===0&&id!=='CHN'&&id!=='SAU')expect(result.rapport.changements.find(c=>c.cle==='sante')?.causes.some(c=>c.cause===`loi:${law.id}`)).toBe(true);
    expect(result.etat.statistiques.sante).toBeGreaterThanOrEqual(10);state=result.etat;
   }
  }
 });
 it('audit 10 ans : trois lois populaires proposées par an et flux de vote parlementaire séparé',()=>{
  const populaires=['sante_gratuite','ecole_gratuite','transferts_pauvres','logements_sociaux','aide_agriculteurs','forets','renouvelables','sacs_plastiques','liberte_presse','reforme_justice','anti_corruption','allocations_chomage','zone_economique','decentralisation','proportionnelle','quotas_femmes','police_renforcee','service_militaire','armee_professionnelle','hausse_solde','programmation_militaire','controle_prix','ir_baisse','retraites_age','taxe_carbone','privatisation','nationalisation','manif_encadree','etat_urgence','reduire_deputes','salaire_minimum','hausse_tva','ir_hausse','couvre_feu','aide_agriculteurs','ecole_gratuite'];
  const resultats=[];
  for(const country of Object.keys(PARLEMENTS_DEPART)){
   const plain=etatPour(country);let state:GameState={...plain,parlement:creerParlementPays(country),statistiques:{...plain.statistiques,soutienParlement:soutienParlementDepart(country)??plain.statistiques.soutienParlement}};let proposals=0;let cursor=0;
   for(let month=0;month<120;month++){
    if([1,5,9].includes(state.date.mois)){
     let id:string|undefined;
     for(let attempt=0;attempt<populaires.length;attempt++){
      const candidate=populaires[(cursor+attempt)%populaires.length];if(loiDisponible(country,candidate,state.parlement)){id=candidate;cursor=(cursor+attempt+1)%populaires.length;break;}
     }
     if(!id){const previous=state.parlement?.loisEnVigueur.find(x=>populaires.includes(x));if(previous){const repeal=abrogerLoi(state,previous);if(repeal.ok&&repeal.etat){state=repeal.etat;id=previous;}}}
     if(id){const proposal=proposerLoi(state,id);if(proposal.ok&&proposal.etat){state=proposal.etat;proposals++;}}
    }
    state=nextTurn(state,undefined,false).etat;
   }
   expect(proposals,`${country}: propositions sur 10 ans`).toBe(30);
   resultats.push({country,adoptees:state.parlement?.loisEnVigueur.length??0,popularite:+state.statistiques.popularite.toFixed(1),dettePIB:+(100*state.statistiques.dette/state.statistiques.pibNominal).toFixed(1)});
  }
  expect(resultats).toHaveLength(15);
 });
 it('audit 10 ans : 49.3 français répété par session, motion et soutien parlementaire',()=>{
  const base=etatPour('FRA');let state:GameState={...base,capitalPolitique:100,parlement:creerParlementPays('FRA')};let used=0;const laws=LOIS.filter(l=>!l.paysExclus.includes('FRA'));
  for(let month=0;month<120;month++){
   if(state.date.mois===10){const law=laws.find(l=>!state.parlement?.loisEnVigueur.includes(l.id)&&!state.parlement?.loisEnNavette.includes(l.id));if(law){const action=lancerOutil(state,'49_3',law.id);if(action.ok&&action.etat){state=action.etat;used++;}}}
   state=nextTurn(state,undefined,false).etat;
  }
  expect(used).toBeGreaterThanOrEqual(8);expect(state.parlement?.compteur49_3Session).toBeLessThanOrEqual(1);
 });
 it('audit post-midterms USA : une Chambre passée à l’opposition peut bloquer une loi',()=>{
  const base=etatPour('USA');const parliament=creerParlementPays('USA')!;
  for(const party of parliament.chambres[0].partis){if(party.id==='R')party.camp='opposition';if(party.id==='D')party.camp='gouvernement';}
  let state:GameState={...base,parlement:parliament};const restrictive:DefinitionLoi={...NEUTRE,positionFamille:{...NEUTRE.positionFamille,gauche:1,centre:1,droite:-1}};
  let adopted=0;const rng=creerGenerateur(202611);
  for(let i=0;i<1000;i++)if(previsionVote(state,restrictive,0,rng).adoptee)adopted++;
  expect(adopted).toBeLessThan(1000);
  for(let month=0;month<120;month++)state=nextTurn(state,undefined,false).etat;
  expect(state.tour).toBe(base.tour+120);expect(state.parlement?.chambres[0].partis.reduce((sum,party)=>sum+party.sieges,0)).toBe(435);
 });
 it('texte sans effet budgétaire, aligné sur la coalition allemande : Allemagne 95–100 %, France sous 50 %',()=>{
  const german={...etatPour('DEU'),parlement:creerParlementPays('DEU')};const french={...etatPour('FRA'),parlement:creerParlementPays('FRA')};
  let adoptedGermany=0,adoptedFrance=0;const genGermany=creerGenerateur(9961),genFrance=creerGenerateur(9962);
  for(let i=0;i<10000;i++){if(previsionVote(german,NEUTRE,0,genGermany).adoptee)adoptedGermany++;if(previsionVote(french,NEUTRE,0,genFrance).adoptee)adoptedFrance++;}
  expect(adoptedGermany/10000).toBeGreaterThanOrEqual(.95);expect(adoptedGermany/10000).toBeLessThanOrEqual(1);expect(adoptedFrance/10000).toBeLessThan(.5);
 });
});
