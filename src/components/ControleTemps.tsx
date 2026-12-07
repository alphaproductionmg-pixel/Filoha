import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pause, Play, FastForward } from 'lucide-react';
import { TEMPS_ACCELERE_SECONDES, TEMPS_PAUSE, TEMPS_UN_MOIS_SECONDES } from '../engine/constants';
import { useJeuStore } from '../store/gameStore';

/** États du bouton temporel : pause, lecture normale, lecture accélérée. */
export type ModeTemps = 'pause' | 'normal' | 'accelere';

interface ProprietesControleTemps {
  /** Mode actuel. */
  mode: ModeTemps;
  /** Change le mode (appuie sur ⏸ / ▶ / ⏩). */
  onChanger: (mode: ModeTemps) => void;
}

/**
 * Contrôle de la simulation (étape 04, point 2).
 * ⏸ Pause (TEMPS_PAUSE = 0), ▶ un mois toutes les 30 s, ⏩ un mois toutes les
 * 10 s. L'intervalle est géré avec un useRef : chaque changement de mode
 * recrée le timer, et il appelle `avancerTour` (store) à chaque échéance.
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
    // Correction A2 : les constantes sont en secondes, setInterval attend des
    // millisecondes (30 s = 30 000 ms ; sans le ×1000 un mois passait en
    // 30 ms, d'où le « temps 1000× trop vite »).
    const intervalle =
      mode === 'accelere' ? TEMPS_ACCELERE_SECONDES : TEMPS_UN_MOIS_SECONDES;
    const intervalleMs = intervalle * 1000;
    timer.current = setInterval(() => avancerRef.current(), intervalleMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [mode]);

  const boutons: { mode: ModeTemps; icone: typeof Pause; libelle: string }[] = [
    { mode: 'pause', icone: Pause, libelle: 'temps.pause' },
    { mode: 'normal', icone: Play, libelle: 'temps.jouer' },
    { mode: 'accelere', icone: FastForward, libelle: 'temps.accelerer' },
  ];

  return (
    <div className="flex items-center gap-2">
      {boutons.map(({ mode: m, icone: Icone, libelle }) => {
        const actif = mode === m;
        return (
          <button
            key={m}
            type="button"
            onClick={() => onChanger(m)}
            aria-pressed={actif}
            aria-label={t(libelle)}
            className={`flex h-12 w-12 items-center justify-center rounded-xl border transition ${
              actif
                ? 'border-gold bg-gold text-night'
                : 'border-white/10 bg-card text-light hover:border-gold/60'
            }`}
          >
            <Icone size={20} aria-hidden />
          </button>
        );
      })}
      <span className="ml-2 text-xs text-slate-400">
        {mode === 'pause' && t('temps.pause_affiche')}
        {mode === 'normal' && t('temps.normal_affiche', { sec: TEMPS_UN_MOIS_SECONDES })}
        {mode === 'accelere' && t('temps.acceler_affiche', { sec: TEMPS_ACCELERE_SECONDES })}
      </span>
    </div>
  );
}

/** Valeur du timeout de pause (0 = pas d'intervalle). */
export const DEPAUSE_INTERVALLE = TEMPS_PAUSE;
