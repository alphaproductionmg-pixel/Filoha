import { urlIcone } from '../ui/icones';

interface ProprietesIconeImage {
  /** Nom du fichier image (sans extension), voir `ICONES_BOUTONS`. */
  nom: string;
  /** Taille en pixels (carre). */
  taille: number;
  className?: string;
}

/** Icone du jeu : une image carree, decorative (le texte du bouton la nomme). */
export default function IconeImage({ nom, taille, className = '' }: ProprietesIconeImage) {
  return (
    <img
      src={urlIcone(nom)}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={taille}
      height={taille}
      data-icone={nom}
      className={`pointer-events-none shrink-0 select-none object-contain ${className}`}
      style={{ width: taille, height: taille }}
    />
  );
}
