import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Avatar from '../components/Avatar';
import BarreStat from '../components/BarreStat';
import BarrePopularite from '../components/BarrePopularite';
import Bandeau from '../components/Bandeau';
import Briefing from '../components/Briefing';
import CapitalPolitique from '../components/CapitalPolitique';
import ControleTemps, { type ModeTemps } from '../components/ControleTemps';
import BoutonV4 from '../components/BoutonV4';
import Card from '../components/Card';
import PanneauAge from '../components/PanneauAge';
import PanneauDate from '../components/PanneauDate';
import PanneauEconomie from '../components/PanneauEconomie';
import PanneauSociete from '../components/PanneauSociete';
import PanneauSondage from '../components/PanneauSondage';
import PanneauTresor from '../components/PanneauTresor';
import PanneauRapport12 from '../components/PanneauRapport12';
import PanneauReglages from '../components/PanneauReglages';
import { boutonsPourZone } from '../ui/disposition';
import { iconeBouton } from '../ui/icones';
import { BRIEFING_ALERTES_TRESOR_MOIS } from '../engine/constants';
import type { RapportMensuel } from '../engine/types';
import { useJeuStore } from '../store/gameStore';

/**
 * Écran principal de la partie (disposition V4, corrections série 2).
 * UN SEUL écran fixe (hauteur = écran, pas de défilement) : barre du haut (4
 * barres sur une ligne), bande, colonne gauche, colonne droite, centre
 * (président), 4 gros + 6 petits boutons. Les panneaux s'ouvrent en fenêtre
 * par-dessus l'écran (avec ✕). Pause automatique en cas d'alerte.
 */
export default function EcranPrincipal() {
  const { t, i18n } = useTranslation();
  const langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const partie = useJeuStore((etat) => etat.partie);
  const rapport = useJeuStore((etat) => etat.rapport);
  const rapports = useJeuStore((etat) => etat.rapports);
  const faireDiscours = useJeuStore((etat) => etat.faireDiscours);
  const quitterPartie = useJeuStore((etat) => etat.quitterPartie);
  const [modeTemps, setModeTemps] = useState<ModeTemps>('pause');
  const [panneau, setPanneau] = useState<string | null>(null);
  const briefingLu = useRef(false);

  // Changement du mois pour un indicateur (du rapport).
  const changementPour = useMemo(() => {
    const map = new Map<string, RapportMensuel['changements'][number]>();
    for (const c of rapport?.changements ?? []) map.set(c.cle, c);
    return map;
  }, [rapport]);

  // Alerte active : alerte rouge (briefing), risque coup d'État/révolution,
  // ou Trésor sous 1 mois de dépenses (pause automatique, point A4.2).
  const alerteActive = useMemo(() => {
    if (!rapport) return false;
    const tresor = changementPour.get('tresor');
    const tresorSous =
      tresor !== undefined &&
      rapport.finances.depenses > 0 &&
      tresor.nouveau < rapport.finances.depenses * BRIEFING_ALERTES_TRESOR_MOIS;
    return (
      rapport.risques.coupDetat ||
      rapport.risques.revolution ||
      rapport.finances.criseMarches ||
      tresorSous
    );
  }, [rapport, changementPour]);

  // Pause automatique + briefing ouvert en cas d'alerte ; réinitialisation du
  // marqueur « briefing lu » à chaque nouveau rapport.
  useEffect(() => {
    if (!rapport) return;
    briefingLu.current = false;
    if (alerteActive) {
      setModeTemps('pause');
      setPanneau('briefing');
    }
  }, [rapport, alerteActive]);

  // Au démarrage : le briefing s'ouvre (mois 1).
  useEffect(() => {
    if (rapport && !briefingLu.current) {
      setPanneau((cur) => cur ?? 'briefing');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!partie || !rapport) {
    return null;
  }

  const stats = partie.statistiques;
  const zone = (z: string) => boutonsPourZone(z as never);
  const barres = zone('barreHaut');
  const droite = zone('colonneDroite');
  const gauche = zone('colonneGauche');
  const gros = zone('basGrosBoutons');
  const petits = zone('basPetitsBoutons');

  // Ouvre le panneau d'un bouton (ou ferme si déjà ouvert).
  const ouvrirPanneau = (panneauCible: string | null) => {
    if (panneauCible === null) return; // verrouillé ou sans panneau
    setPanneau((cur) => (cur === panneauCible ? null : panneauCible));
  };

  // Toucher Dossiers : marque le briefing comme lu (pastille disparaît).
  const ouvrirDossiers = () => {
    briefingLu.current = true;
    setPanneau((cur) => (cur === 'dossiers' ? null : 'dossiers'));
  };

  const changerLangue = (l: 'fr' | 'en') => i18n.changeLanguage(l);

  // Pastille « ! » rouge sur Dossiers : briefing à lire (pas d'alerte ouverte).
  const pastilleDossiers = !briefingLu.current && !alerteActive;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-night">
      {/* Conteneur principal (pas de défilement : un seul écran). */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-2 overflow-hidden px-2 py-2">
        {/* 1. Barre du haut : 4 barres sur une seule ligne. */}
        <div className="grid grid-cols-4 gap-1.5">
          {barres.map((b) => {
            if (b.id === 'barre_tresor') {
              const c = changementPour.get('tresor');
              return (
                <BarreStat
                  key={b.id}
                  icone={iconeBouton(b.iconeCle)}
                  libelle={b.libelle}
                  valeur={stats.tresor}
                  unite="milliards"
                  delta={c?.delta}
                  uniteVariation="milliards"
                  positif={(c?.delta ?? 0) >= 0}
                  actif={panneau === 'tresor'}
                  onClick={() => ouvrirPanneau(b.panneau)}
                  langue={langue}
                />
              );
            }
            if (b.id === 'barre_sante') {
              return (
                <BarreStat
                  key={b.id}
                  icone={iconeBouton(b.iconeCle)}
                  libelle={b.libelle}
                  valeur={stats.sante}
                  unite="indice"
                  verrouille
                  langue={langue}
                />
              );
            }
            if (b.id === 'barre_popularite') {
              return (
                <BarrePopularite
                  key={b.id}
                  sondage={rapport.sondage}
                  actif={panneau === 'sondage'}
                  onClick={() => ouvrirPanneau(b.panneau)}
                  langue={langue}
                />
              );
            }
            // Capital politique.
            return (
              <BarreStat
                key={b.id}
                icone={iconeBouton(b.iconeCle)}
                libelle={b.libelle}
                valeur={partie.capitalPolitique}
                unite="indice"
                positif
                actif={panneau === 'capital'}
                onClick={() => ouvrirPanneau(b.panneau)}
                langue={langue}
              />
            );
          })}
        </div>

        {/* 2. Bande. */}
        <Bandeau
          partie={{
            president: partie.president,
            pays: partie.pays,
            date: partie.date,
          }}
          dureeMandat={partie.pays.duree_mandat}
          regime={partie.pays.regime}
          onOuvrirDate={() => setPanneau('date')}
          onOuvrirReglages={() => setPanneau('regler')}
        />

        {/* 3 + 4. Colonne gauche / droite. */}
        <div className="grid grid-cols-2 gap-1.5">
          {/* Colonne gauche : âge (bouton), puis PAR MOIS et le contrôle temps
              empilés dans un cadre vertical (éléments fixes, hors tableau des boutons). */}
          <div className="flex flex-col gap-1.5">
            {gauche.map((b) => (
              <BoutonV4
                key={b.id}
                icone={iconeBouton(b.iconeCle)}
                libelle={t(b.libelle)}
                verrouille={b.statut === 'verrouille'}
                actif={panneau === b.panneau}
                onClick={() => ouvrirPanneau(b.panneau)}
              />
            ))}
            <BoutonV4
              icone={iconeBouton('gauche_parmois')}
              libelle={t('gauche.parmois')}
              actif={panneau === 'tresor'}
              onClick={() => ouvrirPanneau('tresor')}
            />
            <ControleTemps mode={modeTemps} onChanger={setModeTemps} />
          </div>

          {/* Colonne droite. */}
          <div className="flex flex-col gap-1.5">
            {droite.map((b) => (
              <BoutonV4
                key={b.id}
                icone={iconeBouton(b.iconeCle)}
                libelle={t(b.libelle)}
                verrouille={b.statut === 'verrouille'}
                actif={panneau === b.panneau}
                onClick={() => ouvrirPanneau(b.panneau)}
              />
            ))}
          </div>
        </div>

        {/* 5. Centre : le président (Avatar plus grand). */}
        <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl border border-gold/30 bg-gradient-to-b from-card to-bg p-2">
          <Avatar id={partie.president.avatar} taille={72} />
          <span className="font-titre text-sm font-bold text-light">{partie.president.nom}</span>
          <span className="text-[11px] text-slate-400">{partie.pays.nom[langue]}</span>
        </div>

        {/* 6. Bas : gros boutons sur une ligne. */}
        <div className="grid grid-cols-4 gap-1.5">
          {gros.map((b) => (
            <BoutonV4
              key={b.id}
              icone={iconeBouton(b.iconeCle)}
              libelle={t(b.libelle)}
              verrouille={b.statut === 'verrouille'}
              actif={panneau === b.panneau}
              pastille={b.id === 'gros_dossiers' && pastilleDossiers}
              onClick={b.id === 'gros_dossiers' ? ouvrirDossiers : () => ouvrirPanneau(b.panneau)}
            />
          ))}
        </div>

        {/* 7. Bas : petits boutons sur une ligne (MAJUSCULES). */}
        <div className="grid grid-cols-6 gap-1">
          {petits.map((b) => (
            <BoutonV4
              key={b.id}
              icone={iconeBouton(b.iconeCle)}
              libelle={t(b.libelle)}
              verrouille={b.statut === 'verrouille'}
              actif={panneau === b.panneau}
              majuscules
              onClick={() => ouvrirPanneau(b.panneau)}
            />
          ))}
        </div>
      </div>

      {/* Panneau ouvert : fenêtre par-dessus l'écran (avec ✕). */}
      {panneau && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-3">
          <div className="w-full max-w-sm">
            {panneau === 'tresor' && (
              <PanneauTresor
                finances={rapport.finances}
                changementDette={changementPour.get('dette')}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'capital' && (
              <Card className="flex flex-col gap-3">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setPanneau(null)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
                    aria-label={t('panneau.fermer')}
                  >
                    ✕
                  </button>
                </div>
                <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
              </Card>
            )}
            {panneau === 'sondage' && (
              <PanneauSondage
                sondage={rapport.sondage}
                historique={rapports.map((r) => r.sondage)}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'economie' && (
              <PanneauEconomie
                stats={stats}
                changements={rapport.changements}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'societe' && (
              <PanneauSociete
                stats={stats}
                changements={rapport.changements}
                langue={langue}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'dossiers' && (
              <div className="flex flex-col gap-3">
                <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
                <PanneauRapport12
                  rapports={rapports}
                  langue={langue}
                  onFermer={() => setPanneau(null)}
                />
              </div>
            )}
            {panneau === 'briefing' && (
              <Briefing rapport={rapport} paysId={partie.pays.id} onFermer={() => setPanneau(null)} />
            )}
            {panneau === 'age' && <PanneauAge onFermer={() => setPanneau(null)} />}
            {panneau === 'date' && (
              <PanneauDate
                date={partie.date}
                dureeMandat={partie.pays.duree_mandat}
                tour={partie.tour}
                onFermer={() => setPanneau(null)}
              />
            )}
            {panneau === 'regler' && (
              <PanneauReglages
                langue={langue}
                onChangerLangue={changerLangue}
                onQuitter={quitterPartie}
                onFermer={() => setPanneau(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
