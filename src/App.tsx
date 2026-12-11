import { useState } from 'react';
import type { Country, President } from './engine/types';
import CountrySelect from './screens/CountrySelect';
import GameCreated from './screens/GameCreated';
import EcranPrincipal from './screens/EcranPrincipal';
import MainMenu from './screens/MainMenu';
import PresidentCreate from './screens/PresidentCreate';
import Settings from './screens/Settings';
import { useJeuStore } from './store/gameStore';

/** Écrans disponibles à l'étape 04. */
type Ecran = 'menu' | 'choixPays' | 'creationPresident' | 'partieCreee' | 'parametres' | 'jouer';

/**
 * Racine de l'application.
 * La navigation entre écrans est gérée par un simple état local ; elle pourra
 * évoluer (routeur) si le nombre d'écrans augmente aux étapes suivantes.
 */
export default function App() {
  const [ecran, setEcran] = useState<Ecran>('menu');
  const [paysChoisi, setPaysChoisi] = useState<Country | null>(null);
  const demarrerPartie = useJeuStore((etat) => etat.demarrerPartie);
  const quitterPartie = useJeuStore((etat) => etat.quitterPartie);

  // L'écran principal est un écran FIXE (h-dvh, overflow-hidden) : il ne doit
  // avoir ni padding ni centrage vertical (point 1 — le padding du <main>
  // dépassait l'écran de 64 px). Les autres écrans gardent leur padding.
  const classeMain =
    ecran === 'jouer'
      ? 'flex min-h-dvh w-full justify-center bg-night p-0'
      : 'flex min-h-dvh w-full items-center justify-center bg-night px-4 py-8';

  return (
    <main className={classeMain}>
      {ecran === 'menu' && (
        <MainMenu
          onNouvellePartie={() => setEcran('choixPays')}
          onOuvrirParametres={() => setEcran('parametres')}
        />
      )}

      {ecran === 'choixPays' && (
        <CountrySelect
          onChoisir={(pays) => {
            setPaysChoisi(pays);
            setEcran('creationPresident');
          }}
          onRetour={() => setEcran('menu')}
        />
      )}

      {ecran === 'creationPresident' && paysChoisi && (
        <PresidentCreate
          pays={paysChoisi}
          onCreer={(president: President, modeDepart) => {
            demarrerPartie(paysChoisi, president, modeDepart);
            setEcran('partieCreee');
          }}
          onRetour={() => setEcran('choixPays')}
        />
      )}

      {ecran === 'partieCreee' && (
        <GameCreated
          onCommencer={() => setEcran('jouer')}
          onRetour={() => {
            quitterPartie();
            setPaysChoisi(null);
            setEcran('menu');
          }}
        />
      )}

      {ecran === 'parametres' && <Settings onRetour={() => setEcran('menu')} />}

      {ecran === 'jouer' && <EcranPrincipal />}
    </main>
  );
}
