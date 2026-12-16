import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import Card from './Card';
import Button from './Button';
import IconeImage from './IconeImage';
import { iconeBouton } from '../ui/icones';

interface ProprietesPanneauAge {
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau Âge (colonne gauche, corrections série 2, point A4.7). Panneau
 * grisé et verrouillé : « Pas encore disponible » (pas de date, pas de promesse).
 */
export default function PanneauAge({ onFermer }: ProprietesPanneauAge) {
  const { t } = useTranslation();
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <IconeImage nom={iconeBouton('gauche_age')} taille={24} />
          {t('gauche.age')}
        </h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          ✕
        </button>
      </div>
      <div className="flex flex-col items-center gap-2 rounded-xl bg-slate-800/50 p-4">
        <Lock size={24} className="text-slate-500" aria-hidden />
        <p className="font-titre text-sm font-semibold text-gold-clair">
          {t('panneau.pas_encore_disponible')}
        </p>
      </div>
      <Button variante="secondaire" onClick={onFermer}>
        {t('panneau.fermer')}
      </Button>
    </Card>
  );
}
