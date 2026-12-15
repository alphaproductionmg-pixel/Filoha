import { initialiserPiliers as initialiser, actualiserPiliers as actualiser, poidsPiliersDepart, type EtatPiliers } from '../data/piliers';
import { profilPaysParId } from '../data/profils';
import type { IdGroupe } from '../data/groupes';
import type { GameState, Statistiques } from './types';
import type { EtatGroupes } from './groupes';
import { borne } from './helpers';
export { poidsPiliersDepart };
export function initialiserPiliers(etat:Pick<GameState,'pays'|'statistiques'|'loyautePolice'>,groupes:EtatGroupes):EtatPiliers{
 const profil=profilPaysParId(etat.pays.id)!;
 const rich=groupes.groupes.riches;
 return initialiser(etat.pays.id,profil,{...etat.statistiques,loyautePolice:etat.loyautePolice},groupes.groupes as Record<IdGroupe,{satisfaction:number}>,rich.influence,['MDG','EGY','ARG'].includes(etat.pays.id));
}
export function synchroniserPiliers(ancien:EtatPiliers,stats:Statistiques,groupes:EtatGroupes,loyautePolice:number):EtatPiliers{
 const piliers=ancien.piliers.map(p=>{
  let satisfaction=p.satisfaction;
  if(p.id==='peuple')satisfaction=stats.popularite;
  else if(p.id==='armee')satisfaction=stats.soutienArmee;
  else if(p.id==='police')satisfaction=loyautePolice;
  else if(p.id==='elites')satisfaction=groupes.groupes.riches?.satisfaction??satisfaction;
  else if(p.id==='religieux')satisfaction=groupes.groupes.religieux?.satisfaction??satisfaction;
  else if(p.id==='parti')satisfaction=stats.soutienParlement;
  return {...p,satisfaction:borne(satisfaction,0,100)};
 });
 return actualiser({...ancien,piliers});
}
