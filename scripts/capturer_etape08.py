#!/usr/bin/env python3
"""
Filoha - captures d'ecran de l'etape 08 (point 9).

Capturer dans docs/captures/etape-08/ :
  - ecran_ministres.png    : le panneau Ministres avec la fiche d'un ministre.
  - choix_3_candidats.png  : le choix entre 3 candidats (bouton Remplacer).
  - scandale.png           : la carte d'evenement « Scandale : <nom> » (360x640).

Prerequis : `npm run build`. Chromium : `sh scripts/installer_navigateur.sh`.
Le script lance lui-meme `npx vite preview` sur le port 4179.

Code de sortie 0 si les 3 captures sont faites, 1 sinon.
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
SORTIE = "docs/captures/etape-08"
MOIS_MAX = 400  # mois de jeu maximum pour declencher un scandale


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
        await page.wait_for_timeout(800)
    # Laisse le jeu se stabiliser (rendu du contrôle temps, barres).
    await page.wait_for_timeout(1500)


async def activer_acceler(page):
    """Active la vitesse Acceleree."""
    for strategie in (
        lambda: page.get_by_role("button", name="Accéléré"),
        lambda: page.locator("button").filter(has_text="Accéléré").first,
        lambda: page.locator("button[aria-label*='Accéléré'], button[aria-label*='accelerer']").first,
    ):
        try:
            bouton = strategie()
            await bouton.wait_for(timeout=2000)
            await bouton.click()
            await page.wait_for_timeout(400)
            return
        except Exception:
            continue
    raise RuntimeError("bouton Accéléré non trouvé")


async def fermer_panneaux(page):
    for _ in range(4):
        boutons = page.get_by_role("button", name="Fermer")
        if await boutons.count() == 0:
            break
        try:
            await boutons.last.click(timeout=1500)
        except Exception:
            await page.keyboard.press("Escape")
        await page.wait_for_timeout(300)
    # Fallback : Escape ferme les modales restantes.
    try:
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(200)
    except Exception:
        pass


async def ouvrir_ministres(page):
    """Ouvre le panneau Ministres (bouton « Ministres » en bas)."""
    bouton = page.get_by_role("button", name="Ministres").first
    await bouton.click()
    await page.wait_for_timeout(400)


async def cliquer_premier_ministre(page):
    """Clique sur la premiere carte de ministre (ouvre la fiche)."""
    # Les cartes de ministre sont des boutons « rounded-xl border p-2 » DANS
    # le panneau ouvert (data-testid='panneau'). On scope le chercheur pour
    # ne pas cliquer un bouton de navigation derriere le panneau.
    carte = page.locator("[data-testid='panneau'] button.rounded-xl[class*='border']").first
    await carte.click(timeout=2000)
    await page.wait_for_timeout(400)


async def lire_corruption_candidats(page):
    """Renvoie la liste des corruptions des candidats affiches (ou []).

    Les cartes candidats sont des div « rounded-xl bg-white/5 » contenant
    un bouton « Nommer » et 3 jauges (competence, loyaute, corruption).
    """
    return await page.evaluate(
        """() => {
      const cartes = [...document.querySelectorAll('div.rounded-xl[class*="bg-white/5"]')];
      const result = [];
      for (const carte of cartes) {
        if (!carte.querySelector('button')) continue;
        const spans = [...carte.querySelectorAll('span.font-titre.font-bold')];
        const val = spans.length >= 3 ? spans[2].textContent : null;
        result.push(val ? parseFloat(val) : null);
      }
      return result;
    }"""
    )


async def mettre_en_pause(page):
    """Met le jeu en pause (évite qu'une carte d'événement n'intercepte
    les clics pendant les nominations)."""
    try:
        bouton = page.get_by_role("button", name="Pause").first
        await bouton.wait_for(timeout=1500)
        await bouton.click()
        await page.wait_for_timeout(300)
    except Exception:
        pass


async def nommer_candidats_corrompus(page, nb=8):
    """Nomme des ministres a corruption elevee (le scandale ne declenche
    que pour les ministres nommes : regle d'or 1). Le panneau Ministres
    reste ouvert : on selectionne un ministre, on propose le remplacement,
    et on nomme le candidat le plus corrompu (sinon on passe au ministre
    suivant sans fermer le panneau)."""
    for _ in range(nb):
        # S'assurer que le panneau est ouvert.
        try:
            panneau = page.locator("[data-testid='panneau']").first
            await panneau.wait_for(timeout=1500)
        except Exception:
            await ouvrir_ministres(page)
        try:
            cartes = page.locator("[data-testid='panneau'] button.rounded-xl[class*='border']")
            nb_cartes = await cartes.count()
            if nb_cartes == 0:
                break
            await cartes.first.click(timeout=1500)
            await page.wait_for_timeout(300)
            remplacer = page.locator("button", has_text="Remplacer").first
            await remplacer.wait_for(timeout=1500)
            await remplacer.click(timeout=1500)
            await page.wait_for_timeout(400)
        except Exception:
            break
        corruptions = await lire_corruption_candidats(page)
        if not corruptions:
            break
        # Indice du candidat le plus corrompu.
        meilleur_idx = -1
        meilleur = -1
        for idx, c in enumerate(corruptions):
            if c is not None and c > meilleur:
                meilleur = c
                meilleur_idx = idx
        if meilleur_idx < 0 or meilleur < 7:
            # Passe au ministre suivant : desaisonne la carte fiche.
            try:
                cartes = page.locator("[data-testid='panneau'] button.rounded-xl[class*='border']")
                await cartes.first.click(timeout=1000)
                await page.wait_for_timeout(200)
            except Exception:
                pass
            continue
        # Nommer le candidat le plus corrompu : le bouton « Nommer » du
        # i-ème carte candidat (les cartes sont dans l'ordre du DOM).
        try:
            boutons_nommer = page.locator(
                "[data-testid='panneau'] div.rounded-xl[class*='bg-white/5'] button",
            )
            await boutons_nommer.nth(meilleur_idx).click(timeout=1500)
            await page.wait_for_timeout(400)
        except Exception:
            break


async def resoudre_carte(page):
    """Si une carte d'evenement (non-scandale) est ouverte, fait un choix
    pour la fermer (la carte paus le jeu). Renvoie True si une carte etait
    ouverte et a été resolue.

    Les boutons de choix ont le data-testid 'choix-evenement' ; le titre de
    la carte (h2) est ailleurs dans le DOM. Un scandale est la carte a
    capturer : on ne la resout pas.
    """
    choix = page.locator("[data-testid='choix-evenement']")
    if await choix.count() == 0:
        return False
    # Un scandale est la carte a capturer : on ne la resout pas.
    if await page.get_by_text("Scandale :").count() > 0:
        return False
    # Clique le premier choix cliquable (non grisé).
    cliquable = page.locator("[data-testid='choix-evenement']:not([disabled])").first
    try:
        await cliquable.click(timeout=1500)
        await page.wait_for_timeout(600)
        return True
    except Exception:
        try:
            await choix.first.click(timeout=1000)
            await page.wait_for_timeout(600)
            return True
        except Exception:
            return False


async def capturer_scandale(page):
    """Joue en acceleree jusqu'a l'apparition d'une carte « Scandale : »."""
    for i in range(MOIS_MAX):
        # La carte d'evenement paus le jeu ; on la detecte par son titre.
        scandale = page.get_by_text("Scandale :").first
        try:
            await scandale.wait_for(timeout=1200)
            await page.wait_for_timeout(400)
            await page.screenshot(path=f"{SORTIE}/scandale.png")
            return True
        except Exception:
            pass
        # Une carte d'evenement (non-scandale) paus le jeu : la resoudre,
        # puis relancer la vitesse (l'ouverture de la carte met le jeu en
        # pause ; sans cela le jeu reste pausé apres la resolution).
        if await resoudre_carte(page):
            await activer_acceler(page)
            continue
        # Ferme les panneaux secondaires (non-evenement) qui pausent le jeu.
        await fermer_panneaux(page)
        await page.wait_for_timeout(600)
        if i % 30 == 29:
            nb_cartes = await page.locator("[data-testid='choix-evenement']").count()
            print(f"  [scandale] iter {i}, cartes ouvertes: {nb_cartes}")
    return False


async def main():
    os.makedirs(SORTIE, exist_ok=True)
    if not port_occupe():
        preview = subprocess.Popen(
            ["npx", "vite", "preview", "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
    if not attendre_serveur():
        print("ERREUR : le serveur preview n'a pas demarre.")
        return 1
    try:
        async with async_playwright() as p:
            try:
                navigateur = await p.chromium.launch(
                    args=["--no-sandbox", "--disable-dev-shm-usage"],
                    executable_path=os.environ.get("CHROMIUM_PATH", "/tmp/chromium"),
                )
            except Exception:
                navigateur = await p.chromium.launch(
                    args=["--no-sandbox", "--disable-dev-shm-usage"]
                )
            page = await navigateur.new_page(
                viewport={"width": 360, "height": 640}, locale="fr-FR"
            )
            page.on("pageerror", lambda e: print("ERREUR JS :", str(e)[:200]))
            await demarrer_partie_mdg(page)
            await fermer_panneaux(page)  # ferme le briefing du chef de cabinet
            await activer_acceler(page)

            # 1. ecran_ministres.png
            await ouvrir_ministres(page)
            await cliquer_premier_ministre(page)
            await page.screenshot(path=f"{SORTIE}/ecran_ministres.png")
            print("OK ecran_ministres.png")

            # 2. choix_3_candidats.png
            # Le panneau Ministres est encore ouvert (la fiche du ministre).
            remplacer = page.locator("button", has_text="Remplacer").first
            await remplacer.wait_for(timeout=2000)
            await remplacer.click(timeout=2000)
            await page.wait_for_timeout(500)
            await page.screenshot(path=f"{SORTIE}/choix_3_candidats.png")
            print("OK choix_3_candidats.png")

            # 3. scandale.png
            await fermer_panneaux(page)
            # Nominations en pause (pas de carte d'événement pendant les
            # clics), puis reprise en accéléré pour attendre le scandale.
            await mettre_en_pause(page)
            await nommer_candidats_corrompus(page)
            await fermer_panneaux(page)  # ferme le panneau Ministres
            await activer_acceler(page)
            ok = await capturer_scandale(page)
            if ok:
                print("OK scandale.png")
                return 0
            print("ERREUR : aucun scandale declenche en", MOIS_MAX, "mois")
            return 1
    finally:
        pass


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
