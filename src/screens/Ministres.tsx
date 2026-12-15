/**
 * Écran Ministres (étape 08, plan §9).
 *
 * 16 cartes (une par ministère) : médaillon (initiales), nom, parti, 3 jauges
 * (compétence, loyauté, corruption). Toucher une carte → fiche détaillée avec
 * les actions : Remplacer (3 candidats), Entretien (loyauté +1, max 1/mois),
 * Renvoyer.
 *
 * L'écran est purement de présentation : toutes les actions passent par le
 * store (`useJeuStore`) et le moteur (`src/engine/ministres.ts`), l'écran ne
 * contient aucune règle.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Users, Crown } from 'lucide-react';
import { MINISTERES } from '../data/ministeres';
import { regleNominationPour } from '../data/regles_nomination';
import { useJeuStore } from '../store/gameStore';
import {
  chanceApprobation,
  estChoixDuPalais,
  type CandidatMinistre,
  type Ministre,
} from '../engine/ministres';
import type { Langue } from '../engine/types';
import Card from '../components/Card';

/** Initiales d'un nom complet (pour le médaillon, plan §3 règle 3). */
function initiales(nomComplet: string): string {
  const parties = nomComplet.trim().split(/\s+/).filter(Boolean);
  if (parties.length === 0) return '?';
  if (parties.length === 1) return parties[0].slice(0, 2).toUpperCase();
  return (parties[0][0] + parties[parties.length - 1][0]).toUpperCase();
}

/** Jauge colorée pour une valeur 1 à 10 (compétence / loyauté / corruption). */
function Jauge({ valeur, couleur, label }: { valeur: number; couleur: string; label: string }) {
  const pct = Math.max(0, Math.min(100, (valeur / 10) * 100));
  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-titre font-bold text-light">{valeur.toFixed(1)}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${couleur}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Médaillon circulaire avec les initiales (couleur du parti). */
function Médaillon({ ministre, couleur }: { ministre: { nomComplet: string; genre: string }; couleur: string }) {
  return (
    <div
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-titre text-sm font-bold ${couleur}`}
      aria-hidden
    >
      {initiales(ministre.nomComplet)}
    </div>
  );
}

/** Couleur du médaillon selon le parti. */
function couleurParti(parti: string): string {
  return parti.includes('président') ? 'bg-sky-600 text-white' : 'bg-amber-600 text-white';
}

/**
 * Libellé de la chance d'approbation (étape 08, point 2b) : Découverte
 * affiche le % exact ; sinon Probable / Incertain / Peu probable.
 */
function libelleChanceApprobation(
  chance: number,
  langue: Langue,
  niveauDeJeu: string,
): { texte: string; pourcent: string } {
  const pourcent = `${(chance * 100).toFixed(0)} %`;
  // Étape 08, point 8c : en Découverte, le % exact. Sinon les seuils :
  // Probable ≥ 0,8 ; Incertain 0,5–0,8 ; Peu probable < 0,5.
  if (niveauDeJeu === 'decouverte') return { texte: pourcent, pourcent };
  if (chance >= 0.8) return { texte: langue === 'fr' ? 'Probable' : 'Likely', pourcent };
  if (chance >= 0.5) return { texte: langue === 'fr' ? 'Incertain' : 'Uncertain', pourcent };
  return { texte: langue === 'fr' ? 'Peu probable' : 'Unlikely', pourcent };
}

interface ProprietesEcranMinistres {
  /** Langue de formatage. */
  langue: Langue;
  /** Action fermeture. */
  onFermer: () => void;
}

/**
 * Écran Ministres : liste des 16 cartes et fiche détaillée avec actions.
 */
export default function EcranMinistres({ langue, onFermer }: ProprietesEcranMinistres) {
  const { t } = useTranslation();
  const partie = useJeuStore((etat) => etat.partie);
  const preparerCandidatsMinistre = useJeuStore((etat) => etat.preparerCandidatsMinistre);
  const nommerMinistre = useJeuStore((etat) => etat.nommerMinistre);
  const renvoyerMinistre = useJeuStore((etat) => etat.renvoyerMinistre);
  const faireEntretienMinistre = useJeuStore((etat) => etat.faireEntretienMinistre);
  const remaniementMinistres = useJeuStore((etat) => etat.remaniementMinistres);
  const entretiensMois = useJeuStore((etat) => etat.entretiensMois);

  const [ministreSelectionne, setMinistreSelectionne] = useState<string | null>(null);
  // Remaniement (point 8) : jusqu'à 5 postes sélectionnés simultanément.
  const [postesRemaniement, setPostesRemaniement] = useState<string[]>([]);
  const [modeRemaniement, setModeRemaniement] = useState(false);

  if (!partie) return null;
  const ministres = partie.ministres ?? {};

  // Découpage : si un ministère est sélectionné, on affiche sa fiche.
  const ministre = ministreSelectionne ? ministres[ministreSelectionne] : undefined;

  // Candidats en cours pour le ministère sélectionné (déjà générés).
  const candidatsEnCours = ministreSelectionne
    ? (partie.candidatsEnCours?.[ministreSelectionne] ?? [])
    : [];

  const tirerCandidats = (idMinistere: string) => {
    preparerCandidatsMinistre(idMinistere);
  };

  return (
    <Card className="flex max-h-[72vh] flex-col gap-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="font-titre text-lg font-bold text-gold">{t('ministres.titre')}</h2>
        <button
          type="button"
          onClick={onFermer}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-light"
          aria-label={t('panneau.fermer')}
        >
          <X size={18} aria-hidden />
        </button>
      </div>

      {/* Remaniement (étape 08, point 8) : jusqu'à 5 postes pour 25. */}
      {!modeRemaniement ? (
        <button
          type="button"
          onClick={() => setModeRemaniement(true)}
          className="flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-3 py-1.5 text-sm font-bold text-gold"
        >
          <Crown size={16} aria-hidden />
          {t('ministres.remaniement')}
        </button>
      ) : (
        <div className="rounded-2xl border border-gold/40 bg-white/5 p-3">
          <div className="flex items-center justify-between text-sm font-bold text-gold">
            <span className="flex items-center gap-2">
              <Crown size={16} aria-hidden />
              {t('ministres.remaniement')}
            </span>
            <span className="text-xs text-slate-400">
              {postesRemaniement.length}/5
            </span>
          </div>
          <div className="mt-2 flex flex-col gap-1">
            {MINISTERES.map((ministere) => {
              const m = ministres[ministere.id];
              if (!m) return null;
              const selectionne = postesRemaniement.includes(ministere.id);
              const palais = estChoixDuPalais(partie.pays.id, ministere.id);
              return (
                <button
                  key={ministere.id}
                  type="button"
                  disabled={palais || selectionne || postesRemaniement.length >= 5}
                  onClick={() =>
                    setPostesRemaniement(
                      selectionne
                        ? postesRemaniement.filter((x) => x !== ministere.id)
                        : [...postesRemaniement, ministere.id],
                    )
                  }
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1 text-left text-sm transition ${
                    selectionne ? 'border-gold/60 bg-gold/10 text-gold' : 'border-white/10 bg-white/5 text-slate-200'
                  } disabled:opacity-40`}
                >
                  <input type="checkbox" checked={selectionne} readOnly className="accent-gold" />
                  <span className="flex-1 truncate">{m.nomComplet}</span>
                  <span className="text-xs text-slate-400">{ministere.nom[langue as 'fr' | 'en']}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              const res = remaniementMinistres(postesRemaniement);
              if (res.accepte) {
                setModeRemaniement(false);
                setPostesRemaniement([]);
              }
            }}
            disabled={postesRemaniement.length === 0}
            className="mt-2 w-full rounded-lg bg-gold px-3 py-1.5 text-sm font-bold text-noir disabled:opacity-40"
          >
            {t('ministres.valider_remaniement')}
          </button>
        </div>
      )}

      {/* Détail du ministre sélectionné. */}
      {ministre && (
        <div className="rounded-2xl border border-gold/30 bg-white/5 p-3">
          <div className="flex items-center gap-3">
            <Médaillon ministre={ministre} couleur={couleurParti(ministre.parti)} />
            <div className="flex-1">
              <h3 className="font-titre text-base font-bold text-light">{ministre.nomComplet}</h3>
              <p className="text-xs text-slate-300">
                {MINISTERES.find((m) => m.id === ministre.idMinistere)?.nom[langue as 'fr' | 'en'] ?? ministre.idMinistere}
                {` · ${ministre.parti} · ${t(`ministres.role.${ministre.role}`)}`}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <Jauge valeur={ministre.competence} couleur="bg-emerald-500" label={t('ministres.competence')} />
            <Jauge valeur={ministre.loyaute} couleur="bg-sky-500" label={t('ministres.loyaute')} />
            <Jauge valeur={ministre.corruption} couleur="bg-rose-500" label={t('ministres.corruption')} />
          </div>
          {/* Chance d'approbation (§6, point 2b) : pays à vote parlementaire. */}
          <div className="mt-2 text-xs text-slate-400">
            {['USA', 'NGA', 'RUS', 'EGY', 'CHN'].includes(partie.pays.id) ? (
              <>
                {t('ministres.chance_approbation')} :
                {' '}
                <span className="font-bold text-gold">
                  {libelleChanceApprobation(
                    chanceApprobation(partie.pays.id, ministre.idMinistere, partie.senatMajoritaire ?? regleNominationPour(partie.pays.id)?.senatMajoritaire ?? true),
                    langue,
                    partie.niveauDeJeu,
                  ).texte}
                  {' ('}
                  {libelleChanceApprobation(
                    chanceApprobation(partie.pays.id, ministre.idMinistere, partie.senatMajoritaire ?? regleNominationPour(partie.pays.id)?.senatMajoritaire ?? true),
                    langue,
                    partie.niveauDeJeu,
                  ).pourcent}
                  {')'}
                </span>
              </>
            ) : (
              t('ministres.sans_approbation')
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {estChoixDuPalais(partie.pays.id, ministre.idMinistere) ? (
              <span className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-slate-300">
                {t('ministres.choix_palais')}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => tirerCandidats(ministre.idMinistere)}
                className="rounded-lg bg-gold px-3 py-1.5 text-sm font-bold text-noir hover:opacity-90"
              >
                {t('ministres.remplacer')}
              </button>
            )}
            <button
              type="button"
              onClick={() => faireEntretienMinistre(ministre.idMinistere)}
              disabled={entretiensMois >= 1}
              className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-light disabled:opacity-40"
            >
              {t('ministres.entretien')}
            </button>
            <button
              type="button"
              onClick={() => {
                const res = renvoyerMinistre(ministre.idMinistere);
                if (res.accepte) setMinistreSelectionne(null);
              }}
              className="rounded-lg border border-rose-400/40 px-3 py-1.5 text-sm font-semibold text-rose-300"
            >
              {t('ministres.renvoyer')}
            </button>
          </div>
        </div>
      )}

      {/* Liste des 16 cartes de ministres. */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {MINISTERES.map((ministere) => {
          const m = ministres[ministere.id];
          if (!m) return null;
          const selectionne = ministreSelectionne === ministere.id;
          return (
            <button
              key={ministere.id}
              type="button"
              onClick={() => setMinistreSelectionne(selectionne ? null : ministere.id)}
              className={`flex items-center gap-3 rounded-xl border p-2 text-left transition ${
                selectionne ? 'border-gold/60 bg-gold/10' : 'border-white/10 bg-white/5 hover:bg-white/10'
              }`}
            >
              <Médaillon ministre={m} couleur={couleurParti(m.parti)} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-slate-100">{m.nomComplet}</div>
                <div className="truncate text-xs text-slate-400">
                  {ministere.nom[langue as 'fr' | 'en']}
                </div>
                <div className="mt-1 flex gap-1">
                  <span className="rounded bg-emerald-500/30 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                    {m.competence.toFixed(1)}
                  </span>
                  <span className="rounded bg-sky-500/30 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                    {m.loyaute.toFixed(1)}
                  </span>
                  <span className="rounded bg-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                    {m.corruption.toFixed(1)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Choix entre 3 candidats pour remplacer. */}
      {ministre && candidatsEnCours.length > 0 && (
        <div className="rounded-2xl border border-white/15 bg-white/5 p-3">
          <div className="flex items-center gap-2 text-sm font-bold text-gold">
            <Users size={16} aria-hidden />
            {t('ministres.candidats')}
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {candidatsEnCours.map((c: CandidatMinistre, idx) => (
              <div key={idx} className="rounded-xl bg-white/5 p-2">
                <div className="truncate text-sm font-semibold text-slate-100">{c.nomComplet}</div>
                <div className="text-xs text-slate-400">{t(`ministres.role.${c.rôle}`)}</div>
                <div className="mt-1.5 flex flex-col gap-1">
                  <Jauge valeur={c.competence} couleur="bg-emerald-500" label={t('ministres.competence')} />
                  <Jauge valeur={c.loyaute} couleur="bg-sky-500" label={t('ministres.loyaute')} />
                  <Jauge valeur={c.corruption} couleur="bg-rose-500" label={t('ministres.corruption')} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = nommerMinistre(ministre.idMinistere, c);
                    if (res.accepte) setMinistreSelectionne(null);
                  }}
                  className="mt-2 w-full rounded-lg bg-gold px-2 py-1.5 text-sm font-bold text-noir hover:opacity-90"
                >
                  {t('ministres.nommer')}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

/** Variante exportée pour la fiche réutilisable (non utilisée ici, exportée
 *  pour les tests et la réutilisabilité). */
export { Jauge, Médaillon, initiales, type Ministre };
