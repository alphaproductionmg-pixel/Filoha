import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Avatar from '../components/Avatar';
import BarreStat from '../components/BarreStat';
import BarrePopularite from '../components/BarrePopularite';
import Bandeau from '../components/Bandeau';
import Briefing from '../components/Briefing';
import CapitalPolitique from '../components/CapitalPolitique';
import ControleTemps, { type ModeTemps } from '../components/ControleTemps';
import BoutonV4 from '../components/BoutonV4';
import PanneauDetail from '../components/PanneauDetail';
import PanneauSondage from '../components/PanneauSondage';
import Card from '../components/Card';
import { INDICATEURS } from '../ui/icones';
import { boutonsPourZone, type ZoneEcran } from '../ui/disposition';
import { formaterMilliards } from '../utils/format';
import { TEMPS_UN_MOIS_SECONDES, TEMPS_ACCELERE_SECONDES } from '../engine/constants';
import type { RapportMensuel } from '../engine/types';
import { useJeuStore } from '../store/gameStore';

/**
 * Écran principal de la partie (corrections étape 04, disposition V4).
 * Assemble : barre du haut (4 barres), bande, colonne gauche, colonne droite,
 * centre (président), bas (4 gros + 6 petits boutons), et le panneau ouvert
 * (Capital / Briefing / indicateur / sondages).
 */
export default function EcranPrincipal() {
  const { t, i18n } = useTranslation();
  const langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const partie = useJeuStore((etat) => etat.partie);
  const rapport = useJeuStore((etat) => etat.rapport);
  const faireDiscours = useJeuStore((etat) => etat.faireDiscours);
  const [modeTemps, setModeTemps] = useState<ModeTemps>('pause');
  const [panneau, setPanneau] = useState<string | null>(null);

  // Changement du mois pour un indicateur (du rapport).
  const changementPour = useMemo(() => {
    const map = new Map<string, RapportMensuel['changements'][number]>();
    for (const c of rapport?.changements ?? []) map.set(c.cle, c);
    return map;
  }, [rapport]);

  if (!partie || !rapport) {
    return null;
  }

  const stats = partie.statistiques;
  const metaSelec = panneau
    ? INDICATEURS.find((ind) => ind.cle === panneau) ?? null
    : null;
  const changementSelec = panneau ? changementPour.get(panneau) : undefined;

  // Zones de la disposition (par identifiant, ordre fixe).
  const zone = (z: ZoneEcran) => boutonsPourZone(z);
  const barres = zone('barreHaut');
  const droite = zone('colonneDroite');
  const gros = zone('basGrosBoutons');
  const petits = zone('basPetitsBoutons');

  // Action d'un bouton actif : ouvre le panneau correspondant.
  const ouvrirPanneau = (id: string) => {
    setPanneau((cur) => (cur === id ? null : id));
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-2">
      {/* 1. Barre du haut : 4 barres. */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {barres.map((b) => {
          if (b.id === 'barre_tresor') {
            const c = changementPour.get('tresor');
            return (
              <BarreStat
                key={b.id}
                icone={b.icone}
                libelle={b.libelle}
                valeur={stats.tresor}
                unite="milliards"
                delta={c?.delta}
                positif={(c?.delta ?? 0) >= 0}
                langue={langue}
              />
            );
          }
          if (b.id === 'barre_sante') {
            return (
              <BarreStat
                key={b.id}
                icone={b.icone}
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
                sondage={rapport?.sondage ?? { valeur: stats.popularite, marge: 0 }}
              />
            );
          }
          // Capital politique.
          return (
            <BarreStat
              key={b.id}
              icone={b.icone}
              libelle={b.libelle}
              valeur={partie.capitalPolitique}
              unite="indice"
              positif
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
        onOuvrirSondages={() => ouvrirPanneau('sondage')}
      />

      {/* 3 + 4. Colonne gauche / droite. */}
      <div className="grid grid-cols-2 gap-2">
        {/* Colonne gauche. */}
        <div className="flex flex-col gap-2">
          <Card className="flex flex-col gap-2 p-3">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              {t('ecran.par_mois')}
            </span>
            <div className="flex flex-col gap-1 text-xs">
              <span className="flex items-center justify-between">
                <span className="text-slate-300">{t('ecran.recettes')}</span>
                <span className="font-semibold text-up">
                  {formaterMilliards(rapport?.finances.recettes ?? 0, langue)}
                </span>
              </span>
              <span className="flex items-center justify-between">
                <span className="text-slate-300">{t('ecran.depenses')}</span>
                <span className="font-semibold text-down">
                  {formaterMilliards(rapport?.finances.depenses ?? 0, langue)}
                </span>
              </span>
            </div>
          </Card>
          <ControleTemps mode={modeTemps} onChanger={setModeTemps} />
          <p className="text-center text-[10px] text-slate-500">
            {t('ecran.temps_mois', {
              normal: `${TEMPS_UN_MOIS_SECONDES} s`,
              accel: `${TEMPS_ACCELERE_SECONDES} s`,
            })}
          </p>
        </div>

        {/* Colonne droite. */}
        <div className="flex flex-col gap-2">
          {droite.map((b) => (
            <BoutonV4
              key={b.id}
              icone={b.icone}
              libelle={t(b.libelle)}
              verrouille={b.statut === 'verrouille'}
              actif={panneau === b.id}
              pastille={b.id !== 'droite_sondages'}
              onClick={() => ouvrirPanneau(b.id)}
            />
          ))}
        </div>
      </div>

      {/* 5. Centre : le président. */}
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-gold/30 bg-gradient-to-b from-card to-bg p-4">
        <Avatar id={partie.president.avatar} taille={96} />
        <span className="text-sm font-bold text-light">
          {partie.president.nom}
        </span>
        <span className="text-[11px] text-slate-400">
          {partie.pays.nom[langue]}
        </span>
      </div>

      {/* 6. Bas : gros boutons. */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {gros.map((b) => (
          <BoutonV4
            key={b.id}
            icone={b.icone}
            libelle={t(b.libelle)}
            verrouille={b.statut === 'verrouille'}
            actif={panneau === b.id}
            pastille={b.id !== 'gros_dossiers'}
            onClick={() => ouvrirPanneau(b.id)}
          />
        ))}
      </div>

      {/* 7. Bas : petits boutons. */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {petits.map((b) => (
          <BoutonV4
            key={b.id}
            icone={b.icone}
            libelle={t(b.libelle)}
            verrouille={b.statut === 'verrouille'}
            actif={panneau === b.id}
            pastille={b.id !== 'petits_economie'}
            onClick={() => ouvrirPanneau(b.id)}
          />
        ))}
      </div>

      {/* Panneau ouvert. */}
      {panneau === 'dossiers' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <CapitalPolitique etat={partie} onDiscours={faireDiscours} />
          <Briefing rapport={rapport} paysId={partie.pays.id} />
        </div>
      )}
      {panneau === 'sondage' && rapport && (
        <PanneauSondage
          sondage={rapport.sondage}
          stats={stats}
          onFermer={() => setPanneau(null)}
        />
      )}
      {metaSelec && (
        <PanneauDetail
          meta={metaSelec}
          changement={changementSelec}
          onFermer={() => setPanneau(null)}
        />
      )}
      {!panneau && (
        <Card className="flex items-center justify-center p-4 text-center">
          <p className="text-xs text-slate-400">{t('ecran.panneau_instruction')}</p>
        </Card>
      )}
    </div>
  );
}
