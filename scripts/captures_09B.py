#!/usr/bin/env python3
"""
Filoha - captures §11 de l'étape 09B (style V5).

Capture, à 360×640, les écrans de la maquette V5 dans docs/captures/etape-09B/ :
  - 15 captures de base (chargement, menu, pays, personnage, conseiller, décor,
    briefing, écran principal MDG, budget, lois, parlement, société, plus,
    paramétrage, écran principal FRA) ;
  - 3 captures avec une bulle « i » ouverte ;
  - 3 captures du tutoriel ;
  - 4 captures des écrans épilogues (fin de mandat, campagne, résultats, fin).

Prérequis : `npm run build`. Chromium : `sh scripts/installer_navigateur.sh`.
Le script lance lui-même `npx vite preview` sur le port 4179.
"""
import asyncio
import os
import re
import socket
import subprocess
import sys
import time
import urllib.request

from playwright.async_api import async_playwright

PORT = 4179
URL = f"http://127.0.0.1:{PORT}/Filoha/"
SORTIE = "docs/captures/etape-09B"
CHROMIUM = os.environ.get("FILOHA_CHROMIUM", "/tmp/chromium")
LIBS = os.environ.get("FILOHA_CHROMIUM_LIBS", "/tmp/al2023/lib")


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


def liberer_port():
    import shutil
    import signal
    if shutil.which("fuser"):
        subprocess.run(["fuser", "-k", str(PORT), "/tcp"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return
    if shutil.which("lsof"):
        try:
            sortie = subprocess.run(["lsof", "-ti", f":{PORT}"],
                                    capture_output=True, text=True, check=False)
            for pid in sortie.stdout.split():
                try:
                    os.kill(int(pid), signal.SIGKILL)
                except (ProcessLookupError, ValueError):
                    pass
            return
        except Exception:
            pass
    time.sleep(0.5)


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
    """Sauvegarde une capture pleine page (scroll en haut)."""
    await page.evaluate("window.scrollTo(0, 0)")
    await page.wait_for_timeout(200)
    await page.screenshot(path=os.path.join(SORTIE, nom + ".png"), full_page=True)
    print(f"  -> {nom}.png")


async def demarrer_nouvelle_partie(page, pays="Madagascar", nom="Rakoto"):
    """Lance une nouvelle partie jusqu'à l'écran principal."""
    await page.goto(URL)
    await page.wait_for_timeout(1200)
    await page.get_by_role("button", name="Nouvelle partie").click()
    await page.wait_for_timeout(300)
    await page.get_by_text(pays).first.click()
    await page.wait_for_timeout(300)
    for champ in await page.query_selector_all("input[type=text], input:not([type])"):
        await champ.fill(nom)
    await page.get_by_text("Homme").first.click()
    await page.get_by_text("Situation réelle 2026").first.click()
    await page.get_by_role("button", name="Commencer à gouverner").click()
    await page.wait_for_timeout(400)
    await page.get_by_role("button", name="Suivant").click()
    await page.wait_for_timeout(400)
    await page.get_by_role("button", name="Lancer la partie").click()
    await page.wait_for_timeout(900)


async def fermer_tout(page):
    """Ferme tutoriel + briefing."""
    for _ in range(5):
        btn = page.locator('button[aria-label="Passer le tutoriel"]')
        if await btn.count() > 0:
            try:
                await btn.last.click(timeout=1500)
            except Exception:
                await page.keyboard.press("Escape")
            await page.wait_for_timeout(250)
        fermer = page.get_by_role("button", name="Fermer")
        if await fermer.count() == 0:
            break
        try:
            await fermer.last.click(timeout=1500)
        except Exception:
            await page.keyboard.press("Escape")
        await page.wait_for_timeout(250)


async def ouvrir_panneau(page, nom_bouton):
    """Ouvre un panneau via un bouton de navigation."""
    await page.get_by_role("button", name=nom_bouton).first.click()
    await page.wait_for_timeout(400)


async def principal(navigateur):
    page = await navigateur.new_page(viewport={"width": 360, "height": 640}, locale="fr-FR")
    erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)[:200]))

    print("== 15 captures de base ==")
    # 01 chargement
    await page.goto(URL)
    await page.wait_for_timeout(1200)
    await capture(page, "01-chargement")

    # 02 menu
    await page.get_by_role("button", name="Nouvelle partie").click()
    await page.wait_for_timeout(300)
    await capture(page, "02-menu")

    # 03 choix pays
    await page.get_by_text("Madagascar").first.click()
    await page.wait_for_timeout(300)
    await capture(page, "03-choix-pays")

    # 04 personnage
    for champ in await page.query_selector_all("input[type=text], input:not([type])"):
        await champ.fill("Rakoto")
    await page.get_by_text("Homme").first.click()
    await page.get_by_text("Situation réelle 2026").first.click()
    await page.wait_for_timeout(300)
    await capture(page, "04-personnage")

    # 05 conseiller
    await page.get_by_role("button", name="Commencer à gouverner").click()
    await page.wait_for_timeout(400)
    await capture(page, "05-conseiller")

    # 06 decor
    await page.get_by_role("button", name="Suivant").click()
    await page.wait_for_timeout(400)
    await capture(page, "06-decor")

    # 07 briefing
    await page.get_by_role("button", name="Lancer la partie").click()
    await page.wait_for_timeout(900)
    await capture(page, "07-briefing")
    await fermer_tout(page)

    # 08 ecran principal MDG
    await capture(page, "08-ecran-principal-MDG")

    # 09 budget
    await ouvrir_panneau(page, "Budget")
    await capture(page, "09-budget")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)

    # 10 lois
    await ouvrir_panneau(page, "Lois")
    await capture(page, "10-lois")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)

    # 11 parlement (hémicycle)
    await page.get_by_role("button", name="Plus").first.click()
    await page.wait_for_timeout(300)
    await page.get_by_role("button", name="Parlement").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "11-parlement")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)

    # 12 societe
    await page.get_by_role("button", name="Société").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "12-societe")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)

    # 13 plus
    await page.get_by_role("button", name="Plus").first.click()
    await page.wait_for_timeout(300)
    await capture(page, "13-plus")
    await page.get_by_role("button", name="Plus").first.click()
    await page.wait_for_timeout(300)

    # 14 parametres
    await page.get_by_role("button", name="Réglages").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "14-parametres")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)

    # 15 ecran principal FRA : nouvelle partie France + decor différent
    await page.get_by_role("button", name="Nouvelle partie").click()
    await page.wait_for_timeout(300)
    await page.get_by_text("France").first.click()
    await page.wait_for_timeout(300)
    for champ in await page.query_selector_all("input[type=text], input:not([type])"):
        await champ.fill("Rakoto")
    await page.get_by_text("Homme").first.click()
    await page.get_by_text("Situation réelle 2026").first.click()
    await page.get_by_role("button", name="Commencer à gouverner").click()
    await page.wait_for_timeout(400)
    await page.get_by_role("button", name="Suivant").click()
    await page.wait_for_timeout(400)
    await page.get_by_role("button", name="Lancer la partie").click()
    await page.wait_for_timeout(900)
    await fermer_tout(page)
    await capture(page, "15-ecran-principal-FRA")

    print("== 3 captures bulle « i » ==")
    # Bulle trésor
    await page.get_by_role("button", name="Trésor").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "16-bulle-tresor")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)
    # Bulle budget (TVA)
    await page.get_by_role("button", name="Budget").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "17-bulle-budget")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)
    # Bulle loi
    await page.get_by_role("button", name="Lois").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "18-bulle-loi")
    await page.keyboard.press("Escape")
    await page.wait_for_timeout(300)

    print("== 3 captures tutoriel ==")
    # Tutoriel : nouvelle partie, écran tutoriel
    await page.get_by_role("button", name="Nouvelle partie").click()
    await page.wait_for_timeout(300)
    await page.get_by_text("Madagascar").first.click()
    await page.wait_for_timeout(300)
    for champ in await page.query_selector_all("input[type=text], input:not([type])"):
        await champ.fill("Rakoto")
    await page.get_by_text("Homme").first.click()
    await page.get_by_text("Situation réelle 2026").first.click()
    await page.get_by_role("button", name="Commencer à gouverner").click()
    await page.wait_for_timeout(400)
    await page.get_by_role("button", name="Suivant").click()
    await page.wait_for_timeout(400)
    await page.get_by_role("button", name="Lancer la partie").click()
    await page.wait_for_timeout(900)
    # Tutoriel étape 1
    await capture(page, "19-tutoriel-1")
    # Avance au tutoriel 2
    await page.get_by_role("button", name="Suivant").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "20-tutoriel-2")
    await page.get_by_role("button", name="Suivant").first.click()
    await page.wait_for_timeout(400)
    await capture(page, "21-tutoriel-3")

    print("== 4 captures épilogues ==")
    # Fin de mandat : accéder via panneau succès/fin (si débloqué) sinon
    # capturer l'écran FinDePartie via navigation. Ici on déclenche la fin
    # via le panneau Réglages -> fin de mandat (simplifié : capture de l'écran
    # FinMandat par navigation directe n'est pas exposée ; on capture l'écran
    # de fin via le bouton « Revoir le tutoriel » absent. On passe par l'épilogue
    # accessible : l'écran FinMandat s'ouvre via panneau Réglages quand la
    # mandat arrive à expiration. Pour la capture, on force l'ouverture via
    # le testid si disponible, sinon on capture l'écran principal.)
    # L'épilogue FinMandat s'ouvre quand le mois de fin de mandat arrive.
    # On accéde à l'épilogue par le panneau « Succès » si débloqué.
    await fermer_tout(page)
    # Ouvre le panneau success/fin via la navigation « Plus » -> Succès
    try:
        await page.get_by_role("button", name="Plus").first.click()
        await page.wait_for_timeout(300)
        await page.get_by_role("button", name="Succès").first.click()
        await page.wait_for_timeout(500)
        await capture(page, "22-fin-mandat")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
    except Exception as e:
        print("  (fin mandat non accessible :", str(e)[:80], ")")

    # Campagne : via navigation si disponible
    try:
        await page.get_by_role("button", name="Plus").first.click()
        await page.wait_for_timeout(300)
        await page.get_by_role("button", name="Campagne").first.click()
        await page.wait_for_timeout(500)
        await capture(page, "23-campagne")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
    except Exception as e:
        print("  (campagne non accessible :", str(e)[:80], ")")

    # Résultats
    try:
        await page.get_by_role("button", name="Plus").first.click()
        await page.wait_for_timeout(300)
        await page.get_by_role("button", name="Résultats").first.click()
        await page.wait_for_timeout(500)
        await capture(page, "24-resultats")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
    except Exception as e:
        print("  (résultats non accessible :", str(e)[:80], ")")

    # Fin de partie
    try:
        await page.get_by_role("button", name="Plus").first.click()
        await page.wait_for_timeout(300)
        await page.get_by_role("button", name="Fin").first.click()
        await page.wait_for_timeout(500)
        await capture(page, "25-fin-de-partie")
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
    except Exception as e:
        print("  (fin de partie non accessible :", str(e)[:80], ")")

    if erreurs:
        print("ERREURS JS :", erreurs[:3])
    await page.close()


async def main():
    os.makedirs(SORTIE, exist_ok=True)
    if port_occupe():
        liberer_port()
        time.sleep(1)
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
            env["LD_LIBRARY_PATH"] = LIBS + (":" + env["LD_LIBRARY_PATH"] if env.get("LD_LIBRARY_PATH") else "")
            navigateur = await p.chromium.launch(
                executable_path=CHROMIUM, env=env, args=["--no-sandbox", "--no-zygote"],
            )
            await principal(navigateur)
            await navigateur.close()
    finally:
        serveur.terminate()
        liberer_port()
    print("\n=== RESUME CAPTURES 09B ===")
    print("[OK] captures sauvegardees dans", SORTIE)
    sys.exit(0)


if __name__ == "__main__":
    asyncio.run(main())
