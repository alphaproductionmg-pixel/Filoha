import { useTranslation } from 'react-i18next';
import { metaIndicateur } from '../ui/icones';
import { formaterDette, formaterMilliards } from '../utils/format';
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
 * Panneau Économie (étape 04 / corrections série 3, point A3). Croissance,
 * inflation, chômage, PIB, dette, chacun avec sa variation du mois et ses
 * causes. Toutes les valeurs sont formatées (virgule, unités) :
 * « Croissance 3,8 % ▲ +0,1 », « Inflation 8,4 % », « Chômage 2,0 % »,
 * « PIB 19,0 Md $ », « Dette 47,7 % du PIB (9,06 Md $) ».
 */
export default function PanneauEconomie({ stats, changements, langue, onFermer }: ProprietesPanneauEconomie) {
  const { t } = useTranslation();
  const parCle = new Map(changements.map((c) => [c.cle, c]));
  const lignes: LigneIndicateur[] = CLES.map((cle) => {
    const meta = metaIndicateur(cle);
    const changement = parCle.get(cle);
    const ligne: LigneIndicateur = {
      cle,
      libelle: meta?.étiquette ?? `indicateurs.${cle}`,
      valeur: stats[cle as keyof Statistiques] as number,
      delta: changement?.delta,
      causes: changement?.causes,
    };
    if (cle === 'croissance' || cle === 'inflation' || cle === 'chomage') {
      ligne.formatage = 'pourcent';
    } else if (cle === 'pib') {
      ligne.formatage = 'milliards';
      ligne.uniteVariation = 'milliards';
    } else if (cle === 'dette') {
      // Dette : % du PIB + montant en milliards (point A3).
      const dettePourcentPib = (stats.dette / stats.pibNominal) * 100;
      ligne.texteValeur = `${formaterDette(dettePourcentPib, langue)} (${formaterMilliards(stats.dette, langue)})`;
      ligne.uniteVariation = 'milliards';
    }
    return ligne;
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
