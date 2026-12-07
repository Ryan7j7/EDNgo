"""Précompile le JSX d'index.html en app.js (plus de Babel dans le navigateur).

Usage : python3 outils/build.py [chemin/vers/esbuild]
À relancer après chaque modification du script source-jsx d'index.html.
Si app.js n'est pas à jour, l'app le détecte (empreinte) et recompile avec Babel :
elle marche toujours, juste plus lentement.
"""
import subprocess, sys, os, tempfile

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(ICI)
ESBUILD = sys.argv[1] if len(sys.argv) > 1 else "/opt/npm-tools/node_modules/esbuild/bin/esbuild"

def empreinte(texte):
    """FNV-1a 32 bits sur les unités UTF-16, identique à la version JavaScript d'index.html."""
    h = 0x811C9DC5
    b = texte.encode("utf-16-le")
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "08x")

html = open(os.path.join(RACINE, "index.html"), encoding="utf-8").read()
debut = html.index('<script type="text/plain" id="source-jsx">')
a = html.index(">", debut) + 1
b = html.index("</script>", a)
src = html[a:b]
h = empreinte(src)
with tempfile.TemporaryDirectory() as d:
    entree = os.path.join(d, "app.jsx")
    open(entree, "w", encoding="utf-8").write(src)
    sortie = os.path.join(d, "app.js")
    subprocess.run([ESBUILD, entree, "--loader:.jsx=jsx", "--minify-whitespace", "--minify-syntax",
                    "--target=safari15", "--charset=utf8", "--outfile=" + sortie, "--log-level=warning"], check=True)
    code = open(sortie, encoding="utf-8").read()
# le code n'est exécuté que si l'empreinte correspond à la source d'index.html
open(os.path.join(RACINE, "app.js"), "w", encoding="utf-8").write(
    f'window.__EDN_EMPREINTE="{h}";\nwindow.__EDN_APP=function(){{\n' + code + '\n};\n')
print("app.js écrit, empreinte", h, "taille", len(code) // 1024, "Ko")
