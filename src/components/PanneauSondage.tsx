import { useTranslation } from 'react-i18next';
import { BarChart3 } from 'lucide-react';
import { formaterIndice } from '../utils/format';
import type { Langue, SondageMensuel } from '../engine/types';
import Card from './Card';
import Button from './Button';

interface ProprietesPanneauSondage {
  /** Sondage du mois. */
  sondage: SondageMensuel;
  /** 12 derniers sondages (du plus récent au plus ancien), pour la courbe. */
  historique: SondageMensuel[];
  /** Langue de formatage. */
  langue: Langue;
  /** Ferme le panneau. */
  onFermer: () => void;
}

/**
 * Panneau Sondages (étape 04, point 5 / corrections série 2, point D).
 * Affiche le chiffre du sondage, la marge, et la COURBE des 12 derniers
 * sondages. Ne reçoit PAS les statistiques réelles : la vraie popularité n'est
 * jamais révélée (le décalage avec la réalité est volontairement caché).
 */
export default function PanneauSondage({ sondage, historique, langue, onFermer }: ProprietesPanneauSondage) {
  const { t } = useTranslation();
  const { valeur, marge } = sondage;

  // Courbe des 12 derniers sondages (SVG simple).
  const points = historique.slice(0, 12);
  const largeur = 260;
  const hauteur = 80;
  const n = points.length;
  const coords =
    n > 0
      ? points.map((s, i) => {
          const x = n === 1 ? largeur / 2 : (i * largeur) / (n - 1);
          const y = hauteur - (Math.max(0, Math.min(100, s.valeur)) / 100) * hauteur;
          return { x, y };
        })
      : [];
  const chemin =
    coords.length > 1
      ? `M ${coords[0].x} ${coords[0].y} ` +
        coords.slice(1).map((c) => `L ${c.x} ${c.y}`).join(' ')
      : '';

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <BarChart3 size={18} aria-hidden />
          {t('sondage.titre')}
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

      <div className="rounded-xl bg-white/5 p-3">
        <p className="text-xs text-slate-400">{t('sondage.chiffre')}</p>
        <p className="font-titre text-3xl font-bold text-light">
          {formaterIndice(valeur, langue)}
          <span className="text-sm font-normal text-slate-400"> %</span>
        </p>
        <p className="mt-1 text-xs text-slate-400">{t('sondage.marge', { marge: formaterIndice(marge, langue) })}</p>
      </div>

      <div className="rounded-xl bg-white/5 p-3">
        <p className="mb-1 text-xs text-slate-400">{t('sondage.courbe')}</p>
        {n > 0 ? (
          <svg viewBox={`0 0 ${largeur} ${hauteur}`} className="w-full" role="img" aria-label={t('sondage.courbe')}>
            <path d={chemin} fill="none" stroke="#f5c518" strokeWidth={2} />
            {coords.map((c, i) => (
              <circle key={i} cx={c.x} cy={c.y} r={2.5} fill="#f5c518" />
            ))}
          </svg>
        ) : (
          <p className="text-xs text-slate-500">{t('sondage.courbe_vide')}</p>
        )}
      </div>

      <p className="text-xs text-slate-400">{t('sondage.explication')}</p>

      <Button variante="secondaire" onClick={onFermer}>
        {t('panneau.fermer')}
      </Button>
    </Card>
  );
}
