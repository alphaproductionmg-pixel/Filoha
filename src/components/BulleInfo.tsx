import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { COUTS_ACTIONS } from '../engine/constants';
import type { GameState, Langue } from '../engine/types';
import {
  AIDE_ACTIONS,
  AIDE_CAMPAIGNE,
  AIDE_GROUPES,
  AIDE_IMPOTS,
  AIDE_FINS,
  AIDE_PILIERS,
  AIDE_POSTES,
  AIDE_SEUILS,
  AIDE_STATS,
  type TexteAide,
} from '../data/aide';

/** Catégorie de contenu d'une bulle « i » (§7B). */
export type CategorieAide =
  | 'impots'
  | 'postes'
  | 'stats'
  | 'actions'
  | 'seuils'
  | 'groupes'
  | 'piliers'
  | 'fins'
  | 'campagne';

interface ProprietesBulleInfo {
  /** Catégorie de contenu. */
  categorie: CategorieAide;
  /** Clé dans la catégorie (ex. « tva » pour un impôt). */
  cle: string;
  /** Variante « plus » / « moins » pour les impôts et postes. */
  variante?: 'plus' | 'moins';
  /** État de la partie, pour les implications calculées (coût, Trésor…). */
  etat?: GameState | null;
  /** Langue d'affichage. */
  langue?: Langue;
  /** Taille de la bulle (défaut : normale). */
  petite?: boolean;
  /** Libellé alternatif (si non fourni, on affiche « i »). */
  label?: string;
  /** Id de test. */
  testId?: string;
  /** Enfants supplémentaires (pour ancrer la bulle à un autre élément). */
  enfants?: ReactNode;
}

/** Texte de la catégorie selon la variante (le texte FR/EN est retourné). */
function textePour(categorie: CategorieAide, cle: string, variante: 'plus' | 'moins' | undefined): TexteAide | null {
  const map: Record<CategorieAide, Record<string, unknown>> = {
    impots: AIDE_IMPOTS,
    postes: AIDE_POSTES,
    stats: AIDE_STATS,
    actions: AIDE_ACTIONS,
    seuils: AIDE_SEUILS,
    groupes: AIDE_GROUPES,
    piliers: AIDE_PILIERS,
    fins: AIDE_FINS,
    campagne: AIDE_CAMPAIGNE,
  };
  const entree = map[categorie][cle] as { quoi: TexteAide; plus?: TexteAide; moins?: TexteAide } | TexteAide | undefined;
  if (!entree) return null;
  if (variante && 'plus' in entree && 'moins' in entree) {
    return (entree as { plus: TexteAide; moins: TexteAide })[variante];
  }
  return (entree as TexteAide) ?? null;
}

/**
 * Bulle « i » du style V5 (étape 09B §7B). Un bouton « i » (22 px) avec une
 * zone de toucher ≥ 44 px qui ouvre une bulle expliquant CE QUE C'EST (texte
 * de aide.ts) et CE QUE ÇA FAIT (implications calculées depuis les données du
 * jeu : coût en capital, Trésor, groupes pour/contre, seuil vote…).
 * Aucun chiffre n'est écrit en dur : tout est calculé à partir de l'état.
 */
export default function BulleInfo({
  categorie,
  cle,
  variante,
  etat,
  langue = 'fr',
  petite = false,
  label,
  testId,
}: ProprietesBulleInfo) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = useState(false);

  const texte = textePour(categorie, cle, variante);

  // Implications calculées selon la catégorie.
  const implications: string[] = [];
  if (etat) {
    if (categorie === 'stats') {
      const valeur = (etat.statistiques as unknown as Record<string, number>)[cle];
      if (valeur !== undefined) implications.push(`${t('bulle.actuel')} ${valeur}`);
    }
    if (categorie === 'actions' && etat.capitalPolitique !== undefined) {
      const cout = COUTS_ACTIONS[cle] ?? 0;
      if (cout > 0) implications.push(`${t('bulle.cout')} ${cout} ${t('bulle.capital')}`);
    }
    if (categorie === 'impots' || categorie === 'postes') {
      const budget = etat.budget;
      const tableau = categorie === 'impots' ? budget.variationsImpots : budget.variationsPostes;
      const actuel = tableau[cle as keyof typeof tableau];
      if (actuel !== undefined) implications.push(`${t('bulle.variation')} ${actuel >= 0 ? '+' : ''}${actuel}`);
    }
  }

  const libelleBouton = label ?? 'i';

  return (
    <span
      className={`bulle-info ${petite ? 'petite' : ''}`}
      data-testid={testId}
    >
      <button
        type="button"
        aria-label={t('bulle.info', { cible: libelleBouton })}
        aria-expanded={ouvert}
        onClick={() => setOuvert((o) => !o)}
        className="bulle-bouton"
      >
        {libelleBouton}
      </button>
      {ouvert && texte && (
        <span className="bulle-contenu" role="dialog" aria-label={t('bulle.info', { cible: libelleBouton })}>
          <span className="bulle-texte">{texte[langue]}</span>
          {implications.length > 0 && (
            <span className="bulle-implications">
              {implications.map((imp, i) => (
                <span key={i} className="bulle-impl">
                  • {imp}
                </span>
              ))}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
