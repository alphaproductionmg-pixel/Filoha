import { useState } from 'react';
import MainMenu from './screens/MainMenu';
import Settings from './screens/Settings';

/** Écrans disponibles à l'étape 01. */
type Ecran = 'menu' | 'parametres';

/**
 * Racine de l'application.
 * La navigation entre écrans est gérée par un simple état local ;
 * d'autres écrans seront ajoutés aux étapes suivantes.
 */
export default function App() {
  const [ecran, setEcran] = useState<Ecran>('menu');

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-night px-4 py-8">
      {ecran === 'menu' && (
        <MainMenu
          onNouvellePartie={() => {
            /* L'écran de choix du pays arrive à l'étape 02 : rien à faire pour l'instant. */
          }}
          onOuvrirParametres={() => setEcran('parametres')}
        />
      )}
      {ecran === 'parametres' && <Settings onRetour={() => setEcran('menu')} />}
    </main>
  );
}
