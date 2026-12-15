import { useTranslation } from 'react-i18next';
import { metaIndicateur } from '../ui/icones';
import type { ChangementStat, Langue, NiveauDeJeu, Statistiques } from '../engine/types';
import type { Ministre } from '../engine/ministres';
import { indicateurAffiché } from '../engine/ministres';
import PanneauIndicateurs, { type LigneIndicateur } from './PanneauIndicateurs';

interface ProprietesPanneauSociete {
  /** Statistiques du mois. */
  stats: Statistiques;
  /** Changements du mois (pour variations et causes). */
  changements: ChangementStat[];
  /** Ministres du mois (pour l'embellissement des indicateurs, étape 08 §7). */
  ministres?: Record<string, Ministre>;
  /** Niveau de jeu (réaliste / découverte : l'embellissement ne s'applique
   *  pas en découverte, étape 08 point 7a). */
  niveauDeJeu: NiveauDeJeu;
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
 * Étape 08, point 7a : les indicateurs sante/education/infrastructures/
 * environnement/criminalite sont affichés via `indicateurAffiché` (embellissement
 * selon la loyauté du ministre ; valeur réelle en découverte).
 */
export default function PanneauSociete({ stats, changements, ministres, niveauDeJeu, langue, onFermer }: ProprietesPanneauSociete) {
  const { t } = useTranslation();
  const parCle = new Map(changements.map((c) => [c.cle, c]));
  const lignes: LigneIndicateur[] = CLES.map((cle) => {
    const meta = metaIndicateur(cle);
    const changement = parCle.get(cle);
    const valeurReelle = stats[cle as keyof Statistiques] as number;
    // Étape 08, point 7a : embellissement pour les 5 indicateurs gérés par
    // indicateurAffiché ; les autres (corruption, liberté, etc.) restent bruts.
    const valeur = (cle === 'sante' || cle === 'education' || cle === 'infrastructures' || cle === 'environnement' || cle === 'criminalite')
      ? indicateurAffiché(ministres, cle as 'sante' | 'education' | 'infrastructures' | 'environnement' | 'criminalite', valeurReelle, niveauDeJeu)
      : valeurReelle;
    return {
      cle,
      libelle: meta?.étiquette ?? `indicateurs.${cle}`,
      valeur,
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
