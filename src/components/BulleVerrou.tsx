import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ProprietesBulleVerrou {
  /** true tant que le message doit être affiché. */
  activé: boolean;
}

/**
 * Bulle flottante « Pas encore disponible » (corrections série 3, point A2).
 * `position: fixed` en bas de l'écran : le message n'est jamais inséré dans
 * le flux, donc il ne déplace ni les boutons ni les panneaux. Il disparaît
 * après 2 s. Utilisé par tous les boutons verrouillés de l'écran principal
 * (boutons V4, barre Santé) et par l'action verrouillée du panneau Capital.
 */
export default function BulleVerrou({ activé }: ProprietesBulleVerrou) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!activé) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2000);
    return () => clearTimeout(timer);
  }, [activé]);

  if (!visible) return null;
  return (
    <span
      role="status"
      className="fixed bottom-3 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-or/40 bg-ciel-milieu px-3 py-1.5 text-[11px] font-bold text-or-clair shadow-lg"
    >
      {t('panneau.pas_encore_disponible')}
    </span>
  );
}
