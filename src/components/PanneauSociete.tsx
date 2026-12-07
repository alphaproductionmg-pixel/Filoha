import { useTranslation } from 'react-i18next';
import { metaIndicateur } from '../ui/icones';
import type { ChangementStat, Langue, Statistiques } from '../engine/types';
import PanneauIndicateurs, { type LigneIndicateur } from './PanneauIndicateurs';

interface ProprietesPanneauSociete {
  /** Statistiques du mois. */
  stats: Statistiques;
  /** Changements du mois (pour variations et causes). */
  changements: ChangementStat[];
  /** Langue de formatage. */
  langue: Langue;
  /** Action fermeture. */
  onFermer: () => void;
}

/** Clés des indicateurs sociaux du panneau (lecture seule). */
const CLES = [
  'sante',
  'education',
  'infrastructures',
  'environnement',
  'criminalite',
  'corruption',
  'liberte',
  'tensions',
  'stabilite',
];

/**
 * Panneau Société (étape 04 / corrections série 2, point A2). Santé, éducation,
 * infrastructures, environnement, criminalité, corruption, liberté, tensions,
 * stabilité. Lecture seule, avec les causes.
 */
export default function PanneauSociete({ stats, changements, langue, onFermer }: ProprietesPanneauSociete) {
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
      titre={t('panneaux.societe')}
      lignes={lignes}
      langue={langue}
      onFermer={onFermer}
    />
  );
}
