import { useEffect, useRef, useState } from 'react';
import type { Country, GameState, President, RapportMensuel } from './engine/types';
import CountrySelect from './screens/CountrySelect';
import GameCreated from './screens/GameCreated';
import EcranPrincipal from './screens/EcranPrincipal';
import MainMenu from './screens/MainMenu';
import PresidentCreate from './screens/PresidentCreate';
import Settings from './screens/Settings';
import ChargerPartie from './screens/ChargerPartie';
import ConseillerSelect from './screens/ConseillerSelect';
import DecorSelect from './screens/DecorSelect';
import LoadingScreen from './screens/LoadingScreen';
import Campagne from './screens/Campagne';
import Resultats from './screens/Resultats';
import FinMandat from './screens/FinMandat';
import FinDePartie from './screens/FinDePartie';
import { useJeuStore } from './store/gameStore';
import { charger, supprimer } from './utils/storage';

type Ecran =
  | 'chargement'
  | 'menu'
  | 'choixPays'
  | 'creationPresident'
  | 'conseiller'
  | 'decor'
  | 'partieCreee'
  | 'parametres'
  | 'jouer'
  | 'charger'
  | 'campagne'
  | 'resultats'
  | 'finMandat'
  | 'finPartie';

/** Racine et navigation locale entre les écrans du jeu. */
export default function App() {
  const [ecran, setEcran] = useState<Ecran>('chargement');
  const [paysChoisi, setPaysChoisi] = useState<Country | null>(null);
  const partie = useJeuStore((etat) => etat.partie);
  const rapport = useJeuStore((etat) => etat.rapport);
  const resultatsTraites = useRef(0);

  // Écran de chargement : passe au menu après un bref délai (§4.1).
  useEffect(() => {
    if (ecran !== 'chargement') return;
    const timer = setTimeout(() => setEcran('menu'), 1200);
    return () => clearTimeout(timer);
  }, [ecran]);

  // Fin de partie et transitions de fin de mandat / résultats.
  useEffect(() => {
    if (!partie) return;
    if (partie.fin) {
      if (ecran !== 'finPartie') setEcran('finPartie');
      return;
    }
    if (ecran !== 'jouer') return;
    if (partie.finMandatEnAttente) {
      setEcran('finMandat');
      return;
    }
    if ((partie.resultatsElections?.length ?? 0) > resultatsTraites.current) {
      setEcran('resultats');
    }
  }, [ecran, partie, rapport]);

  const demarrerPartie = useJeuStore((etat) => etat.demarrerPartie);
  const quitterPartie = useJeuStore((etat) => etat.quitterPartie);
  const chargerPartie = useJeuStore((etat) => etat.chargerPartie);
  const sauvegarderAuto = useJeuStore((etat) => etat.sauvegarderAuto);

  const ouvrirContinuer = async () => {
    const resultat = await charger('auto');
    if (resultat.ok) {
      chargerPartie(resultat.etat, resultat.rapports);
      resultatsTraites.current = resultat.etat.resultatsElections?.length ?? 0;
      setEcran('jouer');
    } else {
      setEcran('charger');
    }
  };
  const restaurer = async (etat: GameState, rapports: RapportMensuel[]) => {
    chargerPartie(etat, rapports);
    resultatsTraites.current = etat.resultatsElections?.length ?? 0;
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
    ? 'flex min-h-dvh w-full justify-center bg-ciel-milieu p-0'
    : 'flex min-h-dvh w-full items-center justify-center bg-ciel-milieu px-4 py-8';

  return (
    <main className={classeMain}>
      {ecran === 'chargement' && (
        <LoadingScreen />
      )}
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
            resultatsTraites.current = 0;
            setEcran('partieCreee');
          }}
          onRetour={() => setEcran('choixPays')}
        />
      )}
      {ecran === 'conseiller' && paysChoisi && (
        <ConseillerSelect
          onRetour={() => setEcran('creationPresident')}
          onSuivant={() => setEcran('decor')}
        />
      )}
      {ecran === 'decor' && paysChoisi && (
        <DecorSelect
          pays={paysChoisi}
          onRetour={() => setEcran('conseiller')}
          onSuivant={async () => { await sauvegarderAuto(); setEcran('jouer'); }}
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
          onOuvrirCampagne={() => setEcran('campagne')}
        />
      )}
      {ecran === 'campagne' && <Campagne onRetour={() => setEcran('jouer')} />}
      {ecran === 'resultats' && (
        <Resultats
          onContinuer={() => {
            resultatsTraites.current =
              partie?.resultatsElections?.length ?? resultatsTraites.current;
            setEcran('jouer');
          }}
        />
      )}
      {ecran === 'finMandat' && (
        <FinMandat onContinuer={() => setEcran('jouer')} />
      )}
      {ecran === 'finPartie' && (
        <FinDePartie
          onRejouer={() => {
            void (async () => {
              await supprimer('auto');
              quitterPartie();
              setPaysChoisi(null);
              resultatsTraites.current = 0;
              setEcran('menu');
            })();
          }}
        />
      )}
    </main>
  );
}
