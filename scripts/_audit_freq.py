#!/usr/bin/env python3
"""Audit fréquence : nombre d'événements par pays sur 10 ans (point 7)."""
import json, glob
from src.engine.simulation import nextTurn
from src.engine.events import etatEvenementsVide
from src.engine.constants import CAPITAL_DEPART
from src.data.countries import paysParId
from src.data.profils import profilPaysParId

# Helper minimal pour construire un état
from src.engine.budget import budgetVide
from src.engine.simulation import initialiserPartie

PRESIDENT = {"nom":"Test","genre":"masculin","avatar":"couronne","parti":"P","ideologie":"centre"}

def etat_init(pays_id, seed=42):
    pays = paysParId(pays_id)
    init = initialiserPartie(pays, 'classique')
    return {
        "version": 9, "pays": pays, "president": PRESIDENT,
        "date": {"mois":1,"annee":2026}, "difficulte": pays["difficulte"],
        "niveauDeJeu":"réaliste", "seed": seed, "tour": 0, "modeDepart":"classique",
        "politiqueFiscale": init["politiqueFiscale"], "reperes": init["reperes"],
        "statistiques": init["statistiques"], "effetsDifferes": [],
        "capitalPolitique": CAPITAL_DEPART, "dernierDiscoursMois": -1,
        "budget": budgetVide(), "chocsPrix": [], "chocPrixApplique": 0,
        "evenements": etatEvenementsVide(), "evenementsActifs": True,
    }

totals = {}
for pays_id in ["MDG","FRA","USA","CHN","RUS","BRA","NGA","IND","DEU","JPN","ZAF","MAR","EGY","SAU","ARG"]:
    etat = etat_init(pays_id)
    nb = 0
    for m in range(120):
        etat = nextTurn(etat, None, True).etat
        evs = etat.get("evenements", {})
        nb += len(evs.get("historique", []))
    totals[pays_id] = nb
    print(f"{pays_id}: {nb} événements / 10 ans")

print(f"\nTotal moyen: {sum(totals.values())/len(totals):.1f}")
print(f"Min: {min(totals.values())}, Max: {max(totals.values())}")
