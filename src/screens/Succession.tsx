import { useEffect, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import { useJeuStore } from "../store/gameStore";
import { annonceDauphin, changerDauphin, choisirTransition, compenserRival, ouvrirVivier, preparerDauphin, prendreDistanceDauphin, validerDauphin, REGLAGES_DAUPHIN, type ActionDauphin } from "../engine/dauphin";
import { repondreExigence, respecterClause, rompreClause } from "../engine/pacte";
import { resoudreElectionDauphin, continuerAvecDauphin, type AncienDirigeant } from "../engine/dauphin";
import { scoreDauphin } from "../engine/elections";

const libelles: Record<ActionDauphin, { fr: string; en: string; effetFr: string; effetEn: string }> = {
  poste_cle: { fr: "Confier un poste clé", en: "Appoint to key office", effetFr: "Préparation +10, réseau +5, ambition +5.", effetEn: "Preparation +10, network +5, ambition +5." },
  mission: { fr: "Envoyer en mission", en: "Send on a mission", effetFr: "Popularité +5 en cas de réussite, sinon −5.", effetEn: "Popularity +5 on success, otherwise −5." },
  partager_merite: { fr: "Partager le mérite", en: "Share credit", effetFr: "Dauphin +3 en popularité; vous −1.", effetEn: "Heir +3 popularity; you −1." },
  mediatiser: { fr: "Médiatiser", en: "Raise profile", effetFr: "Popularité +5 ; −2 si un rival très ambitieux attaque.", effetEn: "Popularity +5; −2 if a highly ambitious rival attacks." },
  tester: { fr: "Tester discrètement", en: "Quietly test", effetFr: "Révèle loyauté et intégrité; risque de fuite.", effetEn: "Reveals loyalty and integrity; risk of discovery." },
};

/** Gestion du vivier et de la succession, affichée en panneau modal avec pause. */
export default function Succession({ onFermer, langue = "fr" }: { onFermer: () => void; langue?: string }) {
  const partie = useJeuStore((s) => s.partie);
  const [message, setMessage] = useState("");
  const [roleAncien, setRoleAncien] = useState<AncienDirigeant["role"]>("retraite");
  const anglais = langue.startsWith("en");
  const etat = partie;
  useEffect(() => {
    if (partie && (!partie.vivier || partie.vivier.length === 0)) useJeuStore.setState({ partie: ouvrirVivier(partie) });
  }, [partie]);
  if (!partie || !etat) return null;
  const appliquer = (next: typeof partie) => {
    const state = useJeuStore.getState();
    const annonceNepotisme = state.partie?.dauphin?.origine === "famille" && !state.partie.dauphinAnnoncee && next?.dauphinAnnoncee;
    let rapport = state.rapport;
    if (annonceNepotisme && rapport) {
      const note = { cle: "nepotisme", fr: "Népotisme : la désignation d'un membre de la famille pénalise les institutions ou la popularité.", en: "Nepotism: appointing a family member harms institutions or popularity." };
      rapport = { ...rapport, messagesEtape13: [...(rapport.messagesEtape13 ?? []), note] };
    }
    useJeuStore.setState({ partie: next, ...(rapport ? { rapport, rapports: state.rapports.length ? [rapport, ...state.rapports.slice(1)] : state.rapports } : {}) });
    void useJeuStore.getState().sauvegarderAuto();
  };
  const agir = (resultat: { ok: boolean; raison: string; etat: typeof partie }) => {
    if (!resultat.ok) { setMessage(resultat.raison); return; }
    appliquer(resultat.etat);
    setMessage(anglais ? "Action recorded." : "Action enregistrée.");
  };
  const candidat = etat.dauphin;
  const validation = candidat ? validerDauphin(etat) : null;
  const dateCourante = etat.date.annee * 12 + etat.date.mois;
  const dateScrutin = etat.dauphinElectionDate ? etat.dauphinElectionDate.split("-").map(Number) : undefined;
  const scrutinAtteint = !dateScrutin || dateCourante >= dateScrutin[0] * 12 + dateScrutin[1];
  const texte = (fr: string, en: string) => anglais ? en : fr;
  const raisonLisible = (code: string) => {
    const libelles: Record<string, [string, string]> = {
      capital_insuffisant: ["Capital politique insuffisant.", "Not enough political capital."],
      conditions_de_validation_non_remplies: ["Aucun candidat n'a satisfait aux conditions de validation ; le rival du parti se présente au vote.", "No candidate met the validation requirements; the party rival proceeds to the vote."],
      dauphin_perd: ["Le candidat a perdu l'élection.", "The candidate lost the election."],
      election_gagnee: ["Le candidat a remporté l'élection.", "The candidate won the election."],
      negociation_reussie: ["La négociation a abouti : une partie de la demande est acceptée.", "Negotiations succeeded: part of the request is accepted."],
      negociation_echouee: ["La négociation a échoué : la demande est refusée.", "Negotiations failed: the request is refused."],
      rival_du_parti_elu: ["Le rival du parti est élu ; votre mandat prend fin.", "The party rival was elected; your term ends."],
      rival_du_parti_perd: ["Le rival du parti a perdu le vote ; la partie prend fin.", "The party rival lost the vote; the game is over."],
      mort_au_pouvoir: ["La succession a échoué après le décès du dirigeant.", "Succession failed after the leader's death."],
      exigences: ["Exigence", "Request"],
    };
    return libelles[code] ? (anglais ? libelles[code][1] : libelles[code][0]) : code;
  };
  const origines: Record<string, [string, string]> = { ministre: ["Ministre", "Minister"], premier_ministre: ["Premier ministre", "Prime minister"], vice_president: ["Vice-président", "Vice president"], chef_parti: ["Chef du parti", "Party leader"], militaire: ["Militaire", "Military"], famille: ["Famille", "Family"], figure_nouvelle: ["Nouvelle figure", "New figure"], heritier: ["Héritier", "Heir"], roi: ["Roi", "King"] };
  const statuts: Record<string, [string, string]> = { se_rallie: ["se rallie", "supports"], boude: ["prend ses distances", "withholds support"], sabote: ["sabote", "sabotages"], scission: ["fait scission", "splits"], compense: ["a été compensé", "compensated"], retire: ["se retire", "withdraws"] };
  const afficherOrigine = (value: string) => origines[value] ? (anglais ? origines[value][1] : origines[value][0]) : value;
  const afficherStatut = (value: string) => statuts[value] ? (anglais ? statuts[value][1] : statuts[value][0]) : value;
  const texteExigence = (type: string, fallback: string) => {
    const textes: Record<string, [string, string]> = {
      poste: ["Le dauphin demande un poste clé.", "The successor requests a key office."],
      reforme: ["Le dauphin demande une réforme publique.", "The successor requests a public reform."],
      argent: ["Le dauphin demande des moyens supplémentaires.", "The successor requests additional funds."],
      protection: ["Le dauphin demande une protection pour ses proches.", "The successor requests protection for their relatives."],
      reconnaissance: ["Le dauphin demande une reconnaissance publique.", "The successor requests public recognition."],
      defense: ["Le dauphin demande une hausse du budget de défense.", "The successor requests increased defense spending."],
      securite: ["Le dauphin demande un rôle accru pour les services de sécurité.", "The successor requests an expanded role for security services."],
      mains_libres: ["Le dauphin demande les mains libres pour gouverner.", "The successor requests a free hand in governing."],
      campagne_illegale: ["Le dauphin demande d’utiliser les moyens de l’État pour sa campagne.", "The successor requests using state resources for their campaign."],
    };
    return textes[type] ? (anglais ? textes[type][1] : textes[type][0]) : fallback;
  };
  const afficherProcedure = (value?: string) => {
    const map: Record<string, [string, string]> = { "500 parrainages d'élus": ["Parrainages d'élus requis", "Required endorsements from elected officials"], "règle provisoire comparable à la France": ["Règle provisoire de validation", "Provisional validation rule"], "primaires et caucus, puis convention": ["Primaires et caucus, puis convention", "Primaries and caucuses, then convention"], "validation du parti": ["Validation du parti", "Party approval"], "primaires du parti": ["Primaires du parti", "Party primaries"], "convention du parti": ["Convention du parti", "Party convention"] };
    return value && map[value] ? (anglais ? map[value][1] : map[value][0]) : value;
  };
  return <Card className="flex max-h-[90dvh] flex-col gap-3 overflow-y-auto">
    <header className="flex items-center justify-between"><div><h2 className="font-titre text-xl font-bold text-gold">{texte("Succession", "Succession")}</h2><p className="text-xs text-slate-300">{texte("Vivier, préparation, validation et pacte de transition", "Candidate pool, preparation, validation and transition pact")}</p></div><button type="button" disabled={(etat.exigences ?? []).some((e) => !e.resolue) || Boolean(etat.demandeAncienEnCours)} onClick={onFermer} aria-label={texte("Fermer", "Close")} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10">✕</button></header>
    <section className="grid gap-2">{(etat.vivier ?? []).map((c) => <article key={c.id} className={`rounded-xl border p-3 ${c.id === candidat?.id ? "border-gold" : "border-white/10"}`}>
      <div className="flex items-center justify-between gap-2"><div><b className="text-light">{c.nom}</b><span className="ml-2 text-xs text-slate-400">{c.age} · {afficherOrigine(c.origine)}</span><p className="mt-1 text-xs text-slate-300">{texte("Compétence", "Skill")} {c.competence} · {texte("charisme", "charisma")} {c.charisme} · {texte("popularité", "popularity")} {c.popularite}</p><p className="text-xs text-slate-400">{texte("Loyauté", "Loyalty")} {c.loyauteConnue ? c.loyaute : "?"} · {texte("intégrité", "integrity")} {c.integriteConnue ? c.integrite : "?"} · {texte("réseau", "network")} {c.reseau} · {texte("ambition", "ambition")} {c.ambition}</p></div><Button variante="secondaire" onClick={() => agir(changerDauphin(etat, c.id))}>{c.id === candidat?.id ? texte("Choisi", "Selected") : texte("Désigner", "Select")}</Button></div>
      {c.statutRival && <p className="mt-1 text-xs text-gold">{texte("Réaction : ", "Reaction: ")}{afficherStatut(c.statutRival)}</p>}
    </article>)}</section>
    {candidat && <>
      <div className="rounded-xl border border-gold/30 p-3"><b className="text-light">{texte("Dauphin désigné : ", "Designated successor: ")}{candidat.nom}</b><p className="text-xs text-slate-300">{texte("Préparation", "Preparation")} {candidat.preparation}/100 · {candidat.preparation < 40 ? texte("peu connu", "little-known") : candidat.preparation > 70 ? texte("crédible", "credible") : texte("en progression", "developing")}</p><div className="mt-2 grid gap-2">{(Object.keys(libelles) as ActionDauphin[]).map((action) => <div key={action} className="flex items-center justify-between gap-2 rounded-lg bg-white/5 p-2"><div><b className="text-sm text-light">{anglais ? libelles[action].en : libelles[action].fr}</b><p className="text-xs text-slate-400">{anglais ? libelles[action].effetEn : libelles[action].effetFr}</p></div><div className="flex flex-col gap-1"><Button variante="secondaire" disabled={etat.dauphinActionAuTour === etat.tour || etat.capitalPolitique < REGLAGES_DAUPHIN.coutAction} onClick={() => agir(preparerDauphin(etat, action))}>{texte(`${REGLAGES_DAUPHIN.coutAction} capital`, `${REGLAGES_DAUPHIN.coutAction} capital`)}</Button>{etat.dauphinActionAuTour === etat.tour ? <span className="text-xs text-slate-400">{texte("Indisponible : une action a déjà été menée ce mois-ci.", "Unavailable: this month's action has already been used.")}</span> : etat.capitalPolitique < REGLAGES_DAUPHIN.coutAction ? <span className="text-xs text-slate-400">{texte("Indisponible : capital politique insuffisant.", "Unavailable: insufficient political capital.")}</span> : null}</div></div>)}</div></div>
      <div className="flex flex-col gap-2 rounded-xl border border-white/10 p-3"><Button variante="secondaire" disabled={etat.dauphinPriseDistance || etat.statistiques.popularite >= REGLAGES_DAUPHIN.seuilPopularitePriseDistance} onClick={() => agir(prendreDistanceDauphin(etat))}>{texte("Prendre ses distances (+3 au score, −10 loyauté si popularité < 40)", "Distance from incumbent (+3 score, −10 loyalty if popularity < 40)")}</Button>{etat.dauphinPriseDistance ? <p className="text-xs text-slate-400">{texte("Déjà utilisé.", "Already used.")}</p> : etat.statistiques.popularite >= REGLAGES_DAUPHIN.seuilPopularitePriseDistance ? <p className="text-xs text-slate-400">{texte("Indisponible : popularité pas assez basse.", "Unavailable: popularity is not low enough.")}</p> : null}</div>
      <div className="rounded-xl border border-white/10 p-3"><b className="text-light">{texte("Annonce et procédure", "Announcement and procedure")}</b><p className="text-xs text-slate-300">{afficherProcedure(validation?.procedure)}: {validation?.ok ? texte("conditions remplies", "requirements met") : texte("conditions pas encore remplies", "requirements not yet met")} · {texte("score estimé", "estimated score")} {scoreDauphin(etat).toFixed(1)}%</p><Button variante="secondaire" disabled={etat.dauphinAnnoncee} onClick={() => agir(annonceDauphin(etat))}>{texte("Annoncer le dauphin", "Announce successor")}</Button>{etat.dauphinAnnoncee && <><Button variante="secondaire" disabled={!scrutinAtteint} onClick={() => { const resultat = resoudreElectionDauphin(etat); if (resultat.ok) { const next = resultat.etat; appliquer(next); setMessage(raisonLisible(resultat.raison)); if (!next.fin) onFermer(); } else { if (resultat.etat !== etat) appliquer(resultat.etat); setMessage(raisonLisible(resultat.raison)); } }}>{texte("Procéder au vote de succession", "Hold succession vote")}</Button>{!scrutinAtteint && <p className="text-xs text-slate-400">{texte("Vote indisponible avant le scrutin prévu.", "The vote is unavailable before its scheduled date.")}</p>}</>}</div>
      {etat.dauphinAnnoncee && (etat.vivier ?? []).filter((c) => c.id !== candidat.id && c.statutRival && c.statutRival !== "se_rallie" && c.statutRival !== "compense" && c.statutRival !== "retire").map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 p-2"><span className="text-xs text-light">{r.nom} · {r.statutRival}</span>{(["poste", "ambassade", "promesse"] as const).map((type) => <Button key={type} variante="secondaire" disabled={etat.capitalPolitique < (type === "poste" ? REGLAGES_DAUPHIN.coutPosteRival : type === "ambassade" ? REGLAGES_DAUPHIN.coutAmbassadeRival : REGLAGES_DAUPHIN.coutPromesseRival)} onClick={() => agir(compenserRival(etat, r.id, type))}>{type === "poste" ? texte(`Poste · ${REGLAGES_DAUPHIN.coutPosteRival}`, `Office · ${REGLAGES_DAUPHIN.coutPosteRival}`) : type === "ambassade" ? texte(`Ambassade · ${REGLAGES_DAUPHIN.coutAmbassadeRival}`, `Embassy · ${REGLAGES_DAUPHIN.coutAmbassadeRival}`) : texte(`Promesse · ${REGLAGES_DAUPHIN.coutPromesseRival}`, `Promise · ${REGLAGES_DAUPHIN.coutPromesseRival}`)}</Button>)}</div>)}
      {etat.dauphinPhase === "transition" && <div className="flex flex-col gap-2 rounded-xl border border-gold/30 p-3"><b className="text-light">{texte("Choix de transition", "Transition choices")}</b>{(["cooperer", "bloquer", "nominations", "sale_travail"] as const).map((c) => <Button key={c} variante="secondaire" disabled={Boolean(etat.dauphinTransitionChoix)} onClick={() => agir(choisirTransition(etat, c))}>{c === "cooperer" ? texte("Coopérer · héritage +5", "Cooperate · legacy +5") : c === "bloquer" ? texte("Bloquer · loyauté −20", "Block · loyalty −20") : c === "nominations" ? texte("Nominations de dernière minute", "Last-minute appointments") : texte("Faire le sale travail · loyauté +15, héritage −5", "Dirty work · loyalty +15, legacy −5")}</Button>)}</div>}
      {etat.dauphinPhase === "passation" && <div className="flex flex-col gap-2 rounded-xl border border-gold/30 p-3"><b className="text-light">{texte("Passation et dernier discours", "Handover and final address")}</b><p className="text-xs text-slate-300">{texte("La succession est prête. Choisissez le rôle public de l'ancien dirigeant.", "Succession is ready. Choose the former leader's public role.")}</p><select className="h-11 rounded-lg border border-white/10 bg-night px-3 text-light" value={roleAncien} onChange={(event) => setRoleAncien(event.target.value as AncienDirigeant["role"])}><option value="retraite">{texte("Retraite", "Retirement")}</option><option value="sage">{texte("Sage / conseiller", "Elder / adviser")}</option><option value="chef_parti">{texte("Chef du parti", "Party leader")}</option><option value="exil">{texte("Exil", "Exile")}</option></select><Button variante="secondaire" disabled={Boolean(etat.demandeAncienEnCours)} onClick={() => { const next = continuerAvecDauphin(etat, roleAncien); appliquer(next); onFermer(); }}>{texte("Achever la passation", "Complete handover")}</Button></div>}

    </>}
    {(etat.exigences ?? []).filter((e) => !e.resolue).map((e) => <div key={e.id} className="rounded-xl border border-white/10 p-3"><p className="text-sm text-light">{texteExigence(e.type, e.texte)}</p><p className="mt-1 text-xs text-slate-300">{texte("Accepter engage une clause et peut coûter du capital ; négocier tente un compromis ; refuser peut réduire la loyauté.", "Accepting creates a pact clause and may cost capital; negotiating attempts a compromise; refusing may reduce loyalty.")}</p><div className="mt-2 flex flex-wrap gap-2">{(["accepter", "negocier", "refuser"] as const).map((r) => <Button key={r} variante="secondaire" onClick={() => { const result = repondreExigence(etat, e.id, r); if (result.ok) appliquer(result.etat); setMessage(result.raison); }}>{r === "accepter" ? texte("Accepter", "Accept") : r === "negocier" ? texte("Négocier", "Negotiate") : texte("Refuser", "Refuse")}</Button>)}</div></div>)}
    {etat.demandeAncienEnCours && <section className="flex flex-col gap-2 rounded-xl border border-white/10 p-3"><b className="text-light">{texte("Pacte de transition", "Transition pact")}</b>{(etat.pacte ?? []).filter((c) => c.id === etat.demandeAncienEnCours).map((c) => <div key={c.id} className="flex items-center justify-between gap-2"><span className="text-xs text-slate-300">{c.promesse === "cooperer" ? texte("L’ancien dirigeant demande que la transition reste coopérative.", "The former leader requests a cooperative transition.") : c.promesse === "bloquer" ? texte("L’ancien dirigeant demande un droit de regard sur les décisions.", "The former leader requests a say in decisions.") : c.promesse === "nominations" ? texte("L’ancien dirigeant demande son mot à dire sur les nominations.", "The former leader requests a say in appointments.") : c.promesse === "sale_travail" ? texte("L’ancien dirigeant demande que les décisions difficiles soient prises pendant la transition.", "The former leader requests that difficult decisions be handled during the transition.") : c.promesse === "protection" ? texte("L’ancien dirigeant demande une protection personnelle.", "The former leader requests personal protection.") : c.promesse === "reforme" ? texte("L’ancien dirigeant demande le maintien de ses réformes.", "The former leader requests that their reforms be maintained.") : c.promesse === "poste" ? texte("L’ancien dirigeant demande un rôle politique.", "The former leader requests a political role.") : c.promesse === "famille" ? texte("L’ancien dirigeant demande la protection de sa famille.", "The former leader requests protection for their family.") : texte("L’ancien dirigeant demande un rôle de conseiller.", "The former leader requests an advisory role.")} · {c.respectee ? texte("respectée", "kept") : c.rompue ? texte("rompue", "broken") : texte("en attente", "pending")}</span>{!c.respectee && !c.rompue && <><Button variante="secondaire" onClick={() => appliquer(respecterClause(etat, c.id))}>{texte("Respecter", "Keep")}</Button><Button variante="secondaire" onClick={() => appliquer(rompreClause(etat, c.id))}>{texte("Rompre", "Break")}</Button></>}</div>)}</section>}
    {etat.dauphinRuptureEnCours && <p role="status" className="text-sm text-down">{texte("Un refus a provoqué une rupture avec le dauphin; choisissez et annoncez un autre candidat.", "Refusal broke the relationship with the successor; choose and announce another candidate.")}</p>}
    {message && <p role="status" className="text-xs text-gold">{message}</p>}
  </Card>;
}
