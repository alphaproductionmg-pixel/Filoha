#!/bin/sh
# Filoha - Chromium de secours pour scripts/verifier_ecran.py (regle AGENTS 23).
# Outil ecrit par le verificateur : ne pas le modifier sans demande.
# A utiliser seulement si « python3 -m playwright install chromium » echoue
# (reseau limite). Chromium 147 vient du registre npm (@sparticuz/chromium),
# il est extrait dans /tmp/chromium avec ses bibliotheques dans /tmp/al2023/lib.
# Rien n'est ajoute au projet (ni package.json, ni package-lock.json).
set -e
DOSSIER=/tmp/navigateur_filoha
mkdir -p "$DOSSIER"
cd "$DOSSIER"
npm install --no-save --no-audit --no-fund --prefix "$DOSSIER" @sparticuz/chromium@147.0.0
AWS_EXECUTION_ENV=AWS_Lambda_nodejs22.x node -e "
const c = require('$DOSSIER/node_modules/@sparticuz/chromium');
(c.default || c).executablePath().then((p) => console.log('Chromium pret : ' + p));
"
test -x /tmp/chromium && test -f /tmp/al2023/lib/libnss3.so && echo "OK : verifier_ecran.py peut tourner."
