import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { changerLangue as changerLangueI18n, i18n, type Langue } from '../i18n/i18n';

/** Réglages du joueur (l'écran Paramètres complet arrivera à l'étape 16). */
interface EtatParametres {
  /** Langue actuellement affichée. */
  langue: Langue;
  /** Change la langue de l'interface et l'enregistre. */
  changerLangue: (langue: Langue) => void;
}

/**
 * Store des paramètres (Zustand), enregistré automatiquement dans le
 * navigateur (clé « filoha:parametres ») pour retrouver le choix du joueur.
 */
export const useParametresStore = create<EtatParametres>()(
  persist(
    (set) => ({
      // Valeur de départ : la langue déjà détectée par i18next au démarrage.
      langue: i18n.language === 'en' ? 'en' : 'fr',
      changerLangue: (langue) => {
        void changerLangueI18n(langue); // met à jour i18next + le stockage local
        set({ langue });
      },
    }),
    { name: 'filoha:parametres' },
  ),
);
