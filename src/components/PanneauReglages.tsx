import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Settings } from 'lucide-react';
import Card from './Card';
import Button from './Button';

interface ProprietesPanneauReglages {
  /** Langue actuelle. */
  langue: 'fr' | 'en';
  /** Change la langue. */
  onChangerLangue: (langue: 'fr' | 'en') => void;
  /** Quitter la partie (avec confirmation). */
  onQuitter: () => void;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau Réglages (⚙️, corrections série 2, point A4.6). Réglages existants
 * (langue) + « Quitter la partie » avec confirmation.
 */
export default function PanneauReglages({ langue, onChangerLangue, onQuitter, onFermer }: ProprietesPanneauReglages) {
  const { t } = useTranslation();
  const [confirme, setConfirme] = useState(false);

  const handleQuitter = () => {
    if (!confirme) {
      setConfirme(true);
      return;
    }
    onQuitter();
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <Settings size={18} aria-hidden />
          {t('bande.regler')}
        </h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-slate-200">{t('parametres.langue')}</span>
        <div className="flex gap-2">
          <Button
            variante={langue === 'fr' ? 'primaire' : 'secondaire'}
            onClick={() => onChangerLangue('fr')}
          >
            {t('parametres.francais')}
          </Button>
          <Button
            variante={langue === 'en' ? 'primaire' : 'secondaire'}
            onClick={() => onChangerLangue('en')}
          >
            {t('parametres.anglais')}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-white/10 pt-2">
        <Button variante="secondaire" onClick={handleQuitter}>
          {t('parametres.quitter_partie')}
        </Button>
        {confirme && (
          <p className="text-xs font-semibold text-gold-clair">{t('parametres.confirmer_quitter')}</p>
        )}
      </div>
    </Card>
  );
}
