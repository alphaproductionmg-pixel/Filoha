import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Card from "../components/Card";
import { useJeuStore } from "../store/gameStore";

export default function Resultats({
  onContinuer,
}: {
  onContinuer: () => void;
}) {
  const { t } = useTranslation();
  const partie = useJeuStore((state) => state.partie);
  const resultats = partie?.resultatsElections ?? [];
  const resultat = resultats[resultats.length - 1];
  const [depouille, setDepouille] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setDepouille(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);
  if (!partie || !resultat) return null;
  const date = resultat.date.split("-").reverse().join("/");

  return (
    <section className="flex min-h-dvh w-full items-center justify-center overflow-y-auto bg-ciel-milieu px-4 py-6">
      <section className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-center font-titre text-2xl font-bold text-or">
          {t("etape13.resultats.titre")}
        </h1>
        <p className="text-center text-sm text-slate-200">
          {t("etape13.resultats.scrutin", { date })}
        </p>
        <Card className="flex flex-col items-center gap-4 py-8 text-center">
          {!depouille ? (
            <>
              <div
                className="h-16 w-16 animate-pulse rounded-full border-4 border-or border-t-transparent"
                aria-label={t("etape13.resultats.compte")}
              />
              <p className="text-encre">{t("etape13.resultats.compte")}</p>
            </>
          ) : (
            <>
              <p className="text-sm uppercase tracking-widest text-slate-400">
                {t(
                  resultat.gagne
                    ? resultat.type === "dirigeant" && resultat.secondTour
                      ? "etape13.resultats.elu_second_tour"
                      : "etape13.resultats.elu"
                    : "etape13.resultats.battu",
                )}
              </p>
              <p
                className={`text-5xl font-black ${resultat.gagne ? "text-up" : "text-down"}`}
              >
                {resultat.scoreAffiche.toFixed(1)} %
              </p>
              <p className="text-sm text-slate-200">
                {t("etape13.resultats.voix")}
              </p>
              {resultat.type === "legislative" && (
                <>
                  <div
                    className="w-full rounded-full bg-creme/30 p-1"
                    aria-label={`${resultat.partSieges.toFixed(1)}%`}
                  >
                    <div
                      className="h-3 rounded-full bg-or transition-all duration-1000"
                      style={{
                        width: `${Math.max(0, Math.min(100, resultat.partSieges))}%`,
                      }}
                    />
                  </div>
                  <p className="text-encre">
                    {t("etape13.resultats.sieges")}: {resultat.partSieges.toFixed(1)} %
                  </p>
                </>
              )}
              {resultat.secondTour && !resultat.gagne && (
                <p className="text-amber-300">{t("etape13.resultats.tour2")}</p>
              )}
            </>
          )}
        </Card>
        {depouille && (
          <Button onClick={onContinuer}>
            {t("etape13.resultats.continuer")}
          </Button>
        )}
      </section>
    </section>
  );
}
