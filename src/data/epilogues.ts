/**
 * Textes d'épilogue (plan étape 13 §11c). Rédigés par le vérificateur le 2026-12-16.
 * Style « livre d'histoire », aucun vrai dirigeant nommé.
 * Variables : {pays} = nom du pays, {duree} = durée au pouvoir (ex. « 7 ans et 3 mois »).
 * Paragraphe 1 = EPILOGUES_FINS[code] ; paragraphe 2 = axe le plus haut ; paragraphe 3 = axe le plus bas.
 * Niveaux : bas < 40, moyen 40–60, haut > 60 [réglage de jeu].
 */
export type TexteEpilogue = { fr: string; en: string };
export type NiveauAxe = "bas" | "moyen" | "haut";

export const EPILOGUES_FINS: Record<string, TexteEpilogue> = {
  defaite_electorale: {
    fr: "Après {duree} au pouvoir, le président de {pays} fut battu dans les urnes. Il reconnut sa défaite et transmit le pouvoir à son successeur : les historiens retiendront que l'alternance a fonctionné.",
    en: "After {duree} in power, the president of {pays} was defeated at the ballot box. He conceded and handed power to his successor: historians will note that democratic change worked.",
  },
  renverse_parlement: {
    fr: "Après {duree} au pouvoir, le chef du gouvernement de {pays} fut renversé par un vote du Parlement. Sa majorité s'était effritée, mois après mois, jusqu'à la rupture.",
    en: "After {duree} in power, the head of government of {pays} was toppled by a parliamentary vote. His majority had eroded month after month until it broke.",
  },
  destitution: {
    fr: "Après {duree} au pouvoir, le président de {pays} fut destitué. Les scandales et la perte de ses soutiens au Congrès eurent raison de lui.",
    en: "After {duree} in power, the president of {pays} was removed from office. Scandals and the loss of his support in Congress brought him down.",
  },
  coup_etat: {
    fr: "Après {duree} au pouvoir, le président de {pays} fut renversé par l'armée. Les blindés prirent position devant le palais à l'aube ; le soir même, un nouveau pouvoir parlait à la télévision.",
    en: "After {duree} in power, the president of {pays} was overthrown by the army. Armoured vehicles surrounded the palace at dawn; by evening, a new regime was speaking on television.",
  },
  revolution: {
    fr: "Après {duree} au pouvoir, le président de {pays} fut chassé par la rue. Abandonné l'un après l'autre par ses soutiens, il dut quitter le palais sous la pression de la foule.",
    en: "After {duree} in power, the president of {pays} was driven out by the street. Abandoned by his supporters one after another, he had to leave the palace under pressure from the crowd.",
  },
  ecarte_par_parti: {
    fr: "Après {duree} au pouvoir, le dirigeant de {pays} fut écarté par son propre parti. Lors d'un congrès sans surprise apparente, ses rivaux avaient déjà décidé de sa succession.",
    en: "After {duree} in power, the leader of {pays} was pushed aside by his own party. At a congress that seemed routine, his rivals had already settled his succession.",
  },
  faillite: {
    fr: "Après {duree} au pouvoir, le président de {pays} tomba avec les finances de l'État. Les caisses vides, les salaires impayés et la dette impossible à rembourser firent perdre toute confiance dans son gouvernement.",
    en: "After {duree} in power, the president of {pays} fell along with the state's finances. Empty coffers, unpaid wages and unpayable debt destroyed all confidence in his government.",
  },
  defaite_militaire: {
    fr: "Après {duree} au pouvoir, le président de {pays} ne survécut pas politiquement à la défaite de son armée. La guerre perdue emporta son régime.",
    en: "After {duree} in power, the president of {pays} did not survive politically the defeat of his army. The lost war swept away his regime.",
  },
  depart_volontaire: {
    fr: "Après {duree} au pouvoir, le président de {pays} quitta ses fonctions à la fin de son dernier mandat, comme le voulait la Constitution. Ce départ digne fut salué dans le pays et à l'étranger.",
    en: "After {duree} in power, the president of {pays} stepped down at the end of his last term, as the constitution required. This dignified exit was praised at home and abroad.",
  },
  mort_au_pouvoir: {
    fr: "Après {duree} au pouvoir, le président de {pays} mourut en fonctions. Le pays observa un deuil national, puis la succession prévue par la loi s'organisa.",
    en: "After {duree} in power, the president of {pays} died in office. The country observed national mourning, then the legal succession was organised.",
  },
  mort_de_vieillesse: {
    fr: "Après {duree} au pouvoir, le dirigeant de {pays} s'éteignit à un âge très avancé. Une époque entière se refermait avec lui.",
    en: "After {duree} in power, the leader of {pays} passed away at a very advanced age. A whole era closed with him.",
  },
  abdication: {
    fr: "Après {duree} de règne, le roi de {pays} abdiqua en faveur de son héritier. La transition se fit dans le calme, selon les règles de la monarchie.",
    en: "After {duree} on the throne, the king of {pays} abdicated in favour of his heir. The transition took place calmly, according to the rules of the monarchy.",
  },
};

export const EPILOGUES_AXES: Record<
  string,
  Record<NiveauAxe, TexteEpilogue>
> = {
  prosperite: {
    haut: {
      fr: "Sur le plan économique, ces années furent celles d'une croissance supérieure aux prévisions : de nouveaux emplois apparurent et le niveau de vie progressa.",
      en: "Economically, these were years of growth above forecasts: new jobs appeared and living standards rose.",
    },
    moyen: {
      fr: "Sur le plan économique, le pays suivit à peu près la trajectoire prévue, sans miracle ni catastrophe.",
      en: "Economically, the country followed roughly the expected path, with neither miracle nor disaster.",
    },
    bas: {
      fr: "Sur le plan économique, le bilan fut décevant : la croissance resta sous les prévisions et beaucoup de familles s'appauvrirent.",
      en: "Economically, the record was disappointing: growth stayed below forecasts and many families grew poorer.",
    },
  },
  developpementHumain: {
    haut: {
      fr: "Les écoles et les hôpitaux progressèrent nettement ; une génération en garda le souvenir.",
      en: "Schools and hospitals improved markedly; a whole generation remembered it.",
    },
    moyen: {
      fr: "La santé et l'éducation évoluèrent peu, entre petits progrès et retards persistants.",
      en: "Health and education changed little, between small gains and persistent gaps.",
    },
    bas: {
      fr: "La santé et l'éducation reculèrent : hôpitaux sans moyens et classes surchargées marquèrent la période.",
      en: "Health and education declined: under-resourced hospitals and overcrowded classrooms marked the period.",
    },
  },
  stabilite: {
    haut: {
      fr: "Le pays connut une période de calme et d'institutions solides, rare dans son histoire récente.",
      en: "The country enjoyed a period of calm and solid institutions, rare in its recent history.",
    },
    moyen: {
      fr: "La vie politique connut des tensions, mais les institutions tinrent bon.",
      en: "Political life saw tensions, but the institutions held firm.",
    },
    bas: {
      fr: "Ces années furent agitées : crises, grèves et affrontements fragilisèrent l'État.",
      en: "These were turbulent years: crises, strikes and clashes weakened the state.",
    },
  },
  libertes: {
    haut: {
      fr: "Les libertés progressèrent : la presse parla librement et les citoyens purent manifester sans crainte.",
      en: "Freedoms advanced: the press spoke freely and citizens could protest without fear.",
    },
    moyen: {
      fr: "Les libertés restèrent à peu près au même niveau qu'au début du mandat.",
      en: "Freedoms stayed roughly where they were at the start of the term.",
    },
    bas: {
      fr: "Les libertés reculèrent : censure, arrestations et répression laissèrent une marque durable.",
      en: "Freedoms retreated: censorship, arrests and repression left a lasting mark.",
    },
  },
  puissance: {
    haut: {
      fr: "Sur la scène internationale, le pays gagna en poids et en respect.",
      en: "On the world stage, the country gained weight and respect.",
    },
    moyen: {
      fr: "Sur la scène internationale, la place du pays changea peu.",
      en: "On the world stage, the country's position changed little.",
    },
    bas: {
      fr: "Sur la scène internationale, le pays perdit de son influence.",
      en: "On the world stage, the country lost influence.",
    },
  },
};
