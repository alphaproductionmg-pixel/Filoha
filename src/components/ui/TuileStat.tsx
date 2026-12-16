import type { ReactNode } from 'react';

/**
 * Tuile de statistique du style V5 (classes .stat + .s1….s4 de la maquette).
 * 4 couleurs : bleu, vert, violet, orange. Toutes les valeurs affichées
 * viennent de l'état réel de la partie (aucun chiffre en dur).
 */
export type CouleurTuile = 's1' | 's2' | 's3' | 's4';

type Props = {
  /** Couleur de la tuile (s1 bleu, s2 vert, s3 violet, s4 orange). */
  couleur: CouleurTuile;
  /** Icône (SVG/image) affichée en haut. */
  icone?: ReactNode;
  /** Libellé (petit, en haut). */
  libelle?: ReactNode;
  /** Valeur principale (chiffre, 16 px). */
  valeur?: ReactNode;
  /** Variation (▲/▼, 10 px). */
  variation?: ReactNode;
  /** Met l'état « actif » (panneau ouvert). */
  actif?: boolean;
  /** Ouvre le panneau au toucher. */
  onClick?: () => void;
  /** Test id. */
  testId?: string;
};

export default function TuileStat({
  couleur,
  icone,
  libelle,
  valeur,
  variation,
  actif,
  onClick,
  testId,
}: Props) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      aria-pressed={actif ?? false}
      className={`stat ${couleur} ${actif ? 'actif' : ''}`}
    >
      {icone && <span className="ic">{icone}</span>}
      {libelle && <span className="lib">{libelle}</span>}
      {(valeur || variation) && (
        <span className="ligne-val">
          {valeur && <span className="val">{valeur}</span>}
          {variation && <span className="var">{variation}</span>}
        </span>
      )}
    </button>
  );
}
