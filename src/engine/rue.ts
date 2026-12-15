import { profilPaysParId } from '../data/profils';
import { actualiserPiliers, type EtatPiliers } from '../data/piliers';
const borne=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
import { creerGenerateur, melangerSeed } from './random';
import type { EtatRue, GameState, Statistiques } from './types';
import type { RegistreCauses } from './causes';

export function rueInitiale():EtatRue{return {manifestationEnCours:false,greveEnCours:false,martyrsJusquAuTour:-1,manifestations:0,greves:0,crisesRegime:0};}
export function chanceRepression(etat:GameState):number {
 const profil=profilPaysParId(etat.pays.id)!;const police=etat.loyautePolice??Number(profil.indicateurs_realisme.loyaute_police.valeur);
 return borne(.2+.5*police/100+.3*etat.statistiques.soutienArmee/100-.3*profil.mentalite.culture_contestation/100,.05,.95);
}
export function chanceDefectionArmee(soutienArmee:number):number{return soutienArmee<40?(40-soutienArmee)/40*.5:0;}
export function chanceGreveGenerale(paysId:string,tensions:number,satisfactionOuvriers:number):number{
 const syndicalisation=profilPaysParId(paysId)?.id==='SAU'?0:requireSyndicalisation(paysId);
 return tensions>75&&satisfactionOuvriers<30?syndicalisation/100*(tensions-75)/25:0;
}
export function reprimer(etat:GameState):{ok:boolean;raison:string;etat?:GameState;succes?:boolean;chance?:number}{
 const r=etat.rue;if(!r?.manifestationEnCours&&!r?.greveEnCours)return {ok:false,raison:'repression_hors_mouvement'};
 if(etat.capitalPolitique<20)return {ok:false,raison:'capital_insuffisant'};
 const chance=chanceRepression(etat),rng=creerGenerateur(melangerSeed(etat.seed,'societe')+etat.tour+90001),succes=rng.probabilite(chance);
 const s={...etat.statistiques};s.liberte=borne(s.liberte-3);if(succes)s.tensions=borne(s.tensions-10);else{s.tensions=borne(s.tensions+10);s.popularite=borne(s.popularite-5);}
 const groupes=etat.groupes?{...etat.groupes,groupes:{...etat.groupes.groupes,medias:{...etat.groupes.groupes.medias,satisfaction:borne(etat.groupes.groupes.medias.satisfaction-10),influence:borne(etat.groupes.groupes.medias.influence-10)}}}:etat.groupes;
 const cred=etat.promesses?{...etat.promesses,credibilite:borne(etat.promesses.credibilite-5)}:undefined;
 const effets=[...etat.effetsDifferes];if(succes)effets.push({id:`repression_${etat.tour}_${effets.length}`,effet:{cle:'tensions',delta:5},delaiMois:3,echeanceMois:etat.tour+3,applique:false,cause:'repression:retour_tensions'});
 const rngDef=creerGenerateur(melangerSeed(etat.seed,'societe')+etat.tour+90002),defection=rngDef.probabilite(chanceDefectionArmee(s.soutienArmee));
 let piliers=etat.piliers;
 if(defection&&piliers){piliers=actualiserPiliers({...piliers,piliers:piliers.piliers.map(x=>x.id==='armee'?{...x,satisfaction:0}:x),criseRegime:true} as unknown as EtatPiliers) as unknown as GameState['piliers'];s.soutienArmee=0;s.stabilite=borne(s.stabilite-15);}
 return {ok:true,raison:'',succes,chance,etat:{...etat,statistiques:s,capitalPolitique:etat.capitalPolitique-20,effetsDifferes:effets,groupes,promesses:cred,rue:{...r,manifestationEnCours:false,greveEnCours:false,...(!succes?{martyrsJusquAuTour:etat.tour+1}:{})},piliers}};
}
export function actualiserRue(etat:GameState,stats:Statistiques,registre:RegistreCauses):{rue:EtatRue;stats:Statistiques}{
 const ancien=etat.rue??rueInitiale(),profil=profilPaysParId(etat.pays.id)!;
 const groupes=etat.groupes?.groupes;
 const contributions=groupes?Object.values(groupes).filter(g=>g.poidsElectoral>0).reduce((sum,g)=>sum+g.poidsElectoral*Math.max(0,35-g.satisfaction),0):0;
 const deltaTension=.02*contributions;
 const tensionOld=stats.tensions;stats.tensions=borne(tensionOld+deltaTension);
 if(stats.tensions!==tensionOld)registre.ajouter('tensions','groupes:mecontentement',stats.tensions-tensionOld);
 const rng=creerGenerateur(melangerSeed(etat.seed,'societe')+etat.tour);
 const probaManif=stats.tensions>60?borne((stats.tensions-60)/40*profil.mentalite.culture_contestation/100,0,1):0;
 const satisfactionOuvriers=groupes?.ouvriers?.satisfaction??stats.popularite;
 const probaGreve=chanceGreveGenerale(etat.pays.id,stats.tensions,satisfactionOuvriers);
 const martyrs=ancien.martyrsJusquAuTour>=etat.tour?2:1;
 const manifestation=rng.probabilite(Math.min(1,probaManif*martyrs));
 const greve=rng.probabilite(Math.min(1,probaGreve));
 if(greve){const old=stats.croissance;stats.croissance=borne(old-.2,-10,15);registre.ajouter('croissance','rue:greve_generale',stats.croissance-old);const pop=stats.popularite;stats.popularite=borne(pop-2);registre.ajouter('popularite','rue:greve_generale',stats.popularite-pop);}
 let rue:EtatRue={...ancien,manifestationEnCours:manifestation,greveEnCours:greve,manifestations:ancien.manifestations+(manifestation?1:0),greves:ancien.greves+(greve?1:0),martyrsJusquAuTour:ancien.martyrsJusquAuTour>=etat.tour?-1:ancien.martyrsJusquAuTour};
 return {rue,stats};
}
function requireSyndicalisation(id:string):number { return ({MDG:7.2,FRA:8.9,USA:10.3,CHN:44.2,RUS:27.5,BRA:13,NGA:9.9,IND:19.8,DEU:16.3,JPN:16.8,ZAF:29.1,MAR:10.9,EGY:23.8,SAU:0,ARG:27.7} as Record<string,number>)[id]??0; }
