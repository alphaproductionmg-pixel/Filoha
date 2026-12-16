import { useTranslation } from 'react-i18next';
import { X, Wallet } from 'lucide-react';
import {
  formaterDette,
  formaterMilliards,
  formaterPourcent,
  formaterVariationMilliards,
} from '../utils/format';
import type { ChangementStat, FinancesMois, Langue } from '../engine/types';
import Card from './Card';
import CausesListe from './CausesListe';

interface ProprietesPanneauTresor {
  /** Finances du mois. */
  finances: FinancesMois;
  /** Changement de la dette du mois (pour les causes). */
  changementDette?: ChangementStat;
  /** Langue de formatage. */
  langue: Langue;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Panneau Trésor (étape 04 / corrections série 2, point A2). Recettes,
 * dépenses (dont intérêts), solde, dette en % du PIB (avec ses causes), et le
 * taux d'intérêt. Ouvert par la barre Trésor et le cadre PAR MOIS.
 */
export default function PanneauTresor({ finances, changementDette, langue, onFermer }: ProprietesPanneauTresor) {
  const { t } = useTranslation();
  return (
    <Card className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <Wallet size={18} aria-hidden />
          {t('barre.tresor')}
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
        <Ligne libelle={'ecran.recettes'} valeur={formaterMilliards(finances.recettes, langue)} />
        <Ligne libelle={'ecran.depenses'} valeur={formaterMilliards(finances.depenses, langue)} />
        <Ligne
          libelle={'ecran.solde'}
          valeur={formaterMilliards(finances.solde, langue)}
          couleur={finances.solde >= 0 ? 'text-up' : 'text-down'}
        />
        <div className="rounded-xl bg-white/5 p-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-200">{t('indicateurs.dette')}</span>
            <span className="flex items-baseline gap-2">
              <span className="font-titre text-sm font-bold text-light">
                {formaterDette(finances.dettePourcentPib, langue)}
              </span>
              {changementDette && changementDette.delta !== 0 && (
                <span
                  className={`text-xs font-bold ${changementDette.delta > 0 ? 'text-up' : 'text-down'}`}
                >
                  {formaterVariationMilliards(changementDette.delta, langue)}
                </span>
              )}
            </span>
          </div>
          {changementDette && changementDette.causes.length > 0 && (
            <div className="mt-1">
              <CausesListe causes={changementDette.causes} langue={langue} />
            </div>
          )}
        </div>
        <Ligne
          libelle={'ecran.taux_interet'}
          valeur={formaterPourcent(finances.tauxInteret, langue)}
        />
      </div>
    </Card>
  );
}

/** Ligne simple (libellé + valeur) d'un panneau. */
function Ligne({ libelle, valeur, couleur = 'text-light' }: { libelle: string; valeur: string; couleur?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl bg-white/5 p-2">
      <span className="text-sm font-semibold text-slate-200">{t(libelle)}</span>
      <span className={`font-titre text-sm font-bold ${couleur}`}>{valeur}</span>
    </div>
  );
}
