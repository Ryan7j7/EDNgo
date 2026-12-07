# EDNgo
## Précompilation (chargement rapide)

Le code de l'app est dans le script `source-jsx` d'`index.html`. Après chaque modification :

```
python3 outils/build.py
```

Cela écrit `app.js` (JSX déjà compilé). Si `app.js` n'est pas à jour, l'app le détecte grâce à une
empreinte et recompile elle-même avec Babel : elle fonctionne toujours, mais démarre plus lentement.
