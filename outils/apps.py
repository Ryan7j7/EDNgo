"""Prépare les apps du dossier /apps avant un envoi.

Usage : python3 outils/apps.py
Écrit la version (empreinte) de chaque fichier dans la page de l'app, pour que le téléphone garde
une copie des fichiers et ne retélécharge que ceux qui ont changé. Met aussi à jour la version de
l'image dans la liste APPS d'index.html, puis relance outils/build.py.
"""
import hashlib, json, os, re, subprocess, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APPS = os.path.join(RACINE, "apps")
empreinte = lambda f: hashlib.sha1(open(f, "rb").read()).hexdigest()[:8]
lit = lambda f: open(f, encoding="utf-8").read()
def ecrit(f, t):
    if lit(f) != t: open(f, "w", encoding="utf-8").write(t)

accueil = lit(os.path.join(RACINE, "index.html"))
declarees = re.findall(r'\{ id: "([a-z0-9-]+)", v: "[^"]*"', accueil)
for nom in sorted(os.listdir(APPS)):
    d = os.path.join(APPS, nom)
    if not os.path.isfile(os.path.join(d, "index.html")): continue
    versions = {}
    for dossier, _, fichiers in os.walk(d):
        for f in fichiers:
            r = os.path.relpath(os.path.join(dossier, f), d).replace(os.sep, "/")
            if r != "index.html" and not r.startswith("couverture") and not f.startswith("."): versions[r] = empreinte(os.path.join(dossier, f))
    versions["../edngo.js"] = empreinte(os.path.join(APPS, "edngo.js"))
    page = lit(os.path.join(d, "index.html"))
    # balises script, link, img : l'adresse reçoit ?v=
    def adresse(m):
        f = m.group(2)
        return f'{m.group(1)}="{f}?v={versions[f]}"' if f in versions else m.group(0)
    page = re.sub(r'\b(src|href)="([^"?#:]+)(?:\?v=[0-9a-f]+)?"', adresse, page)
    # fichiers demandés par le code : ADR("nom") lit cette table
    page, n = re.subn(r"window\.VF=\{[^}]*\}", "window.VF=" + json.dumps(versions, separators=(",", ":"), sort_keys=True), page)
    if n != 1: sys.exit(f"{nom} : la ligne « window.VF={{}} » manque dans index.html")
    ecrit(os.path.join(d, "index.html"), page)
    couv = os.path.join(d, "couverture.webp")
    if not os.path.isfile(couv): sys.exit(f"{nom} : il manque couverture.webp (1440 × 900)")
    if nom not in declarees: sys.exit(f"{nom} : ajoute l'app dans la liste APPS d'index.html")
    accueil = re.sub(r'(\{ id: "' + nom + r'", v: ")[^"]*"', r"\g<1>" + empreinte(couv) + '"', accueil)
    print(nom, len(versions), "fichiers,", round(sum(os.path.getsize(os.path.join(d, f)) for f in versions) / 1e6, 1), "Mo")
ecrit(os.path.join(RACINE, "index.html"), accueil)
subprocess.run([sys.executable, os.path.join(RACINE, "outils", "build.py")], check=True)
