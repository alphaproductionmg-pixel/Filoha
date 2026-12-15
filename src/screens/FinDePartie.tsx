import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Card from "../components/Card";
import { NOMS_FINS } from "../engine/fins";
import {
  calculerHeritage,
  construireEpilogue,
  croissanceFmiMoyenne,
  NOMS_AXES_HERITAGE,
  type CleAxeHeritage,
} from "../engine/heritage";
import type { GameState } from "../engine/types";
import { nomPays } from "../utils/format";
import { useJeuStore } from "../store/gameStore";

export default function FinDePartie({ onRejouer }: { onRejouer: () => void }) {
  const { t, i18n } = useTranslation();
  const partie = useJeuStore((state) => state.partie);
  if (!partie?.fin) return null;
  const langue = i18n.language.startsWith("en") ? "en" : "fr";
  const depart = partie.statsDepart ?? partie.statistiques;
  const dureeMois = partie.moisJoues ?? partie.tour;
  const moyenneCroissance = partie.moisJoues
    ? (partie.croissanceCumulee ?? 0) / partie.moisJoues
    : partie.statistiques.croissance;
  const annees = Array.from(
    { length: Math.max(1, partie.fin.date.annee - 2026 + 1) },
    (_, index) => 2026 + index,
  );
  const heritage = calculerHeritage(
    partie,
    { ...partie, statistiques: depart } as GameState,
    moyenneCroissance,
    annees,
  );
  const croissanceFmi = croissanceFmiMoyenne(partie.pays.id, annees);
  const dureeTexte = t(
    dureeMois / 12 >= 1
      ? "etape13.finPartie.ans_mois"
      : "etape13.finPartie.an_mois",
    {
      ans: Math.floor(dureeMois / 12),
      mois: dureeMois % 12,
    },
  );
  const paragraphes = useMemo(
    () =>
      construireEpilogue(
        partie.fin!.code,
        nomPays(partie.pays, langue),
        dureeTexte,
        heritage,
        langue,
      ),
    [partie.fin?.code, partie.pays, langue, dureeTexte, heritage],
  );
  const variations = Object.entries(depart)
    .filter(
      ([, valeur]) => typeof valeur === "number" && Number.isFinite(valeur),
    )
    .map(([cle, valeur]) => ({
      cle,
      delta:
        Number(partie.statistiques[cle as keyof typeof partie.statistiques]) -
        Number(valeur),
    }))
    .filter((item) => Number.isFinite(item.delta));
  const meilleure = variations.reduce(
    (best, item) => (item.delta > best.delta ? item : best),
    { cle: "", delta: -Infinity },
  );
  const pire = variations.reduce(
    (worst, item) => (item.delta < worst.delta ? item : worst),
    { cle: "", delta: Infinity },
  );
  const nomFin = NOMS_FINS[partie.fin.code][langue];
  const dateFin = `${String(partie.fin.date.mois).padStart(2, "0")}/${partie.fin.date.annee}`;

  return (
    <section className="flex min-h-dvh w-full items-start justify-center overflow-y-auto bg-night px-4 py-6">
      <section className="flex w-full max-w-lg flex-col gap-4">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold">
            {t("etape13.finPartie.titre")}
          </p>
          <h1 className="mt-1 font-titre text-3xl font-black text-light">
            {nomFin}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {t("etape13.finPartie.date", { date: dateFin })} ·{" "}
            {t("etape13.finPartie.duree", { duree: dureeTexte })}
          </p>
        </header>
        <Card className="flex flex-col gap-3">
          <h2 className="text-center font-bold text-gold">
            {t("etape13.finPartie.score")}: {heritage.total.toFixed(1)}/100
          </h2>
          {(Object.keys(NOMS_AXES_HERITAGE) as CleAxeHeritage[]).map((axe) => (
            <div key={axe} className="flex flex-col gap-1">
              <div className="flex justify-between text-sm text-light">
                <span>{t(`etape13.axes.${axe}`)}</span>
                <span>{heritage[axe].toFixed(1)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-night">
                <div
                  className="h-full rounded-full bg-gold"
                  style={{ width: `${heritage[axe]}%` }}
                />
              </div>
            </div>
          ))}
        </Card>
        <Card className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-slate-400">{t("etape13.finPartie.meilleur")}</p>
            <p className="font-semibold text-up">
              {meilleure.cle
                ? t(`indicateurs.${meilleure.cle}`, {
                    defaultValue: meilleure.cle,
                  })
                : t("etape13.finPartie.aucun")}{" "}
              {Number.isFinite(meilleure.delta)
                ? `(+${meilleure.delta.toFixed(1)})`
                : ""}
            </p>
          </div>
          <div>
            <p className="text-slate-400">{t("etape13.finPartie.pire")}</p>
            <p className="font-semibold text-down">
              {pire.cle
                ? t(`indicateurs.${pire.cle}`, { defaultValue: pire.cle })
                : t("etape13.finPartie.aucun")}{" "}
              {Number.isFinite(pire.delta) ? `(${pire.delta.toFixed(1)})` : ""}
            </p>
          </div>
        </Card>
        <Card className="flex flex-col gap-1 text-sm">
          <h2 className="font-semibold text-gold">
            {t("etape13.finPartie.fmi")}
          </h2>
          <p className="text-light">
            {t("etape13.finPartie.vous", {
              valeur: moyenneCroissance.toFixed(1),
            })}
          </p>
          <p className="text-slate-300">
            {t("etape13.finPartie.prevision", {
              valeur: croissanceFmi.toFixed(1),
            })}
          </p>
        </Card>
        <Card className="flex flex-col gap-3">
          {paragraphes.map((paragraphe, index) => (
            <p key={index} className="text-sm leading-relaxed text-slate-200">
              {paragraphe}
            </p>
          ))}
        </Card>
        <Button onClick={onRejouer}>{t("etape13.finPartie.rejouer")}</Button>
      </section>
    </section>
  );
}
