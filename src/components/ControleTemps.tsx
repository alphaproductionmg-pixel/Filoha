import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { TEMPS_ACCELERE_SECONDES, TEMPS_UN_MOIS_SECONDES } from '../engine/constants';
import { useJeuStore } from '../store/gameStore';
import { iconeBouton } from '../ui/icones';
import IconeImage from './IconeImage';

/** États du bouton temporel : pause, lecture normale, lecture accélérée. */
export type ModeTemps = 'pause' | 'normal' | 'accelere';

interface ProprietesControleTemps {
  /** Mode actuel. */
  mode: ModeTemps;
  /** Change le mode (appuie sur ⏸ / ▶ / ⏩). */
  onChanger: (mode: ModeTemps) => void;
}

/**
 * Contrôle de la simulation (style V5, étape 09B). Trois boutons or ⏸ ▶ ⏩.
 * ▶ = 1 mois toutes les 30 s, ⏩ = 1 mois toutes les 10 s. L'intervalle est
 * géré avec un useRef : chaque changement de mode recrée le timer, et il
 * appelle `avancerTour` (store) à chaque échéance.
 */
export default function ControleTemps({ mode, onChanger }: ProprietesControleTemps) {
  const { t } = useTranslation();
  const avancerTour = useJeuStore((etat) => etat.avancerTour);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Garde en vie la dernière action pour le timer.
  const avancerRef = useRef(avancerTour);
  avancerRef.current = avancerTour;

  useEffect(() => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
    if (mode === 'pause') return;
    // Les constantes sont en secondes ; setInterval attend des millisecondes.
    const intervalle =
      mode === 'accelere' ? TEMPS_ACCELERE_SECONDES : TEMPS_UN_MOIS_SECONDES;
    const intervalleMs = intervalle * 1000;
    timer.current = setInterval(() => avancerRef.current(), intervalleMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [mode]);

  const boutons: { mode: ModeTemps; icone: string; libelle: string }[] = [
    { mode: 'pause', icone: iconeBouton('temps_pause'), libelle: 'temps.pause' },
    { mode: 'normal', icone: iconeBouton('temps_jouer'), libelle: 'temps.jouer' },
    { mode: 'accelere', icone: iconeBouton('temps_accelerer'), libelle: 'temps.accelerer' },
  ];

  return (
    <div className="temps" role="group" aria-label={t('temps.controle')}>
      {boutons.map(({ mode: m, icone, libelle }) => {
        const actif = mode === m;
        return (
          <button
            key={m}
            type="button"
            onClick={() => onChanger(m)}
            aria-pressed={actif}
            aria-label={t(libelle)}
            className={`btn-rond ${actif ? 'on' : ''}`}
            style={actif ? { background: 'linear-gradient(#ffe27a,#ffbf2e)', color: '#5a3500' } : undefined}
          >
            <IconeImage nom={icone} taille={22} />
          </button>
        );
      })}
    </div>
  );
}
