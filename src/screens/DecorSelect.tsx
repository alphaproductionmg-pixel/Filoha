import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/Button';
import Panneau from '../components/ui/Panneau';
import { DECORS, decorDepartPourPays } from '../data/apparence';
import { useParametresStore } from '../store/settingsStore';
import type { Country, Langue } from '../engine/types';

interface ProprietesDecorSelect {
  /** Pays choisi (décor de départ pré-sélectionné, §4.6). */
  pays: Country;
  /** Retour à l'écran Conseiller. */
  onRetour: () => void;
  /** Passe au briefing / lance la partie. */
  onSuivant: () => void;
}

/**
 * Écran Choix du décor de capitale (style V5, étape 09B §4.6).
 * 4 décors ; le décor de départ du pays est pré-sélectionné, le joueur peut
 * le changer. Le choix est immédiat et enregistré (§8).
 */
export default function DecorSelect({ pays, onRetour, onSuivant }: ProprietesDecorSelect) {
  const { t, i18n } = useTranslation();
  const langue: Langue = i18n.language.startsWith('en') ? 'en' : 'fr';
  const decorStored = useParametresStore((etat) => etat.decor);
  const choisirDecor = useParametresStore((etat) => etat.choisirDecor);
  const [choisi, setChoisi] = useState(decorStored || decorDepartPourPays(pays.id));

  return (
    <section className="tel flex h-dvh flex-col overflow-hidden">
      <div className="entete">
        <button
          type="button"
          onClick={onRetour}
          aria-label={t('decor.retour')}
          className="btn-rond"
        >
          <ArrowLeft size={20} aria-hidden />
        </button>
        <h1 className="titre">{t('decor.titre')}</h1>
      </div>

      <div className="defile decor-grille" data-testid="liste-decors">
        {DECORS.map((d) => {
          const actif = choisi === d.id;
          return (
            <button
              key={d.id}
              type="button"
              data-testid={`decor-${d.id}`}
              aria-pressed={actif}
              onClick={() => setChoisi(d.id)}
              className={`carte decor-carte ${actif ? 'on' : ''}`}
            >
              <img src={d.image} alt={d.nomFr} className="decor-img" />
              <span className="nomc">{langue === 'en' ? d.nomEn : d.nomFr}</span>
            </button>
          );
        })}
      </div>

      <Panneau className="pied-choix">
        <p className="desc">{t('decor.desc')}</p>
        <Button
          onClick={() => {
            choisirDecor(choisi);
            onSuivant();
          }}
        >
          {t('decor.suivant')}
        </Button>
      </Panneau>
    </section>
  );
}
