# EDNgo
## Précompilation (chargement rapide)

Le code de l'app est dans le script `source-jsx` d'`index.html`. Après chaque modification :

```
python3 outils/build.py
```

Cela écrit `app.js` (JSX déjà compilé). Si `app.js` n'est pas à jour, l'app le détecte grâce à une
empreinte et recompile elle-même avec Babel : elle fonctionne toujours, mais démarre plus lentement.

## Les apps (onglet « Apps »)

Chaque app est un dossier autonome dans `apps/`, ouvert en plein écran par-dessus EDN Go.
Pour en ajouter une :

1. Créer `apps/<nom>/` avec `index.html`, ses fichiers et `couverture.webp` (1440 × 900, l'image de la carte).
2. Dans son `index.html`, avant ses autres scripts :

   ```html
   <script>window.VF={};window.ADR=n=>n+(VF[n]?'?v='+VF[n]:'')</script>
   <script src="../edngo.js"></script>
   ```

   Les fichiers demandés par le code passent par `ADR`, par exemple `fetch(ADR('data.json'))`.
3. Dans son code (voir `apps/edngo.js`) :
   - `EDNGO.bouton()` : le bouton de sortie, à poser sur son écran d'accueil ;
   - `EDNGO.pret()` : à appeler quand l'app est affichée ;
   - `EDNGO.progres(fait, total, texte)` : la progression montrée sur la carte ;
   - marges de l'écran : `max(env(safe-area-inset-top,0px),var(--edn-haut,0px))`, et de même `--edn-bas`, `--edn-gauche`, `--edn-droite`.
   Ses données enregistrées sur l'appareil commencent toutes par le même mot (`cles` ci-dessous).
4. Ajouter une ligne dans la liste `APPS` d'`index.html` (titre, phrase, collège, items liés).
5. Lancer `python3 outils/apps.py` : il écrit la version de chaque fichier, puis relance `build.py`.

Après une première ouverture avec internet, une app marche aussi hors ligne (`sw.js`).
