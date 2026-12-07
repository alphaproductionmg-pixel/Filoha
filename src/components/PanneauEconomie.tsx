import { useTranslation } from 'react-i18next';
import { metaIndicateur } from '../ui/icones';
import type { ChangementStat, Langue, Statistiques } from '../engine/types';
import PanneauIndicateurs, { type LigneIndicateur } from './PanneauIndicateurs';

interface ProprietesPanneauEconomie {
  /** Statistiques du mois. */
  stats: Statistiques;
  /** Changements du mois (pour variations et causes). */
  changements: ChangementStat[];
  /** Langue de formatage. */
  langue: Langue;
  /** Action fermeture. */
  onFermer: () => void;
}

/** Clés des indicateurs économiques du panneau. */
const CLES = ['croissance', 'inflation', 'chomage', 'pib', 'dette'];

/**
 * Panneau Économie (étape 04 / corrections série 2, point A2). Croissance,
 * inflation, chômage, PIB, dette, chacun avec sa variation et ses causes.
 */
export default function PanneauEconomie({ stats, changements, langue, onFermer }: ProprietesPanneauEconomie) {
  const { t } = useTranslation();
  const parCle = new Map(changements.map((c) => [c.cle, c]));
  const lignes: LigneIndicateur[] = CLES.map((cle) => {
    const meta = metaIndicateur(cle);
    const changement = parCle.get(cle);
    return {
      cle,
      libelle: meta?.étiquette ?? `indicateurs.${cle}`,
      valeur: stats[cle as keyof Statistiques] as number,
      delta: changement?.delta,
      causes: changement?.causes,
    };
  });

  return (
    <PanneauIndicateurs
      titre={t('panneaux.economie')}
      lignes={lignes}
      langue={langue}
      onFermer={onFermer}
    />
  );
}
