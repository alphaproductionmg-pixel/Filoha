#!/usr/bin/env python3
"""
Filoha - verification de l'ecran dans un vrai navigateur (regle AGENTS 23).
Outil ecrit par le verificateur : ne pas le modifier sans demande.

Prerequis (une seule fois) :
    pip install playwright
    python -m playwright install --with-deps chromium
  Si le telechargement de Chromium est bloque (reseau limite), utilise a la place :
    sh scripts/installer_navigateur.sh
  (Chromium 147 via le registre npm, extrait dans /tmp/chromium ; l'outil le trouve tout seul.)

Utilisation (apres `npm run build`) :
    python scripts/verifier_ecran.py

Ce que ca controle, sur 3 telephones (320x568, 360x640, 412x915) :
  - le jeu demarre (Nouvelle partie -> Madagascar -> Commencer a gouverner) ;
  - aucune erreur JavaScript ;
  - rien ne depasse de l'ecran (ni a droite, ni en bas) ;
  - toutes les icones images se chargent ;
  - CHAQUE bouton de l'ecran principal s'ouvre et se ferme sans erreur.
Captures d'ecran : dossier verification_ecrans/ (ne pas le commiter).
Code de sortie 1 s'il y a un probleme.
"""
import asyncio
import os
import re
import subprocess
import sys
import time
import urllib.request

from playwright.async_api import async_playwright

PORT = 4179
URL = f"http://127.0.0.1:{PORT}/Filoha/"
SORTIE = "verification_ecrans"
TAILLES = [(320, 568), (360, 640), (412, 915)]


def attendre_serveur(delai=40):
    fin = time.time() + delai
    while time.time() < fin:
        try:
            urllib.request.urlopen(URL, timeout=2)
            return True
        except Exception:
            time.sleep(0.5)
    return False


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
    for _ in range(2):
        await page.get_by_role("button", name="Commencer à gouverner").click()
        await page.wait_for_timeout(600)


async def fermer_panneaux(page):
    for _ in range(3):
        boutons = page.get_by_role("button", name="Fermer")
        if await boutons.count() == 0:
            break
        try:
            await boutons.last.click(timeout=1500)
        except Exception:
            await page.keyboard.press("Escape")
        await page.wait_for_timeout(250)


async def verifier_taille(navigateur, largeur, hauteur, problemes):
    page = await navigateur.new_page(viewport={"width": largeur, "height": hauteur}, locale="fr-FR")
    erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)[:200]))
    page.on("console", lambda m: erreurs.append("console : " + m.text[:200]) if m.type == "error" else None)
    nom = f"{largeur}x{hauteur}"
    try:
        await demarrer(page)
    except Exception as e:
        problemes.append(f"{nom} : le jeu ne demarre pas ({str(e)[:150]})")
        await page.screenshot(path=f"{SORTIE}/{nom}_demarrage_rate.png")
        await page.close()
        return
    await fermer_panneaux(page)  # briefing du chef de cabinet
    await page.screenshot(path=f"{SORTIE}/{nom}_ecran_principal.png")

    dims = await page.evaluate(
        "({sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,"
        " iw: innerWidth, ih: innerHeight})"
    )
    if dims["sw"] > dims["iw"] + 1:
        problemes.append(f"{nom} : depasse a droite ({dims['sw']} px pour {dims['iw']} px)")
    if dims["sh"] > dims["ih"] + 1:
        problemes.append(f"{nom} : depasse en bas ({dims['sh']} px pour {dims['ih']} px)")

    images = await page.evaluate(
        "[...document.querySelectorAll('img[data-icone]')].map(i => ({n: i.dataset.icone, ok: i.complete && i.naturalWidth > 0}))"
    )
    cassees = [i["n"] for i in images if not i["ok"]]
    if cassees:
        problemes.append(f"{nom} : icones non chargees : {', '.join(cassees)}")

    libelles = await page.evaluate(
        "[...document.querySelectorAll('button[aria-label]')].filter(b => b.offsetParent !== null)"
        ".map(b => b.getAttribute('aria-label'))"
    )
    ouverts = 0
    for libelle in dict.fromkeys(libelles):
        if libelle in ("Fermer",):
            continue
        avant = len(erreurs)
        try:
            bouton = page.locator(f'button[aria-label="{libelle}"]').first
            boite = await bouton.bounding_box()
            if not boite:
                continue
            if boite["width"] < 44 or boite["height"] < 44:
                problemes.append(f"{nom} : bouton « {libelle} » trop petit ({boite['width']:.0f}x{boite['height']:.0f} px, minimum 44)")
            await page.mouse.click(boite["x"] + boite["width"] / 2, boite["y"] + boite["height"] / 2)
            await page.wait_for_timeout(350)
            if largeur == 360:
                propre = "".join(c if c.isalnum() else "_" for c in libelle)[:30]
                await page.screenshot(path=f"{SORTIE}/{nom}_bouton_{propre}.png")
            await fermer_panneaux(page)
            ouverts += 1
        except Exception as e:
            problemes.append(f"{nom} : bouton « {libelle} » : {str(e)[:120]}")
        if len(erreurs) > avant:
            problemes.append(f"{nom} : erreur apres le bouton « {libelle} » : {erreurs[-1]}")
    if erreurs:
        problemes.append(f"{nom} : {len(erreurs)} erreur(s) JavaScript, ex. : {erreurs[0]}")
    print(f"[{nom}] ecran {dims['sw']}x{dims['sh']} | icones {len(images) - len(cassees)}/{len(images)} | boutons testes {ouverts} | erreurs JS {len(erreurs)}")
    await page.close()


def port_occupe():
    import socket
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", PORT)) == 0


def liberer_port():
    """Tue tout processus encore écouteur sur le port (vite preview enfant
    peut survivre à `terminate()` du lanceur npx). Ne lance pas d'exception."""
    import shutil
    import signal
    # fuser -k libère le port en envoyant SIGKILL aux processus l'occupant.
    if shutil.which("fuser"):
        subprocess.run(["fuser", "-k", str(PORT), "/tcp"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return
    # Repli : lsof -ti renvoie les pid sur le port.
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
            return
    # Repli final : `ss -tlnp` liste le pid (sans fuser/lsof sur l'image).
    try:
        sortie = subprocess.run(["ss", "-tlnp"], capture_output=True, text=True, check=False)
        for ligne in sortie.stdout.splitlines():
            if f":{PORT}" in ligne and "pid=" in ligne:
                for pid in re.findall(r"pid=(\d+)", ligne):
                    try:
                        os.kill(int(pid), signal.SIGKILL)
                    except (ProcessLookupError, ValueError):
                        pass
    except Exception:
        pass
    time.sleep(0.5)


# Chromium de secours (scripts/installer_navigateur.sh) : binaire + bibliotheques.
CHROMIUM_SECOURS = os.environ.get("FILOHA_CHROMIUM", "/tmp/chromium")
LIBS_SECOURS = os.environ.get("FILOHA_CHROMIUM_LIBS", "/tmp/al2023/lib")


async def lancer_navigateur(pw):
    """Chromium de Playwright s'il est installe, sinon le Chromium de secours."""
    try:
        return await pw.chromium.launch()
    except Exception as erreur_normale:
        if not os.path.exists(CHROMIUM_SECOURS):
            print("[ECHEC] aucun navigateur : lance « python3 -m playwright install chromium »,")
            print("        ou si le telechargement est bloque : « sh scripts/installer_navigateur.sh »")
            print("        (" + str(erreur_normale).splitlines()[0][:150] + ")")
            return None
        env = dict(os.environ)
        env["LD_LIBRARY_PATH"] = LIBS_SECOURS + (":" + env["LD_LIBRARY_PATH"] if env.get("LD_LIBRARY_PATH") else "")
        print(f"(navigateur de secours : {CHROMIUM_SECOURS})")
        return await pw.chromium.launch(
            executable_path=CHROMIUM_SECOURS, env=env, args=["--no-sandbox", "--no-zygote"]
        )


async def principal():
    os.makedirs(SORTIE, exist_ok=True)
    # Un ancien serveur sur le meme port ferait tester une ANCIENNE version.
    if port_occupe():
        print(f"[ECHEC] le port {PORT} est deja utilise par un ancien serveur : arrete-le "
              "(ps -eo pid,args | grep \"[v]ite preview\", puis kill <pid>) et relance.")
        sys.exit(1)
    serveur = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    problemes = []
    try:
        if not attendre_serveur():
            print("[ECHEC] le serveur ne demarre pas : lance d'abord « npm run build »")
            return 1
        async with async_playwright() as pw:
            navigateur = await lancer_navigateur(pw)
            if navigateur is None:
                return 1
            for largeur, hauteur in TAILLES:
                await verifier_taille(navigateur, largeur, hauteur, problemes)
            await navigateur.close()
    finally:
        serveur.terminate()
        liberer_port()
    print("\n=== RESUME ECRAN (a coller dans JOURNAL.md et dans la PR) ===")
    if problemes:
        for p in problemes:
            print(f"[ECHEC] {p}")
        print(f"\n{len(problemes)} probleme(s) : corrige, puis relance. Ne dis PAS « fait ».")
        return 1
    print("[OK] 3 tailles d'ecran : demarrage, aucune erreur, rien ne depasse, icones chargees, tous les boutons s'ouvrent.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(principal()))
