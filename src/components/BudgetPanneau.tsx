import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Minus, Plus, X, Wallet } from 'lucide-react';
import type { BudgetDetaille, CleImpot, ClePoste, GameState, Langue } from '../engine/types';
import {
  CLES_IMPOTS,
  CLES_POSTES,
  CLES_RECETTES_FIXES,
  agregerBudget,
  budgetVide,
  impotModifiable,
  posteModifiable,
  variationValide,
} from '../engine/budget';
import { PARTS_DEPENSES, PARTS_RECETTES } from '../data/budget_pays';
import { COUTS_ACTIONS } from '../engine/constants';
import { formaterMilliards, formaterMilliardsLocal, formaterNombre, formaterVariation } from '../utils/format';
import Card from './Card';

interface ProprietesBudgetPanneau {
  etat: GameState;
  /** Langue de formatage des montants. */
  langue: Langue;
  /** Action : valider le budget (coût en capital politique). */
  onValider: (budget: BudgetDetaille) => void;
  /** Action : annuler les modifications en attente. */
  onAnnuler: () => void;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Écran Budget (étape 05, plan §5). Panneau plein écran, thème sombre bleu
 * nuit / or : deux onglets — Recettes (7 impots modifiables + 2 recettes
 * fixes) et Dépenses (7 postes modifiables + Intérêts non modifiable).
 * Boutons −5 % / +5 % par ligne (grisées si la ligne est bloquée pour le
 * pays). En bas : Recettes / Dépenses / Solde (en $ + en % du PIB) et un
 * aperçu du nouveau solde. Boutons Annuler et Valider (coût 10 capital
 * politique fixe ; grisé si capital insuffisant ou si aucun changement).
 */
export default function BudgetPanneau({ etat, langue, onValider, onAnnuler, onFermer }: ProprietesBudgetPanneau) {
  const { t } = useTranslation();
  const [onglet, setOnglet] = useState<'recettes' | 'depenses'>('recettes');
  const [budget, setBudget] = useState<BudgetDetaille>(() => {
    const base = etat.budget ?? budgetVide();
    return {
      variationsImpots: { ...base.variationsImpots },
      variationsPostes: { ...base.variationsPostes },
    };
  });

  const { pays, reperes } = etat;
  const partsRecettes = PARTS_RECETTES[pays.id] ?? {};
  const partsDepenses = PARTS_DEPENSES[pays.id] ?? {};
  // Montants en milliards de $ par an : PIB nominal ACTUEL (pas le PIB de 2024).
  const pibMilliards = etat.statistiques.pibNominal;
  // Intérêts de la dette (% du PIB, par an) : dette actuelle x taux effectif.
  const interetsPourcentPib =
    pibMilliards > 0 ? (etat.statistiques.dette * etat.statistiques.tauxInteretEfficace) / pibMilliards : 0;
  // Budget en vigueur (déjà validé) : point de départ des changements en attente.
  const budgetEnVigueur = etat.budget ?? budgetVide();

  // Les parts (tableaux R et D) sont en % des recettes / des dépenses hors
  // intérêts, PAS en % du PIB : montant = part x total (% PIB) x PIB.
  const montantRecette = (part: number, variation: number): number =>
    (part / 100) * (reperes.recettesPourcent / 100) * pibMilliards * (1 + variation / 100);
  const montantPoste = (part: number, variation: number): number =>
    (part / 100) * (reperes.depensesPubliques / 100) * pibMilliards * (1 + variation / 100);

  // Totaux en % du PIB, calculés comme le moteur (agregerBudget).
  const totaux = (b: BudgetDetaille) => {
    const lev = agregerBudget(pays.id, reperes, b);
    const recettes = reperes.recettesPourcent + (lev.tauxImpots - reperes.tauxImpots);
    const depenses = lev.depensesPubliquesPourcentPib + interetsPourcentPib;
    return { recettes, depenses, solde: recettes - depenses };
  };
  const actuel = useMemo(() => totaux(budgetEnVigueur), [pays.id, reperes, budgetEnVigueur, interetsPourcentPib]);
  const apercu = useMemo(() => totaux(budget), [pays.id, reperes, budget, interetsPourcentPib]);
  const enMilliards = (pourcentPib: number): number => (pourcentPib / 100) * pibMilliards;

  // Changement en attente = différent du budget EN VIGUEUR (pas de budget vide).
  const aChangement = JSON.stringify(budget) !== JSON.stringify(budgetEnVigueur);

  const capitalSuffisant = etat.capitalPolitique >= COUTS_ACTIONS.budget;

  const appliquerVariationImpot = (cle: CleImpot, variation: number) => {
    if (!impotModifiable(pays.id, cle)) return;
    setBudget((b) => ({
      ...b,
      variationsImpots: {
        ...b.variationsImpots,
        // Bornes -50 % / +50 % (variationValide, plan §5).
        [cle]: variationValide(b.variationsImpots[cle] + variation) ? b.variationsImpots[cle] + variation : b.variationsImpots[cle],
      },
    }));
  };

  const appliquerVariationPoste = (cle: ClePoste, variation: number) => {
    if (!posteModifiable(pays.id, cle)) return;
    setBudget((b) => ({
      ...b,
      variationsPostes: {
        ...b.variationsPostes,
        // Bornes -50 % / +50 % (variationValide, plan §5).
        [cle]: variationValide(b.variationsPostes[cle] + variation) ? b.variationsPostes[cle] + variation : b.variationsPostes[cle],
      },
    }));
  };

  return (
    <Card className="flex max-h-[88vh] flex-col gap-3 overflow-hidden p-4">
      {/* En-tête : titre + fermeture. */}
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-titre text-lg font-bold text-gold">
          <Wallet size={18} aria-hidden />
          {t('gros.budget')}
        </h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      {/* Onglets. */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOnglet('recettes')}
          aria-pressed={onglet === 'recettes'}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            onglet === 'recettes'
              ? 'bg-gold text-night'
              : 'bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          {t('budget.onglet_recettes')}
        </button>
        <button
          type="button"
          onClick={() => setOnglet('depenses')}
          aria-pressed={onglet === 'depenses'}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            onglet === 'depenses'
              ? 'bg-gold text-night'
              : 'bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          {t('budget.onglet_depenses')}
        </button>
      </div>

      {/* Liste des lignes. */}
      <div className="flex-1 overflow-y-auto">
        {onglet === 'recettes' ? (
          <div className="flex flex-col gap-1.5">
            {CLES_IMPOTS.map((cle) => (
              <LigneBudget
                key={cle}
                paysId={pays.id}
                nom={nomImpot(cle, langue)}
                montant={montantRecette(partsRecettes[cle] ?? 0, budget.variationsImpots[cle] ?? 0)}
                part={partsRecettes[cle] ?? 0}
                variation={budget.variationsImpots[cle] ?? 0}
                disabled={!impotModifiable(pays.id, cle)}
                onVariation={(v) => appliquerVariationImpot(cle, v)}
                langue={langue}
              />
            ))}
            {CLES_RECETTES_FIXES.map((cle) => (
              <LigneBudget
                key={cle}
                paysId={pays.id}
                nom={nomRecetteFixe(cle, langue)}
                montant={montantRecette(partsRecettes[cle] ?? 0, 0)}
                part={partsRecettes[cle] ?? 0}
                variation={0}
                disabled
                onVariation={() => undefined}
                langue={langue}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {CLES_POSTES.map((cle) => (
              <LigneBudget
                key={cle}
                paysId={pays.id}
                nom={nomPoste(cle, langue)}
                montant={montantPoste(partsDepenses[cle] ?? 0, budget.variationsPostes[cle] ?? 0)}
                part={partsDepenses[cle] ?? 0}
                variation={budget.variationsPostes[cle] ?? 0}
                disabled={!posteModifiable(pays.id, cle)}
                onVariation={(v) => appliquerVariationPoste(cle, v)}
                langue={langue}
              />
            ))}
            {/* Intérêts : non modifiable. */}
            <LigneBudget
              paysId={pays.id}
              nom={t('budget.interet')}
              montant={enMilliards(interetsPourcentPib)}
              variation={0}
              disabled
              onVariation={() => undefined}
              langue={langue}
            />
          </div>
        )}
      </div>

      {/* Récapitulatif : budget EN VIGUEUR (% du PIB et Md $ par an). */}
      <div className="rounded-xl bg-white/5 p-3">
        {([
          ['budget.recettes', actuel.recettes],
          ['budget.depenses', actuel.depenses],
        ] as const).map(([cle, pct]) => (
          <div key={cle} className="mt-1 flex items-center justify-between first:mt-0">
            <span className="text-sm font-semibold text-slate-200">{t(cle)}</span>
            <span className="flex flex-col items-end">
              <span className="font-titre text-sm font-bold text-light">
                <span>{formaterMilliards(enMilliards(pct), langue)}</span>
                <span className="ml-2 text-xs font-semibold text-slate-400">
                  {formaterNombre(pct, 1, langue)} %
                </span>
              </span>
              {formaterMilliardsLocal(enMilliards(pct), pays.id, langue) && (
                <span className="font-sans text-[10px] font-normal text-slate-500">
                  ≈ {formaterMilliardsLocal(enMilliards(pct), pays.id, langue)}
                </span>
              )}
            </span>
          </div>
        ))}
        <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2">
          <span className="text-sm font-semibold text-slate-200">{t('budget.solde')}</span>
          <span className="flex flex-col items-end">
            <span className={`font-titre text-sm font-bold ${actuel.solde >= 0 ? 'text-up' : 'text-down'}`}>
              <span>{formaterMilliards(enMilliards(actuel.solde), langue)}</span>
              <span className="ml-2 text-xs font-semibold text-slate-400">
                {formaterNombre(actuel.solde, 1, langue)} %
              </span>
            </span>
            {formaterMilliardsLocal(enMilliards(actuel.solde), pays.id, langue) && (
              <span className="font-sans text-[10px] font-normal text-slate-500">
                ≈ {formaterMilliardsLocal(enMilliards(actuel.solde), pays.id, langue)}
              </span>
            )}
          </span>
        </div>
        {aChangement && (
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-300" data-testid="apercu-solde">
            <span>{t('budget.aperçu')}</span>
            <span className={`whitespace-nowrap font-bold ${apercu.solde >= 0 ? 'text-up' : 'text-down'}`}>
              {formaterMilliards(enMilliards(apercu.solde), langue)} · {formaterNombre(apercu.solde, 1, langue)} %
            </span>
          </div>
        )}
      </div>

      {/* Actions. */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            // Efface les changements en attente (plan §5).
            setBudget({
              variationsImpots: { ...budgetEnVigueur.variationsImpots },
              variationsPostes: { ...budgetEnVigueur.variationsPostes },
            });
            onAnnuler();
          }}
          disabled={!aChangement}
          aria-disabled={!aChangement}
          className={`h-11 rounded-xl px-4 font-titre text-sm font-bold transition ${
            !aChangement
              ? 'cursor-not-allowed bg-white/5 text-slate-500'
              : 'bg-white/10 text-light hover:bg-white/20'
          }`}
        >
          {t('budget.annuler')}
        </button>
        <button
          type="button"
          onClick={() => aChangement && capitalSuffisant && onValider(budget)}
          disabled={!aChangement || !capitalSuffisant}
          aria-disabled={!aChangement || !capitalSuffisant}
          className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-titre text-sm font-bold transition ${
            !aChangement || !capitalSuffisant
              ? 'cursor-not-allowed bg-white/5 text-slate-500'
              : 'bg-gold text-night hover:bg-gold-clair'
          }`}
        >
          {aChangement && !capitalSuffisant ? t('budget.capital_insuffisant') : `${t('budget.valider')} (-${COUTS_ACTIONS.budget})`}
        </button>
      </div>
    </Card>
  );
}

/** Ligne du budget : nom, montant, variation, boutons −5 % / +5 %. */
function LigneBudget({
  paysId,
  nom,
  montant,
  part,
  variation,
  disabled,
  onVariation,
  langue,
}: {
  paysId: string;
  nom: string;
  montant: number;
  part?: number;
  variation: number;
  disabled?: boolean;
  onVariation: (variation: number) => void;
  langue: Langue;
}) {
  const { t } = useTranslation();
  const nonModifiable = !!disabled || (part !== undefined && part === 0);
  const local = formaterMilliardsLocal(montant, paysId, langue);
  return (
    <div
      className={`flex items-center justify-between gap-2 rounded-lg p-2 ${
        nonModifiable ? 'bg-white/5' : 'bg-white/[0.07]'
      }`}
      data-testid="ligne-budget"
    >
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-semibold ${nonModifiable ? 'text-slate-500' : 'text-slate-100'}`}>
          {nom}
        </div>
        <div className="text-xs text-slate-400">
          {formaterMilliards(montant, langue)}
          {part !== undefined && ` · ${formaterNombre(part, 1, langue)} %`}
        </div>
        {local && <div className="text-[10px] text-slate-500">≈ {local}</div>}
        {variation !== 0 && (
          <div
            className={`text-xs font-bold ${variation > 0 ? 'text-up' : 'text-down'}`}
            data-testid="variation-ligne"
          >
            {formaterVariation(variation, 0, langue)} %
          </div>
        )}
      </div>
      {nonModifiable ? (
        <span className="shrink-0 px-1 text-xs text-slate-500">
          {t(part === 0 ? 'budget.absent' : 'budget.fixe')}
        </span>
      ) : (
        <div className="flex shrink-0 gap-1.5">
          <BoutonVariation
            icone="minus"
            disabled={false}
            onClick={() => onVariation(-5)}
            ariaLabel={`${nom} −5 %`}
          />
          <BoutonVariation
            icone="plus"
            disabled={false}
            onClick={() => onVariation(5)}
            ariaLabel={`${nom} +5 %`}
          />
        </div>
      )}
    </div>
  );
}

/** Petit bouton rond de variation −5 % / +5 %. */
function BoutonVariation({
  icone,
  disabled,
  onClick,
  ariaLabel,
}: {
  icone: 'minus' | 'plus';
  disabled: boolean;
  onClick: () => void;
  ariaLabel: string;
}) {
  const Ico = icone === 'minus' ? Minus : Plus;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-disabled={disabled}
      className={`flex h-11 w-11 items-center justify-center rounded-full border text-sm font-bold transition ${
        disabled
          ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-600'
          : 'border-gold/60 bg-card text-light hover:bg-gold hover:text-night'
      }`}
    >
      <Ico size={14} aria-hidden />
    </button>
  );
}

/** Noms d'impôts en français / anglais. */
const NOMS_IMPOTS: Record<CleImpot, { fr: string; en: string }> = {
  ir: { fr: 'Impôt sur le revenu', en: 'Income tax' },
  is: { fr: 'Impôt sur les sociétés', en: 'Corporation tax' },
  cotisations: { fr: 'Cotisations sociales', en: 'Social contributions' },
  tva: { fr: 'TVA', en: 'VAT' },
  accises: { fr: 'Accises', en: 'Excise duties' },
  douane: { fr: 'Douane', en: 'Customs duties' },
  autresImpots: { fr: 'Autres impôts', en: 'Other taxes' },
};

/** Noms des recettes fixes. */
const NOMS_RECETTE_FIXE: Record<string, { fr: string; en: string }> = {
  petrole: { fr: 'Rentes pétrolières', en: 'Oil revenues' },
  nonFiscal: { fr: 'Recettes non fiscales', en: 'Non-tax revenue' },
};

/** Noms des postes de dépenses. */
const NOMS_POSTE: Record<ClePoste, { fr: string; en: string }> = {
  sante: { fr: 'Santé', en: 'Health' },
  education: { fr: 'Éducation', en: 'Education' },
  defense: { fr: 'Défense', en: 'Defense' },
  securite: { fr: 'Sécurité', en: 'Security' },
  social: { fr: 'Sécurité sociale', en: 'Social protection' },
  economie: { fr: 'Économie', en: 'Economy' },
  administration: { fr: 'Administration', en: 'Administration' },
};

function nomImpot(cle: CleImpot, langue: Langue): string {
  return langue === 'fr' ? NOMS_IMPOTS[cle].fr : NOMS_IMPOTS[cle].en;
}

function nomRecetteFixe(cle: string, langue: Langue): string {
  return langue === 'fr' ? (NOMS_RECETTE_FIXE[cle]?.fr ?? cle) : (NOMS_RECETTE_FIXE[cle]?.en ?? cle);
}

function nomPoste(cle: ClePoste, langue: Langue): string {
  return langue === 'fr' ? NOMS_POSTE[cle].fr : NOMS_POSTE[cle].en;
}
