import { useState } from 'react';
import type { Country, GameState, President, RapportMensuel } from './engine/types';
import CountrySelect from './screens/CountrySelect';
import GameCreated from './screens/GameCreated';
import EcranPrincipal from './screens/EcranPrincipal';
import MainMenu from './screens/MainMenu';
import PresidentCreate from './screens/PresidentCreate';
import Settings from './screens/Settings';
import ChargerPartie from './screens/ChargerPartie';
import { useJeuStore } from './store/gameStore';
import { charger } from './utils/storage';

type Ecran = 'menu' | 'choixPays' | 'creationPresident' | 'partieCreee' | 'parametres' | 'jouer' | 'charger';

/** Racine et navigation locale entre les écrans du jeu. */
export default function App() {
  const [ecran, setEcran] = useState<Ecran>('menu');
  const [paysChoisi, setPaysChoisi] = useState<Country | null>(null);
  const partie = useJeuStore((etat) => etat.partie);
  const demarrerPartie = useJeuStore((etat) => etat.demarrerPartie);
  const quitterPartie = useJeuStore((etat) => etat.quitterPartie);
  const chargerPartie = useJeuStore((etat) => etat.chargerPartie);
  const sauvegarderAuto = useJeuStore((etat) => etat.sauvegarderAuto);

  const ouvrirContinuer = async () => {
    const resultat = await charger('auto');
    if (resultat.ok) {
      chargerPartie(resultat.etat, resultat.rapports);
      setEcran('jouer');
    } else {
      setEcran('charger');
    }
  };
  const restaurer = async (etat: GameState, rapports: RapportMensuel[]) => {
    chargerPartie(etat, rapports);
    await useJeuStore.getState().sauvegarderAuto();
    setEcran('jouer');
  };
  const ouvrirChargementDepuisPartie = async () => {
    await sauvegarderAuto();
    setEcran('charger');
  };
  const revenirAuMenuDepuisPartie = async () => {
    await sauvegarderAuto();
    quitterPartie();
    setEcran('menu');
  };

  const classeMain = ecran === 'jouer'
    ? 'flex min-h-dvh w-full justify-center bg-night p-0'
    : 'flex min-h-dvh w-full items-center justify-center bg-night px-4 py-8';

  return (
    <main className={classeMain}>
      {ecran === 'menu' && (
        <MainMenu
          onNouvellePartie={() => setEcran('choixPays')}
          onContinuer={() => void ouvrirContinuer()}
          onChargerPartie={() => setEcran('charger')}
          onOuvrirParametres={() => setEcran('parametres')}
        />
      )}
      {ecran === 'choixPays' && (
        <CountrySelect
          onChoisir={(pays) => { setPaysChoisi(pays); setEcran('creationPresident'); }}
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
          onCommencer={async () => { await sauvegarderAuto(); setEcran('jouer'); }}
          onRetour={() => { quitterPartie(); setPaysChoisi(null); setEcran('menu'); }}
        />
      )}
      {ecran === 'parametres' && <Settings onRetour={() => setEcran('menu')} />}
      {ecran === 'charger' && (
        <ChargerPartie
          onCharger={restaurer}
          onRetour={() => setEcran(partie ? 'jouer' : 'menu')}
        />
      )}
      {ecran === 'jouer' && (
        <EcranPrincipal
          onChargerPartie={() => void ouvrirChargementDepuisPartie()}
          onMenuPrincipal={() => void revenirAuMenuDepuisPartie()}
        />
      )}
    </main>
  );
}
