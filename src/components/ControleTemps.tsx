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
 * Contrôle de la simulation (disposition V4, corrections série 2, point B4).
 * ⏸ ▶ ⏩ l'un sous l'autre dans un cadre vertical. ▶ = 1 mois toutes les
 * 30 s, ⏩ = 1 mois toutes les 10 s. L'intervalle est géré avec un useRef :
 * chaque changement de mode recrée le timer, et il appelle `avancerTour`
 * (store) à chaque échéance.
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
    <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-card p-2">
      {boutons.map(({ mode: m, icone, libelle }) => {
        const actif = mode === m;
        return (
          <button
            key={m}
            type="button"
            onClick={() => onChanger(m)}
            aria-pressed={actif}
            aria-label={t(libelle)}
            className={`flex h-12 w-full items-center justify-center rounded-xl border transition ${
              actif
                ? 'border-gold bg-gold text-night'
                : 'border-white/10 bg-white/5 text-light hover:border-gold/60'
            }`}
          >
            <IconeImage nom={icone} taille={24} />
          </button>
        );
      })}
    </div>
  );
}
