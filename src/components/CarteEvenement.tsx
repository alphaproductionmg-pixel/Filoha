import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Card from './Card';
import { chanceSucces, niveauRisque } from '../engine/events';
import { formaterMilliards, formaterMilliardsLocal } from '../utils/format';
import type { ChoixEvenement, Evenement, GameState, PhaseCrise } from '../engine/types';

/**
 * Carte d'un événement (étape 07, plan §8).
 * Elle s'ouvre en pause (règle de l'étape 04) : titre, texte, image facultative,
 * 2 à 4 boutons de choix. Sous chaque choix : coût en capital, coût en trésor,
 * risque (§6). Bouton « Contexte historique » si le événement en a un.
 * Les effets différés sont affichés en clair (« Dans 6 mois : … »).
 * Un choix impossible (pas assez de capital) est grisé avec la raison.
 */
export default function CarteEvenement({
  evenement,
  etat,
  phase,
  langue,
  onChoisir,
}: {
  evenement: Evenement;
  etat: GameState;
  /** Phase courante (crises en plusieurs mois, §5). Absent = choix direct. */
  phase?: PhaseCrise;
  langue: 'fr' | 'en';
  onChoisir: (choixIndex: number) => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  const [ctxOuvert, setCtxOuvert] = useState(false);
  const lib = (tr: { fr: string; en: string }) => (langue === 'fr' ? tr.fr : tr.en);

  const choix: ChoixEvenement[] = phase?.choix ?? evenement.choix;
  // Le titre est TOUJOURS `evenement.titre` ; le nom de phase (si crise en
  // plusieurs mois) est affiché en petit dessous, sans remplacer le titre.
  const titre = lib(evenement.titre);
  const phaseLibelle = phase ? lib(phase.libelle) : null;
  const texte = lib(evenement.texte);
  const contexte = evenement.contexteHistorique;

  // Coût en trésor en milliards (si le choix le définit, % du PIB).
  const coutTresor = (c: ChoixEvenement): number =>
    (c.coutTresorPctPib ?? 0) > 0 ? -((c.coutTresorPctPib ?? 0) / 100) * etat.statistiques.pibNominal : 0;

  // Coût en trésor formaté : la valeur en milliards de dollars puis la
  // valeur locale. Si le coût vaut 0, la ligne est cachée (pas de « -0,0 »).
  const coutTresorFormate = (c: ChoixEvenement): string => {
    const cTresor = coutTresor(c);
    if (cTresor === 0) return '';
    const local = formaterMilliardsLocal(Math.abs(cTresor), etat.pays.id, langue);
    const base = formaterMilliards(Math.abs(cTresor), langue);
    return local ? '≈ ' + base + ' ≈ ' + local : '≈ ' + base;
  };

  // Gain en trésor formaté (apport ponctuel en % du PIB, signe +).
  const gainTresorFormate = (c: ChoixEvenement): string => {
    const g = (c.gainTresorPctPib ?? 0) > 0 ? ((c.gainTresorPctPib ?? 0) / 100) * etat.statistiques.pibNominal : 0;
    if (g === 0) return '';
    const local = formaterMilliardsLocal(g, etat.pays.id, langue);
    const base = formaterMilliards(g, langue);
    return local ? '≈ ' + base + ' ≈ ' + local : '≈ ' + base;
  };

  // Choix impossible : pas assez de capital (coût brut).
  const impossible = (c: ChoixEvenement): string => {
    if (c.coutCapital > etat.capitalPolitique) {
      return t('evenement.pas_assez_capital', { capital: c.coutCapital });
    }
    return '';
  };

  return (
    <Card className="flex flex-col gap-3">
      {/* En-tête : titre + nom de phase en petit (pas de bouton fermeture : on ne ferme pas sans choisir). */}
      <div className="flex items-start gap-2">
        <div className="flex flex-col">
          <h2 className="font-titre text-base font-bold text-or">{titre}</h2>
          {phaseLibelle && (
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {phaseLibelle}
            </span>
          )}
        </div>
      </div>

      {/* Texte de l'événement. */}
      <p className="text-sm leading-relaxed text-encre">{texte}</p>

      {/* Contexte historique (bouton développable). */}
      {contexte && (
        <div className="rounded-lg border border-white/10 bg-ciel-milieu/60 p-2">
          <button
            type="button"
            onClick={() => setCtxOuvert((v) => !v)}
            className="text-xs font-semibold uppercase tracking-wide text-or"
          >
            {t('evenement.contexte_historique')}
          </button>
          {ctxOuvert && (
            <div className="mt-2 text-xs leading-relaxed text-slate-300">
              <p>{lib(contexte.texte)}</p>
              <p className="mt-1 text-[10px] text-slate-400">
                {t('evenement.source')} : {contexte.source} · {contexte.dateVerification}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Choix. */}
      <div className="flex flex-col gap-2">
        {choix.map((c, i) => {
          const rais = impossible(c);
          const chance = c.incertain ? chanceSucces(etat, c.incertain) : undefined;
          const cTresorTexte = coutTresorFormate(c);
          return (
            <button
              key={i}
              type="button"
              data-testid="choix-evenement"
              onClick={() => !rais && onChoisir(i)}
              disabled={rais.length > 0}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                rais.length > 0
                  ? 'cursor-not-allowed border-white/10 bg-ciel-milieu/40 opacity-50'
                  : 'border-or/40 bg-creme hover:bg-or/10'
              }`}
            >
              <span className="text-sm font-semibold text-encre">{lib(c.texte)}</span>
              <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-300">
                {c.coutCapital > 0 && (
                  <span>
                    {t('evenement.cout_capital')} : {c.coutCapital}
                  </span>
                )}
                {cTresorTexte !== '' && (
                  <span>
                    {t('evenement.cout_tresor')} : {cTresorTexte}
                  </span>
                )}
                {gainTresorFormate(c) !== '' && (
                  <span>
                    {t('evenement.gain_tresor')} : {gainTresorFormate(c)}
                  </span>
                )}
                {chance !== undefined && (
                  <span className={chance < 0.4 ? 'text-rouge' : chance < 0.6 ? 'text-or' : 'text-rouge'}>
                    {t('evenement.risque')} : {niveauRisque(chance, langue)}
                  </span>
                )}
              </span>
              {/* Effets différés affichés en clair. */}
              {c.effetsDifferes && c.effetsDifferes.length > 0 && (
                <span className="mt-1 text-[11px] text-slate-400">
                  {c.effetsDifferes
                    .map((d) => t('evenement.dans_mois', { mois: d.dansMois }))
                    .join(' · ')}
                </span>
              )}
              {rais.length > 0 && <span className="text-[11px] text-rouge">{rais}</span>}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
