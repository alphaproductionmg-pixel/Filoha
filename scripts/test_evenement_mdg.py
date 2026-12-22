#!/usr/bin/env python3
"""
Filoha - test Playwright spécifique Étape 07 (point 13).

Vérifie, sur une partie Madagascar en vitesse « Accéléré », sur 24 mois :
  - la carte d'événement s'ouvre quand un événement se déclenche ;
  - un choix peut être fait dans la carte ;
  - la carte se ferme ;
  - le temps reprend après le choix (le mois avance).

Prérequis : `npm run build`. Chromium : `sh scripts/installer_navigateur.sh`.
Le script lance lui-même `npx vite preview` sur le port 4179.

Sortie : code 0 si tout est OK, 1 sinon. Le résumé est imprimé pour le JOURNAL.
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
SORTIE = "verification_ecrans"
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


def liberer_port():
    """Tue tout processus encore écouteur sur le port (vite preview enfant
    peut survivre à `terminate()` du lanceur npx). Ne lance pas d'exception."""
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
    """Démarre une partie Madagascar jusqu'à l'écran principal."""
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
    # PresidentCreate : « Commencer à gouverner ».
    await page.get_by_role("button", name="Commencer à gouverner").click()
    await page.wait_for_timeout(500)
    # Conseiller : sélectionne le premier conseiller puis « Suivant ».
    conseiller = page.locator("[data-testid^='conseiller-']").first
    if await conseiller.count():
        await conseiller.click()
    await page.wait_for_timeout(200)
    bouton_suite = page.get_by_role("button", name="Suivant")
    if await bouton_suite.count():
        await bouton_suite.click()
        await page.wait_for_timeout(500)
    # Décor : « Lancer la partie » (ou « Suivant »).
    if await page.get_by_role("button", name="Lancer la partie").count():
        await page.get_by_role("button", name="Lancer la partie").click()
        await page.wait_for_timeout(800)
    elif await page.get_by_role("button", name="Suivant").count():
        await page.get_by_role("button", name="Suivant").click()
        await page.wait_for_timeout(800)
    # Ferme le tutoriel (§7C) s'il est affiché en première partie.
    tuto = page.locator('button[aria-label="Passer le tutoriel"]')
    if await tuto.count() > 0:
        try:
            await tuto.last.click(timeout=2000)
            await page.wait_for_timeout(400)
        except Exception:
            pass
    # Ferme le briefing du chef de cabinet si présent.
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
    """Active la vitesse Accéléré via le contrôle temps (plusieurs stratégies)."""
    # Stratégie 1 : role button avec nom accessible « Accéléré ».
    bouton = page.get_by_role("button", name="Accéléré")
    if await bouton.count() == 0:
        # Stratégie 2 : bouton contenant le texte « Accéléré ».
        bouton = page.locator("button").filter(has_text="Accéléré").first
    if await bouton.count() == 0:
        # Stratégie 3 : icône temps_accelerer (aria-label).
        bouton = page.locator("button[aria-label*='Accéléré'], button[aria-label*='accelerer']").first
    if await bouton.count() == 0:
        raise RuntimeError("bouton Accéléré non trouvé")
    # Scrolle en bas pour révéler le contrôle temps, puis clique.
    await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    await page.wait_for_timeout(200)
    await bouton.scroll_into_view_if_needed()
    await bouton.click(force=True)
    await page.wait_for_timeout(500)
    # Vérifie que le bouton est actif (aria-pressed).
    actif = await bouton.get_attribute("aria-pressed")
    return actif


async def lire_mois(page):
    """Renvoie le mois absolu écoulé depuis le début (2026-01 = 1).

    Lit la date du bandeau (« MM/YYYY », testid 'date-courant') et calcule
    (annee - 2026) * 12 + mois. Le mois de l'année (1-12) tourne chaque
    année, donc on compte le mois absolu pour suivre la progression sur
    plusieurs années (attendu : 24 mois = 2 ans).
    """
    txt = await page.evaluate(
        "document.querySelector(\"[data-testid='date-courant']\")"
        "?.textContent || ''"
    )
    m = re.search(r"(\d{2})/(\d{4})", txt)
    if not m:
        return 0
    mois, annee = int(m.group(1)), int(m.group(2))
    return (annee - 2026) * 12 + mois


async def est_en_pause(page):
    """True si le jeu est en pause (bouton « Pause » avec aria-pressed=true)."""
    bouton_pause = page.get_by_role("button", name="Pause")
    if await bouton_pause.count() == 0:
        return False
    pressed = await bouton_pause.first.get_attribute("aria-pressed")
    return pressed == "true"


async def fermer_panneau_secondaire(page):
    """Ferme un panneau ouvert qui n'est pas une carte d'événement (ex.
    tutoriel, briefing d'alerte : crise trésor / marchés, ou écran de
    résultats électoraux de l'étape 13). Ces écrans/panneaux pausent le jeu
    et bloquent le contrôle temps.

    On n'appelle cette fonction que quand aucune carte d'événement
    (choix-evenement) n'est ouverte, donc on ne ferme jamais une carte d'événement
    en cours de choix.
    """
    tuto = page.locator('button[aria-label="Passer le tutoriel"]')
    if await tuto.count() > 0:
        try:
            await tuto.last.click(timeout=1500)
            await page.wait_for_timeout(300)
        except Exception:
            pass
    # Écran Résultats électoraux (étape 13, ex. présidentielle 09/2027) :
    # attend la fin du dépouillement (2 s) puis clique « Continuer ».
    if await page.get_by_text("Résultats électoraux").count() > 0:
        continuer = page.get_by_role("button", name="Continuer")
        try:
            await continuer.wait_for(state="visible", timeout=3500)
            await continuer.click(timeout=1500)
            await page.wait_for_timeout(400)
        except Exception:
            pass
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
    if await page.locator('[data-testid="panneau"]').count() > 0 and not await carte_visible(page):
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(250)


async def carte_visible(page):
    """True si une carte d'événement est ouverte (bouton de choix visible).

    La carte d'événement ne s'ouvre que quand une phase à choix est en attente
    (data-testid='choix-evenement'). Les phases automatiques (impact) n'ouvrent
    pas la carte.
    """
    boutons = page.locator("[data-testid='choix-evenement']")
    if await boutons.count() == 0:
        return False
    try:
        await boutons.first.wait_for(state="visible", timeout=1500)
        return True
    except Exception:
        return False


async def traiter_carte(page, problemes):
    """Fait le choix dans la carte d'événement ouverte, attend la fermeture,
    puis relance la vitesse Accéléré (le jeu est en pause quand la carte est
    ouverte ; après le choix la carte se ferme, il faut relancer le temps).

    Le choix enregistré est appliqué au tour suivant (nextTurn) ; la carte se
    referme immédiatement car le choix n'est plus null. Un cyclone (crise
    multi-mois) rouvre une carte à chaque phase sur les mois suivants : le
    traitement est géré par la boucle principale mois par mois.
    """
    # Boucle sur les phases (un cyclone peut rouvrir la carte après chaque
    # choix, au mois suivant).
    for _ in range(10):
        if not await carte_visible(page):
            break
        # Clique le premier bouton de choix visible ET cliquable (non désactivé :
        # un choix impossible, « pas assez de capital », est grisé).
        cliquable = page.locator("[data-testid='choix-evenement']:not([disabled])")
        if await cliquable.count() == 0:
            # Tous les choix sont impossibles (capital insuffisant) : le
            # premier choix (souvent coût 0) reste la meilleure option, mais
            # il est grisé. Alors on ne peut pas avancer — on signale.
            problemes.append("carte ouverte mais tous les choix sont grisé (capital insuffisant)")
            break
        await cliquable.first.click()
        await page.wait_for_timeout(800)
    # La carte est fermée (choix enregistré). Relance la vitesse Accéléré.
    await activer_accelere(page)
    await page.wait_for_timeout(300)


async def principal(navigateur):
    page = await navigateur.new_page(viewport={"width": 390, "height": 844}, locale="fr-FR")
    problemes = []
    erreurs = []
    page.on("pageerror", lambda e: erreurs.append(str(e)[:200]))
    page.on("console", lambda m: erreurs.append("console : " + m.text[:200]) if m.type == "error" else None)

    try:
        await demarrer_partie_mdg(page)
    except Exception as e:
        problemes.append(f"démarrage échoué : {str(e)[:150]}")
        await page.screenshot(path=f"{SORTIE}/test_mdg_demarrage_rate.png")
        await page.close()
        return problemes, erreurs

    # Active la vitesse Accéléré.
    await activer_accelere(page)
    await page.wait_for_timeout(500)

    # Attend qu'un événement se déclenche (carte d'événement). On ferme
    # d'abord les panneaux non-événements (briefing/alerte) qui pausent le
    # jeu et bloquent le contrôle du temps, puis on allonge le délai.
    carte_ouverte = False
    for _ in range(180):
        await fermer_panneau_secondaire(page)
        if await carte_visible(page):
            carte_ouverte = True
            break
        await page.wait_for_timeout(1000)
    if not carte_ouverte:
        problemes.append("aucune carte d'événement ne s'est ouverte (vitesse Accéléré)")
        await page.screenshot(path=f"{SORTIE}/test_mdg_aucune_carte.png")
    else:
        await page.screenshot(path=f"{SORTIE}/test_mdg_carte_ouverte.png")
        # Choix + fermeture.
        await traiter_carte(page, problemes)
        # Vérifie que le temps reprend : le mois doit avancer.
        avant = await lire_mois(page)
        change = False
        for _ in range(25):
            await page.wait_for_timeout(1000)
            apres = await lire_mois(page)
            if apres and apres != avant:
                change = True
                break
        if not change:
            # Diagnostic : screenshot + état du bouton Accéléré.
            await page.screenshot(path=f"{SORTIE}/test_mdg_bloque.png")
            diag = await page.evaluate(
                "[...document.querySelectorAll('button')].filter(b=>b.offsetParent!==null)"
                ".map(b=>({label:b.getAttribute('aria-label'),pressed:b.getAttribute('aria-pressed')}))"
                ".filter(b=>b.label && (b.label.includes('Accel')||b.label.includes('Pause')||b.label.includes('Jouer')))"
            )
            problemes.append(f"le temps ne reprend pas après le choix (mois ne change pas ; boutons: {diag})")

    # Joue jusqu'à 24 mois en vitesse Accéléré : traite les cartes qui s'ouvrent.
    mois_max = await lire_mois(page)
    fin = time.time() + 600
    while time.time() < fin and mois_max < MOIS_ATTENDUS:
        if await carte_visible(page):
            await traiter_carte(page, problemes)
        # Le jeu est en pause quand une carte s'ouvre. Après le traitement
        # (traiter_carte), on relance Accéléré. Entre deux cartes, on ne
        # RE-CLIQUE pas Accéléré (sinon le timer de 10 s est réinitialisé à
        # chaque itération et le mois n'avance pas) : on ne le relance que
        # si le jeu est réellement en pause (pas de carte ouverte).
        if not await carte_visible(page) and (
            await est_en_pause(page)
            or await page.get_by_text("Résultats électoraux").count() > 0
        ):
            # Pas de carte d'événement : le jeu est en pause à cause d'un
            # autre panneau (briefing d'alerte) ou d'un scrutin. Ferme-le, puis relance Accéléré.
            await fermer_panneau_secondaire(page)
            try:
                await activer_accelere(page)
            except Exception:
                pass
        await page.wait_for_timeout(500)
        m = await lire_mois(page)
        if m > mois_max:
            mois_max = m

    if mois_max < MOIS_ATTENDUS:
        problemes.append(f"mois atteint {mois_max}, attendu ≥ {MOIS_ATTENDUS}")
    else:
        print(f"[OK] mois atteint : {mois_max} (attendu ≥ {MOIS_ATTENDUS})")

    if erreurs:
        problemes.append(f"erreurs JS : {erreurs[:3]}")

    await page.screenshot(path=f"{SORTIE}/test_mdg_fin.png")
    await page.close()
    return problemes, erreurs


async def main():
    os.makedirs(SORTIE, exist_ok=True)
    serveur = None
    if port_occupe():
        # Un serveur est déjà actif : on l'utilise (pas besoin de le lancer).
        if not attendre_serveur(10):
            print(f"[ECHEC] le port {PORT} est occupe mais le serveur ne repond pas.")
            sys.exit(1)
        print(f"[INFO] serveur existant actif sur le port {PORT} : utilisation.")
    else:
        vite_bin = os.path.join("node_modules", ".bin", "vite")
        cmd = [vite_bin] if os.path.exists(vite_bin) else ["npx", "vite"]
        serveur = subprocess.Popen(
            cmd + ["preview", "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"],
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
            problemes, _ = await principal(navigateur)
            await navigateur.close()
    finally:
        if serveur is not None:
            serveur.terminate()
            liberer_port()
    if problemes:
        print("\n=== RESUME TEST EVENEMENT MDG ===")
        print("[ECHEC]")
        for p in problemes:
            print(f"  - {p}")
        sys.exit(1)
    print("\n=== RESUME TEST EVENEMENT MDG ===")
    print("[OK] Partie MDG, vitesse Accéléré, 24 mois :")
    print("  - carte d'événement ouverte ;")
    print("  - choix effectué ;")
    print("  - carte fermée ;")
    print("  - temps repris (mois avance).")
    sys.exit(0)


if __name__ == "__main__":
    asyncio.run(main())
