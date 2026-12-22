#!/usr/bin/env python3
"""Diagnostic géométrie écran principal (09B) : dump des boutons et dépassement."""
import asyncio
import importlib.util
import os
import subprocess
import sys
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location("verif", os.path.join(HERE, "verifier_ecran.py"))
verif = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verif)

PORT = verif.PORT
EXEC = "/tmp/chromium"
LD = "/tmp/al2023/lib"


async def dump(page, largeur, hauteur):
    print(f"\n===== {largeur}x{hauteur} =====")
    info = await page.evaluate("""() => {
      const r = (sel) => { const e = document.querySelector(sel); if(!e) return null;
        const b = e.getBoundingClientRect(); return {l:Math.round(b.left),t:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height)}; };
      const hautKids = [...document.querySelectorAll('.haut > *')].map(e => {
        const b = e.getBoundingClientRect();
        const t = (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 25);
        return {cls: e.className.slice(0,30), t, w: Math.round(b.width), h: Math.round(b.height), l: Math.round(b.left), tp: Math.round(b.top)};
      });
      const navKids = [...document.querySelectorAll('.nav > *')].map(e => {
        const b = e.getBoundingClientRect();
        return {cls: e.className.slice(0,40), w: Math.round(b.width), h: Math.round(b.height), l: Math.round(b.left), tp: Math.round(b.top)};
      });
      return {
        hautKids,
        navKids,
        colonne_gauche: r('[data-testid="colonne-gauche"]'),
        ville: r('.ville'),
        stats: r('.stats'),
        ville_rondes: r('.ville-rondes'),
        date: r('.date'),
        haut: r('.haut'),
        mission: r('.ligne-mission'),
        evt: r('.evt'),
        cartes: r('.cartes-bas'),
        nav: r('.nav'),
        pied: r('.pied'),
        scrollW: document.documentElement.scrollWidth,
        scrollH: document.documentElement.scrollHeight,
        innerW: innerWidth, innerH: innerHeight,
      };
    }""")
    print(info)

    boutons = await page.evaluate("""() => [...document.querySelectorAll('button')].filter(b => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && b.offsetParent !== null;
      }).map(b => {
        const r = b.getBoundingClientRect();
        const t = (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40);
        return {t, w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), rt: Math.round(r.right), cl: b.className.slice(0, 60)};
      })""")
    for b in boutons:
        if b["h"] < 44 or b["rt"] > largeur + 1 or b["l"] < -1 or any(
            k in b["t"] for k in ("Âge", "Dossiers", "Mois", "budget", "suiv", "Régl", "Presse", "Succ")
        ):
            print(f"  BUT {b}")

    depasse = await page.evaluate("""() => [...document.querySelectorAll('*')].filter(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && el.offsetParent !== null && (r.right > innerWidth + 1 || r.left < -1);
      }).map(el => {
        const r = el.getBoundingClientRect();
        const t = (el.innerText || '').trim().slice(0, 30);
        return {tag: el.tagName, t, l: Math.round(r.left), rt: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height), cl: (el.className||'').toString().slice(0, 40)};
      }).slice(0, 25)""")
    for d in depasse:
        print(f"  DEP {d}")


async def main():
    serveur = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--strictPort", "--host", "127.0.0.1"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    if not verif.attendre_serveur():
        print("serveur ne demarre pas")
        sys.exit(1)
    env = dict(os.environ)
    env["LD_LIBRARY_PATH"] = LD + (":" + env["LD_LIBRARY_PATH"] if env.get("LD_LIBRARY_PATH") else "")
    try:
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(executable_path=EXEC, env=env, args=["--no-sandbox", "--no-zygote"])
            for w, h in [(320, 568), (360, 640)]:
                page = await browser.new_page(viewport={"width": w, "height": h}, locale="fr-FR")
                try:
                    await verif.demarrer(page)
                    await verif.fermer_tutoriel(page, [], f"{w}x{h}")
                    await verif.fermer_panneaux(page)
                    await dump(page, w, h)
                except Exception as e:
                    print(f"{w}x{h} EXCEPTION {e}")
                await page.close()
            await browser.close()
    finally:
        serveur.terminate()
        try:
            serveur.wait(timeout=3)
        except Exception:
            serveur.kill()
        verif.liberer_port()


if __name__ == "__main__":
    asyncio.run(main())
