#!/usr/bin/env python3
"""
Filoha - captures d'ecran de l'etape 07 (point 7).

Capturer dans docs/captures/etape-07/ :
  - carte_simple.png : une carte d'evenement simple (pas de phase).
  - carte_crise.png  : une carte de crise (cyclone) avec le titre + phase en petit.
  - choix_gris.png   : un choix grise (impossible : capital insuffisant).

Prerequis : `npm run build`. Chromium : `sh scripts/installer_navigateur.sh`.
Le script lance lui-meme `npx vite preview` sur le port 4179.

Il tourne en vitesse Acceleree et capture a chaque carte ouverte, jusqu'a avoir
les 3 types. Code de sortie 0 si les 3 captures sont faites, 1 sinon.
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
MOIS_ATTENDUS = 24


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


async def infos_carte(page):
    """Renvoie (titre, phase_libelle, a_choix_gris).

    titre : texte du h2 (titre de l'evenement).
    phase_libelle : texte du span de phase (peut etre vide = carte simple).
    a_choix_gris : True si au moins un choix est grise (disabled).
    """
    titre = ""
    phase = ""
    # Titre = h2 dans la carte.
    h2 = await page.locator("h2.font-titre").first.text_content()
    if h2:
        titre = h2.strip()
    # Phase en petit : span uppercase tracking-wide (absent = carte simple).
    if await page.locator("span.uppercase.tracking-wide").count() > 0:
        ph = await page.locator("span.uppercase.tracking-wide").first.text_content()
        if ph:
            phase = ph.strip()
    # Choix grise.
    gris = await page.locator("[data-testid='choix-evenement'][disabled]").count()
    return titre, phase, gris > 0


async def traiter_carte(page):
    """Choisi le premier choix cliquable (non grise) et ferme la carte."""
    for _ in range(10):
        if not await carte_visible(page):
            break
        cliquable = page.locator("[data-testid='choix-evenement']:not([disabled])")
        if await cliquable.count() == 0:
            # Tous grise : on ne peut pas avancer.
            break
        await cliquable.first.click()
        await page.wait_for_timeout(800)
    await activer_accelere(page)
    await page.wait_for_timeout(300)


async def lire_mois(page):
    txt = await page.evaluate(
        "document.querySelector(\"[data-testid='date-courant']\")?.textContent || ''"
    )
    import re
    m = re.search(r"(\d{2})/(\d{4})", txt)
    if not m:
        return 0
    mois, annee = int(m.group(1)), int(m.group(2))
    return (annee - 2026) * 12 + mois


async def principal(navigateur):
    page = await navigateur.new_page(viewport={"width": 390, "height": 844}, locale="fr-FR")
    erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)[:200]))
    page.on("console", lambda m: erreurs.append("console : " + m.text[:200]) if m.type == "error" else None)

    faits = {"carte_simple": False, "carte_crise": False, "choix_gris": False}

    await demarrer_partie_mdg(page)
    await activer_accelere(page)
    await page.wait_for_timeout(500)

    fin = time.time() + 600
    while time.time() < fin and not all(faits.values()):
        if await carte_visible(page):
            titre, phase, a_gris = await infos_carte(page)
            if not faits["carte_simple"] and not phase:
                await page.screenshot(path=f"{SORTIE}/carte_simple.png")
                faits["carte_simple"] = True
                print(f"[CAPTURE] carte_simple.png (titre : {titre!r})")
            elif not faits["carte_crise"] and phase:
                await page.screenshot(path=f"{SORTIE}/carte_crise.png")
                faits["carte_crise"] = True
                print(f"[CAPTURE] carte_crise.png (titre : {titre!r}, phase : {phase!r})")
            if not faits["choix_gris"] and a_gris:
                await page.screenshot(path=f"{SORTIE}/choix_gris.png")
                faits["choix_gris"] = True
                print(f"[CAPTURE] choix_gris.png (titre : {titre!r})")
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
    await page.screenshot(path=f"{SORTIE}/fin_captures.png")
    await page.close()
    return faits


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
            faits = await principal(navigateur)
            await navigateur.close()
    finally:
        serveur.terminate()

    print("\n=== RESUME CAPTURES ETAPE 07 ===")
    for cle, ok in faits.items():
        print(f"  {'[OK]' if ok else '[ECHEC]'} {cle}")
    if all(faits.values()):
        print("[OK] les 3 captures ont ete regenerees.")
        sys.exit(0)
    print("[ECHEC] certaines captures n'ont pas pu etre faites.")
    sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
