import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Card from "../components/Card";
import { NOMS_FINS } from "../engine/fins";
import {
  calculerBilanStatistiques,
  calculerHeritage,
  construireEpilogue,
  croissanceFmiMoyenne,
  NOMS_AXES_HERITAGE,
  type CleAxeHeritage,
} from "../engine/heritage";
import type { GameState } from "../engine/types";
import { formaterVariation, nomPays } from "../utils/format";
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
  const { meilleure, pire } = calculerBilanStatistiques(
    depart,
    partie.statistiques,
  );
  const variationAvecUnite = (variation: typeof meilleure) => {
    const unite = ["pib", "tresor", "dette"].includes(variation.cle)
      ? t("etape13.finPartie.unites.milliards")
      : ["croissance", "chomage", "inflation"].includes(variation.cle)
        ? t("etape13.finPartie.unites.pourcentage")
        : t("etape13.finPartie.unites.points");
    return `${formaterVariation(variation.delta, 1, langue)} ${unite}`;
  };
  const nomFin = NOMS_FINS[partie.fin.code][langue];
  const dateFin = `${String(partie.fin.date.mois).padStart(2, "0")}/${partie.fin.date.annee}`;

  return (
    <section className="flex min-h-dvh w-full items-start justify-center overflow-y-auto bg-ciel-milieu px-4 py-6">
      <section className="flex w-full max-w-lg flex-col gap-4">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-or">
            {t("etape13.finPartie.titre")}
          </p>
          <h1 className="mt-1 font-titre text-3xl font-black text-encre">
            {nomFin}
          </h1>
          <p className="mt-2 text-sm text-slate-200">
            {t("etape13.finPartie.date", { date: dateFin })} ·{" "}
            {t("etape13.finPartie.duree", { duree: dureeTexte })}
          </p>
        </header>
        <Card className="flex flex-col gap-3">
          <h2 className="text-center font-bold text-or">
            {t("etape13.finPartie.score")}: {heritage.total.toFixed(1)}/100
          </h2>
          {(Object.keys(NOMS_AXES_HERITAGE) as CleAxeHeritage[]).map((axe) => (
            <div key={axe} className="flex flex-col gap-1">
              <div className="flex justify-between text-sm text-encre">
                <span>{t(`etape13.axes.${axe}`)}</span>
                <span>{heritage[axe].toFixed(1)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-creme/30">
                <div
                  className="h-full rounded-full bg-or"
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
              {t(`indicateurs.${meilleure.cle}`, {
                defaultValue: meilleure.cle,
              })} ({variationAvecUnite(meilleure)})
            </p>
          </div>
          <div>
            <p className="text-slate-400">{t("etape13.finPartie.pire")}</p>
            <p className="font-semibold text-down">
              {t(`indicateurs.${pire.cle}`, { defaultValue: pire.cle })} (
              {variationAvecUnite(pire)})
            </p>
          </div>
        </Card>
        <Card className="flex flex-col gap-1 text-sm">
          <h2 className="font-semibold text-or">
            {t("etape13.finPartie.fmi")}
          </h2>
          <p className="text-encre">
            {t("etape13.finPartie.vous", {
              valeur: moyenneCroissance.toFixed(1),
            })}
          </p>
          <p className="text-slate-200">
            {t("etape13.finPartie.prevision", {
              valeur: croissanceFmi.toFixed(1),
            })}
          </p>
        </Card>
        <Card data-testid="epilogue-paragraphes" className="flex flex-col gap-3">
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
