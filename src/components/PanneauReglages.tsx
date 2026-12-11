import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Settings } from 'lucide-react';
import Card from './Card';
import Button from './Button';

interface ProprietesPanneauReglages {
  langue: 'fr' | 'en';
  onChangerLangue: (langue: 'fr' | 'en') => void;
  onReprendre: () => void;
  onSauvegarder: () => void;
  onCharger: () => void;
  onMenuPrincipal: () => void;
  sauvegardeReussie?: boolean;
  onEffacerMessageSauvegarde?: () => void;
  onFermer: () => void;
}

/** Menu pause ouvert depuis le bouton ⚙️ ; le temps est déjà arrêté à l'ouverture. */
export default function PanneauReglages({
  langue,
  onChangerLangue,
  onReprendre,
  onSauvegarder,
  onCharger,
  onMenuPrincipal,
  sauvegardeReussie = false,
  onEffacerMessageSauvegarde,
  onFermer,
}: ProprietesPanneauReglages) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!sauvegardeReussie) return undefined;
    const minuterie = window.setTimeout(() => onEffacerMessageSauvegarde?.(), 2000);
    return () => window.clearTimeout(minuterie);
  }, [sauvegardeReussie, onEffacerMessageSauvegarde]);
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <Settings size={18} aria-hidden />{t('bande.regler')}
        </h2>
        <button type="button" onClick={onFermer} className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light" aria-label={t('panneau.fermer')}>
          <X size={18} aria-hidden />
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-slate-200">{t('parametres.langue')}</span>
        <div className="flex gap-2">
          <Button variante={langue === 'fr' ? 'primaire' : 'secondaire'} onClick={() => onChangerLangue('fr')}>{t('parametres.francais')}</Button>
          <Button variante={langue === 'en' ? 'primaire' : 'secondaire'} onClick={() => onChangerLangue('en')}>{t('parametres.anglais')}</Button>
        </div>
      </div>
      {sauvegardeReussie && <p role="status" className="text-sm text-up">{t('sauvegarde.succes')}</p>}
      <div className="flex flex-col gap-2 border-t border-white/10 pt-2">
        <Button onClick={onReprendre}>{t('sauvegarde.reprendre')}</Button>
        <Button variante="secondaire" onClick={onSauvegarder}>{t('sauvegarde.sauvegarder')}</Button>
        <Button variante="secondaire" onClick={onCharger}>{t('sauvegarde.charger_une_partie')}</Button>
        <Button variante="secondaire" onClick={onMenuPrincipal}>{t('sauvegarde.menu_principal')}</Button>
      </div>
    </Card>
  );
}
