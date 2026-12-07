import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Landmark,
  Building,
  Coins,
  Users2,
  Users,
  PiggyBank,
  Wallet,
  Heart,
  HeartPulse,
  GraduationCap,
  Building2,
  Leaf,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Sword,
  Scale,
  type LucideIcon,
} from 'lucide-react';
import type { CategorieIndicateur, IndicateurMeta } from '../engine/icones';

/** Map des icônes Lucide par identifiant du registre (étape 04, point 1). */
const ICONES: Record<string, LucideIcon> = {
  Landmark,
  Building,
  TrendingUp,
  TrendingDown,
  Activity,
  Coins,
  Users2,
  Users,
  PiggyBank,
  Wallet,
  Heart,
  HeartPulse,
  GraduationCap,
  Building2,
  Leaf,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Sword,
  Scale,
};

/** Couleur de la catégorie d'un indicateur. */
const COULEUR_CATEGORIE: Record<CategorieIndicateur, string> = {
  economie: 'text-emerald-400',
  social: 'text-sky-400',
  politique: 'text-amber-400',
};

interface ProprietesIndicateur {
  /** Métadonnées du registre (icône, étiquette, catégorie). */
  meta: IndicateurMeta;
  /** Valeur à afficher. */
  valeur: number;
  /** Variation du mois (delta), pour l'indicateur de direction. */
  delta?: number;
  /** Défini l'indicateur comme sélectionné (panneau détail). */
  selectionne?: boolean;
  /** Action au survol/clic (ouvre le panneau détail). */
  onSelect?: () => void;
}

/**
 * Carte d'indicateur de l'écran principal (étape 04, point 1).
 * Icône + étiquette + valeur. La variation (delta) est affichée en couleur
 * (vert ↑ / rouge ↓) quand elle existe. Le clic ouvre le panneau détail.
 */
export default function Indicateur({
  meta,
  valeur,
  delta,
  selectionne,
  onSelect,
}: ProprietesIndicateur) {
  const { t } = useTranslation();
  const [survol, setSurvol] = useState(false);
  const Icone = ICONES[meta.icone] ?? Activity;
  const positif = (delta ?? 0) > 0;
  const variation = delta !== undefined && delta !== 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseEnter={() => setSurvol(true)}
      onMouseLeave={() => setSurvol(false)}
      aria-pressed={selectionne ?? false}
      className={`flex h-full flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${
        selectionne
          ? 'border-gold bg-gold/10'
          : survol
            ? 'border-white/20 bg-white/5'
            : 'border-white/10 bg-card'
      }`}
    >
      <div className="flex w-full items-center justify-between">
        <span className={`flex items-center gap-1.5 ${COULEUR_CATEGORIE[meta.categorie]}`}>
          <Icone size={18} aria-hidden />
          <span className="text-xs font-medium text-slate-300">
            {t(meta.étiquette)}
          </span>
        </span>
        {variation && (
          <span
            className={`flex items-center gap-0.5 text-xs font-bold ${
              positif ? 'text-up' : 'text-down'
            }`}
          >
            {positif ? <TrendingUp size={12} aria-hidden /> : <TrendingDown size={12} aria-hidden />}
            {delta! > 0 ? '+' : ''}
            {delta!.toFixed(1)}
          </span>
        )}
      </div>
      <span className="text-lg font-bold text-light">{valeur}</span>
    </button>
  );
}
