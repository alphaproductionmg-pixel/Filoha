/**
 * Accès au stockage local du navigateur (localStorage).
 *
 * À l'étape 06, ce fichier deviendra l'interface unique de sauvegarde du jeu
 * (localStorage aujourd'hui, Capacitor Preferences sur téléphone), pour que le
 * reste du code n'ait jamais besoin de connaître l'endroit où tout est stocké.
 */

/** Clé utilisée pour la sauvegarde automatique de la partie (créée à l'étape 06). */
export const CLE_SAUVEGARDE_AUTO = 'filoha:sauvegarde:auto';

/**
 * Indique si une sauvegarde existe déjà.
 * À l'étape 01, aucune sauvegarde n'est encore possible : le bouton
 * « Continuer » du menu reste donc grisé.
 */
export function possedeSauvegarde(): boolean {
  try {
    return localStorage.getItem(CLE_SAUVEGARDE_AUTO) !== null;
  } catch {
    return false;
  }
}
