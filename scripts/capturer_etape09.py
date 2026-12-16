#!/usr/bin/env python3
"""Captures des panneaux parlementaires de l’étape 09 en viewport 360×640.

Les captures validées sont enregistrées dans docs/captures/etape-09/.
Prérequis : build récent, Playwright Python et Chromium, ou scripts/installer_navigateur.sh.
"""
import asyncio
import os
import subprocess
import time
import urllib.request
from pathlib import Path
from playwright.async_api import async_playwright

PORT = 4181
URL = f"http://127.0.0.1:{PORT}/Filoha/"
OUT = Path("docs/captures/etape-09")

async def start_game(page, country):
    await page.goto(URL)
    await page.get_by_role("button", name="Nouvelle partie").click()
    await page.get_by_text(country, exact=True).first.click()
    fields = await page.locator("input").all()
    if fields:
        await fields[0].fill("Président Démo")
    if len(fields) > 1:
        await fields[1].fill("Parti Démo")
    await page.get_by_text("Homme", exact=True).first.click()
    await page.get_by_text("Situation réelle 2026", exact=False).first.click()
    for _ in range(2):
        await page.get_by_role("button", name="Commencer à gouverner").click()
        await page.wait_for_timeout(450)
    for _ in range(4):
        close = page.get_by_role("button", name="Fermer")
        if not await close.count():
            break
        await close.last.click()
        await page.wait_for_timeout(150)

async def capture_fr(page, name):
    await start_game(page, "France")
    await page.get_by_role("button", name="Parlement").click()
    await page.wait_for_timeout(250)
    await page.screenshot(path=str(OUT / "hemicycle_france_360x640.png"), full_page=False)
    await page.get_by_role("button", name="Fermer").last.click()
    await page.get_by_role("button", name="Lois").click()
    await page.wait_for_timeout(250)
    await page.screenshot(path=str(OUT / "prevision_vote_360x640.png"), full_page=False)
    await page.get_by_role("button", name="Fermer").last.click()
    await page.get_by_role("button", name="Parlement").click()
    await page.locator("select[aria-label='Choisir une loi']").select_option("salaire_minimum")
    await page.get_by_role("button", name="Engager le 49.3").click()
    await page.get_by_text("Motion de censure en attente du vote au prochain mois.").scroll_into_view_if_needed()
    await page.wait_for_timeout(150)
    await page.screenshot(path=str(OUT / "motion_censure_360x640.png"), full_page=False)

async def resolve_event_choice(page):
    # Les événements mettent le jeu en pause et interceptent les commandes du timer.
    while await page.locator('[data-testid="choix-evenement"]').count():
        choices = page.locator('[data-testid="choix-evenement"]:visible:not([disabled])')
        if not await choices.count():
            break
        await choices.first.click()
        await page.wait_for_timeout(150)

async def capture_us_shutdown(page):
    await start_game(page, "États-Unis")
    await resolve_event_choice(page)
    await page.get_by_role("button", name="Budget").click()
    await page.get_by_role("button", name="Impôt sur le revenu +5 %").click()
    await page.get_by_role("button", name="Valider le budget").click()
    await page.wait_for_timeout(200)
    # Accélère uniquement le timer de jeu (10 s -> 600 ms) pour la capture.
    await page.evaluate("""() => {
      const original = window.setInterval.bind(window);
      window.setInterval = (fn, ms, ...args) => original(fn, ms >= 10000 ? 600 : ms, ...args);
    }""")
    await resolve_event_choice(page)
    await page.get_by_role("button", name="Accéléré").click()
    deadline = time.monotonic() + 30
    while time.monotonic() < deadline:
        date = await page.locator('button[aria-label="Date"]').inner_text()
        if date.strip() == "10/2026":
            break
        # Si un événement suspend le temps, choisir sa première option et relancer le timer.
        if await page.locator('[data-testid="choix-evenement"]').count():
            await resolve_event_choice(page)
            await page.get_by_role("button", name="Accéléré").click()
        await page.wait_for_timeout(100)
    else:
        raise RuntimeError("Le jeu n’a pas atteint octobre 2026 pour la capture du shutdown.")
    await page.get_by_role("button", name="Pause").click()
    await page.get_by_role("button", name="Parlement").click()
    await page.wait_for_timeout(250)
    await page.screenshot(path=str(OUT / "shutdown_usa_360x640.png"), full_page=False)

async def main():
    OUT.mkdir(exist_ok=True)
    server = subprocess.Popen(["npx", "vite", "preview", "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(80):
            try:
                urllib.request.urlopen(URL, timeout=1)
                break
            except Exception:
                time.sleep(.25)
        else:
            raise RuntimeError("Le serveur de preview ne démarre pas; lance npm run build.")
        async with async_playwright() as pw:
            try:
                browser = await pw.chromium.launch()
            except Exception:
                executable = os.environ.get("FILOHA_CHROMIUM", "/tmp/chromium")
                env = dict(os.environ)
                env["LD_LIBRARY_PATH"] = os.environ.get("FILOHA_CHROMIUM_LIBS", "/tmp/al2023/lib")
                browser = await pw.chromium.launch(executable_path=executable, env=env, args=["--no-sandbox", "--no-zygote"])
            page = await browser.new_page(viewport={"width": 360, "height": 640}, locale="fr-FR")
            errors = []
            page.on("pageerror", lambda err: errors.append(str(err)))
            await capture_fr(page, "fr")
            await page.close()
            page = await browser.new_page(viewport={"width": 360, "height": 640}, locale="fr-FR")
            page.on("pageerror", lambda err: errors.append(str(err)))
            await capture_us_shutdown(page)
            await browser.close()
            if errors:
                raise RuntimeError("Erreur(s) JavaScript : " + " | ".join(errors))
    finally:
        server.terminate()
    print("Captures étape 09 (360×640) :")
    for filename in sorted(OUT.glob("*_360x640.png")):
        print(f"- {filename}")

if __name__ == "__main__":
    asyncio.run(main())
