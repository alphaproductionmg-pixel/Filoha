import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/Button';
import Panneau from '../components/ui/Panneau';
import { CONSEILLERS } from '../data/apparence';
import { useParametresStore } from '../store/settingsStore';

interface ProprietesConseillerSelect {
  /** Retour à l'écran création du président. */
  onRetour: () => void;
  /** Passe à l'écran choix du décor. */
  onSuivant: () => void;
}

/**
 * Écran Choix du conseiller (style V5, étape 09B §4.5).
 * 6 conseillers avec image ; le choix est immédiat et enregistré
 * (§8 : paramètres modifiables à tout moment).
 */
export default function ConseillerSelect({ onRetour, onSuivant }: ProprietesConseillerSelect) {
  const { t } = useTranslation();
  const conseiller = useParametresStore((etat) => etat.conseiller);
  const choisirConseiller = useParametresStore((etat) => etat.choisirConseiller);
  const [choisi, setChoisi] = useState(conseiller || CONSEILLERS[0].id);

  return (
    <section className="tel flex h-dvh flex-col overflow-hidden">
      <div className="entete">
        <button
          type="button"
          onClick={onRetour}
          aria-label={t('conseiller.retour')}
          className="btn-rond"
        >
          <ArrowLeft size={20} aria-hidden />
        </button>
        <h1 className="titre">{t('conseiller.titre')}</h1>
      </div>

      <div className="defile conseiller-grille" data-testid="liste-conseillers">
        {CONSEILLERS.map((c) => {
          const actif = choisi === c.id;
          return (
            <button
              key={c.id}
              type="button"
              data-testid={`conseiller-${c.id}`}
              aria-pressed={actif}
              onClick={() => setChoisi(c.id)}
              className={`carte conseiller ${actif ? 'on' : ''}`}
            >
              <img src={c.image} alt={c.nom} className="av" />
              <span className="nomc">{c.nom}</span>
            </button>
          );
        })}
      </div>

      <Panneau className="pied-choix">
        <p className="desc">{t('conseiller.desc')}</p>
        <Button
          onClick={() => {
            choisirConseiller(choisi);
            onSuivant();
          }}
        >
          {t('conseiller.suivant')}
        </Button>
      </Panneau>
    </section>
  );
}
