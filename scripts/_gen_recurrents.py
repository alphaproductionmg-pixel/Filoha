#!/usr/bin/env python3
"""Génère les événements manquants pour les récurrents de profil (point 6)."""
import json, glob

universels = json.load(open('src/data/events_universels.json'))
pays_files = {}
for f in glob.glob('src/data/events_pays/*.json'):
    pays_files[f.split('/')[-1].replace('.json','')] = json.load(open(f))

profils = json.load(open('src/data/profils_pays.json'))
recs_by_pays = {}
for x in profils:
    recs_by_pays[x['id']] = x.get('evenements_recurrents', [])

assoc_ids = set()
for f in list(pays_files.values()) + [universels]:
    for e in f:
        if e.get('recurrentId'):
            assoc_ids.add(e['recurrentId'])

def choix_catastrophe():
    return [
        {"texte":{"fr":"Intervention publique","en":"Public response"},"coutCapital":3,"effets":{"popularite":1,"sante":1,"tresor":-1},"coutTresorPctPib":0.05},
        {"texte":{"fr":"Rien","en":"Do nothing"},"coutCapital":0,"effets":{"popularite":-3,"sante":-2,"tensions":1},"coutTresorPctPib":0},
    ]

def choix_social():
    return [
        {"texte":{"fr":"Céder","en":"Give in"},"coutCapital":4,"effets":{"popularite":1,"tresor":-1,"tensions":-1},"coutTresorPctPib":0.1},
        {"texte":{"fr":"Réformer","en":"Reform"},"coutCapital":3,"effets":{"popularite":-2,"sante":1,"tensions":1},"coutTresorPctPib":0},
        {"texte":{"fr":"Rien","en":"Do nothing"},"coutCapital":0,"effets":{"popularite":-3,"tensions":2},"coutTresorPctPib":0},
    ]

def choix_economie():
    return [
        {"texte":{"fr":"Soutien public","en":"Public support"},"coutCapital":4,"effets":{"popularite":1,"tresor":-2,"stabilite":1},"coutTresorPctPib":0.2},
        {"texte":{"fr":"Liberaliser","en":"Liberalise"},"coutCapital":2,"effets":{"popularite":-2,"croissance":1,"inflation":1},"coutTresorPctPib":0},
        {"texte":{"fr":"Rien","en":"Do nothing"},"coutCapital":0,"effets":{"popularite":-3,"stabilite":-1},"coutTresorPctPib":0},
    ]

def choix_sec():
    return [
        {"texte":{"fr":"Réponse forte","en":"Strong response"},"coutCapital":3,"effets":{"stabilite":2,"popularite":-1,"tresor":-1},"coutTresorPctPib":0.1},
        {"texte":{"fr":"Négocier","en":"Negotiate"},"coutCapital":2,"effets":{"popularite":-2,"tensions":-1,"stabilite":-1},"coutTresorPctPib":0},
        {"texte":{"fr":"Rien","en":"Do nothing"},"coutCapital":0,"effets":{"popularite":-4,"stabilite":-2,"tensions":2},"coutTresorPctPib":0},
    ]

def choix_intl():
    return [
        {"texte":{"fr":"Diplomatie","en":"Diplomacy"},"coutCapital":3,"effets":{"popularite":-1,"stabilite":1,"tresor":-1},"coutTresorPctPib":0.05},
        {"texte":{"fr":"Riposter","en":"Retaliate"},"coutCapital":2,"effets":{"popularite":-2,"croissance":-1,"stabilite":-1},"coutTresorPctPib":0},
        {"texte":{"fr":"Rien","en":"Do nothing"},"coutCapital":0,"effets":{"popularite":-3,"stabilite":-1},"coutTresorPctPib":0},
    ]

CAT_CHOIX = {
    'catastrophe': choix_catastrophe,
    'social': choix_social,
    'economie': choix_economie,
    'sécurité': choix_sec,
    'international': choix_intl,
}

SPEC = {
    'canicule': ('catastrophe', 'Canicule', 'Heatwave', 'Une vague de chaleur exceptionnelle frappe le pays.', 'An exceptional heatwave hits the country.'),
    'canicules': ('catastrophe', 'Canicules', 'Heatwaves', "Des vagues de chaleur intenses s'abattent sur le pays.", 'Intense heatwaves strike the country.'),
    'canicules_extremes': ('catastrophe', 'Canicules extrêmes', 'Extreme heatwaves', 'Des canicules extrêmes provoquent des crises sanitaires.', 'Extreme heatwaves trigger health crises.'),
    'tornades': ('catastrophe', 'Tornades', 'Tornadoes', 'Des tornades dévastent des régions du pays.', 'Tornadoes devastate regions of the country.'),
    'incendies_californie': ('catastrophe', 'Incendies en Californie', 'California wildfires', 'Des incendies dévastent la Californie.', 'Wildfires devastate California.'),
    'incendies_siberie': ('catastrophe', 'Incendies en Sibérie', 'Siberian wildfires', 'Des incendies ravagent la Sibérie.', 'Wildfires ravage Siberia.'),
    'incendies_amazonie': ('catastrophe', 'Incendies en Amazonie', 'Amazon wildfires', "Des incendies ravagent l'Amazonie.", 'Wildfires ravage the Amazon.'),
    'inondations': ('catastrophe', 'Inondations', 'Floods', 'Des inondations majeures touchent le pays.', 'Major floods hit the country.'),
    'typhons': ('catastrophe', 'Typhons', 'Typhoons', 'Des typhons frappent les côtes.', 'Typhoons strike the coasts.'),
    'cyclones_golfe_bengale': ('catastrophe', 'Cyclones dans le golfe du Bengale', 'Cyclones in the Bay of Bengal', 'Des cyclones frappent le golfe du Bengale.', 'Cyclones strike the Bay of Bengal.'),
    'mousson_inondations_ou_secheresse': ('catastrophe', 'Mousson : inondations ou sécheresse', 'Monsoon: floods or drought', 'La mousson provoque inondations ou sécheresse.', 'The monsoon causes floods or drought.'),
    'seismes': ('catastrophe', 'Séismes', 'Earthquakes', 'Des séismes touchent le pays.', 'Earthquakes hit the country.'),
    'greves_manifestations': ('social', 'Greves et manifestations', 'Strikes and protests', 'Greves et manifestations paralysent le pays.', 'Strikes and protests paralyse the country.'),
    'greves_transports': ('social', 'Greves dans les transports', 'Transport strikes', 'Les transports sont paralysés par la grève.', 'Transport is paralysed by strikes.'),
    'greves_generales': ('social', 'Grèves générales', 'General strikes', 'Des grèves générales paralysent le pays.', 'General strikes paralyse the country.'),
    'manifestations_services_publics': ('social', 'Manifestations des services publics', 'Public service protests', 'Les fonctionnaires manifestent contre leurs conditions.', 'Civil servants protest their conditions.'),
    'violence_gangs': ('sécurité', 'Violence des gangs', 'Gang violence', "La violence des gangs s'intensifie.", 'Gang violence intensifies.'),
    'fusillades_de_masse': ('sécurité', 'Fusillades de masse', 'Mass shootings', 'Des fusillades de masse endeuillent le pays.', 'Mass shootings mourn the country.'),
    'attaques_djihadistes_nord': ('sécurité', 'Attaques djihadistes dans le nord', 'Jihadist attacks in the north', 'Des attaques djihadistes frappent le nord du pays.', 'Jihadist attacks strike the north of the country.'),
    'enlevements_de_masse': ('sécurité', 'Enlèvements de masse', 'Mass kidnappings', "Des enlèvements de masse s'intensifient.", 'Mass kidnappings intensify.'),
    'attaques_yemen': ('international', 'Attaques du Yémen', 'Attacks from Yemen', 'Des attaques en provenance du Yémen menacent le pays.', 'Attacks from Yemen threaten the country.'),
    'missiles_nord_coreens': ('international', 'Missiles nord-coréens', 'North Korean missiles', 'Des lancements de missiles nord-coréens alarment.', 'North Korean missile launches alarm.'),
    'crise_mer_rouge': ('international', 'Crise de la mer Rouge', 'Red Sea crisis', 'La crise de la mer Rouge perturbe les échanges.', 'The Red Sea crisis disrupts trade.'),
    'nouvelles_sanctions': ('international', 'Nouvelles sanctions', 'New sanctions', 'De nouvelles sanctions sont imposées au pays.', 'New sanctions are imposed on the country.'),
    'choc_prix_petrole': ('economie', 'Choc des prix du pétrole', 'Oil price shock', "Un choc des prix du pétrole secoue l'économie.", 'An oil price shock shakes the economy.'),
    'crise_de_change': ('economie', 'Crise de change', 'Currency crisis', 'La monnaie nationale subit une crise de change.', 'The national currency faces a crisis.'),
    'penuries_carburant': ('economie', 'Pénuries de carburant', 'Fuel shortages', "Des pénuries de carburant paralysent l'économie.", 'Fuel shortages paralyse the economy.'),
    'penuries_devises': ('economie', 'Pénuries de devises', 'Currency shortages', "Des pénuries de devises fragilisent l'économie.", 'Currency shortages weaken the economy.'),
    'decisions_opep': ('economie', "Décisions de l'OPEP", 'OPEC decisions', "Les décisions de l'OPEP influencent les prix.", 'OPEC decisions influence prices.'),
    'crise_automobile': ('economie', 'Crise automobile', 'Automotive crisis', 'Le secteur automobile traverse une crise.', 'The automotive sector is in crisis.'),
    'faillites_promoteurs': ('economie', 'Faillites de promoteurs', 'Developer bankruptcies', 'Des promoteurs immobiliers font faillite.', 'Property developers go bankrupt.'),
    'secheresse': ('catastrophe', 'Sécheresse', 'Drought', 'Une sécheresse affecte les récoltes.', 'A drought affects harvests.'),
    'secheresses_recolte_soja': ('catastrophe', 'Sécheresses de récolte de soja', 'Soybean harvest droughts', 'Des sécheresses menacent la récolte de soja.', 'Droughts threaten the soybean harvest.'),
    'kere_grand_sud': ('catastrophe', 'Keré dans le grand sud', 'Keré in the deep south', 'La sécheresse (keré) frappe le grand sud.', 'The keré drought hits the deep south.'),
    'dahalo_vols_zebus': ('sécurité', 'Dahalo et vols de zébus', 'Dahalo and zebu rustling', 'Les dahalo volent des zébus dans le sud.', 'Dahalo steal zebu in the south.'),
    'crise_eau_nil': ('economie', "Crise de l'eau du Nil", 'Nile water crisis', "La crise de l'eau du Nil menace l'agriculture.", 'The Nile water crisis threatens agriculture.'),
    'crises_algerie': ('international', "Crises avec l'Algérie", 'Crises with Algeria', "Des tensions avec l'Algérie perturbent les relations.", 'Tensions with Algeria disrupt relations.'),
    'ouragans': ('catastrophe', 'Ouragans', 'Hurricanes', 'Des ouragans frappent les côtes.', 'Hurricanes strike the coasts.'),
}

for pays, recs in recs_by_pays.items():
    if pays not in pays_files:
        continue
    for r in recs:
        rid = r['id']
        if rid in assoc_ids:
            continue
        cat, tf, te, xf, xe = SPEC.get(rid, ('social', rid, rid, 'Événement récurrent.', 'Recurrent event.'))
        choix_fn = CAT_CHOIX.get(cat, choix_social)
        choix = choix_fn()
        ev = {
            "id": f"{rid}_{pays.lower()}",
            "categorie": cat,
            "titre": {"fr": tf, "en": te},
            "texte": {"fr": xf, "en": xe},
            "conditions": {},
            "recurrentId": rid,
            "choix": choix,
            "choixParDefaut": 0,
            "delaiReapparitionMois": 6,
        }
        pays_files[pays].append(ev)
        print(f"Créé: {pays}/{rid} -> {ev['id']} ({cat})")

universels[:] = [e for e in universels if e['id'] != 'canicule']
print("\nCanicule universelle supprimée (remplacée par les événements par pays).")

json.dump(universels, open('src/data/events_universels.json','w'), indent=2, ensure_ascii=False)
for pays, data in pays_files.items():
    json.dump(data, open(f'src/data/events_pays/{pays}.json','w'), indent=2, ensure_ascii=False)

print("\nÉvénements créés et fichiers sauvegardés.")
