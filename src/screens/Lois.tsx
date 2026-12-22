import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../components/Card';
import { LOIS, type CategorieLoi } from '../data/lois';
import { loiDisponible, previsionVote, probabiliteAdoption } from '../engine/parlement';
import { useJeuStore } from '../store/gameStore';

const CATEGORIES:CategorieLoi[]=['economie','social','justice','libertes','armee','environnement','politique'];
export default function Lois({onFermer}:{onFermer:()=>void}){
 const {t,i18n}=useTranslation();const langue=i18n.language.startsWith('en')?'en':'fr';
 const partie=useJeuStore(s=>s.partie);const proposer=useJeuStore(s=>s.proposerLoi);const abroger=useJeuStore(s=>s.abrogerLoi);
 const [categorie,setCategorie]=useState<CategorieLoi|'toutes'>('toutes');const [message,setMessage]=useState('');
 const data=partie?.parlement;
 const candidats=useMemo(()=>partie?LOIS.filter(l=>categorie==='toutes'||l.categorie===categorie).map(l=>({loi:l,disponible:loiDisponible(partie.pays.id,l.id,data),prevision:data?previsionVote(partie,l):undefined,probabilite:data?probabiliteAdoption(partie,l,0,24):0})):[],[partie,categorie,data]);
 if(!partie||!data)return <Card><p>{t('parlement.absent')}</p></Card>;
 return <Card className="max-h-[88dvh] overflow-y-auto p-3 sm:p-4">
  <div className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-creme pb-3"><div><h2 className="font-titre text-xl text-encre">{t('lois.titre')}</h2><p className="text-xs text-slate-400">{partie.pays.nom[langue]} · {t('lois.a_proposer')}</p></div><button className="min-h-11 min-w-11 rounded-lg text-slate-200 hover:bg-white/10" onClick={onFermer} aria-label={t('panneau.fermer')}>✕</button></div>
  <div className="mb-3 flex flex-wrap gap-1.5">{(['toutes',...CATEGORIES] as const).map(c=><button key={c} onClick={()=>setCategorie(c)} className={`min-h-11 rounded-lg px-2 text-xs ${categorie===c?'bg-or text-encre':'bg-white/10 text-slate-200'}`}>{t(`lois.categories.${c}`)}</button>)}</div>
  {data.loisEnVigueur.length>0&&<section className="mb-3 rounded-xl bg-emerald-950/40 p-3"><h3 className="mb-2 font-bold text-emerald-200">{t('lois.en_vigueur')}</h3><ul className="space-y-2">{data.loisEnVigueur.map(id=>{const l=LOIS.find(x=>x.id===id);return l?<li key={id} className="flex items-center justify-between gap-2 text-sm text-slate-100"><span>✓ {l.nom[langue]}</span><button onClick={()=>{const r=abroger(id);setMessage(r.ok?t('lois.abrogee'):t(`lois.erreurs.${r.raison}`,{defaultValue:r.raison}));}} className="min-h-11 rounded-lg border border-white/10 px-2 text-xs">{t('lois.abroger')}</button></li>:null})}</ul></section>}
  {data.decretsEnAttente.length>0&&<section className="mb-3 rounded-xl bg-amber-950/40 p-3"><h3 className="mb-2 font-bold text-amber-200">{t('lois.en_attente')}</h3>{data.decretsEnAttente.map(x=><p key={x.id} className="text-sm">{LOIS.find(l=>l.id===x.id)?.nom[langue]} · {t('lois.vote_tour',{tour:x.echeanceTour})}</p>)}</section>}
  {message&&<p role="status" className="mb-2 rounded-lg bg-white/10 p-2 text-sm text-amber-100">{message}</p>}
  <div className="space-y-2">{candidats.map(({loi,disponible,prevision,probabilite})=><article key={loi.id} className="rounded-xl border border-white/10 bg-ciel-milieu/70 p-3">
    <div className="flex items-start justify-between gap-2"><div><h3 className="font-bold text-encre">{loi.nom[langue]}</h3><p className="mt-1 text-xs text-slate-300">{loi.description[langue]}</p>{loi.casReel&&<p className="mt-2 rounded-lg bg-white/5 p-2 text-[11px] text-slate-300"><strong>{t('lois.cas_reel')}: </strong>{loi.casReel[langue]}</p>}</div><span className="shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10px] text-slate-200">{t(`lois.categories.${loi.categorie}`)}</span></div>
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400"><span>{t('lois.seuil')}: {t(`lois.seuils.${loi.seuil}`)}</span><span>{t('lois.cout_capital')}: {loi.coutCapital}</span><span>{t('lois.cout_tresor')}: {new Intl.NumberFormat(langue==='fr'?'fr-FR':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(loi.coutTresor)}% PIB/an</span></div>
    {disponible&&prevision&&<p className="mt-2 text-xs text-or">{partie.niveauDeJeu==='decouverte'?t('lois.prevision_exacte',{pour:prevision.pour,total:prevision.total,seuil:prevision.seuil}):t(probabilite>.7?'lois.prevision_large':probabilite>=.4?'lois.prevision_serree':'lois.prevision_perdue')}</p>}
    <button disabled={!disponible} onClick={()=>{const res=proposer(loi.id);setMessage(res.ok?t('lois.proposee'):t(`lois.erreurs.${res.raison}`,{defaultValue:res.raison}));}} className="mt-2 min-h-11 w-full rounded-lg bg-or px-3 font-bold text-encre disabled:cursor-not-allowed disabled:opacity-40">{disponible?t('lois.proposer'):data.loisEnVigueur.includes(loi.id)?t('lois.deja_en_vigueur'):t('lois.non_disponible')}</button>
   </article>)}</div>
 </Card>;
}
