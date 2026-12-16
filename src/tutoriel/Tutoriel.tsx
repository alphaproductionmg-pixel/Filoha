import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, X } from 'lucide-react';
import type { Langue } from '../engine/types';
import { TUTORIEL } from '../data/aide';
import { texteEcheance } from '../data/echeances';
import { conseillerParId } from '../data/apparence';
import { paysParId } from '../data/countries';
import { useParametresStore } from '../store/settingsStore';
import type { GameState } from '../engine/types';

interface ProprietesTutoriel {
  /** Pays concerné (pour {pays} et {echeance}). */
  paysId: string;
  /** État de la partie (pour la pause et les variables). */
  etat: GameState;
  /** Ouvre un panneau cible (id) après la fin du tutoriel. */
  onTerminer: () => void;
}

/**
 * Tutoriel de première partie (style V5, étape 09B §7C). Le conseiller
 * choisi guide le joueur sur 10 bulles. Chaque bulle a une `cible`
 * (id de bouton / zone dans disposition.ts) vers laquelle pointe la flèche,
 * un bouton « Suivant » et un bouton « Passer ». Le tutoriel met la partie en
 * pause. Les variables {conseiller}, {pays}, {echeance} sont remplacées.
 */
export default function Tutoriel({ paysId, onTerminer }: ProprietesTutoriel) {
  const { t, i18n } = useTranslation();
  const langue: Langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const conseillerId = useParametresStore((s) => s.conseiller);
  const marquerTutorielVu = useParametresStore((s) => s.marquerTutorielVu);
  const [index, setIndex] = useState(0);
  const [termine, setTermine] = useState(false);

  const conseiller = conseillerParId(conseillerId ?? '');
  const bulle = TUTORIEL[index];

  const texteRempli = (texte: { fr: string; en: string }): string => {
    const base = texte[langue];
    const nomPays = paysParId(paysId)?.nom[langue] ?? paysId;
    return base
      .replace(/\{conseiller\}/g, conseiller?.nom ?? '')
      .replace(/\{pays\}/g, nomPays)
      .replace(/\{echeance\}/g, texteEcheance(paysId, langue));
  };

  const terminer = () => {
    marquerTutorielVu();
    setTermine(true);
    onTerminer();
  };

  if (termine) {
    // Le tutoriel est terminé : il disparaît (le jeu reste visible).
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/50 p-3"
      data-testid="tutoriel"
    >
      <div className="flex w-full max-w-sm flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gris-texte">
            {t('tutoriel.progress', { n: index + 1, total: TUTORIEL.length })}
          </span>
          <button
            type="button"
            className="bulle-bouton"
            style={{ width: 36, height: 36, fontSize: 16 }}
            onClick={terminer}
            aria-label={t('tutoriel.passer')}
          >
            <X size={16} aria-hidden />
          </button>
        </div>

        {/* Conseiller + texte */}
        <div className="panneau flex flex-col gap-3 p-4">
          <div className="flex items-start gap-3">
            {conseiller && <img src={conseiller.image} alt={conseiller.nom} className="tutoriel-av" />}
            <p className="tutoriel-texte">{texteRempli(bulle.texte)}</p>
          </div>

          {/* Flèche vers la cible */}
          {bulle.cible && (
            <div className="tutoriel-cible" data-tuto={bulle.cible} data-testid={`tuto-cible-${bulle.cible}`}>
              <ArrowLeft size={20} className="tutoriel-fleche" aria-hidden />
              <span className="font-bold text-or">{t('tutoriel.cible', { cible: bulle.cible })}</span>
            </div>
          )}

          {/* Boutons */}
          <div className="flex gap-2">
            {index < TUTORIEL.length - 1 ? (
              <button type="button" className="btn-or suivant" onClick={() => setIndex((i) => i + 1)}>
                {t('tutoriel.suivant')}
              </button>
            ) : (
              <button type="button" className="btn-or suivant" onClick={terminer}>
                {t('tutoriel.commencer')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
