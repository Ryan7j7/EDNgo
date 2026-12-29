'use strict';
/* Lien entre EDN Go et une app du dossier /apps.
   EDN Go ouvre l'app dans un cadre plein écran : /apps/<id>/index.html?edngo=1&retour=…&haut=…&bas=…
   Ouverte directement à son adresse, l'app marche aussi, et son bouton ramène à EDN Go.
   Ce fichier fournit : le bouton de sortie, les marges de l'écran, la progression affichée sur la carte, le hors ligne. */
window.EDNGO = (() => {
  const id = (location.pathname.match(/\/apps\/([^/]+)/) || [])[1]; if (!id) return null;
  const q = new URLSearchParams(location.search), cadre = q.has('edngo') && parent !== window, racine = document.documentElement;
  const dit = (quoi, x) => { if (cadre) parent.postMessage({ edngo: quoi, ...x }, location.origin); };

  /* marges de l'encoche et de la barre du bas, données par EDN Go (var(--edn-haut)…) */
  const marges = m => { for (const k of ['haut', 'bas', 'gauche', 'droite']) { const v = parseFloat(m[k]); if (v >= 0) racine.style.setProperty('--edn-' + k, v + 'px'); } };
  marges(Object.fromEntries(q));
  addEventListener('message', e => { if (cadre && e.source === parent && e.origin === location.origin && e.data && e.data.edngo === 'marges') { marges(e.data); dispatchEvent(new Event('resize')); } });

  // « sort » : l'app se ferme, elle peut arrêter de dessiner pour laisser l'animation fluide
  const E = { cadre, id, sort: false };
  const quitter = () => { if (!cadre) { location.href = '/'; return; } E.sort = true; setTimeout(() => { E.sort = false; }, 2500); dit('fermer'); };
  const style = document.createElement('style');
  style.textContent = '.edn-quitter{position:absolute;z-index:5;top:calc(8px + max(env(safe-area-inset-top,0px),var(--edn-haut,0px)));left:calc(10px + max(env(safe-area-inset-left,0px),var(--edn-gauche,0px)));height:40px;padding:0 15px 0 9px;display:flex;align-items:center;gap:5px;border-radius:999px;background:rgba(17,26,44,.86);border:1px solid rgba(255,255,255,.14);color:#fff;font:600 15px/1 "IBM Plex Sans",system-ui,sans-serif;pointer-events:auto;cursor:pointer}.edn-quitter svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}@media (min-width:860px) and (min-height:461px){.edn-quitter{top:26px;left:56px}}';
  document.head.append(style);
  // à poser sur l'écran d'accueil de l'app
  const bouton = () => { const b = document.createElement('button'); b.className = 'edn-quitter'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span>'; const nom = cadre ? q.get('retour') || 'Apps' : 'EDN Go'; b.lastElementChild.textContent = nom; b.setAttribute('aria-label', cadre ? 'Fermer et revenir : ' + nom : 'Aller à EDN Go'); b.onclick = quitter; return b; };

  /* l'app est affichée : EDN Go retire son propre bouton, puis on garde le reste des fichiers pour le hors ligne */
  const adresse = n => new URL(window.ADR ? ADR(n) : n, location.href).href;
  async function garde() {
    if (!window.VF || !window.caches || !navigator.serviceWorker || !navigator.serviceWorker.controller || (navigator.connection && navigator.connection.saveData)) return;
    try { const c = await caches.open('edngo-apps'); for (const n in VF) if (!await c.match(adresse(n), { ignoreVary: true })) await fetch(adresse(n)).then(r => r.blob()); } catch (e) {}
  }
  const pret = () => { dit('pret'); setTimeout(garde, 5000); };

  // progression : fait sur total, et une phrase courte
  const progres = (fait, total, texte) => { try { localStorage.setItem('edngo-app-' + id, JSON.stringify({ fait, total, texte })); } catch (e) {} };
  return Object.assign(E, { quitter, bouton, pret, progres });
})();
