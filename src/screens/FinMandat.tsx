import { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "../components/Button";
import Card from "../components/Card";
import {
  chanceChangementConstitution,
  risqueRefusDePartir,
} from "../engine/fin_mandat";
import { useJeuStore } from "../store/gameStore";
import type { ChoixFinMandat } from "../engine/fin_mandat";
import Succession from "./Succession";

export default function FinMandat({
  onContinuer,
}: {
  onContinuer: () => void;
}) {
  const { t, i18n } = useTranslation();
  const partie = useJeuStore((state) => state.partie);
  const choisir = useJeuStore((state) => state.choisirFinMandat);
  const [erreur, setErreur] = useState("");
  const [nomDauphin, setNomDauphin] = useState("");
  const [ouvrirSuccession, setOuvrirSuccession] = useState(false);
  if (!partie) return null;
  if (ouvrirSuccession) return <section className="flex min-h-dvh w-full items-start justify-center overflow-y-auto bg-night px-4 py-6"><div className="w-full max-w-lg"><Succession langue={i18n.language} onFermer={() => { const courant = useJeuStore.getState().partie; if (courant?.dauphin) { const result = choisir("soutenir_dauphin"); if (result.ok) { onContinuer(); return; } setErreur(result.raison); } setOuvrirSuccession(false); }} /></div></section>;
  const coutConstitution = partie.pays.id === "CHN" ? 30 : 50;
  const chance = chanceChangementConstitution(partie) * 100;
  const risque = risqueRefusDePartir(partie) * 100;
  const dauphins = Object.values(partie.ministres ?? {})
    .map((ministre) => ({
      nom: ministre.nomComplet,
      competence: ministre.competence,
    }))
    .sort((a, b) => b.competence - a.competence);
  if (dauphins.length === 0) {
    dauphins.push({ nom: "Dauphin", competence: 5 });
  }
  const agir = (choix: ChoixFinMandat, dauphin = dauphins[0]) => {
    const resultat = choisir(choix, {
      competenceDauphin: dauphin.competence,
      nomDauphin: dauphin.nom,
    });
    if (!resultat.ok) {
      setErreur(resultat.raison);
      return;
    }
    setErreur(resultat.gagne === false ? "dauphin_perd" : "");
    const etat = useJeuStore.getState().partie;
    if (etat && !etat.fin && !etat.finMandatEnAttente) onContinuer();
  };
  const cartes: Array<{
    choix: ChoixFinMandat;
    titre: string;
    implication: string;
  }> = [
    {
      choix: "partir_dignement",
      titre: t("etape13.finMandat.partir"),
      implication: t("etape13.finMandat.partir_effet"),
    },
    {
      choix: "soutenir_dauphin",
      titre: t("etape13.finMandat.dauphin"),
      implication: t("etape13.finMandat.dauphin_effet", {
        competence: dauphins[0].competence,
      }),
    },
    {
      choix: "changer_constitution",
      titre: t("etape13.finMandat.changer"),
      implication: t("etape13.finMandat.changer_effet", {
        cout: coutConstitution,
        chance: chance.toFixed(0),
      }),
    },
    {
      choix: "refuser_de_partir",
      titre: t("etape13.finMandat.refuser"),
      implication: t("etape13.finMandat.refuser_effet", {
        risque: risque.toFixed(0),
      }),
    },
  ];
  return (
    <section className="flex min-h-dvh w-full items-start justify-center overflow-y-auto bg-night px-4 py-6">
      <section className="flex w-full max-w-sm flex-col gap-4">
        <header className="text-center">
          <h1 className="font-titre text-2xl font-bold text-gold">
            {t("etape13.finMandat.titre")}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {t("etape13.finMandat.sousTitre")}
          </p>
        </header>
        {cartes.map((carte) => (
          <Card key={carte.choix} className="flex flex-col gap-3">
            <h2 className="text-lg font-bold text-light">{carte.titre}</h2>
            <p className="text-xs font-semibold uppercase text-gold">
              {t("etape13.finMandat.implications")}
            </p>
            <p className="text-sm text-slate-300">{carte.implication}</p>
            {carte.choix === "soutenir_dauphin" && dauphins.length > 1 && (
              <label className="flex flex-col gap-1 text-sm text-light">
                <span>{t("etape13.finMandat.dauphin")}</span>
                <select
                  id="dauphin-choisi"
                  className="h-11 rounded-lg border border-white/10 bg-night px-3"
                  value={nomDauphin || dauphins[0].nom}
                  onChange={(event) => setNomDauphin(event.target.value)}
                >
                  {dauphins.map((dauphin) => (
                    <option key={dauphin.nom} value={dauphin.nom}>
                      {dauphin.nom} · {dauphin.competence}/10
                    </option>
                  ))}
                </select>
              </label>
            )}
            <Button
              variante="secondaire"
              disabled={
                carte.choix === "changer_constitution" &&
                partie.capitalPolitique < coutConstitution
              }
              onClick={() => {
                if (carte.choix === "soutenir_dauphin" && partie.dauphinActif) { setOuvrirSuccession(true); return; }
                if (carte.choix === "soutenir_dauphin" && !partie.dauphin) { setOuvrirSuccession(true); return; }
                const dauphin =
                  dauphins.find((item) => item.nom === nomDauphin) ??
                  dauphins[0];
                agir(carte.choix, dauphin);
              }}
            >
              {t("etape13.finMandat.choisir")}
            </Button>
          </Card>
        ))}
        {erreur && (
          <p role="alert" className="text-center text-sm text-down">
            {t(`etape13.finMandat.erreurs.${erreur}`, {
              defaultValue: t("etape13.finMandat.erreur", { raison: erreur }),
            })}
          </p>
        )}
      </section>
    </section>
  );
}
