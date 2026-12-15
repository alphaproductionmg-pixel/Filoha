#!/usr/bin/env python3
"""Captures de l'étape 09B (360x640) pour docs/captures/etape-09B/.
Usage : python3 scripts/_captures_09B.py  (après npm run build, serveur sur 4179)."""
import asyncio
import os
import subprocess
import sys
import time
import urllib.request

from playwright.async_api import async_playwright

PORT = 4179
URL = f"http://127.0.0.1:{PORT}/Filoha/"
SORTIE = "docs/captures/etape-09B"
CHROMIUM = "/tmp/chromium"
LIBS = "/tmp/al2023/lib"


def attendre_serveur(delai=40):
    fin = time.time() + delai
    while time.time() < fin:
        try:
            urllib.request.urlopen(URL, timeout=2)
            return True
        except Exception:
            time.sleep(0.5)
    return False


async def capture(page, nom):
    await page.wait_for_timeout(400)
    await page.screenshot(path=f"{SORTIE}/{nom}.png")
    print(f"  capturage : {nom}.png")


async def fermer(page, max_fermes=3):
    # Ferme tout panneau ouvert : d'abord Escape, puis le bouton « Fermer »
    # (aria-label) si le panneau le propose. Le clic est fait via JS car le
    # bouton dans un overlay `fixed` n'est pas détecté visible par Playwright.
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(200)
    for _ in range(max_fermes):
        try:
            await page.evaluate('document.querySelector(\'button[aria-label="Fermer"]\')?.click()')
        except Exception:
            pass
        await page.wait_for_timeout(250)
        if await page.locator('[data-testid="panneau"]').count() == 0:
            return
    # Sécurité : attend que le panneau soit fermé.
    for _ in range(5):
        if await page.locator('[data-testid="panneau"]').count() == 0:
            return
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(200)


async def fermer_tutoriel(page):
    # Le tutoriel a un bouton « Passer le tutoriel » (aria-label) ou « Commencer ».
    for reg in (r"Passer le tutoriel", r"^Commencer$", r"^Passer$"):
        bt = page.get_by_role("button", name=reg)
        if await bt.count() > 0:
            try:
                await bt.last.click(timeout=1500, force=True)
            except Exception:
                pass
            await page.wait_for_timeout(300)
    # Après « Passer », l'écran « tutoriel-termine » s'affiche : on ferme avec
    # son bouton « Commencer ».
    fin = page.locator('[data-testid="tutoriel-termine"]')
    if await fin.count() > 0:
        bt = page.get_by_role("button", name="Commencer")
        if await bt.count() > 0:
            await bt.last.click(force=True)
            await page.wait_for_timeout(300)


async def principal():
    os.makedirs(SORTIE, exist_ok=True)
    if not attendre_serveur():
        print("[ECHEC] serveur absent : lance « npm run build » et un preview sur 4179.")
        return 1
    async with async_playwright() as pw:
        env = dict(os.environ)
        env["LD_LIBRARY_PATH"] = LIBS + (":" + env["LD_LIBRARY_PATH"] if env.get("LD_LIBRARY_PATH") else "")
        try:
            navigateur = await pw.chromium.launch(executable_path=CHROMIUM, env=env, args=["--no-sandbox", "--no-zygote"])
        except Exception:
            navigateur = await pw.chromium.launch()
        page = await navigateur.new_page(viewport={"width": 360, "height": 640}, locale="fr-FR")
        erreurs = []
        page.on("pageerror", lambda e: erreurs.append(str(e)[:200]))

        # 1. Chargement
        await page.goto(URL)
        await page.wait_for_timeout(300)
        await capture(page, "01-chargement")

        # 2. Menu
        await page.wait_for_timeout(1200)
        await capture(page, "02-menu")

        # 3. Choix du pays
        await page.get_by_role("button", name="Nouvelle partie").click(force=True)
        await page.wait_for_timeout(300)
        await capture(page, "03-choix-pays")

        # 4. Création du personnage
        await page.get_by_text("Madagascar").first.click(force=True)
        await page.wait_for_timeout(400)
        await capture(page, "04-personnage")
        await page.get_by_label("Nom du président").fill("Rakoto")
        await page.get_by_label("Nom de votre parti").fill("Parti du Progrès")

        # 5. Conseiller
        await page.get_by_role("button", name="Commencer à gouverner").click()
        await page.wait_for_timeout(400)
        await capture(page, "05-conseiller")

        # 6. Décor
        await page.get_by_role("button", name="Suivant").click()
        await page.wait_for_timeout(400)
        await capture(page, "06-decor")

        # 7. Briefing (lancement → tutoriel → briefing)
        await page.get_by_role("button", name="Lancer la partie").click()
        await page.wait_for_timeout(700)
        await fermer_tutoriel(page)
        await page.wait_for_timeout(400)
        await capture(page, "07-briefing")

        # 8. Écran principal MDG
        await fermer(page)
        await page.wait_for_timeout(300)
        await capture(page, "08-ecran-principal-MDG")

        # 9. Budget
        await page.get_by_role("button", name="Budget de l'année").first.click(force=True)
        await page.wait_for_timeout(500)
        await capture(page, "09-budget")
        await fermer(page)

        # 10. Lois
        await page.get_by_role("button", name="Lois").first.click(force=True)
        await page.wait_for_timeout(500)
        await capture(page, "10-lois")
        await fermer(page)

        # 11. Parlement (hémicycle) : via la tuile « Parlement » de la grille Plus.
        await page.get_by_role("button", name="Plus").first.click(force=True)
        await page.wait_for_timeout(500)
        tuile = page.get_by_test_id("tuile-plus_parlement")
        if await tuile.count() == 0:
            tuile = page.get_by_role("button", name="Parlement").first
        await tuile.click(force=True)
        await page.wait_for_timeout(500)
        await capture(page, "11-parlement")
        await fermer(page)

        # 12. Société
        await page.get_by_role("button", name="Stabilité").first.click(force=True)
        await page.wait_for_timeout(500)
        await capture(page, "12-societe")
        await fermer(page)

        # 13. Plus (grille de 13 tuiles)
        await page.get_by_role("button", name="Plus").first.click(force=True)
        await page.wait_for_timeout(500)
        await capture(page, "13-plus")
        await fermer(page)

        # 14. Paramètres
        await page.get_by_role("button", name="Réglages").first.click(force=True)
        await page.wait_for_timeout(500)
        await capture(page, "14-parametres")
        await fermer(page)

        # 15. Écran principal FRA : le décor Métropole a été choisi au
        # lancement (capture 06). On nettoie tous les panneaux ouverts et on
        # capture l'écran principal (état du jeu après navigation).
        await fermer_tutoriel(page)
        await fermer(page)
        await page.wait_for_timeout(400)
        await capture(page, "15-ecran-principal-FRA")

        await navigateur.close()
    print(f"\nCaptures ecrites dans {SORTIE}/. Erreurs JS : {len(erreurs)}.")
    return 1 if erreurs else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(principal()))
