/**
 * Textes des bulles « i » (étape 09B §7B). Rédigés par le vérificateur le 2026-12-16.
 * Chaque texte explique CE QUE C'EST et CE QUE ÇA FAIT en général, sans chiffre.
 * Les chiffres (coûts, effets, groupes pour / contre) sont ajoutés AUTOMATIQUEMENT
 * depuis les données du jeu par le composant BulleInfo (jamais écrits ici).
 * Ajouter une explication = ajouter une ligne.
 */
export type TexteAide = { fr: string; en: string };

/** Impôts (clés de CleImpot). « + » = monter le taux, « − » = le baisser. */
export const AIDE_IMPOTS: Record<string, { quoi: TexteAide; plus: TexteAide; moins: TexteAide }> = {
  ir: {
    quoi: { fr: "Impôt sur le revenu : ce que les ménages paient sur leur salaire et leurs revenus.", en: "Income tax: what households pay on their wages and income." },
    plus: { fr: "Plus d'argent pour l'État, mais les ménages ont moins à dépenser : la popularité et la consommation baissent.", en: "More money for the state, but households have less to spend: popularity and consumption fall." },
    moins: { fr: "Les ménages gardent plus d'argent et sont contents, mais l'État perd des recettes.", en: "Households keep more money and are pleased, but the state loses revenue." },
  },
  is: {
    quoi: { fr: "Impôt sur les sociétés : ce que les entreprises paient sur leurs bénéfices.", en: "Corporate tax: what companies pay on their profits." },
    plus: { fr: "Plus de recettes, mais les entreprises et les investisseurs étrangers sont moins attirés : la croissance peut ralentir.", en: "More revenue, but companies and foreign investors are less attracted: growth may slow." },
    moins: { fr: "Attire les entreprises et les investisseurs, mais l'État perd des recettes et le peuple peut y voir un cadeau aux riches.", en: "Attracts companies and investors, but the state loses revenue and people may see it as a gift to the rich." },
  },
  cotisations: {
    quoi: { fr: "Cotisations sociales : prélevées sur les salaires pour payer retraites, santé et chômage.", en: "Social contributions: taken from wages to pay for pensions, health and unemployment." },
    plus: { fr: "Finance la protection sociale, mais rend l'embauche plus chère : le chômage peut monter.", en: "Funds social protection, but makes hiring more expensive: unemployment may rise." },
    moins: { fr: "Encourage l'embauche, mais il faut trouver l'argent ailleurs pour la protection sociale.", en: "Encourages hiring, but the money for social protection must be found elsewhere." },
  },
  tva: {
    quoi: { fr: "TVA : taxe payée par tout le monde sur ce qu'on achète.", en: "VAT: a tax everyone pays on what they buy." },
    plus: { fr: "Rapporte beaucoup et vite, mais les prix montent et les pauvres sont les plus touchés.", en: "Raises a lot of money quickly, but prices rise and the poor are hit hardest." },
    moins: { fr: "Les prix baissent un peu et le peuple apprécie, mais l'État perd beaucoup de recettes.", en: "Prices fall a little and people like it, but the state loses a lot of revenue." },
  },
  accises: {
    quoi: { fr: "Accises : taxes sur certains produits (carburant, alcool, tabac).", en: "Excise duties: taxes on certain products (fuel, alcohol, tobacco)." },
    plus: { fr: "Plus de recettes, mais le carburant plus cher touche les transports et peut fâcher la population.", en: "More revenue, but dearer fuel hits transport and can anger the population." },
    moins: { fr: "Le carburant et ces produits coûtent moins cher, mais l'État perd des recettes.", en: "Fuel and these products cost less, but the state loses revenue." },
  },
  douane: {
    quoi: { fr: "Droits de douane : taxes sur les produits qui entrent dans le pays.", en: "Customs duties: taxes on goods entering the country." },
    plus: { fr: "Protège les producteurs du pays et rapporte de l'argent, mais les produits importés coûtent plus cher.", en: "Protects local producers and raises money, but imported goods cost more." },
    moins: { fr: "Les produits importés coûtent moins cher, mais les producteurs du pays subissent plus de concurrence.", en: "Imported goods cost less, but local producers face more competition." },
  },
  autresImpots: {
    quoi: { fr: "Autres impôts : impôts fonciers, taxes locales et petites taxes diverses.", en: "Other taxes: property taxes, local taxes and various small levies." },
    plus: { fr: "Un peu plus de recettes, avec un mécontentement modéré.", en: "A little more revenue, with moderate discontent." },
    moins: { fr: "Un petit soulagement pour la population, une petite perte pour l'État.", en: "A small relief for the population, a small loss for the state." },
  },
};

/** Postes de dépenses (clés de ClePoste). */
export const AIDE_POSTES: Record<string, { quoi: TexteAide; plus: TexteAide; moins: TexteAide }> = {
  sante: {
    quoi: { fr: "Santé : hôpitaux, médecins, médicaments, vaccins.", en: "Health: hospitals, doctors, medicines, vaccines." },
    plus: { fr: "La santé de la population s'améliore peu à peu (plusieurs mois) ; coûte cher au Trésor.", en: "Public health slowly improves (several months); costly for the treasury." },
    moins: { fr: "Économise de l'argent, mais la santé se dégrade et les médecins peuvent faire grève.", en: "Saves money, but health worsens and doctors may strike." },
  },
  education: {
    quoi: { fr: "Éducation : écoles, enseignants, universités.", en: "Education: schools, teachers, universities." },
    plus: { fr: "Le niveau d'éducation monte lentement : c'est un investissement à long terme.", en: "Education levels rise slowly: a long-term investment." },
    moins: { fr: "Économise de l'argent, mais risque de grève des enseignants et de baisse du niveau.", en: "Saves money, but risks teacher strikes and falling standards." },
  },
  defense: {
    quoi: { fr: "Défense : armée, équipements, soldes des militaires.", en: "Defence: army, equipment, soldiers' pay." },
    plus: { fr: "L'armée est plus forte et plus fidèle, mais cet argent ne va pas ailleurs.", en: "The army is stronger and more loyal, but that money doesn't go elsewhere." },
    moins: { fr: "Libère de l'argent, mais l'armée peut se mécontenter ; dangereux dans les pays où elle pèse en politique.", en: "Frees up money, but the army may grow unhappy; dangerous where it plays a political role." },
  },
  securite: {
    quoi: { fr: "Sécurité : police, gendarmerie, justice, prisons.", en: "Security: police, gendarmerie, justice, prisons." },
    plus: { fr: "La criminalité baisse et la police est plus fidèle.", en: "Crime falls and the police are more loyal." },
    moins: { fr: "Économise de l'argent, mais la criminalité peut augmenter.", en: "Saves money, but crime may rise." },
  },
  social: {
    quoi: { fr: "Social : aides aux pauvres, retraites, allocations chômage.", en: "Social: aid to the poor, pensions, unemployment benefits." },
    plus: { fr: "Les pauvres et le peuple sont plus contents, les tensions baissent ; coûte cher.", en: "The poor and the people are happier and tensions fall; costly." },
    moins: { fr: "Grosse économie possible, mais les tensions sociales et les manifestations augmentent.", en: "Big savings possible, but social tensions and protests increase." },
  },
  economie: {
    quoi: { fr: "Économie : routes, électricité, aides aux entreprises et à l'agriculture.", en: "Economy: roads, electricity, support for businesses and farming." },
    plus: { fr: "Les infrastructures et la croissance s'améliorent sur plusieurs années.", en: "Infrastructure and growth improve over several years." },
    moins: { fr: "Économise de l'argent, mais les infrastructures vieillissent et la croissance en souffre.", en: "Saves money, but infrastructure ages and growth suffers." },
  },
  administration: {
    quoi: { fr: "Administration : fonctionnaires, ministères, fonctionnement de l'État.", en: "Administration: civil servants, ministries, running the state." },
    plus: { fr: "L'État fonctionne mieux, mais trop de dépenses ici peut nourrir la corruption.", en: "The state runs better, but too much spending here can feed corruption." },
    moins: { fr: "Économise de l'argent, mais les fonctionnaires sont mécontents et les services ralentissent.", en: "Saves money, but civil servants are unhappy and services slow down." },
  },
};

/** Statistiques affichées (clés de Statistiques, plus « capital »). */
export const AIDE_STATS: Record<string, TexteAide> = {
  popularite: { fr: "Ce que le peuple pense de toi (0 à 100). Le sondage l'estime, avec une marge d'erreur. Trop basse : manifestations, défaite aux élections, révolution.", en: "What the people think of you (0–100). The poll estimates it, with a margin of error. Too low: protests, election defeat, revolution." },
  stabilite: { fr: "Le calme du pays et la solidité du pouvoir. Si elle baisse trop avec une armée mécontente : risque de coup d'État.", en: "How calm the country is and how solid power is. Too low with an unhappy army: risk of a coup." },
  tensions: { fr: "La colère qui monte dans la société. Hautes : grèves, manifestations, émeutes.", en: "Anger building in society. High: strikes, protests, riots." },
  croissance: { fr: "De combien l'économie grandit chaque année, en %. Elle crée des emplois et des recettes.", en: "How much the economy grows each year, in %. It creates jobs and revenue." },
  tresor: { fr: "L'argent dans les caisses de l'État. Recettes moins dépenses chaque mois. Vide : il faut emprunter.", en: "The money in the state's coffers. Revenue minus spending each month. Empty: the state must borrow." },
  dette: { fr: "Ce que l'État doit, en % du PIB. Trop haute : les intérêts coûtent cher et les marchés peuvent paniquer.", en: "What the state owes, as % of GDP. Too high: interest becomes costly and markets may panic." },
  inflation: { fr: "La hausse des prix par an, en %. Haute : le peuple s'appauvrit et se fâche.", en: "Yearly rise in prices, in %. High: people get poorer and angrier." },
  chomage: { fr: "La part des gens qui cherchent un travail sans en trouver, en %.", en: "Share of people looking for work who cannot find any, in %." },
  corruption: { fr: "À quel point l'argent public est détourné (0 à 100, plus c'est haut, pire c'est). Elle fait fuir les investisseurs et fâche le peuple.", en: "How much public money is diverted (0–100, higher is worse). It scares investors and angers people." },
  criminalite: { fr: "Le niveau de délinquance (plus c'est haut, pire c'est). La sécurité la fait baisser.", en: "Crime level (higher is worse). Security spending lowers it." },
  sante: { fr: "La qualité de la santé de la population. Le budget santé la fait monter lentement.", en: "Quality of public health. The health budget raises it slowly." },
  education: { fr: "Le niveau d'éducation. Il monte lentement avec le budget éducation.", en: "Education level. It rises slowly with the education budget." },
  infrastructures: { fr: "Routes, électricité, eau, internet. Elles aident la croissance.", en: "Roads, electricity, water, internet. They help growth." },
  environnement: { fr: "L'état de la nature : forêts, pollution. Bas : catastrophes plus fréquentes.", en: "State of nature: forests, pollution. Low: more frequent disasters." },
  puissanceMilitaire: { fr: "La force de l'armée face aux autres pays.", en: "The army's strength compared with other countries." },
  liberte: { fr: "Les libertés des citoyens : presse, opinion, manifestation. La répression les fait baisser.", en: "Citizens' freedoms: press, speech, protest. Repression lowers them." },
  soutienArmee: { fr: "La fidélité de l'armée envers toi. Basse : danger de coup d'État, surtout là où l'armée pèse en politique.", en: "The army's loyalty to you. Low: coup danger, especially where the army plays a political role." },
  soutienParlement: { fr: "La part du Parlement qui vote avec toi. Haute : tes lois et ton budget passent plus facilement.", en: "Share of parliament that votes with you. High: your laws and budget pass more easily." },
  capital: { fr: "Le capital politique (le cerveau) : ton influence pour agir. Il revient chaque mois, plus vite si tu es populaire, soutenu par le Parlement et si le pays est stable.", en: "Political capital (the brain): your influence to act. It comes back every month, faster if you are popular, backed by parliament and the country is stable." },
};

/** Actions (clés de COUTS_ACTIONS ; « passer_sans_parlement » couvre 49_3, dnu, decret, ordonnance…). */
export const AIDE_ACTIONS: Record<string, TexteAide> = {
  discours_nation: { fr: "Tu parles au pays à la télévision. La popularité monte un peu. Une fois par période seulement.", en: "You address the nation on television. Popularity rises a little. Only once per period." },
  proposition_loi: { fr: "Tu proposes une loi au Parlement. Il vote : si la majorité dit oui, la loi s'applique.", en: "You propose a law to parliament. It votes: if the majority says yes, the law applies." },
  negociation: { fr: "Tu négocies avec des députés pour gagner leurs voix avant un vote.", en: "You negotiate with MPs to win their votes before a ballot." },
  passer_sans_parlement: { fr: "Tu fais passer un texte sans vote du Parlement, quand la Constitution le permet. Rapide, mais le Parlement et l'opposition se fâchent.", en: "You pass a text without a parliamentary vote, where the constitution allows it. Fast, but parliament and the opposition get angry." },
  veto: { fr: "Tu bloques une loi votée par le Parlement.", en: "You block a law passed by parliament." },
  dissolution: { fr: "Tu dissous l'Assemblée : nouvelles élections législatives. Tu peux gagner une majorité… ou la perdre.", en: "You dissolve the assembly: new legislative elections. You may win a majority… or lose it." },
  referendum: { fr: "Tu demandes directement au peuple de voter oui ou non. Le résultat dépend de ta popularité.", en: "You ask the people directly to vote yes or no. The result depends on your popularity." },
  revision_constitutionnelle: { fr: "Tu changes la Constitution. Il faut une très large majorité ; c'est très risqué si le changement sert à rester au pouvoir.", en: "You change the constitution. A very large majority is needed; very risky if the change is meant to keep you in power." },
  budget: { fr: "Tu valides le budget de l'année : tes impôts et tes dépenses s'appliquent après le vote.", en: "You approve the yearly budget: your taxes and spending apply after the vote." },
  reprimer: { fr: "Tu envoies la police contre une manifestation ou une grève. Elle peut calmer la rue ou échouer ; les libertés baissent dans tous les cas.", en: "You send police against a protest or strike. It may calm the street or fail; freedoms fall either way." },
};

/** Seuils de vote des lois. */
export const AIDE_SEUILS: Record<string, TexteAide> = {
  simple: { fr: "Majorité simple : plus de la moitié des votants.", en: "Simple majority: more than half of those voting." },
  organique: { fr: "Loi organique : une majorité plus large est nécessaire.", en: "Organic law: a larger majority is needed." },
  constitutionnelle: { fr: "Changement de Constitution : une très large majorité (souvent les 3/5 ou les 2/3), parfois un référendum.", en: "Constitutional change: a very large majority (often 3/5 or 2/3), sometimes a referendum." },
};

/** Groupes sociaux (clés de IdGroupe, étape 10). */
export const AIDE_GROUPES: Record<string, TexteAide> = {
  peuple: { fr: "La classe moyenne : sensible aux impôts, aux prix et aux services publics. Mécontente, elle vote contre toi et manifeste.", en: "The middle class: sensitive to taxes, prices and public services. Unhappy, it votes against you and protests." },
  pauvres: { fr: "Les plus pauvres : sensibles aux prix, à la TVA et aux aides sociales. Leur colère nourrit les émeutes.", en: "The poorest: sensitive to prices, VAT and social aid. Their anger fuels riots." },
  riches: { fr: "Les riches et les chefs d'entreprise : sensibles aux impôts sur les revenus et les sociétés. Ils financent et influencent le pouvoir.", en: "The wealthy and business owners: sensitive to income and corporate taxes. They fund and influence power." },
  jeunes: { fr: "Les jeunes : sensibles au chômage, à l'éducation et aux libertés (internet, presse). Ils se mobilisent vite.", en: "Young people: sensitive to unemployment, education and freedoms (internet, press). They mobilise quickly." },
  agriculteurs: { fr: "Les agriculteurs : sensibles aux aides agricoles, au carburant et aux droits de douane.", en: "Farmers: sensitive to farm aid, fuel and customs duties." },
  ouvriers: { fr: "Les ouvriers et les syndicats : sensibles aux salaires, aux cotisations et aux retraites. Ils peuvent lancer des grèves.", en: "Workers and unions: sensitive to wages, contributions and pensions. They can call strikes." },
  religieux: { fr: "Les autorités et fidèles religieux : sensibles aux lois de société. Leur poids dépend du pays.", en: "Religious leaders and believers: sensitive to social laws. Their weight depends on the country." },
  armee: { fr: "L'armée : sensible au budget de la défense et aux soldes. Dans certains pays, elle peut renverser le président.", en: "The military: sensitive to defence spending and pay. In some countries it can overthrow the president." },
  opposition: { fr: "Les partis d'opposition : ils profitent de tes erreurs et s'opposent à la plupart de tes lois.", en: "Opposition parties: they profit from your mistakes and oppose most of your laws." },
  medias: { fr: "Les médias : sensibles à la liberté de la presse. Ils révèlent les scandales.", en: "The media: sensitive to press freedom. They reveal scandals." },
  investisseurs_etrangers: { fr: "Les investisseurs étrangers : sensibles aux impôts, à la corruption et à la stabilité. Ils apportent des capitaux et des emplois.", en: "Foreign investors: sensitive to taxes, corruption and stability. They bring capital and jobs." },
};

/** Piliers du pouvoir (clés de IdPilier, étape 10). */
export const AIDE_PILIERS: Record<string, TexteAide> = {
  peuple: { fr: "Le soutien de la rue. S'il s'effondre en même temps que d'autres piliers, tu peux être renversé.", en: "Support from the street. If it collapses along with other pillars, you can be overthrown." },
  armee: { fr: "Le soutien des militaires. Pilier décisif dans les pays où l'armée pèse en politique.", en: "Support from the military. A decisive pillar where the army plays a political role." },
  police: { fr: "La fidélité de la police. Sans elle, la répression échoue.", en: "Police loyalty. Without it, repression fails." },
  elites: { fr: "Le soutien des grandes fortunes et des chefs d'entreprise.", en: "Support from big fortunes and business leaders." },
  religieux: { fr: "Le soutien des autorités religieuses.", en: "Support from religious authorities." },
  parti: { fr: "Le soutien de ton parti ou de ta coalition. Faible : tes lois ne passent plus.", en: "Support from your party or coalition. Weak: your laws no longer pass." },
  etranger: { fr: "Le soutien des partenaires étrangers et du FMI (prêts, aide, commerce).", en: "Support from foreign partners and the IMF (loans, aid, trade)." },
  royal: { fr: "Le soutien de la famille royale (monarchies seulement).", en: "Support from the royal family (monarchies only)." },
};

/** Choix de fin de mandat (étape 13, étape 09B §7B.2). */
export const AIDE_FINS: Record<string, TexteAide> = {
  partir_dignement: { fr: "Quitter le pouvoir proprement à la fin du mandat, sans chercher à rester. L'héritage est préservé et le passage de relais se fait dans le calme.", en: "Leave power cleanly at the end of the term, without trying to stay. The legacy is preserved and the handover goes smoothly." },
  soutenir_dauphin: { fr: "Désigner un dauphin pour prendre la suite. Si ton successeur est compétent, ton héritage survit ; s'il est faible, tout peut s'effondrer après ton départ.", en: "Designate a successor to take over. If your successor is capable, your legacy survives; if they are weak, everything may collapse after you leave." },
  changer_constitution: { fr: "Réviser la Constitution pour prolonger ton mandat. Il faut une très large majorité et beaucoup de capital ; si le peuple le prend mal, le risque de chute est réel.", en: "Amend the constitution to extend your term. It takes a very large majority and a lot of capital; if the people take it badly, the risk of falling is real." },
  refuser_de_partir: { fr: "Rester au pouvoir malgré la fin du mandat, contre la Constitution. C'est le choix du coup d'État : l'armée, le peuple et les partenaires peuvent te tourner le dos.", en: "Stay in power despite the end of the term, against the constitution. This is the coup choice: the army, the people and partners may turn against you." },
};

/** Actions de campagne électorale (étape 13, étape 09B §7B.2). */
export const AIDE_CAMPAIGNE: Record<string, TexteAide> = {
  depense: { fr: "Dépenser de l'argent public pour la campagne (publicités, meetings). Plus tu dépenses, plus ton message porte, mais les caisses du pays s'appauvrissent.", en: "Spend public money on the campaign (ads, rallies). The more you spend, the further your message reaches, but the state coffers grow poorer." },
  meeting: { fr: "Tien un meeting : tu parles directement au peuple. Cela coûte du capital politique et remonte la popularité, avec un effet plus marqué si tu es déjà populaire.", en: "Hold a rally: you speak directly to the people. It costs political capital and lifts popularity, with a stronger effect if you are already popular." },
  debat_bilan: { fr: "Dans le débat, aborder le bilan de ton mandat. Les électeurs récompensent un bilan positif et punissent un bilan négatif.", en: "In the debate, address your record. Voters reward a positive record and punish a negative one." },
  debat_unite: { fr: "Dans le débat, appeler à l'unité nationale. Cela rassure les indécis, mais peut sembler vide si la situation est tendue.", en: "In the debate, call for national unity. It reassures undecided voters, but can seem empty if the situation is tense." },
  debat_attaque: { fr: "Dans le débat, attaquer l'adversaire. Cela mobilise ta base, mais peut rebuter les électeurs modérés et coûter en popularité.", en: "In the debate, attack the opponent. It mobilizes your base, but can alienate moderate voters and cost popularity." },
};

/**
 * Tutoriel de première partie (étape 09B §7C). Le conseiller choisi parle.
 * `cible` = id du bouton dans src/ui/disposition.ts (ou zone) vers lequel pointe la flèche.
 * Variables remplacées à l'affichage : {conseiller}, {pays}, {echeance} (texte de echeances.ts).
 */
export const TUTORIEL: { id: string; cible: string | null; texte: TexteAide }[] = [
  { id: "bienvenue", cible: null, texte: { fr: "Bonjour Président ! Je suis {conseiller}, ton conseiller. Je vais te montrer comment gouverner {pays}. Chaque tour dure 1 mois.", en: "Hello, President! I'm {conseiller}, your adviser. I'll show you how to govern {pays}. Each turn lasts 1 month." } },
  { id: "but", cible: "mission", texte: { fr: "Ton but : rester au pouvoir et laisser un pays en meilleur état. Prochaine échéance : {echeance}. Garde le peuple, l'armée et le Parlement avec toi : s'ils te lâchent tous, tu tombes.", en: "Your goal: stay in power and leave the country better off. Next deadline: {echeance}. Keep the people, the army and parliament on your side: if they all drop you, you fall." } },
  { id: "tuiles", cible: "barreHaut", texte: { fr: "En haut : l'argent de l'État, ta popularité et ton capital. La popularité est un sondage : le « ± » est sa marge d'erreur.", en: "At the top: the state's money, your popularity and your capital. Popularity is a poll: the \"±\" is its margin of error." } },
  { id: "capital", cible: "barre_capital", texte: { fr: "Le cerveau, c'est ton capital politique. Chaque action en coûte. Il revient chaque mois, plus vite si tu es populaire.", en: "The brain is your political capital. Every action costs some. It comes back each month, faster if you are popular." } },
  { id: "temps", cible: "temps", texte: { fr: "Ici, tu fais avancer le temps : pause, lecture, rapide. Mets en pause quand tu veux réfléchir.", en: "Here you move time forward: pause, play, fast. Pause whenever you want to think." } },
  { id: "budget", cible: "gros_budget", texte: { fr: "Commence par le Budget : monte ou baisse les impôts et les dépenses, puis valide. Attention à ne pas vider les caisses.", en: "Start with the Budget: raise or lower taxes and spending, then approve it. Be careful not to empty the coffers." } },
  { id: "lois", cible: "gros_lois", texte: { fr: "Dans Lois, propose des réformes. Le Parlement vote : regarde la prévision du vote avant de proposer.", en: "In Laws, propose reforms. Parliament votes: check the vote forecast before proposing." } },
  { id: "dossiers", cible: "gros_dossiers", texte: { fr: "Quand un « ! » rouge apparaît sur Dossiers, une situation t'attend : grève, catastrophe, scandale… Choisis ta réponse.", en: "When a red \"!\" appears on Files, a situation awaits you: strike, disaster, scandal… Choose your response." } },
  { id: "societe", cible: "petits_societe", texte: { fr: "Dans Société, regarde qui est content et qui est fâché. Un groupe très fâché peut descendre dans la rue.", en: "In Society, see who is happy and who is angry. A very angry group may take to the streets." } },
  { id: "info", cible: null, texte: { fr: "Pas sûr d'un choix ? Appuie sur le petit « i » à côté : je t'explique ce que c'est et ce que ça change. Chaque mois, je te dirai aussi quoi faire en priorité. À toi de jouer !", en: "Unsure about a choice? Tap the little \"i\" next to it: I'll explain what it is and what it changes. Each month I'll also tell you what to do first. Your turn!" } },
];

/** Conseils « À faire ce mois-ci » (étape 09B §7C) : 3 au maximum, dans cet ordre de priorité. */
export const CONSEILS_DU_MOIS: { id: string; ouvre: string | null; texte: TexteAide }[] = [
  { id: "dossier_en_attente", ouvre: "dossiers", texte: { fr: "Un dossier attend ta décision.", en: "A file is waiting for your decision." } },
  { id: "tresor_negatif", ouvre: "budget", texte: { fr: "Les caisses sont vides : augmente les recettes ou baisse les dépenses.", en: "The coffers are empty: raise revenue or cut spending." } },
  { id: "budget_annee", ouvre: "budget", texte: { fr: "Tu n'as pas encore validé le budget de cette année.", en: "You haven't approved this year's budget yet." } },
  { id: "tensions_hautes", ouvre: "societe", texte: { fr: "La colère monte : regarde l'écran Société.", en: "Anger is rising: check the Society screen." } },
  { id: "popularite_basse", ouvre: "capital", texte: { fr: "Ta popularité baisse : un discours à la nation peut aider.", en: "Your popularity is falling: a speech to the nation may help." } },
  { id: "capital_plein", ouvre: "lois", texte: { fr: "Ton capital est presque plein : utilise-le, par exemple pour une loi.", en: "Your capital is almost full: use it, for example on a law." } },
  { id: "tout_va_bien", ouvre: null, texte: { fr: "Tout est calme. Tu peux préparer une réforme ou laisser passer le mois.", en: "All is calm. You can prepare a reform or let the month pass." } },
];
