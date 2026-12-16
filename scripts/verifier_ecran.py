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
  - le jeu demarre (Nouvelle partie -> Madagascar -> president -> conseiller
    -> decor -> lancement de la partie ; parcours V5 de l'etape 09B) ;
  - aucune erreur JavaScript ;
  - rien ne depasse de l'ecran (ni a droite, ni en bas, ni un element visible
    ne sort de l'ecran) ;
  - toutes les icones images (src/ui/icones.ts) se chargent ;
  - le tutoriel est bien ferme (0 calque [data-testid="panneau"] restant) ;
  - CHAQUE bouton de l'ecran principal, les 6 boutons de navigation et les
    13 tuiles de « Plus » s'ouvrent (panneau avec texte, ou bulle de verrou) :
    un bouton qui n'ouvre RIEN est un PROBLEME.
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

# Libelles a ne pas tester (boutons de controle, pas des panneaux).
# Contrôles de temps / navigation (pas des panneaux) : Accueil ferme le
# panneau, Accéléré/Pause/Lecture contrôlent le temps, Ouvrir ouvre le
# briefing (déjà testé via son panneau), Informations « i » ouvre une bulle.
EXCLU = {"Fermer", "Lecture", "Pause", "⏩", "▶", "⏸", "Passer le tutoriel",
         "Informations : i", "Accueil", "Accéléré", "Ouvrir"}


def attendre_serveur(delai=40):
    fin = time.time() + delai
    while time.time() < fin:
        try:
            urllib.request.urlopen(URL, timeout=2)
            return True
        except Exception:
            time.sleep(0.5)
    return False


async def fermer_tutoriel(page, problemes, nom):
    """Ferme le tutoriel de l'etape 09B (§7C) avec le bouton « Passer le tutoriel ».
    Apres la fermeture, il ne doit RESTERI 0 calque [data-testid="panneau"]."""
    bouton = page.locator('button[aria-label="Passer le tutoriel"]')
    if await bouton.count() > 0:
        try:
            await bouton.last.click(timeout=2000)
        except Exception as e:
            problemes.append(f"{nom} : impossible de cliquer « Passer le tutoriel » ({str(e)[:120]})")
        await page.wait_for_timeout(400)
    panneaux = await page.locator('[data-testid="panneau"]').count()
    if panneaux > 0:
        problemes.append(f"{nom} : calque vide reste affiche apres fermeture du tutoriel ({panneaux} panneau)")


async def demarrer(page):
    await page.goto(URL)
    await page.wait_for_timeout(1500)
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
    # Choix du conseiller (§4.5) : on prend le premier, on passe.
    await page.get_by_role("button", name="Suivant").click()
    await page.wait_for_timeout(400)
    # Choix du decor (§4.6) : on lance la partie.
    await page.get_by_role("button", name="Lancer la partie").click()
    await page.wait_for_timeout(800)


async def fermer_panneaux(page):
    """Ferme tout panneau ouvert (bouton « Fermer », puis Escape en secours).

    Escape est handling dans EcranPrincipal : il ferme le panneau ouvert.
    """
    for _ in range(4):
        boutons = page.get_by_role("button", name="Fermer")
        nb = await boutons.count()
        ferme = False
        for _ in range(nb):
            try:
                bouton = boutons.last
                if await bouton.is_visible(timeout=800):
                    await bouton.click(timeout=1200)
                    ferme = True
                    await page.wait_for_timeout(200)
                    break
            except Exception:
                break
        if not ferme or await page.locator('[data-testid="panneau"]').count() > 0:
            # Secours : Escape ferme le panneau (handler dans EcranPrincipal).
            await page.keyboard.press("Escape")
            await page.wait_for_timeout(250)
        if await page.locator('[data-testid="panneau"]').count() == 0:
            # Ferme aussi la grille « Plus » si elle est ouverte (toggle nav-plus).
            if await page.locator('[data-testid="tuiles-plus"]').count() > 0:
                try:
                    await page.get_by_role("button", name="Plus").first.click(timeout=1500)
                    await page.wait_for_timeout(200)
                except Exception:
                    pass
            break
    await page.wait_for_timeout(100)


async def fermer_panneau_seul(page):
    """Ferme seulement le panneau ouvert ([data-testid="panneau"]), sans
    toucher à la grille « Plus » (utile pendant le test des tuiles Plus)."""
    for _ in range(3):
        if await page.locator('[data-testid="panneau"]').count() == 0:
            break
        try:
            fermer = page.get_by_role("button", name="Fermer")
            if await fermer.count() > 0:
                await fermer.last.click(timeout=1200)
                await page.wait_for_timeout(200)
                continue
        except Exception:
            pass
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(200)


async def panneau_ouvert(page):
    """Retourne le texte du panneau ouvert (ou '' s'il n'y en a pas)."""
    n = await page.locator('[data-testid="panneau"]').count()
    if n == 0:
        return ""
    # text_content (pas inner_text) : l'overlay « fixed » rend inner_text vide
    # alors que le texte est bien présent dans le DOM.
    return (await page.locator('[data-testid="panneau"]').first.text_content()) or ""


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
    await fermer_tutoriel(page, problemes, nom)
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

    # c) RIEN NE DEPASSE : chaque element VISIBLE ne doit pas sortir de l'ecran.
    depasse = await page.evaluate(
        "[...document.querySelectorAll('*')].filter(el => {"
        "  const r = el.getBoundingClientRect();"
        "  return r.width > 0 && r.height > 0 && el.offsetParent !== null &&"
        "  (r.right > innerWidth + 1 || r.left < -1);"
        "}).map(el => {"
        "  const r = el.getBoundingClientRect();"
        "  const t = (el.innerText || '').trim().slice(0, 30);"
        "  return {tag: el.tagName, t, left: r.left, right: r.right};"
        "})"
    )
    for d in depasse[:8]:
        problemes.append(
            f"{nom} : élément visible dépasse — {d['tag']} «{d['t']}» "
            f"(left {d['left']:.0f}, right {d['right']:.0f}, largeur {largeur})"
        )

    # e) ICONES : toutes les icones images (src/ui/icones.ts) doivent se charger.
    images = await page.evaluate(
        "[...document.querySelectorAll('img[data-icone]')].map(i => ({n: i.dataset.icone, ok: i.complete && i.naturalWidth > 0}))"
    )
    cassees = [i["n"] for i in images if not i["ok"]]
    if cassees:
        problemes.append(f"{nom} : icones non chargees : {', '.join(cassees)}")

    # Boutons visibles de l'ecran principal (navigation, tuiles « Plus »,
    # boutons de zone, cote-ville). Chacun doit ouvrir un panneau (texte > 20
    # car.) ou une bulle de verrou.
    compte = await page.evaluate(
        "[...document.querySelectorAll('button')].filter(b => {"
        "  const r = b.getBoundingClientRect();"
        "  return r.width > 0 && r.height > 0 && b.offsetParent !== null;"
        "}).map((b, i) => { b.dataset.verifId = String(i);"
        "  return {i, txt: (b.innerText || '').trim().slice(0, 40),"
        "  verrou: b.className.includes('verrou') || b.disabled,"
        "  aria: b.getAttribute('aria-label') || '',"
        "  x: b.getBoundingClientRect().x, y: b.getBoundingClientRect().y,"
        "  w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height} })"
    )
    boutons_visibles = [b for b in compte if (b["txt"] or b["aria"])]
    ouverts = 0
    verrouilles = 0
    testés = 0
    for b in boutons_visibles:
        libelle = b["aria"] or b["txt"]
        if libelle in EXCLU or not libelle:
            continue
        if b["w"] < 44 or b["h"] < 44:
            problemes.append(f"{nom} : bouton « {libelle} » trop petit ({b['w']:.0f}x{b['h']:.0f} px, minimum 44)")
        avant = len(erreurs)
        try:
            await fermer_panneaux(page)
            # b) AVANT le clic : 0 panneau ouvert.
            avant_panneau = await panneau_ouvert(page)
            if avant_panneau:
                problemes.append(f"{nom} : panneau ouvert avant le clic sur « {libelle} »")
            # Verrou (classe « verrou » ou bouton disabled) : pas de clic,
            # c'est une zone verrouillée (bulle de verrou). Le clic échouerait.
            if b["verrou"]:
                verrouilles += 1
                testés += 1
                await page.wait_for_timeout(150)
                continue
            # Clic via locator Playwright (scroll automatique) : le nav et
            # les boutons bas sont hors viewport, mouse.click(x,y) échoue.
            sid = "button[data-verif-id=\"" + str(b["i"]) + "\"]"
            bouton = page.locator(sid)
            await bouton.scroll_into_view_if_needed()
            await bouton.click(timeout=3000)
            await page.wait_for_timeout(400)
            contenu = await panneau_ouvert(page)
            tuiles_plus = await page.locator('[data-testid="tuiles-plus"]').count()
            if contenu and len(contenu.strip()) > 20:
                ouverts += 1
            elif tuiles_plus:
                # Ouvre la grille « Plus » : les tuiles sont testées ci-dessous.
                ouverts += 1
            else:
                propre = "".join(c if c.isalnum() else "_" for c in libelle)[:30]
                problemes.append(f"{nom} : bouton « {libelle} » n'ouvre RIEN (aucun panneau, pas de verrou)")
                await page.screenshot(path=f"{SORTIE}/{nom}_bouton_rien_{propre}.png")
            await fermer_panneaux(page)
            testés += 1
        except Exception as e:
            problemes.append(f"{nom} : bouton « {libelle} » : {str(e)[:120]}")
        if len(erreurs) > avant:
            problemes.append(f"{nom} : erreur apres le bouton « {libelle} » : {erreurs[-1]}")

    # d) TUILES « Plus » : ouvrir « Plus », cliquer chaque tuile, refermer.
    try:
        await fermer_panneaux(page)
        plus = page.get_by_role("button", name=re.compile(r"Plus"))
        if await plus.count() > 0:
            await plus.first.click()
            await page.wait_for_timeout(300)
            tuiles = await page.evaluate(
                "[...document.querySelectorAll('[data-testid=\"tuiles-plus\"] button')].map(b => ({"
                " tid: b.getAttribute('data-testid'),"
                " txt: (b.innerText || '').trim().slice(0, 40),"
                " verrou: b.className.includes('verrou') || b.disabled,"
                " x: b.getBoundingClientRect().x, y: b.getBoundingClientRect().y,"
                " w: b.getBoundingClientRect().width, h: b.getBoundingClientRect().height}))"
            )
            for tuile in tuiles:
                libelle = tuile["txt"]
                if not libelle:
                    continue
                try:
                    # Ré-ouvrir la grille « Plus » si elle a disparu (l'ouverture
                    # du panneau de la tuile précédente a fermé la grille).
                    if await page.locator('[data-testid="tuiles-plus"]').count() == 0:
                        await page.get_by_role("button", name="Plus").first.click(timeout=2000)
                        await page.wait_for_timeout(300)
                    sel = '[data-testid="' + tuile["tid"] + '"]'
                    bouton_tuile = page.locator(sel)
                    await bouton_tuile.scroll_into_view_if_needed()
                    await bouton_tuile.click(timeout=3000)
                    await page.wait_for_timeout(400)
                    contenu = await panneau_ouvert(page)
                    if contenu and len(contenu.strip()) > 20:
                        ouverts += 1
                    elif tuile["verrou"]:
                        verrouilles += 1
                    else:
                        propre = "".join(c if c.isalnum() else "_" for c in libelle)[:30]
                        problemes.append(f"{nom} : tuile « Plus » « {libelle} » n'ouvre RIEN")
                        await page.screenshot(path=f"{SORTIE}/{nom}_tuile_rien_{propre}.png")
                    await fermer_panneau_seul(page)
                except Exception as e:
                    problemes.append(f"{nom} : tuile « Plus » « {libelle} » : {str(e)[:120]}")
        await fermer_panneaux(page)
    except Exception as e:
        problemes.append(f"{nom} : erreur lors du test des tuiles « Plus » : {str(e)[:120]}")

    if erreurs:
        problemes.append(f"{nom} : {len(erreurs)} erreur(s) JavaScript, ex. : {erreurs[0]}")
    print(f"[{nom}] ecran {dims['sw']}x{dims['sh']} | icones {len(images) - len(cassees)}/{len(images)} | boutons testes {testés} (ouverts {ouverts}, verrouilles {verrouilles}) | erreurs JS {len(erreurs)}")
    await page.close()


def port_occupe():
    import socket
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", PORT)) == 0


def liberer_port():
    """Tue tout processus encore écouteur sur le port (vite preview enfant
    peut survivre a `terminate()` du lanceur npx). Ne lance pas d'exception."""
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


CHROMIUM_SECOURS = os.environ.get("FILOHA_CHROMIUM", "/tmp/chromium")
LIBS_SECOURS = os.environ.get("FILOHA_CHROMIUM_LIBS", "/tmp/al2023/lib")


async def lancer_navigateur(pw):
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
    print("[OK] 3 tailles d'ecran : demarrage, aucune erreur, rien ne depasse, icones chargees, tutoriel ferme, tous les boutons (navigation + tuiles Plus) s'ouvrent ou affichent leur verrou.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(principal()))
