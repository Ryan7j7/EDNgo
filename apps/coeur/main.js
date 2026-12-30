'use strict';
/* Démarrage : chargement des modèles, accueil, gestes, boucle d'image. */
(async () => {
  const $ = id => document.getElementById(id), TEST = /[#&]test/.test(location.hash), cv = $('gl'), pause = ms => new Promise(r => setTimeout(r, ms)), { v } = E;
  const lit = (k, d) => { try { const x = localStorage.getItem('coeur-' + k); return x == null ? d : JSON.parse(x); } catch (e) { return d; } }, garde = (k, x) => { try { localStorage.setItem('coeur-' + k, JSON.stringify(x)); } catch (e) {} };
  const panne = t => { $('panne').hidden = false; $('panne').firstElementChild.textContent = t; };
  const U = window.U = {
    test: TEST, calme: matchMedia('(prefers-reduced-motion: reduce)').matches, pause, lit, garde, regl: { vit: 1, sous: true, son: true, niv: 1, ...lit('regl', {}) }, gardeRegl: () => garde('regl', U.regl), voile: on => $('voile').classList.toggle('on', on),
    ouvre(id) { document.querySelectorAll('.feuille').forEach(f => f.classList.toggle('on', f.id === id)); $('ombre').classList.add('on'); U.avant = document.activeElement; const b = $(id).querySelector('.fermer'); setTimeout(() => b.focus({ preventScroll: true }), 60); $(id).scrollTop = 0; },
    ferme() { document.querySelectorAll('.feuille').forEach(f => f.classList.remove('on')); $('ombre').classList.remove('on'); if (U.avant && U.avant.isConnected) U.avant.focus({ preventScroll: true }); }
  };
  U.niveau = () => U.regl.niv === 2 ? 2 : 1; U.carnet = { u1: {}, u2: {}, b1: {}, b2: {}, l1: {}, l2: {}, ...(lit('jeu', null) || {}) };
  U.note = (k, id, x) => { const c = U.carnet[k + U.niveau()], o = c[id] || {}; c[id] = { ...o, ...x, e: Math.max(o.e || 0, x.e || 0), ...(x.s != null ? { s: Math.max(o.s || 0, x.s) } : {}) }; garde('jeu', U.carnet); suivi(); };
  U.R = window.ECG.rythme({ fc: 70 }); document.querySelectorAll('.fermer').forEach(b => b.onclick = U.ferme); $('ombre').onclick = U.ferme;
  const EDN = window.EDNGO; if (EDN) $('accueil').classList.add('edn'); // l'app est ouverte depuis EDN Go
  const suivi = () => { if (!EDN || !window.J) return; const r = window.J.resume(); EDN.progres(r.fait, r.total, `${r.fait} sur ${r.total} ${r.fait > 1 ? 'réussis' : 'réussi'}, niveau ${window.CAS.NIV[U.niveau()].nom}`); }; // montré sur la carte de l'onglet Apps

  /* ---------- chargement ---------- */
  const barre = $('charge').querySelector('i'), calme = () => new Promise(r => setTimeout(r, EDN && EDN.cadre ? Math.max(0, 460 - performance.now()) : 0)); // laisse finir l'animation d'ouverture d'EDN Go avant le gros calcul
  let jc, jp; try {
    const tot = 2.15e6; let n = 0; const prend = async f => { const r = await fetch(ADR(f)); if (!r.ok) throw 0; if (!r.body || !r.body.getReader) return r.text(); const rd = r.body.getReader(), P = []; for (;;) { const { done, value } = await rd.read(); if (done) break; P.push(value); n += value.length; barre.style.width = Math.min(92, 4 + 88 * n / tot) + '%'; } return new Blob(P).text(); };
    const [a, b] = await Promise.all([prend('coeur.json'), prend('patient.json')]); await calme(); jc = JSON.parse(a); jp = JSON.parse(b);
  } catch (e) { return panne("Le patient n'a pas pu se charger. Vérifie ta connexion, puis réessaie."); }
  let S; try { S = window.S = window.makeScene(cv, jc, jp, TEST); } catch (e) { console.error(e); return panne('Ton navigateur ne peut pas afficher la 3D. Ouvre cette page dans Safari ou Chrome à jour.'); } jc = jp = null;
  barre.style.width = '100%'; S.calques($('etiq'), $('traits'));
  const mon = window.ECG.moniteur($('scope')); U.moniteur = { taille: () => { const c = $('scope'), w = c.parentElement.clientWidth - [...c.parentElement.querySelectorAll('.nb')].reduce((s, x) => s + x.offsetWidth, 0) - 4; mon.taille(Math.max(60, w), $('hud').clientHeight, Math.min(2.5, devicePixelRatio || 1)); }, trace: (r, id, k, dt, o) => mon.trace(r, window.ECG.par(id, 'D2', k), dt, { sat: true, k: 2.6, ...o }) };
  S.cycle(() => U.R.cycle()); const V = window.V = window.makeVues(S, U); window.makeValve(S, U); const W = window.W = window.makeOutils(S, U), L = window.L = window.makeLecteur(S, U, V), G = window.G = window.makeUrgences(S, U, W, V), J = window.J = window.makeJeux(S, U, W, V, G, L);

  // si le téléphone reprend la carte graphique (app en arrière-plan), on recharge
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); L.pause(); }); cv.addEventListener('webglcontextrestored', () => location.reload());

  /* ---------- taille ---------- */
  let dpr = Math.min(window.devicePixelRatio || 1, 2.25), qual = 1; const mesure = () => { const w = innerWidth, h = innerHeight; S.taille(w, h, dpr * qual); L.range(); J.place(); if (!$('hud').hidden) U.moniteur.taille(); G.taille(); G.dessine(); if (etat === 'accueil') margesAccueil(); };
  let etat = 'accueil'; const margesAccueil = () => { const large = S.W >= 860, cote = S.H2 <= 460; S.marges(cote ? { haut: 0, bas: 0, gauche: 0, droite: S.W * .5 } : large ? { haut: 10, bas: 10, gauche: S.W * .36, droite: 0 } : { haut: EDN ? document.querySelector('h1').getBoundingClientRect().bottom - 14 : 80, bas: $('aBas').offsetHeight - 40, gauche: 0, droite: 0 }); };
  addEventListener('resize', mesure);

  /* ---------- accueil ---------- */
  const reprise = () => { const p = lit('film' + U.niveau(), null), k = p ? L.ordre().indexOf(p[0]) : -1; return k > 0 && k < L.ordre().length - 1 ? p[0] : -1; }; // où reprendre le film : ni la première, ni la dernière partie
  const textes = () => {
    const n = U.niveau(), r = J.resume(), k = reprise(), N = window.CAS.NIV[n]; document.querySelectorAll('.aNiv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); $('aDit').textContent = N.dit + '.';
    $('aUrg').querySelector('span span').textContent = r.moy ? `Moyenne : ${String(Math.round(r.moy * 2) / 2).replace('.', ',')} sur 20` : 'De l’ECG à l’ordonnance'; $('aUrg').querySelector('em').textContent = r.nu ? `${r.nu} / ${N.L.length}` : N.L.length + ' cas'; $('aFilm').querySelector('span').textContent = k >= 0 ? 'Reprendre' : Math.round(L.duree() / 60) + ' min';
    $('aBouche').querySelector('span').textContent = r.b || 'Une occlusion, ses dérivations'; $('aLis').querySelector('span').textContent = r.l || 'Tracé et contexte'; trucs(n); suivi();
  };
  let nTrucs = 0; const nbs = x => x.replace(/ ([:;?!])/g, '\u00a0$1'), trucs = n => { // l'essentiel du niveau
    if (nTrucs === n) return; nTrucs = n; $('lTrucs').textContent = '';
    for (const g of window.ART.T) { const l = g.l.filter(x => x[3] <= n); if (!l.length) continue; const h = document.createElement('h3'); h.textContent = g.t; $('lTrucs').append(h); for (const [a, b, f] of l) { const d = document.createElement('div'); d.className = 'tr'; const x = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p'); t.textContent = nbs(a); p.textContent = nbs(b); x.append(t, p); d.append(x); const k0 = f && L.F[f[0]] ? f : null; if (k0) { const k = document.createElement('button'); k.setAttribute('aria-label', 'Revoir dans le film : ' + a); k.innerHTML = '<svg class="ic" viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M8 5v14l11-7z"/></svg>'; k.onclick = () => { U.ferme(); film(f[0], f[1]); }; d.append(k); } $('lTrucs').append(d); } }
  };
  document.querySelectorAll('.aNiv button').forEach(b => b.onclick = () => { J.choisirNiveau(+b.dataset.n); textes(); margesAccueil(); });
  // le coeur qui bat dans la cage en verre
  const decorAccueil = sec => { V.filtre(null); V.deboutSec(); V.normal(sec); U.R.regle('sinus', { fc: 66 }); S.etat({ peau: { op: .62, glass: 1 }, os: { op: .13 }, coeur: { op: 1 }, cor: { op: 1 } }, sec); S.etiquettes([]); S.videFx(); if (!U.calme) S.sang(null); };
  const VAC = () => ({ t: S.H2 <= 460 ? [.33, -3.36, .4] : S.W >= 860 ? [.33, -3.36, .4] : [.3, -3.3, .4], r: S.W >= 860 ? .86 : S.H2 <= 460 ? .74 : .82, y: S.cam.cur.y, p: .07 });
  U.accueil = () => { L.ferme(); J.ferme(); etat = 'accueil'; $('jeu').hidden = true; $('accueil').hidden = false; U.ferme(); decorAccueil(); S.fixe(); S.vers(VAC(), 1.6); S.cam.derive = U.calme ? 0 : .14; textes(); margesAccueil(); };
  U.finFilm = () => { garde('film' + U.niveau(), null); jeu('urgences'); };
  const jeu = m => { L.ferme(); S.videFx(); etat = 'jeu'; $('accueil').hidden = true; J.ouvre(m); }, film = (c, b) => { J.ferme(); S.videFx(); etat = 'film'; $('accueil').hidden = true; L.ouvre(c, b); };
  $('aFilm').onclick = () => film(Math.max(0, reprise()), 0); $('jRet').onclick = () => { if (!J.retour()) U.accueil(); };
  $('aUrg').onclick = () => { window.Son.reveil(); jeu('urgences'); }; $('aBouche').onclick = () => jeu('bouche'); $('aLis').onclick = () => jeu('lis'); $('aLibre').onclick = () => jeu('libre'); $('aTrucs').onclick = () => U.ouvre('shTrucs');
  const sons = () => { window.Son.actif = U.regl.bruits !== false; $('jSon').setAttribute('aria-pressed', window.Son.actif); }; $('jSon').onclick = () => { U.regl.bruits = U.regl.bruits === false; U.gardeRegl(); sons(); }; sons();

  /* ---------- gestes ---------- */
  const doigts = new Map(); let bouge = 0, t0 = 0, ecart = 0, p0 = null, vx = 0, vy = 0, tl = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) { bouge = 0; t0 = performance.now(); p0 = [e.clientX, e.clientY]; vx = vy = 0; S.cam.vy = S.cam.vp = 0; } else { ecart = dist(); bouge = 99; } });
  const dist = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.addEventListener('pointermove', e => { const d = doigts.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; d[0] = e.clientX; d[1] = e.clientY; if (doigts.size === 1) { bouge = Math.max(bouge, Math.hypot(e.clientX - p0[0], e.clientY - p0[1])); if (bouge > 6) { S.tourne(dx, dy); const n = performance.now(), k = Math.max(8, n - tl); vx = vx * .6 + .4 * dx / k; vy = vy * .6 + .4 * dy / k; tl = n; } } else if (doigts.size === 2) { const n = dist(); S.zoom(Math.log(ecart / n)); ecart = n; } });
  const fin = e => { if (!doigts.has(e.pointerId)) return; const un = doigts.size === 1; doigts.delete(e.pointerId); if (!un || e.type === 'pointercancel') return; const n = performance.now(); if (bouge <= 9 && n - t0 < 500) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (etat === 'jeu') J.touche(x, y); else if (etat === 'film') L.bascule(); } else if (n - tl < 60 && !U.calme) { S.cam.vy = E.clamp(-vx * 6.2, -5, 5); S.cam.vp = E.clamp(vy * 6.2, -4, 4); } };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('wheel', e => { e.preventDefault(); S.zoom(e.deltaY * .0012); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('.feuille.on')) U.ferme(); else if (etat === 'jeu') { if (!J.retour()) U.accueil(); } else if (etat !== 'accueil') U.accueil(); else if (EDN && EDN.cadre) EDN.quitter(); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const f = { ArrowLeft: [-26, 0], ArrowRight: [26, 0], ArrowUp: [0, -26], ArrowDown: [0, 26] }[e.key]; if (etat === 'film' && e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); L.bascule(); } else if (f && !document.querySelector('.feuille.on') && !$('pan').contains(e.target)) { e.preventDefault(); if (etat === 'film' && f[0]) L.pas(f[0] > 0 ? 1 : -1); else S.tourne(...f); } else if (e.key === '+' || e.key === '=') S.zoom(-.12); else if (e.key === '-') S.zoom(.12); });

  /* ---------- boucle ---------- */
  if (EDN) { $('accueil').prepend(EDN.bouton()); EDN.pret(); }
  mesure(); $('charge').hidden = true; $('aMenu').hidden = false; decorAccueil(true); S.cam.cur.y = .35; S.vers(VAC(), 0); S.cam.derive = U.calme ? 0 : .14; textes(); margesAccueil(); S.marges({}, true); L.charge(0);
  if (document.fonts && document.fonts.load) for (const f of ['600 15px "IBM Plex Sans Condensed"', '700 30px "IBM Plex Sans"', '500 17px "IBM Plex Sans"']) document.fonts.load(f).catch(() => {});
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (etat === 'accueil') margesAccueil(); S.marges({}, true); });
  let av = performance.now(), lent = 0, vu = 0, der = 0; const image = dt => { U.R.pas(dt); L.image(dt); S.pas(dt); S.dessine(dt, etat === 'film' && L.joue && !doigts.size); der += dt; if (etat === 'film') L.apres(); else S.placeEtiquettes(der); if (etat === 'jeu') { G.hud(dt); J.image(dt); } };
  window.__pret = true; window.cas = id => window.CAS.L.find(c => c.id === id); window.__etat = () => etat; window.__image = image; window.__jeu = jeu; window.__film = (c, b, t) => { J.ferme(); etat = 'film'; $('accueil').hidden = true; const r = L.essai(c, b, t); S.dessine(0, false); L.apres(); return r; };
  if (TEST) { image(.016); return; }
  const tour = n => { requestAnimationFrame(tour); if (document.hidden || (EDN && EDN.sort)) { av = n; return; } const br = n - av; av = n; image(Math.min(.06, br / 1000)); vu++; if (vu > 40) { lent = lent * .95 + br * .05; if (lent > 38 && qual > .55) { qual *= .85; mesure(); S.dessine(0, false); vu = 0; lent = 0; } } }; requestAnimationFrame(tour);
})();
