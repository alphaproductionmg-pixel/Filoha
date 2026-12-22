#!/usr/bin/env python3
"""Captures finales étape 09B — écran principal V5, 360×640 et 320×568.

Démarre une partie Madagascar jusqu'à l'écran principal (pas de tutoriel),
ferme le briefing, et capture l'écran principal aux deux tailles demandées.
"""

import asyncio
import os
import sys

from playwright.async_api import async_playwright

URL = "http://127.0.0.1:4179/Filoha/"
CHROMIUM = "/tmp/chromium"
LIBS = "/tmp/al2023/lib"
SORTIE = os.path.join("docs", "captures", "etape-09B")

TAILLES = [(360, 640, "capture-360x640-ecran-principal.png"), (320, 568, "capture-320x568-ecran-principal.png")]


async def fermer_briefing(page):
    tuto = page.locator('button[aria-label="Passer le tutoriel"]')
    if await tuto.count() > 0:
        try:
            await tuto.last.click(timeout=2000)
            await page.wait_for_timeout(400)
        except Exception:
            pass
    for _ in range(4):
        boutons = page.get_by_role("button", name="Fermer")
        if await boutons.count() == 0:
            break
        try:
            await boutons.last.click(timeout=2000)
        except Exception:
            await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
    if await page.locator('[data-testid="panneau"]').count() > 0:
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(250)


async def demarrer(page):
    await page.goto(URL)
    await page.wait_for_timeout(800)
    await page.get_by_role("button", name="Nouvelle partie").click()
    await page.wait_for_timeout(300)
    await page.get_by_text("Madagascar").first.click()
    await page.wait_for_timeout(300)
    for champ in await page.query_selector_all("input[type=text], input:not([type])"):
        await champ.fill("Rakoto")
    await page.get_by_text("Homme").first.click()
    await page.get_by_text("Situation réelle 2026").first.click()
    await page.wait_for_timeout(300)
    await page.get_by_role("button", name="Commencer à gouverner").click()
    await page.wait_for_timeout(500)
    conseiller = page.locator("[data-testid^='conseiller-']").first
    if await conseiller.count():
        await conseiller.click()
    await page.wait_for_timeout(200)
    if await page.get_by_role("button", name="Suivant").count():
        await page.get_by_role("button", name="Suivant").click()
        await page.wait_for_timeout(500)
    if await page.get_by_role("button", name="Lancer la partie").count():
        await page.get_by_role("button", name="Lancer la partie").click()
        await page.wait_for_timeout(700)
    elif await page.get_by_role("button", name="Suivant").count():
        await page.get_by_role("button", name="Suivant").click()
        await page.wait_for_timeout(700)
    await fermer_briefing(page)


async def main():
    os.makedirs(SORTIE, exist_ok=True)
    env = {**os.environ, "LD_LIBRARY_PATH": LIBS}
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            executable_path=CHROMIUM,
            headless=True,
            env=env,
            args=["--no-sandbox", "--no-zygote"],
        )
        for (w, h, nom) in TAILLES:
            ctx = await browser.new_context(viewport={"width": w, "height": h}, locale="fr-FR")
            page = await ctx.new_page()
            await demarrer(page)
            await page.wait_for_timeout(500)
            chemin = os.path.join(SORTIE, nom)
            await page.screenshot(path=chemin, full_page=False)
            print(f"[OK] {w}x{h} -> {chemin}")
            await ctx.close()
        await browser.close()
    print("[OK] captures 09B produites")


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
