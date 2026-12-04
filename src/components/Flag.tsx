import type { Country } from '../engine/types';

/**
 * Charge tous les drapeaux SVG stockés en local (src/assets/flags).
 * Vite remplace ce « glob » par une simple liste d'adresses d'images : le jeu
 * fonctionne donc hors-ligne, sans aucune ressource téléchargée.
 */
const drapeauxCharges = import.meta.glob('../assets/flags/*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/**
 * Adresse du drapeau d'un pays, à partir du chemin enregistré dans countries.json
 * (ex. « flags/mdg.svg »). Renvoie undefined si le fichier est introuvable.
 */
export function urlDrapeau(pays: Country): string | undefined {
  const nomFichier = pays.drapeau.split('/').pop();
  if (!nomFichier) return undefined;
  return drapeauxCharges[`../assets/flags/${nomFichier}`];
}

interface ProprietesDrapeau {
  pays: Country;
  /** Classes Tailwind pour dimensionner l'image (ex. « h-6 w-9 »). */
  className?: string;
}

/** Drapeau d'un pays, chargé depuis les fichiers locaux. */
export default function Flag({ pays, className = 'h-6 w-9' }: ProprietesDrapeau) {
  const url = urlDrapeau(pays);
  if (!url) {
    // Repli : cadre doré neutre si le fichier de drapeau manque.
    return <span className={`inline-block rounded border border-gold ${className}`} aria-hidden />;
  }
  return <img src={url} alt="" className={`rounded object-cover ${className}`} loading="lazy" />;
}
