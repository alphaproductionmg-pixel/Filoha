import { Check, Languages, Undo2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../components/Button';
import Card from '../components/Card';
import { LANGUES } from '../i18n/i18n';
import { useParametresStore } from '../store/settingsStore';

interface ProprietesParametres {
  /** Action quand le joueur revient au menu principal. */
  onRetour: () => void;
}

/**
 * Écran Paramètres minimal (étape 01) : choix de la langue FR / EN.
 * Le choix est enregistré et retrouvé à la prochaine visite.
 */
export default function Settings({ onRetour }: ProprietesParametres) {
  const { t } = useTranslation();
  const langue = useParametresStore((etat) => etat.langue);
  const changerLangue = useParametresStore((etat) => etat.changerLangue);

  return (
    <section className="flex w-full max-w-sm flex-col gap-6">
      <h1 className="text-center text-3xl font-bold text-gold">{t('parametres.titre')}</h1>

      <Card>
        <div className="mb-3 flex items-center gap-2 text-light">
          <Languages size={20} aria-hidden />
          <span className="font-semibold">{t('parametres.langue')}</span>
        </div>
        <div className="flex flex-col gap-3">
          {LANGUES.map((code) => (
            <Button
              key={code}
              variante={langue === code ? 'primaire' : 'secondaire'}
              icone={langue === code ? <Check size={18} aria-hidden /> : undefined}
              aria-pressed={langue === code}
              onClick={() => changerLangue(code)}
            >
              {t(`langues.${code}`)}
            </Button>
          ))}
        </div>
      </Card>

      <Button variante="secondaire" onClick={onRetour} icone={<Undo2 size={20} aria-hidden />}>
        {t('parametres.retour')}
      </Button>
    </section>
  );
}
