#!/usr/bin/env python3
"""Prove automatiche del sito di FeniceOS che non hanno bisogno di un browser.

Controllano i dati della ISO (dati/iso.json), il file .sha256, i valori scritti
nella pagina e i collegamenti interni. Si lanciano ovunque ci sia Python 3, senza
installare niente:

    python3 tests/test_sito_senza_browser.py

Affiancano tests/test_sito.py, che resta la prova completa: quella apre la pagina
in Chromium (Playwright) e verifica anche errori JavaScript, risorse esterne,
scorrimento orizzontale e il pulsante «Copia». Nessuno dei due sostituisce l'altro.

Autore: Danilo D'Auria — licenza MIT
"""
import json
import os
import re
import sys

QUI = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(os.path.dirname(QUI), "docs")
MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio",
        "agosto", "settembre", "ottobre", "novembre", "dicembre"]
errori = []


def check(nome, ok, dett=""):
    print(("  ✔ " if ok else "  ✘ ") + nome + ("" if ok else "  →  %s" % (dett,)))
    if not ok:
        errori.append(nome)


def leggi(*pezzi):
    with open(os.path.join(DOCS, *pezzi), encoding="utf-8") as f:
        return f.read()


print("Prove del sito di FeniceOS (senza browser)")

# ---- i dati della ISO ----
dati = json.loads(leggi("dati", "iso.json"))
for campo in ("versione", "nome", "base", "architettura", "data", "sha256", "scarica", "tutte_le_versioni"):
    valore = dati.get(campo)
    check("iso.json: campo «%s» presente e non vuoto" % campo,
          isinstance(valore, str) and valore.strip() != "", valore)
check("iso.json: impronta di 64 caratteri esadecimali",
      re.fullmatch(r"[0-9a-f]{64}", dati.get("sha256", "")) is not None, dati.get("sha256"))
check("iso.json: dimensione in byte positiva",
      isinstance(dati.get("byte"), int) and dati["byte"] > 0, dati.get("byte"))
check("iso.json: data nel formato AAAA-MM-GG",
      re.fullmatch(r"\d{4}-\d{2}-\d{2}", dati.get("data", "")) is not None, dati.get("data"))
check("iso.json: download in https",
      str(dati.get("scarica", "")).startswith("https://"), dati.get("scarica"))
check("iso.json: tutte_le_versioni in https",
      str(dati.get("tutte_le_versioni", "")).startswith("https://"), dati.get("tutte_le_versioni"))
check("iso.json: l'indirizzo di download nomina il file",
      str(dati.get("nome", "")) in str(dati.get("scarica", "")), dati.get("scarica"))

# ---- il file .sha256 accanto al download ----
sha = leggi("download", dati["nome"] + ".sha256").split()
check("file .sha256 nel formato di sha256sum e uguale a iso.json",
      sha == [dati["sha256"], dati["nome"]], sha)

# ---- i valori scritti nella pagina (servono anche senza JavaScript) ----
pagina = leggi("index.html")
check("la pagina contiene l'impronta di iso.json", dati["sha256"] in pagina)
check("la pagina mostra la versione di iso.json", (">%s<" % dati["versione"]) in pagina, dati["versione"])
check("la pagina contiene il nome del file", dati["nome"] in pagina, dati["nome"])
if isinstance(dati.get("byte"), int):
    dimensione = ("%.2f GB" % (dati["byte"] / 1e9)).replace(".", ",")
    check("la pagina mostra la dimensione di iso.json", dimensione in pagina, dimensione)
if re.fullmatch(r"\d{4}-\d{2}-\d{2}", dati.get("data", "")):
    anno, mese, giorno = dati["data"].split("-")
    data_lunga = "%d %s %s" % (int(giorno), MESI[int(mese) - 1], anno)
    check("la pagina mostra la data di iso.json in forma lunga", data_lunga in pagina, data_lunga)

# ---- i collegamenti interni ----
for ref in sorted(set(re.findall(r'\s(?:href|src)="([^"#:]+)"', pagina))):
    locale = ref[len("/feniceos/"):] if ref.startswith("/feniceos/") else ref
    check("collegamento interno esistente: " + ref, os.path.exists(os.path.join(DOCS, locale)), locale)

print("✔ TUTTO A POSTO" if not errori else "✘ %d PROBLEMI" % len(errori))
sys.exit(1 if errori else 0)
