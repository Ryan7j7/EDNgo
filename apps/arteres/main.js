'use strict';
/* Démarrage : chargement du modèle, accueil, gestes, boucle d'image. */
(async () => {
  const $ = id => document.getElementById(id), TEST = /[#&]test/.test(location.hash), cv = $('gl'), pause = ms => new Promise(r => setTimeout(r, ms));
  const lit = (k, d) => { try { const x = localStorage.getItem('artcer-' + k); return x == null ? d : JSON.parse(x); } catch (e) { return d; } }, garde = (k, x) => { try { localStorage.setItem('artcer-' + k, JSON.stringify(x)); } catch (e) {} };
  const panne = t => { $('panne').hidden = false; $('panne').firstElementChild.textContent = t; };
  const U = window.U = {
    test: TEST, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, pause, lit, garde: (k, x) => { garde(k, x); if (k === 'jeu') suivi(); }, regl: { vit: 1, sous: true, son: true, niv: 1, ...lit('regl', {}) }, gardeRegl: () => garde('regl', U.regl), voile: on => $('voile').classList.toggle('on', on),
    ouvre(id) { document.querySelectorAll('.feuille').forEach(f => f.classList.toggle('on', f.id === id)); $('ombre').classList.add('on'); U.avant = document.activeElement; const b = $(id).querySelector('.fermer'); setTimeout(() => b.focus({ preventScroll: true }), 60); $(id).scrollTop = 0; },
    ferme() { document.querySelectorAll('.feuille').forEach(f => f.classList.remove('on')); $('ombre').classList.remove('on'); if (U.avant && U.avant.isConnected) U.avant.focus({ preventScroll: true }); }
  };
  document.querySelectorAll('.fermer').forEach(b => b.onclick = U.ferme); $('ombre').onclick = U.ferme;
  const EDN = window.EDNGO; if (EDN) $('accueil').classList.add('edn'); // l'app est ouverte depuis EDN Go
  const suivi = () => { if (!EDN || !window.J) return; const r = window.J.resume(); EDN.progres(r.fait, r.total, `${r.fait} sur ${r.total} ${r.fait > 1 ? 'réussis' : 'réussi'} en mode ${window.C.NIV[window.J.niveau()].nom}`); }; // montré sur la carte de l'onglet Apps

  /* ---------- chargement ---------- */
  let json, coupes = null; const barre = $('charge').querySelector('i');
  const calme = () => new Promise(r => setTimeout(r, EDN && EDN.cadre ? Math.max(0, 460 - performance.now()) : 0)); // laisse finir l'animation d'ouverture d'EDN Go avant le gros calcul
  try {
    const r = await fetch(ADR('brain.json')); if (!r.ok) throw 0; const tot = 5.2e6; if (r.body && r.body.getReader) { const rd = r.body.getReader(), P = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; P.push(value); n += value.length; barre.style.width = Math.min(92, 4 + 88 * n / tot) + '%'; } const texte = await new Blob(P).text(); await calme(); json = JSON.parse(texte); } else json = await r.json();
    try { const r2 = await fetch(ADR('irm.json')); if (r2.ok) coupes = await r2.json(); } catch (e) {}
  } catch (e) { return panne("Le cerveau n'a pas pu se charger. Vérifie ta connexion, puis réessaie."); }
  let S; try { S = window.S = window.makeScene(cv, json, TEST); } catch (e) { console.error(e); return panne('Ton navigateur ne peut pas afficher la 3D. Ouvre cette page dans Safari ou Chrome à jour.'); } json = null;
  barre.style.width = '100%'; S.calques($('etiq'), $('traits'));
  U.irm = coupes ? window.makeIRM(coupes) : null;
  const L = window.L = window.makeLecteur(S, U), J = window.J = window.makeJeu(S, U, L);

  // si le téléphone reprend la carte graphique (app en arrière-plan), on recharge : la partie en cours est mémorisée
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); L.pause(); }); cv.addEventListener('webglcontextrestored', () => location.reload());

  /* ---------- taille ---------- */
  let dpr = Math.min(window.devicePixelRatio || 1, 2.25), qual = 1; const mesure = () => { const w = innerWidth, h = innerHeight; S.taille(w, h, dpr * qual); L.range(); J.place(); if (etat === 'accueil') margesAccueil(); };
  let etat = 'accueil'; const margesAccueil = () => { const large = S.W >= 860, cote = S.H <= 460; S.marges(cote ? { haut: 10, bas: 40, gauche: 10, droite: S.W * .5 } : large ? { haut: 10, bas: 10, gauche: S.W * .36, droite: 0 } : { haut: EDN ? document.querySelector('h1').getBoundingClientRect().bottom : 90, bas: $('aBas').offsetHeight + 6 + (parseFloat(getComputedStyle($('accueil')).paddingBottom) - 20 || 0), gauche: 0, droite: 0 }); };
  addEventListener('resize', mesure);

  /* ---------- accueil ---------- */
  // où reprendre le film : ni la première, ni la dernière partie du niveau
  const reprise = () => { const p = lit('film' + J.niveau(), null), k = p ? L.ordre().indexOf(p[0]) : -1; return k > 0 && k < L.ordre().length - 1 ? p[0] : -1; };
  const textes = () => {
    const n = J.niveau(), r = J.resume(), k = reprise(), sous = (id, a, b) => { $(id).querySelector('span').textContent = a || b; }; document.querySelectorAll('.aNiv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); $('aDit').textContent = window.C.NIV[n].dit + '.';
    $('aFilm').querySelector('em').textContent = Math.round(L.duree() / 60) + ' min'; $('aFilm').querySelector('span span').textContent = k >= 0 ? 'Reprendre : ' + L.F[k].titre : n === 1 ? 'L’essentiel, et comment le retenir' : 'Tout, jusqu’aux signes fins';
    sous('aZones', r.z, n === 1 ? 'Broca, Wernicke, lobes…' : 'Les fines et les profondes'); sous('aBouche', r.b, 'Devine les signes'); sous('aTrouve', r.t, 'Pars du patient'); trucs(n); suivi();
  };
  let nTrucs = 0; const trucs = n => { // pense-bêtes du niveau
    if (nTrucs === n) return; nTrucs = n; $('lTrucs').textContent = ''; const nbs = x => x.replace(/ ([:;?!])/g, '\u00a0$1');
    { const h = document.createElement('h3'), D = document.createElement('div'), N = window.C.NIV[n]; h.textContent = 'Chaque artère en une ligne'; D.className = 'tab'; for (const id of N.groupes.flatMap(x => x[1])) { const a = N.ART[id], b = document.createElement('button'), t = document.createElement('b'), i = document.createElement('i'), r = document.createElement('span'); i.style.background = window.C.COL[a.fam]; t.append(i, document.createTextNode(a.court.replace(/ \(.*\)/, ''))); r.textContent = nbs(a.res); b.append(t, r); b.setAttribute('aria-label', a.court + ' : ' + a.res + '. Voir en 3D'); b.onclick = () => { U.ferme(); J.setCarte(false); jeu('libre'); J.choisir(id, 'G', true); }; D.append(b); } $('lTrucs').append(h, D); }
    for (const g of window.C.TRUCS) { const l = g.l.filter(x => x[3] <= n); if (!l.length) continue; const h = document.createElement('h3'); h.textContent = g.t; $('lTrucs').append(h); for (const [a, b, f] of l) { const d = document.createElement('div'); d.className = 'tr'; const x = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p'); t.textContent = nbs(a); p.textContent = nbs(b); x.append(t, p); d.append(x); if (f) { const k = document.createElement('button'); k.setAttribute('aria-label', 'Revoir dans le film : ' + a); k.innerHTML = '<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M8 5v14l11-7z"/></svg>'; k.onclick = () => { U.ferme(); J.ferme(); etat = 'film'; $('accueil').hidden = true; L.ouvre(f[0], f[1]); }; d.append(k); } $('lTrucs').append(d); } }
  };
  document.querySelectorAll('.aNiv button').forEach(b => b.onclick = () => { J.choisirNiveau(+b.dataset.n); decorAccueil(); textes(); margesAccueil(); });
  const decorAccueil = sec => { S.etat(J.fond(), sec); };
  U.accueil = () => { L.ferme(); J.ferme(); etat = 'accueil'; $('accueil').hidden = false; U.ferme(); decorAccueil(); S.fixe(); S.vers({ t: [0, -.03, 0], r: 1.0, y: S.cam.cur.y, p: .1 }, 1.6); S.cam.derive = U.calme ? 0 : .16; textes(); margesAccueil(); };
  U.finFilm = () => { garde('film' + J.niveau(), null); jeu('bouche'); };
  const jeu = m => { L.ferme(); etat = 'jeu'; $('accueil').hidden = true; J.ouvre(m); };
  $('aFilm').onclick = () => { const k = reprise(); J.ferme(); etat = 'film'; $('accueil').hidden = true; L.ouvre(Math.max(0, k), 0); };
  $('aBouche').onclick = () => jeu('bouche'); $('aTrouve').onclick = () => jeu('trouve'); $('aLibre').onclick = () => jeu('libre'); $('aZones').onclick = () => jeu('zones'); $('aTrucs').onclick = () => U.ouvre('shTrucs');

  /* ---------- gestes ---------- */
  const doigts = new Map(); let bouge = 0, t0 = 0, ecart = 0, p0 = null, vx = 0, vy = 0, tl = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) { bouge = 0; t0 = performance.now(); p0 = [e.clientX, e.clientY]; vx = vy = 0; S.cam.vy = S.cam.vp = 0; } else { ecart = dist(); bouge = 99; } });
  const dist = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.addEventListener('pointermove', e => { const d = doigts.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; if (doigts.size === 1) { bouge = Math.max(bouge, Math.hypot(e.clientX - p0[0], e.clientY - p0[1])); if (bouge > 6) { S.tourne(dx, dy); if (etat === 'jeu') J.vueLibre(); const n = performance.now(), k = Math.max(8, n - tl); vx = vx * .6 + .4 * dx / k; vy = vy * .6 + .4 * dy / k; tl = n; } } else if (doigts.size === 2) { const n = dist(); S.zoom(Math.log(ecart / n)); ecart = n; } });
  const fin = e => { if (!doigts.has(e.pointerId)) return; const un = doigts.size === 1; doigts.delete(e.pointerId); if (!un || e.type === 'pointercancel') return; const n = performance.now(); if (bouge <= 9 && n - t0 < 500) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (etat === 'jeu') J.touche(x, y); else if (etat === 'film') L.bascule(); } else if (n - tl < 60 && !U.calme) { S.cam.vy = E.clamp(-vx * 6.2, -5, 5); S.cam.vp = E.clamp(vy * 6.2, -4, 4); } };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('wheel', e => { e.preventDefault(); S.zoom(e.deltaY * .0012); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('.feuille.on')) U.ferme(); else if (etat !== 'accueil') U.accueil(); else if (EDN && EDN.cadre) EDN.quitter(); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const f = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] }[e.key]; if (etat === 'film' && e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); L.bascule(); } else if (f && !document.querySelector('.feuille.on') && !$('pan').contains(e.target)) { e.preventDefault(); if (etat === 'film' && f[0]) L.pas(f[0] > 0 ? 1 : -1); else S.tourne(...f); } else if (e.key === '+' || e.key === '=') S.zoom(-.12); else if (e.key === '-') S.zoom(.12); });

  /* ---------- boucle ---------- */
  if (EDN) { $('accueil').prepend(EDN.bouton()); EDN.pret(); }
  mesure(); $('charge').hidden = true; $('aMenu').hidden = false; decorAccueil(true); S.vers({ t: [0, -.03, 0], r: 1.0, y: .7, p: .1 }, 0); S.cam.derive = U.calme ? 0 : .16; textes(); margesAccueil(); S.marges({}, true); L.charge(0);
  if (document.fonts && document.fonts.load) for (const f of ['600 15px "IBM Plex Sans Condensed"', '700 30px "IBM Plex Sans"', '500 17px "IBM Plex Sans"']) document.fonts.load(f).catch(() => {});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (etat === 'accueil') margesAccueil(); S.marges({}, true); });
  let av = performance.now(), lent = 0, vu = 0; const image = dt => { L.image(dt); S.pas(dt); S.dessine(dt, etat === 'film' && L.joue && !doigts.size); if (etat === 'film') L.apres(); else if (etat === 'jeu') J.apres(); };
  window.__pret = true; window.__etat = () => etat; window.__image = image; window.__jeu = jeu; window.__film = (c, b, t) => { J.ferme(); etat = 'film'; $('accueil').hidden = true; const r = L.essai(c, b, t); S.dessine(0, false); L.apres(); return r; };
  if (TEST) { image(.016); return; }
  const tour = n => { requestAnimationFrame(tour); if (document.hidden || (EDN && EDN.sort)) { av = n; return; } const br = n - av; av = n; image(Math.min(.06, br / 1000)); vu++; if (vu > 40) { lent = lent * .95 + br * .05; if (lent > 38 && qual > .55) { qual *= .85; mesure(); S.dessine(0, false); vu = 0; lent = 0; } } }; requestAnimationFrame(tour);
})();
