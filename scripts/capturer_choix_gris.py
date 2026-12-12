#!/usr/bin/env python3
"""
Filoha - capture choix_gris (point 7).

Capture docs/captures/etape-07/choix_gris.png : une carte d'evenement avec un
choix grise (impossible : capital insuffisant).

Methode : on demarre une partie MDG, on injecte capitalPolitique = 0 via l'instance
Pinia du composant Vue (l'app expose __vue_app__ sur le root), puis on joue en
Acceleree jusqu'a ce qu'une carte s'ouvre : les choix payants (coutCapital > 0)
sont alors grises, le choix « Rien » (cout 0) reste cliquable.

Prerequis : `npm run build`. Chromium : `sh scripts/installer_navigateur.sh`.
Le script lance lui-meme `npx vite preview` sur le port 4179.
"""
import asyncio
import os
import socket
import subprocess
import sys
import time
import urllib.request

from playwright.async_api import async_playwright

PORT = 4179
URL = f"http://127.0.0.1:{PORT}/Filoha/"
SORTIE = "docs/captures/etape-07"


def port_occupe():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(0.5)
    try:
        s.connect(("127.0.0.1", PORT))
        return True
    except Exception:
        return False
    finally:
        s.close()


def attendre_serveur(delai=40):
    fin = time.time() + delai
    while time.time() < fin:
        try:
            urllib.request.urlopen(URL, timeout=2)
            return True
        except Exception:
            time.sleep(0.5)
    return False


async def demarrer_partie_mdg(page):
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
    for _ in range(2):
        await page.get_by_role("button", name="Commencer à gouverner").click()
        await page.wait_for_timeout(600)
    for _ in range(3):
        boutons = page.get_by_role("button", name="Fermer")
        if await boutons.count() == 0:
            break
        try:
            await boutons.last.click(timeout=1500)
        except Exception:
            await page.keyboard.press("Escape")
        await page.wait_for_timeout(250)


async def injecter_capital_zero(page):
    """Met capitalPolitique = 0 via le store Zustand exposé sur window (__jeuStore).

    Le store est exposé temporairement par une ligne de debug dans
    src/store/gameStore.ts (à retirer apres la capture). Zustand expose
    getState/setState sur le hook.
    """
    res = await page.evaluate("""() => {
        try {
            const store = window.__jeuStore;
            if (!store) return { ok: false, raison: 'pas de window.__jeuStore' };
            const cur = store.getState();
            if (!cur || !cur.partie) return { ok: false, raison: 'partie absente' };
            store.setState({ partie: { ...cur.partie, capitalPolitique: 0 } });
            return { ok: true, capital: store.getState().partie.capitalPolitique };
        } catch (e) {
            return { ok: false, raison: String(e) };
        }
    }""")
    return res


async def activer_accelere(page):
    bouton = page.get_by_role("button", name="Accéléré")
    if await bouton.count() == 0:
        bouton = page.locator("button").filter(has_text="Accéléré").first
    if await bouton.count() == 0:
        bouton = page.locator("button[aria-label*='Accéléré'], button[aria-label*='accelerer']").first
    if await bouton.count() == 0:
        return False
    await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    await page.wait_for_timeout(200)
    await bouton.scroll_into_view_if_needed()
    await bouton.click(force=True)
    await page.wait_for_timeout(500)
    return True


async def est_en_pause(page):
    bouton_pause = page.get_by_role("button", name="Pause")
    if await bouton_pause.count() == 0:
        return False
    pressed = await bouton_pause.first.get_attribute("aria-pressed")
    return pressed == "true"


async def fermer_panneau_secondaire(page):
    fermer = page.get_by_role("button", name="Fermer")
    nb = await fermer.count()
    for _ in range(nb):
        try:
            bouton = fermer.last
            if await bouton.is_visible(timeout=800):
                await bouton.click(timeout=1500)
                await page.wait_for_timeout(400)
        except Exception:
            break


async def carte_visible(page):
    boutons = page.locator("[data-testid='choix-evenement']")
    if await boutons.count() == 0:
        return False
    try:
        await boutons.first.wait_for(state="visible", timeout=1500)
        return True
    except Exception:
        return False


async def a_choix_gris(page):
    return await page.locator("[data-testid='choix-evenement'][disabled]").count() > 0


async def traiter_carte(page):
    for _ in range(10):
        if not await carte_visible(page):
            break
        cliquable = page.locator("[data-testid='choix-evenement']:not([disabled])")
        if await cliquable.count() == 0:
            break
        await cliquable.first.click()
        await page.wait_for_timeout(800)
    # Relance l'injection du capital a 0 (le choix a pu le faire remonter).
    await injecter_capital_zero(page)
    await activer_accelere(page)
    await page.wait_for_timeout(300)


async def principal(navigateur):
    page = await navigateur.new_page(viewport={"width": 390, "height": 844}, locale="fr-FR")
    erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)[:200]))
    page.on("console", lambda m: erreurs.append("console : " + m.text[:200]) if m.type == "error" else None)

    fait = False
    await demarrer_partie_mdg(page)
    inj = await injecter_capital_zero(page)
    print(f"[INJECTION capital] {inj}")
    if not inj.get("ok"):
        print("[ECHEC] injection du capital impossible :", inj)
    await activer_accelere(page)
    await page.wait_for_timeout(500)

    fin = time.time() + 600
    while time.time() < fin and not fait:
        if await carte_visible(page):
            if await a_choix_gris(page):
                # Re-injecte au cas ou, puis capture.
                await injecter_capital_zero(page)
                await page.wait_for_timeout(300)
                await page.screenshot(path=f"{SORTIE}/choix_gris.png")
                fait = True
                print("[CAPTURE] choix_gris.png")
            await traiter_carte(page)
        if not await carte_visible(page) and await est_en_pause(page):
            await fermer_panneau_secondaire(page)
            try:
                await activer_accelere(page)
            except Exception:
                pass
        await page.wait_for_timeout(500)

    if erreurs:
        print(f"[ATTENTION] erreurs JS : {erreurs[:3]}")
    await page.screenshot(path=f"{SORTIE}/fin_choix_gris.png")
    await page.close()
    return fait


async def main():
    os.makedirs(SORTIE, exist_ok=True)
    if port_occupe():
        print(f"[ECHEC] le port {PORT} est deja utilise : arrete l'ancien serveur et relance.")
        sys.exit(1)
    serveur = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        if not attendre_serveur():
            print("[ECHEC] le serveur ne demarre pas : lance d'abord « npm run build »")
            sys.exit(1)
        async with async_playwright() as p:
            env = dict(os.environ)
            env["LD_LIBRARY_PATH"] = "/tmp/al2023/lib" + (":" + env["LD_LIBRARY_PATH"] if env.get("LD_LIBRARY_PATH") else "")
            navigateur = await p.chromium.launch(
                executable_path="/tmp/chromium",
                env=env,
                args=["--no-sandbox", "--no-zygote"],
            )
            fait = await principal(navigateur)
            await navigateur.close()
    finally:
        serveur.terminate()

    print("\n=== RESUME CAPTURES CHOIX_GRIS ===")
    if fait:
        print("[OK] choix_gris.png capturé.")
        sys.exit(0)
    print("[ECHEC] choix_gris.png non capturé.")
    sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
