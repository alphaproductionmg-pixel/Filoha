import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import BarrePopularite from '../components/BarrePopularite';
import Bandeau from '../components/Bandeau';
import Briefing from '../components/Briefing';
import CapitalPolitique from '../components/CapitalPolitique';
import ControleTemps, { type ModeTemps } from '../components/ControleTemps';
import Indicateur from '../components/Indicateur';
import PanneauDetail from '../components/PanneauDetail';
import PanneauSondage from '../components/PanneauSondage';
import Card from '../components/Card';
import { INDICATEURS } from '../engine/icones';
import { ACTION_DISCOURS_NATION, depenserCapital } from '../engine/capital';
import { coutAction, DISCOURS_EFFETS_DELAI_MOIS, DISCOURS_EFFETS_POPULARITE } from '../engine/constants';
import type { EffetDiffere, RapportMensuel, Statistiques } from '../engine/types';
import { useJeuStore } from '../store/gameStore';

/**
 * Écran principal de la partie (étape 04, points 1, 2, 3, 5, 6, 7).
 * Assemble : bandeau, barre popularité (sondage), indicateurs, contrôle
 * temporel, capital politique, briefing, et panneau détail / sondages.
 */
export default function EcranPrincipal() {
  const { t } = useTranslation();
  const partie = useJeuStore((etat) => etat.partie);
  const rapport = useJeuStore((etat) => etat.rapport);
  const avancerTour = useJeuStore((etat) => etat.avancerTour);
  const [modeTemps, setModeTemps] = useState<ModeTemps>('pause');
  const [indicateurSelectionne, setIndicateurSelectionne] = useState<string | null>(null);
  const [sondageOuvert, setSondageOuvert] = useState(false);

  // Changement du mois pour un indicateur (du rapport).
  const changementPour = useMemo(() => {
    const map = new Map<string, RapportMensuel['changements'][number]>();
    for (const c of rapport?.changements ?? []) map.set(c.cle, c);
    return map;
  }, [rapport]);

  if (!partie) {
    return null;
  }

  const metaSelec = indicateurSelectionne
    ? INDICATEURS.find((ind) => ind.cle === indicateurSelectionne) ?? null
    : null;
  const changementSelec = indicateurSelectionne
    ? changementPour.get(indicateurSelectionne)
    : undefined;

  // Action « Discours à la nation » : dépense du capital + effet différé.
  const lancerDiscours = () => {
    const cout = coutAction(ACTION_DISCOURS_NATION);
    // Vérifie les conditions (coût et intervalle) via le module capital.
    const { accepte } = depenserCapital(partie, ACTION_DISCOURS_NATION);
    if (!accepte) return;
    // Programme un effet différé de +1 de popularité (appliqué par nextTurn
    // au mois d'échéance, avec effacement en 2 mois).
    const effet: EffetDiffere = {
      id: `discours-${partie.tour}`,
      effet: { cle: 'popularite', delta: DISCOURS_EFFETS_POPULARITE },
      delaiMois: DISCOURS_EFFETS_DELAI_MOIS,
      echeanceMois: partie.tour + DISCOURS_EFFETS_DELAI_MOIS,
      applique: false,
    };
    useJeuStore.setState((etat) => {
      if (!etat.partie) return etat;
      return {
        partie: {
          ...etat.partie,
          capitalPolitique: etat.partie.capitalPolitique - cout,
          dernierDiscoursMois: etat.partie.tour,
          effetsDifferes: [...etat.partie.effetsDifferes, effet],
        },
      };
    });
  };

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <Bandeau
        partie={{
          president: partie.president,
          pays: partie.pays,
          date: partie.date,
        }}
        onOuvrirSondages={() => setSondageOuvert(true)}
      />

      <BarrePopularite sondage={rapport?.sondage ?? { valeur: partie.statistiques.popularite, marge: 0 }} />

      <div className="grid grid-cols-3 gap-2">
        {INDICATEURS.map((meta) => {
          const changement = changementPour.get(meta.cle);
          return (
            <Indicateur
              key={meta.cle}
              meta={meta}
              valeur={partie.statistiques[meta.cle as keyof Statistiques] as number}
              delta={changement?.delta}
              selectionne={indicateurSelectionne === meta.cle}
              onSelect={() =>
                setIndicateurSelectionne((cur) => (cur === meta.cle ? null : meta.cle))
              }
            />
          );
        })}
      </div>

      <ControleTemps mode={modeTemps} onChanger={setModeTemps} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CapitalPolitique etat={partie} onDiscours={lancerDiscours} />
        <Briefing rapport={rapport!} />
      </div>

      {/* Panneau détail ou sondage */}
      {sondageOuvert && rapport && (
        <PanneauSondage
          sondage={rapport.sondage}
          stats={partie.statistiques}
          onFermer={() => setSondageOuvert(false)}
        />
      )}
      {!sondageOuvert && metaSelec && (
        <PanneauDetail
          meta={metaSelec}
          changement={changementSelec}
          onFermer={() => setIndicateurSelectionne(null)}
        />
      )}
      {!sondageOuvert && !metaSelec && (
        <Card className="flex items-center justify-center p-6 text-center">
          <p className="text-sm text-slate-400">{t('ecran.panneau_instruction')}</p>
        </Card>
      )}

      {/* Bouton d'avancement manuel (au cas où) */}
      <button
        type="button"
        onClick={avancerTour}
        className="rounded-xl bg-white/5 p-2 text-xs text-slate-400 hover:bg-white/10"
      >
        {t('ecran.mois_suivant')}
      </button>
    </div>
  );
}
