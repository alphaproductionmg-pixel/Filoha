/**
 * Les 10 agents du Cabinet du président — maquette validée cabinet_president.html (16/12/2026).
 * RÉGLAGES DE JEU. Fichier fabriqué par le vérificateur (copie exacte du tableau A de la maquette).
 * id, role, nom, g (h/f), peau/fond (couleurs avatar), fait (ce qu'il fait), txt(n) (effet affiché au niveau n),
 * fx(n) (effet chiffré au niveau n), vrai (exemple réel), missions [{t, x, cap (capital), jours, base (chance %),
 * ok, ko, risqueTxt?}], enquete (le chef des enquêteurs n'a pas de mission : il fait les enquêtes).
 * Chance d'une mission = min(95, base + 8 × niveau). Effets des missions : EFM de cab.js (voir message IA 3, partie C).
 * Prix des niveaux : voir REGLAGES_FLOUZE (130/260/390/520, à confirmer) — l'ancien COUT de la maquette
 * ([0,150,300,600,1000]) n'est PLUS utilisé.
 */
export interface MissionAgent { t: string; x: string; cap: number; jours: number; base: number; ok: string; ko: string; risqueTxt?: string }
export interface DonneesAgent {
  id: string; role: string; nom: string; g: 'h' | 'f'; peau: string; fond: string; fait: string;
  txt: (n: number) => string; fx: (n: number) => Record<string, number>; vrai: string;
  missions?: MissionAgent[]; enquete?: boolean;
}
export const RANGS_AGENT = ["Débutant","Confirmé","Expérimenté","Expert","Élite"] as const;
export const DEBLOCAGE_AGENTS: Record<string, null | [compteur: string, seuil: number, texte: string]> = {
  dircab: null, com: null, enq: null, jur: ['lois', 1, '1re loi adoptée'], eco: ['budgets', 1, '1er budget voté'],
  parl: ['lois', 5, '5 lois adoptées'], diplo: ['mois', 6, '6 mois de jeu'], secu: ['crises', 1, '1re crise surmontée'],
  sg: ['mois', 9, '9 mois de jeu'], med: ['annees', 1, '1 an au pouvoir'],
};
export const AGENTS_CABINET: DonneesAgent[] = [
 {id:"dircab",role:"Directeur de cabinet",nom:"Hery",g:"h",peau:"#8d5a3b",fond:"#2d6cc0",
  fait:"Organise votre agenda, filtre les visiteurs, fait suivre vos décisions.",
  txt:(n: number): string =>`+${n*4} % de temps du président`,fx:(n: number): Record<string, number> =>({temps:n*4}),
  vrai:"France : le directeur de cabinet dirige l'équipe de l'Élysée. États-Unis : le « Chief of Staff » décide qui entre dans le Bureau ovale.",
  missions:[{t:"Libérer votre agenda cette semaine",x:"Il annule les rendez-vous secondaires.",cap:1,jours:1,base:45,ok:"+20 % de temps du président cette semaine.",ko:"Un ministre vexé se plaint d'avoir été décommandé."}]},
 {id:"sg",role:"Secrétaire général",nom:"Lova",g:"f",peau:"#a8704a",fond:"#7a4cc2",
  fait:"Fait le lien avec le Premier ministre et les ministres. Prépare les lois.",
  txt:(n: number): string =>`Lois préparées ${n*10} % plus vite`,fx:(_n: number): Record<string, number> => ({}),
  vrai:"France : le secrétaire général de l'Élysée coordonne avec le gouvernement. Madagascar : le Secrétariat général de la Présidence suit les dossiers des ministères.",
  missions:[{t:"Préparer un projet de loi",x:"Rédige la loi avec les ministères.",cap:2,jours:4,base:50,ok:"Projet de loi prêt pour le Parlement.",ko:"Texte mal écrit, à reprendre."}]},
 {id:"enq",role:"Chef des enquêteurs",nom:"Fidy",g:"h",peau:"#6e4630",fond:"#1d2b44",
  fait:"Dirige vos enquêteurs. Ils découvrent le vrai camp, le prix et les secrets des députés, ministres et opposants.",
  txt:(n: number): string =>`Rapports justes à ${Math.min(95,60+8*n)} % · ${n} enquête${n>1?'s':''} en même temps`,fx:(_n: number): Record<string, number> => ({}),
  vrai:"France : de 1982 à 1986, une cellule de l'Élysée a mis sur écoute illégalement journalistes et avocats ; des responsables ont été condamnés en 2005. États-Unis : le Watergate (1972) a forcé Nixon à démissionner en 1974.",
  enquete:true},
 {id:"com",role:"Communication",nom:"Mialy",g:"f",peau:"#9b6440",fond:"#c07a12",
  fait:"Écrit vos discours, répond aux journalistes, surveille les réseaux sociaux.",
  txt:(n: number): string =>`Popularité +${(n*0.2).toFixed(1).replace(".",",")} par mois`,fx:(n: number): Record<string, number> =>({popularite:n*0.2}),
  vrai:"États-Unis : le porte-parole de la Maison-Blanche répond chaque jour aux journalistes.",
  missions:[{t:"Contrer une rumeur",x:"Réponse rapide sur les réseaux et à la radio.",cap:1,jours:1,base:40,ok:"La rumeur s'éteint.",ko:"La réponse attire encore plus l'attention sur la rumeur.",risqueTxt:"Risque de scandale +3"}]},
 {id:"jur",role:"Conseiller juridique",nom:"Tojo",g:"h",peau:"#7d4f33",fond:"#3a8d2f",
  fait:"Vérifie que vos lois respectent la Constitution. Prépare votre défense.",
  txt:(n: number): string =>`Risque de scandale −${(n*0.4).toFixed(1).replace(".",",")} par mois · annulation des lois −${n*10} %`,fx:(n: number): Record<string, number> =>({risque:-n*0.4}),
  vrai:"États-Unis : le « White House Counsel ». Madagascar : la Haute Cour constitutionnelle (HCC) peut annuler une loi contraire à la Constitution.",
  missions:[{t:"Vérifier une loi avant le vote",x:"Il relit la loi article par article.",cap:1,jours:2,base:55,ok:"La Cour ne pourra pas l'annuler.",ko:"Il rate un article fragile."}]},
 {id:"eco",role:"Conseiller économique",nom:"Nirina",g:"f",peau:"#8d5a3b",fond:"#0f8a8a",
  fait:"Prépare le budget, prévoit la croissance, conseille sur les impôts.",
  txt:(n: number): string =>`Impôts mieux collectés : recettes +${(n*0.2).toFixed(1).replace(".",",")} % chaque mois`,fx:(n: number): Record<string, number> =>({recettes:n*0.2}),
  vrai:"États-Unis : le Conseil économique national (créé en 1993) conseille le président.",
  missions:[{t:"Vérifier les chiffres d'un ministre",x:"Recompter le déficit ou l'inflation annoncés.",cap:1,jours:2,base:55,ok:"Vous savez si les chiffres sont vrais.",ko:"Il ne trouve rien (même s'il y a quelque chose)."}]},
 {id:"diplo",role:"Conseiller diplomatique",nom:"Haja",g:"h",peau:"#a8704a",fond:"#b5302a",
  fait:"Prépare vos voyages, vos sommets et vos appels avec les autres chefs d'État.",
  txt:(n: number): string =>`Tensions −${(n*0.2).toFixed(1).replace(".",",")} par mois · accords en sommet +${n*4} %`,fx:(n: number): Record<string, number> =>({tensions:-n*0.2}),
  vrai:"France : la cellule diplomatique de l'Élysée ; le « sherpa » prépare les sommets du G7 et du G20.",
  missions:[{t:"Préparer un sommet",x:"Négocie à l'avance ce qui sera signé.",cap:2,jours:4,base:45,ok:"Un accord est prêt avant le sommet.",ko:"Rien de prêt : tout se jouera sur place."}]},
 {id:"parl",role:"Relations Parlement",nom:"Soa",g:"f",peau:"#6e4630",fond:"#5b6b8a",
  fait:"Connaît chaque député. Compte les voix avant les votes.",
  txt:(n: number): string =>`Soutien du Parlement +${(n*0.2).toFixed(1).replace(".",",")} par mois · votes estimés à ±${12-2*n} députés`,fx:(n: number): Record<string, number> =>({soutienParlement:n*0.2}),
  vrai:"États-Unis : le bureau des affaires législatives de la Maison-Blanche négocie avec le Congrès, élu par élu.",
  missions:[{t:"Compter les voix avant un vote",x:"Appelle chaque groupe.",cap:1,jours:1,base:60,ok:"Pointage précis des voix.",ko:"Pointage faux de plusieurs voix."}]},
 {id:"secu",role:"Sécurité présidentielle",nom:"Andry",g:"h",peau:"#7d4f33",fond:"#8a5a2b",
  fait:"Protège votre vie et votre famille. Surveille la loyauté des officiers.",
  txt:(n: number): string =>`Risque de complot ou de coup d'État −${n*10} %`,fx:(_n: number): Record<string, number> => ({}),
  vrai:"France : le Groupe de sécurité de la présidence de la République (GSPR). États-Unis : le Secret Service.",
  missions:[{t:"Vérifier la loyauté des officiers",x:"Il observe discrètement les chefs de l'armée.",cap:3,jours:4,base:45,ok:"Vous savez quels officiers complotent.",ko:"Les officiers remarquent la surveillance."}]},
 {id:"med",role:"Médecin personnel",nom:"Fara",g:"f",peau:"#9b6440",fond:"#c2477a",
  fait:"Suit votre santé. Lui seul connaît votre vrai état.",
  txt:(n: number): string =>`Votre santé +${(n*0.2).toFixed(1).replace(".",",")} par mois · maladie détectée ${n*15} % plus tôt`,fx:(n: number): Record<string, number> =>({santePres:n*0.2}),
  vrai:"France : en 1996, le livre du médecin de François Mitterrand a révélé que son cancer était caché depuis 1981.",
  missions:[{t:"Bilan de santé complet",x:"Prise de sang, cœur, tension.",cap:1,jours:1,base:75,ok:"Vous connaissez votre vraie santé.",ko:"Le bilan ne voit pas tout."}]},
];
