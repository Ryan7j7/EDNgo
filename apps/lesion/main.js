'use strict';
/* Démarrage : chargement du modèle, accueil, gestes, boucle d'image. */
(async () => {
  const $ = id => document.getElementById(id), TEST = /[#&]test/.test(location.hash), cv = $('gl'), pause = ms => new Promise(r => setTimeout(r, ms)), { v } = E;
  const lit = (k, d) => { try { const x = localStorage.getItem('lesion-' + k); return x == null ? d : JSON.parse(x); } catch (e) { return d; } }, garde = (k, x) => { try { localStorage.setItem('lesion-' + k, JSON.stringify(x)); } catch (e) {} };
  const panne = t => { $('panne').hidden = false; $('panne').firstElementChild.textContent = t; };
  const U = window.U = {
    test: TEST, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, pause, lit, garde: (k, x) => { garde(k, x); if (k === 'jeu' || k === 'cas') suivi(); }, regl: { vit: 1, sous: true, son: true, niv: 1, ...lit('regl', {}) }, gardeRegl: () => garde('regl', U.regl), voile: on => $('voile').classList.toggle('on', on),
    ouvre(id) { document.querySelectorAll('.feuille').forEach(f => f.classList.toggle('on', f.id === id)); $('ombre').classList.add('on'); U.avant = document.activeElement; const b = $(id).querySelector('.fermer'); setTimeout(() => b.focus({ preventScroll: true }), 60); $(id).scrollTop = 0; },
    ferme() { document.querySelectorAll('.feuille').forEach(f => f.classList.remove('on')); $('ombre').classList.remove('on'); if (U.avant && U.avant.isConnected) U.avant.focus({ preventScroll: true }); }
  };
  document.querySelectorAll('.fermer').forEach(b => b.onclick = U.ferme); $('ombre').onclick = U.ferme;
  const EDN = window.EDNGO; if (EDN) $('accueil').classList.add('edn'); // l'app est ouverte depuis EDN Go
  const suivi = () => { if (!EDN || !window.Q) return; const r = window.Q.resume(); EDN.progres(r.fait, r.total, r.fait ? `${r.fait} ${r.fait > 1 ? 'patients vus' : 'patient vu'} sur ${r.total}, niveau ${window.C.NIV[window.J.niveau()].nom}` : ''); }; // montré sur la carte de l'onglet Apps

  /* ---------- chargement ---------- */
  let json; const barre = $('charge').querySelector('i');
  const calme = () => new Promise(r => setTimeout(r, EDN && EDN.cadre ? Math.max(0, 460 - performance.now()) : 0)); // laisse finir l'animation d'ouverture d'EDN Go avant le gros calcul
  try {
    const r = await fetch(ADR('corps.json')); if (!r.ok) throw 0; const tot = 3.3e6; if (r.body && r.body.getReader) { const rd = r.body.getReader(), P = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; P.push(value); n += value.length; barre.style.width = Math.min(92, 4 + 88 * n / tot) + '%'; } const texte = await new Blob(P).text(); await calme(); json = JSON.parse(texte); } else json = await r.json();
  } catch (e) { return panne("Le patient n'a pas pu se charger. Vérifie ta connexion, puis réessaie."); }
  let S; try { S = window.S = window.makeScene(cv, json, TEST); } catch (e) { console.error(e); return panne('Ton navigateur ne peut pas afficher la 3D. Ouvre cette page dans Safari ou Chrome à jour.'); } json = null;
  barre.style.width = '100%'; S.calques($('etiq'), $('traits'));
  window.X = window.makeExamen(S, U); const L = window.L = window.makeLecteur(S, U), J = window.J = window.makeJeu(S, U, L), Q = window.Q = window.makeConsult(S, U, J);

  // si le téléphone reprend la carte graphique (app en arrière-plan), on recharge
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); L.pause(); }); cv.addEventListener('webglcontextrestored', () => location.reload());

  /* ---------- taille ---------- */
  let dpr = Math.min(window.devicePixelRatio || 1, 2.25), qual = 1; const mesure = () => { const w = innerWidth, h = innerHeight; S.taille(w, h, dpr * qual); L.range(); J.place(); Q.place(); if (etat === 'accueil') margesAccueil(); };
  let etat = 'accueil'; const margesAccueil = () => { const large = S.W >= 860, cote = S.H2 <= 460; S.marges(cote ? { haut: 0, bas: 0, gauche: 0, droite: S.W * .5 } : large ? { haut: 10, bas: 10, gauche: S.W * .36, droite: 0 } : { haut: EDN ? document.querySelector('h1').getBoundingClientRect().bottom - 14 : 80, bas: $('aBas').offsetHeight - 40, gauche: 0, droite: 0 }); };
  addEventListener('resize', mesure);

  /* ---------- accueil ---------- */
  for (const b of document.querySelectorAll('[data-pic]')) b.prepend(window.PIC.pic(b.dataset.pic));
  const reprise = () => { const p = lit('film' + J.niveau(), null), k = p ? L.ordre().indexOf(p[0]) : -1; return k > 0 && k < L.ordre().length - 1 ? p[0] : -1; }; // où reprendre le film : ni la première, ni la dernière partie
  const textes = () => {
    const n = J.niveau(), r = J.resume(), q = Q.resume(), l = Q.lus(), k = reprise(), sous = (id, a, b) => { $(id).querySelector('span').textContent = a || b; }; document.querySelectorAll('.aNiv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); $('aDit').textContent = window.C.NIV[n].dit + '.';
    $('aCas').querySelector('em').textContent = q.fait ? `${q.fait} / ${q.total}` : q.total + ' cas'; $('aCas').querySelector('span span').textContent = q.cours ? 'En cours : ' + q.cours : q.fait ? `Moyenne : ${String(Math.round(q.moy * 2) / 2).replace('.', ',')} sur 20` : 'De l’interrogatoire au traitement';
    $('aFilm').querySelector('span').textContent = k >= 0 ? 'Reprendre' : Math.round(L.duree() / 60) + ' min';
    sous('aTrouve', r.t, 'Par l’examen seul'); sous('aLire', l, 'ENMG, IRM, ponction'); sous('aBouche', r.b, 'Un siège, ses signes'); sous('aZones', r.z, 'Racines, nerfs, réflexes'); trucs(n); suivi();
  };
  let nTrucs = 0; const nbs = window.OU.nb, trucs = n => { // l'essentiel du niveau
    if (nTrucs === n) return; nTrucs = n; $('lTrucs').textContent = '';
    { const h = document.createElement('h3'); h.textContent = 'Conduites à tenir'; $('lTrucs').append(h); const vu = new Set(); for (const k in window.CLI.DEM) { const x = window.CLI.DEM[k]; if (vu.has(x) || x[2] > n) continue; vu.add(x); const d = document.createElement('details'), s = document.createElement('summary'), l = document.createElement('ol'); s.textContent = nbs(x[0]); l.className = 'dem'; for (const [a, b] of x[1]) { const i = document.createElement('li'), t = document.createElement('b'), p = document.createElement('p'); t.textContent = nbs(a); p.textContent = nbs(b); i.append(t, p); l.append(i); } d.append(s, l); $('lTrucs').append(d); } }
    for (const g of window.C.TRUCS) { const l = g.l.filter(x => x[3] <= n); if (!l.length) continue; const h = document.createElement('h3'); h.textContent = g.t; $('lTrucs').append(h); if (g.tab) { const T = document.createElement('table'); g.tab.forEach((L2, i) => { const r = document.createElement('tr'); L2.forEach((x, j) => { const c = document.createElement(!i || !j ? 'th' : 'td'); if (!i && j) c.scope = 'col'; else if (i && !j) c.scope = 'row'; c.textContent = nbs(x); r.append(c); }); T.append(r); }); T.className = 'cmp'; $('lTrucs').append(T); } for (const [a, b, f] of l) { const d = document.createElement('div'); d.className = 'tr'; const x = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p'); t.textContent = nbs(a); p.textContent = nbs(b); x.append(t, p); d.append(x); const k0 = f && L.F[f[0]] ? f : null; if (k0) { const k = document.createElement('button'); k.setAttribute('aria-label', 'Revoir dans le film : ' + a); k.innerHTML = '<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M8 5v14l11-7z"/></svg>'; k.onclick = () => { U.ferme(); film(f[0], f[1]); }; d.append(k); } $('lTrucs').append(d); } }
    { const h = document.createElement('h3'), D = document.createElement('div'); h.textContent = 'Racine par racine'; D.className = 'tab'; for (const z of n === 1 ? ['C6', 'C7', 'L4', 'L5', 'S1'] : ['C5', 'C6', 'C7', 'C8', 'T1', 'L2', 'L3', 'L4', 'L5', 'S1']) { const a = window.C.DERMI[z], b = document.createElement('button'), t = document.createElement('b'), r = document.createElement('span'); t.textContent = z; r.textContent = nbs(`${window.OU.grand(a[0])}. ${window.OU.grand(a[1])}. ` + (a[2] ? `Réflexe ${a[2]}.` : 'Pas de réflexe.')); b.append(t, r); b.setAttribute('aria-label', z + ' : voir sur le corps'); b.onclick = () => { U.ferme(); jeu('libre'); J.choisirRacine(z); }; D.append(b); } $('lTrucs').append(h, D); }
  };
  document.querySelectorAll('.aNiv button').forEach(b => b.onclick = () => { J.choisirNiveau(+b.dataset.n); textes(); margesAccueil(); });
  // le corps en verre, parcouru par le courant
  const decorAccueil = sec => { S.H.marcher(null); S.H.poser('repos', { v: 4, sec }); S.masque(false); S.etat({ peau: { op: .66, glass: 1 }, short: { op: .5, glass: 1 }, os: { op: .1 }, moelle: { op: 1 }, fils: { op: 1 }, tronc: { op: .9 }, cortex: { op: .42 }, cereb: { op: .5 } }, sec); S.colore(n => n[0] === 'r' ? ['#ffd98a', .8] : n[0] === 'n' ? ['#ffd98a', .8] : null, sec); S.etiquettes([]); S.videFx(); if (!U.calme) for (const [i, e] of [[['pyr_brasR', 0, 1], ['r_C6L', 0, 1], ['n_medianL', 0, 1], ['n_median_indexL', 0, 1]], [['pyr_brasL', 0, 1], ['r_C8R', 0, 1], ['n_ulnaireR', 0, 1], ['n_ulnaire_petitR', 0, 1]], [['pyr_jambeR', 0, 1], ['r_L5L', 0, 1], ['n_sciatiqueL', 0, 1], ['n_fibulaireL', 0, 1]], [['pyr_jambeL', 0, 1], ['r_S1R', 0, 1], ['n_sciatiqueR', 0, 1], ['n_tibialR', 0, 1]]].entries()) S.influx(e, { c: '#ffd77a', v: 4.6 + i * .5, n: 2, s: .17 }); };
  const VAC = () => ({ t: [0, S.H2 <= 460 ? -3.0 : -3.5, 0], r: S.W >= 860 ? 5.2 : 4.0, y: S.cam.cur.y, p: .06 });
  U.accueil = () => { L.ferme(); J.ferme(); Q.ferme(); S.ambiance('nuit'); etat = 'accueil'; $('accueil').hidden = false; U.ferme(); decorAccueil(); S.fixe(); S.vers(VAC(), 1.6); S.cam.derive = U.calme ? 0 : .14; textes(); margesAccueil(); };
  U.finFilm = () => { garde('film' + J.niveau(), null); consult(); };
  const jeu = m => { L.ferme(); S.videFx(); etat = 'jeu'; $('accueil').hidden = true; J.ouvre(m); }, consult = m => { L.ferme(); J.ferme(); S.videFx(); etat = 'consult'; $('accueil').hidden = true; S.cam.derive = 0; m === 'lire' ? Q.lecture() : Q.ouvre(); }, film = (c, b) => { J.ferme(); S.ambiance('nuit'); S.videFx(); S.H.marcher(null); etat = 'film'; $('accueil').hidden = true; L.ouvre(c, b); };
  $('aFilm').onclick = () => film(Math.max(0, reprise()), 0); $('jRet').onclick = () => U.accueil();
  $('aBouche').onclick = () => jeu('abime'); $('aTrouve').onclick = () => jeu('trouve'); $('aLibre').onclick = () => jeu('libre'); $('aZones').onclick = () => jeu('reperes'); $('aTrucs').onclick = () => U.ouvre('shTrucs'); $('aCas').onclick = () => consult(); $('aLire').onclick = () => consult('lire'); $('cRet').onclick = () => Q.retour() || U.accueil();

  /* ---------- gestes ---------- */
  const doigts = new Map(); let bouge = 0, t0 = 0, ecart = 0, p0 = null, vx = 0, vy = 0, tl = 0, pique = false, tp = 0, M = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) { bouge = 0; t0 = performance.now(); p0 = [e.clientX, e.clientY]; vx = vy = 0; S.cam.vy = S.cam.vp = 0; M = etat === 'jeu' ? J : etat === 'consult' ? Q : null; pique = !!M && M.saisit(e.clientX, e.clientY); if (pique) M.frotte(e.clientX, e.clientY); } else { ecart = dist(); bouge = 99; pique = false; } });
  const dist = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.addEventListener('pointermove', e => { const d = doigts.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; if (pique) { bouge = 99; const n = performance.now(); if (n - tp > 28) { tp = n; M.frotte(e.clientX, e.clientY); } return; } if (doigts.size === 1) { bouge = Math.max(bouge, Math.hypot(e.clientX - p0[0], e.clientY - p0[1])); if (bouge > 6) { S.tourne(dx, dy); if (etat === 'jeu') J.vueLibre(); const n = performance.now(), k = Math.max(8, n - tl); vx = vx * .6 + .4 * dx / k; vy = vy * .6 + .4 * dy / k; tl = n; } } else if (doigts.size === 2) { const n = dist(); S.zoom(Math.log(ecart / n)); ecart = n; } });
  const fin = e => { if (!doigts.has(e.pointerId)) return; const un = doigts.size === 1; doigts.delete(e.pointerId); if (pique) { pique = false; return; } if (!un || e.type === 'pointercancel') return; const n = performance.now(); if (bouge <= 9 && n - t0 < 500) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (etat === 'jeu') J.touche(x, y); else if (etat === 'consult') Q.touche(x, y); else if (etat === 'film') L.bascule(); } else if (n - tl < 60 && !U.calme) { S.cam.vy = E.clamp(-vx * 6.2, -5, 5); S.cam.vp = E.clamp(vy * 6.2, -4, 4); } };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('wheel', e => { e.preventDefault(); S.zoom(e.deltaY * .0012); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('.feuille.on')) U.ferme(); else if (etat === 'consult' && Q.retour()) return; else if (etat !== 'accueil') U.accueil(); else if (EDN && EDN.cadre) EDN.quitter(); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const f = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] }[e.key]; if (etat === 'film' && e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); L.bascule(); } else if (f && !document.querySelector('.feuille.on') && !$('pan').contains(e.target) && !$('cs').contains(e.target)) { e.preventDefault(); if (etat === 'film' && f[0]) L.pas(f[0] > 0 ? 1 : -1); else S.tourne(...f); } else if (e.key === '+' || e.key === '=') S.zoom(-.12); else if (e.key === '-') S.zoom(.12); });

  /* ---------- boucle ---------- */
  if (EDN) { $('accueil').prepend(EDN.bouton()); EDN.pret(); }
  mesure(); $('charge').hidden = true; $('aMenu').hidden = false; decorAccueil(true); S.cam.cur.y = .5; S.vers(VAC(), 0); S.cam.derive = U.calme ? 0 : .14; textes(); margesAccueil(); S.marges({}, true); L.charge(0);
  if (document.fonts && document.fonts.load) for (const f of ['600 15px Gabarito', '700 17px Gabarito', '800 30px Gabarito', '500 17px Figtree', '700 16px Figtree']) document.fonts.load(f).catch(() => {});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (etat === 'accueil') margesAccueil(); S.marges({}, true); });
  let av = performance.now(), lent = 0, vu = 0, der = 0; const image = dt => { L.image(dt); S.pas(dt); S.dessine(dt, etat === 'film' && L.joue && !doigts.size); der += dt; if (etat === 'film') L.apres(); else S.placeEtiquettes(der); if (etat === 'consult') Q.image(); };
  window.__pret = true; window.__etat = () => etat; window.__image = image; window.__jeu = jeu; window.__consult = consult; window.__film = (c, b, t) => { J.ferme(); etat = 'film'; $('accueil').hidden = true; const r = L.essai(c, b, t); S.dessine(0, false); L.apres(); return r; };
  if (TEST) { image(.016); return; }
  const tour = n => { requestAnimationFrame(tour); if (document.hidden || (EDN && EDN.sort)) { av = n; return; } const br = n - av; av = n; image(Math.min(.06, br / 1000)); vu++; if (vu > 40) { lent = lent * .95 + br * .05; if (lent > 38 && qual > .55) { qual *= .85; mesure(); S.dessine(0, false); vu = 0; lent = 0; } } }; requestAnimationFrame(tour);
})();
