import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../components/Card';
import candidats from '../data/candidats_pm.json';
import { INSTITUTIONS } from '../data/institutions';
import { EXEMPLES_REELS_INSTITUTIONNELS, LOIS } from '../data/lois';
import type { EtatParlement, PartiParlementaire } from '../engine/types';
import { useJeuStore } from '../store/gameStore';

const couleur=(camp:PartiParlementaire['camp'])=>camp==='gouvernement'?'bg-sky-400':camp==='allie'?'bg-emerald-400':camp==='opposition_radicale'?'bg-rose-500':'bg-amber-300';
function points(chambre:EtatParlement['chambres'][number]){
 const totalPoints=116;const ordre=['gauche_radicale','gauche','regionaliste','centre','droite','droite_nationaliste','parti_du_pouvoir'];
 const sieges:PartiParlementaire[]=[];
 const partis=[...chambre.partis].sort((a,b)=>ordre.indexOf(a.famille)-ordre.indexOf(b.famille));
 for(const parti of partis){const count=Math.round(parti.sieges/chambre.total*totalPoints);for(let i=0;i<count;i++)sieges.push(parti);}
 while(sieges.length<totalPoints)sieges.push(partis[partis.length-1]);
 const tailles=[4,7,10,13,16,16,16,13,10,7,4];let offset=0;
 return tailles.map(count=>{const col=sieges.slice(offset,offset+count);offset+=count;return col;});
}
const outillageLoi=['49_3','dnu','mesure_provisoire','ordonnance','decret_loi','referendum','revision_constitutionnelle','veto','decret','decret_royal','dahir'];
export default function Parlement({onFermer}:{onFermer:()=>void}){
 const {t,i18n}=useTranslation();const langue=i18n.language.startsWith('en')?'en':'fr';
 const partie=useJeuStore(s=>s.partie);const utiliser=useJeuStore(s=>s.utiliserOutil);const voterBudget=useJeuStore(s=>s.voterBudgetAnnuel);const ratifier=useJeuStore(s=>s.ratifierLoi);const nommer=useJeuStore(s=>s.nommerPremierMinistre);
 const [lawId,setLawId]=useState('');const [message,setMessage]=useState('');
 const p=partie?.parlement;const inst=partie?INSTITUTIONS[partie.pays.id]:undefined;const casReel=partie?EXEMPLES_REELS_INSTITUTIONNELS.find(x=>x.pays===partie.pays.id):undefined;
 const options=useMemo(()=>LOIS.filter(l=>partie&&l.paysExclus.indexOf(partie.pays.id)<0),[partie]);
 if(!partie||!p||!inst)return <Card><p>{t('parlement.absent')}</p></Card>;
 const invoke=(tool:string,id?:string)=>{const res=utiliser(tool as never,id);setMessage(res.ok?t('parlement.action_ok'):t(`parlement.erreurs.${res.raison}`,{defaultValue:res.raison}));};
 return <Card className="max-h-[88dvh] overflow-y-auto p-3 sm:p-4">
  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-card pb-3"><div><h2 className="font-titre text-xl text-light">{t('parlement.titre')}</h2><p className="text-xs text-slate-400">{partie.pays.nom[langue]} · {p.chambres[0].nom}</p></div><button className="min-h-11 min-w-11 rounded-lg text-slate-200 hover:bg-white/10" onClick={onFermer} aria-label={t('panneau.fermer')}>✕</button></div>
  {p.nominationRequise&&<section className="mb-3 rounded-xl border border-gold/50 bg-amber-950/40 p-3"><h3 className="font-bold text-gold">{t('parlement.nomination_requise')}</h3><p className="mb-2 text-xs text-slate-300">{t('parlement.nomination_explication')}</p><div className="grid grid-cols-1 gap-2">{candidats.map(c=><button key={c.id} onClick={()=>{nommer(c.nom);setMessage(t('parlement.pm_choisi',{nom:c.nom}));}} className="min-h-11 rounded-lg bg-gold px-3 font-bold text-night">{c.nom}</button>)}</div></section>}
  <section className="mb-3 rounded-xl border border-white/10 bg-night/70 p-3"><div className="mb-2 flex flex-col gap-1"><h3 className="font-bold text-light">{t('parlement.hemicycle')}</h3><span className="text-xs text-gold">{new Intl.NumberFormat(langue==='fr'?'fr-FR':'en-US',{minimumFractionDigits:1,maximumFractionDigits:1}).format(partie.statistiques.soutienParlement)}% {t('parlement.soutien')}</span></div><div className="mx-auto flex max-w-[300px] flex-row items-end justify-center gap-1 rounded-t-[50%] border-t-2 border-x border-gold/30 px-2 pt-3" aria-label={t('parlement.hemicycle')} role="img">{points(p.chambres[0]).map((col,c)=><div key={c} className="flex flex-col-reverse items-center gap-1">{col.map((seat,i)=><span key={`${seat.id}-${c}-${i}`} className={`h-2 w-2 rounded-full ${couleur(seat.camp)}`} />)}</div>)}</div><div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] text-slate-300">{(['gouvernement','allie','opposition','opposition_radicale'] as const).map(c=><span key={c} className="flex items-center gap-1"><i className={`h-2 w-2 rounded-full ${couleur(c)}`}/>{t(`parlement.camps.${c}`)}</span>)}</div></section>
  {casReel&&<aside className="mb-3 rounded-xl border border-gold/30 bg-amber-950/20 p-3 text-sm text-amber-100"><strong className="mr-1">{t('parlement.cas_reel')}</strong>{casReel[langue]}</aside>}
  {p.electionAnticipee&&<p className="mb-3 rounded-lg border border-sky-300/30 bg-sky-950/40 p-3 text-sm text-sky-100">{t('parlement.election_en_attente',{tour:p.electionAnticipee.echeanceTour})}</p>}
  {p.motionCensure&&<p className="mb-3 rounded-lg border border-rose-300/30 bg-rose-950/40 p-3 text-sm text-rose-100">{t('parlement.motion_en_attente')}</p>}
  {message&&<p role="status" className="mb-3 rounded-lg bg-white/10 p-2 text-sm text-amber-100">{message}</p>}
  {p.budgetStatut!=='normal'&&<p className="mb-3 rounded-xl bg-rose-950/60 p-3 font-bold text-rose-200">{p.budgetStatut==='shutdown'?t('parlement.shutdown'):t(`parlement.blocage_${p.budgetStatut}`)}</p>}
  {p.chambres.map(ch=><section key={ch.nom} className="mb-3 rounded-xl bg-night/60 p-3"><h3 className="mb-2 font-bold text-light">{ch.nom} · {ch.total} {t('parlement.sieges')} · {ch.seuil?t('parlement.majorite',{nombre:ch.seuil}):t('parlement.consultatif')}</h3><div className="space-y-1.5">{ch.partis.map(parti=><div key={parti.id} className="flex items-center gap-2 text-xs"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${couleur(parti.camp)}`}/><span className="min-w-0 flex-1 truncate text-slate-200">{parti.nom}</span><span className="text-slate-300">{parti.sieges}</span><span className="w-24 truncate text-right text-[10px] text-slate-500">{t(`parlement.familles.${parti.famille}`)}</span><a className="text-[10px] text-sky-300 underline" href={parti.sourceFamille} target="_blank" rel="noreferrer">{t('parlement.source')}</a></div>)}</div><p className="mt-2 text-[10px] text-slate-500">{t('parlement.source')}: {ch.source}</p></section>)}
  {p.loisEnNavette.length>0&&<section className="mb-3 rounded-xl bg-amber-950/30 p-3"><h3 className="font-bold text-amber-200">{t('parlement.navette')}</h3>{p.loisEnNavette.map(id=><div key={id} className="flex items-center justify-between gap-2"><p className="text-sm">{LOIS.find(l=>l.id===id)?.nom[langue]}</p>{p.decretsEnAttente.find(x=>x.id===id&&['mesure_provisoire','ordonnance'].includes(x.statut)&&!x.ratifiee)&&<button onClick={()=>{const r=ratifier(id);setMessage(r.ok?t(r.adopte?'parlement.ratification_adoptee':'parlement.ratification_refusee'):t(`parlement.erreurs.${r.raison}`,{defaultValue:r.raison}));}} className="min-h-11 rounded-lg bg-gold px-2 text-xs font-bold text-night">{t('parlement.ratifier')}</button>}</div>)}</section>}
  <section className="space-y-2 rounded-xl border border-white/10 bg-night/70 p-3"><h3 className="font-bold text-light">{t('parlement.outils')}</h3>
    {outillageLoi.some(x=>inst.outils.includes(x as never))&&<select aria-label={t('parlement.choisir_loi')} className="min-h-11 w-full rounded-lg bg-card px-3 text-light" value={lawId} onChange={e=>setLawId(e.target.value)}><option value="">{t('parlement.choisir_loi')}</option>{inst.outils.includes('49_3')&&partie.date.mois===inst.budgetMois&&<option value="budget_annuel">{t('parlement.budget_annuel')}</option>}{options.map(l=><option key={l.id} value={l.id}>{l.nom[langue]}</option>)}</select>}
    <div className="grid grid-cols-2 gap-2">{inst.outils.filter(x=>x!=='aucun'&&x!=='dissolution').map(tool=><button key={tool} onClick={()=>invoke(tool,outillageLoi.includes(tool)?lawId:undefined)} disabled={outillageLoi.includes(tool)&&!lawId} className="min-h-11 rounded-lg bg-white/10 px-2 text-xs text-light disabled:opacity-40">{t(`parlement.outils_${tool}`)}</button>)}</div>
    {(partie.date.mois===inst.budgetMois||p.budgetStatut!=='normal')&&<button onClick={()=>{const r=voterBudget();setMessage(r.adopte?t('parlement.budget_adopte'):r.ok?t('parlement.budget_refuse'):t(`parlement.erreurs.${r.raison}`,{defaultValue:r.raison}));}} className="min-h-11 w-full rounded-lg border border-gold/30 bg-gold/10 px-3 text-sm text-gold">{t('parlement.voter_budget')}</button>}
    {inst.dissolution&&<button onClick={()=>invoke('dissolution')} className="min-h-11 w-full rounded-lg border border-white/10 bg-white/10 px-3 text-sm text-light">{t('parlement.outils_dissolution')}</button>}
  </section>
  <p className="mt-3 text-xs text-slate-400">{t('parlement.budget_calendrier',{mois:inst.budgetMois})} · {t(`parlement.blocage_${inst.blocage}`)}</p>
 </Card>;
}
