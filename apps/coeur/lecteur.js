'use strict';
/* Lecteur du film : le son enregistré donne l'heure, l'image suit. */
window.makeLecteur = (S, U, V) => {
  const $ = id => document.getElementById(id), { clamp } = E, H = S.H, F = window.makeFilm(S, V, U), T = window.TEMPS, son = $('son');
  const esc = x => x.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  let c = 0, b = -1, actif = false, joue = false, jeton = 0, faits = new Set(), horloge = 0, sansSon = false, debutPlan = 0, dernier = -1, ph = -1, attente = false; // attente : on change de partie, l'image reste figée
  const pret = {}, SILENCE = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAACQAAAnAAYmJiYmJiYmJiYmJ2dnZ2dnZ2dnZ2domJiYmJiYmJiYmJnZ2dnZ2dnZ2dnZ2xsbGxsbGxsbGxscTExMTExMTExMTE2NjY2NjY2NjY2Njs7Ozs7Ozs7Ozs7P//////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQD8AAAAAAAAAJwK+AjNgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//MkxAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBV//MkxCMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBV//MkxEYAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxGkAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxIwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxK8AAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxNIAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxNwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxNwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'; let ouvert = false;
  const blobs = {}, charge = i => { if (i < 0 || i >= F.length) return Promise.resolve(null); return blobs[i] = blobs[i] || fetch(ADR('audio/p' + i + '.mp3')).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(x => pret[i] = URL.createObjectURL(new Blob([x], { type: 'audio/mpeg' }))).catch(() => { delete blobs[i]; return null; }); };

  /* ---------- film simple ou complet ---------- */
  // ordre des parties par niveau ; au niveau simple, certains plans (ou une fin de plan) sont passés
  const ORDRES = { 1: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 2: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }, SAUTS = { 4: [3], 9: [2] }, niv = () => U.regl.niv === 2 ? 2 : 1, ordre = () => ORDRES[niv()];
  const TROUS = T.map((x, i) => { const L = []; for (const q of SAUTS[i] || []) { const b = parseInt(q), a = typeof q === 'number' ? x.b[b].t : x.b[b].s.find(y => y[1].startsWith(q.slice(2)))[0], f = b + 1 < x.b.length ? x.b[b + 1].t : x.d, der = L[L.length - 1]; if (der && Math.abs(der[1] - a) < .01) der[1] = f; else L.push([a, f]); } return L; }), trous = i => niv() === 1 ? TROUS[i] : [];
  const saut = t => { for (const [a, f] of trous(c)) if (t >= a - .22 && t < f - .05) return f; return null; }, plans = i => T[i].b.map((_, k) => k).filter(k => !trous(i).some(([a, f]) => T[i].b[k].t >= a - .01 && T[i].b[k].t < f - .01));
  const nette = i => T[i].d - trous(i).reduce((s, [a, f]) => s + f - a, 0), avance = (i, t) => clamp((t - trous(i).reduce((s, [a, f]) => s + (t > a ? Math.min(t, f) - a : 0), 0)) / nette(i), 0, 1), duree = () => ordre().reduce((s, i) => s + nette(i), 0);

  /* ---------- quand un mot est-il dit ? ---------- */
  const net = w => w.toLowerCase().replace(/[’]/g, "'").replace(/^[«"(]+|[.,;:!?»")]+$/g, '');
  function quand(ci, bi, q) { // secondes depuis le début du plan
    if (q == null) return null; if (typeof q === 'number') return q; const m = /^(.*?)(?:#(\d+))?(?:\+([\d.]+))?$/.exec(q), w = net(m[1]), n = +(m[2] || 1), L = T[ci].b[bi].w; let k = 0;
    for (const [x, t] of L) if (net(x) === w && ++k === n) return Math.max(0, t - T[ci].b[bi].t - .12) + +(m[3] || 0); if (U.test) (window.__manque = window.__manque || []).push(`${ci}.${bi} « ${q} »`); return 0;
  }
  // tous les moments sont calculés une fois
  F.forEach((ch, ci) => ch.b.forEach((x, bi) => {
    const q = s => quand(ci, bi, s); x.E = (x.e || []).map(([s, f], i) => ({ t: q(s), f, i })).sort((p, n) => p.t - n.t); if (x.l) x.l = x.l.map(l => ({ ...l, d: q(l.d), f: l.f != null ? q(l.f) : null })); if (x.c2) x.E.push({ t: q(x.c2[0]), f: S => S.vers(x.c2[1], x.c2[2]), i: 'c2' });
    if (x.memo) { const o = x.memo; o.t0 = o.l ? 0 : q(o.d); o.t1 = o.f != null ? q(o.f) : 1e9; if (o.l) o.T = o.l.map(y => q(y[y.length - 1])); }
    if (x.vues) for (const [m, v, t] of x.vues) x.E.push({ t: q(m), f: S => S.vers(typeof v === 'function' ? v() : v, t || 1.6), i: 'v' + m }); x.E.sort((p, n) => p.t - n.t);
  }));

  /* ---------- affichages par-dessus la 3D ---------- */
  const el = (n, cl, t) => { const e = document.createElement(n); if (cl) e.className = cl; if (t != null) e.textContent = t; return e; };
  function memo(x) { // pense-bête : une phrase, ou une liste qui se remplit au fil de la voix
    const M = $('memo'); M.className = ''; M.textContent = ''; M._ = null; const m = x && x.memo; if (!m) return; const on = [];
    if (m.l) { const C = el('div', 'col' + (m.cl ? ' ' + m.cl : '')); C.style.setProperty('--l', Math.max(1.1, ...m.l.map(y => y.length > 2 ? y[0].length * .64 : 0)) + 'em'); m.l.forEach((y, i) => { const d = el('div'); if (y.length > 2) d.append(el('b', '', y[0])); d.append(el('span', '', esc(y[y.length > 2 ? 1 : 0]))); C.append(d); on.push([d, m.T[i]]); }); M.append(C); M._ = { t0: Math.max(0, Math.min(...m.T) - .5), t1: m.t1, on }; return; }
    M.append(el('div', 'gros', esc(m.x))); if (m.s) M.append(el('div', 'petit', esc(m.s))); M._ = { t0: m.t0, t1: m.t1, on };
  }
  function range() { // place les affichages selon l'écran
    const W = S.W, Ht = S.H2, port = W < Ht, haut = $('fHaut').offsetHeight + 6, bas = $('fBas').offsetHeight - 14; S.zones(haut, bas);
    Object.assign($('memo').style, port ? { top: haut + 4 + 'px', left: 0, right: 0, textAlign: 'center' } : { top: haut + (Ht < 460 ? 2 : 24) + 'px', left: '12px', right: 'auto', maxWidth: '36%', textAlign: 'left' }); return { haut, bas, port };
  }

  /* ---------- ECG affiché pendant le film ---------- */
  // x.ecg : { id, L, cols, d (mot où il apparaît), k: [mot de départ, durée], montre }
  const mon = window.ECG.moniteur($('fEcg').firstElementChild); let tr = null; function trace(x) { const C = $('fEcg'); tr = x && x.ecg ? { ...x.ecg, vu: -1, on: false } : null; C.classList.remove('on'); if (!tr) return; if (tr.live) { tr.t0 = tr.d == null ? 0 : quand(c, b, tr.d); tr.k0 = -1; const w = S.W < S.H2 ? Math.min(S.W - 20, 560) : Math.min(460, S.W * .4); tr.h = 92; mon.taille(w, 92, Math.min(2.5, devicePixelRatio || 1)); mon.vide(); C.firstElementChild.style.background = '#050a10'; return; } C.firstElementChild.style.background = ''; tr.t0 = tr.d == null ? 0 : quand(c, b, tr.d); tr.k0 = tr.k ? quand(c, b, tr.k[0]) : -1; dessineTrace(tr.k ? 0 : 1); }
  function dessineTrace(k) { if (!tr || tr.live) return; const W = S.W, port = W < S.H2, w = port ? Math.min(W - 20, 560) : Math.min(460, W * .4), g = $('fEcg').firstElementChild; tr.vu = k; const f = window.ECG.papier(g, { id: tr.id, k, fc: 76, L: tr.L || window.ECG.STD, cols: tr.cols || 4, dur: tr.dur || .9, hmm: tr.hmm || 15.6, larg: w, haut: port ? S.H2 * .3 : S.H2 * .5, montre: tr.montre && k > .55, marques: tr.marques, dpr: Math.min(2.5, devicePixelRatio || 1) }); tr.h = f.H; }
  function tickTrace(t) { if (!tr) return; const on = t >= tr.t0; if (on !== tr.on) { tr.on = on; $('fEcg').classList.toggle('on', on); } if (tr.live) return; if (tr.k0 >= 0) { const k = clamp((t - tr.k0) / (tr.k[1] || 1.6), 0, 1), q = Math.round(k * 24) / 24; if (q !== tr.vu) dessineTrace(q); } }

  /* ---------- plans ---------- */
  function regleMarges(x) { const g = range(), m = x.memo; const e = tr ? tr.h + 14 : 0; Object.assign($('fEcg').style, g.port ? { bottom: g.bas + 6 + 'px', left: 0, right: 0, top: 'auto' } : { bottom: 'auto', top: g.haut + 30 + 'px', left: 'auto', right: '18px' }); S.marges({ haut: g.haut + (m && g.port ? (m.l ? 24 + 33 * m.l.length : m.s ? 86 : 52) : 0), bas: g.bas + (g.port ? e : 0), gauche: !g.port && m ? S.W * .24 : 0, droite: !g.port && tr ? Math.min(460, S.W * .4) : 0 }); if (tr) S.zones(g.haut, g.bas + (g.port ? e : 0)); }
  function plan(ci, bi, sec) { // sec = état immédiat (saut), sinon transition douce
    const ch = F[ci], x = ch.b[bi]; c = ci; b = bi; faits = new Set(); ph = -1; S.videFx(); V.net(sec);
    if (x.prep) x.prep(sec); if (sec) for (const o of S.objs) o.snap(); trace(x);
    memo(x); regleMarges(x); if (sec) S.marges({}, true); const ou = v => typeof v === 'function' ? v() : v;
    if (sec) S.vers(ou(x.c0 || (bi && ch.b[bi - 1].m === x.m && ch.b[bi - 1].c) || x.c), 0); else if (x.c0) S.vers(ou(x.c0), 0); S.cam.derive = U.calme ? 0 : (x.der != null ? x.der : .012); S.vers(ou(x.c), x.T || 2.4); S.etiquettes(x.l || []); prog();
  }
  function tick(t) { // t = secondes depuis le début du plan
    const x = F[c].b[b]; for (const e of x.E) if (!faits.has(e.i) && t >= e.t) { faits.add(e.i); if (typeof e.f === 'function') e.f(S, false); else S.applique(e.f); }
    const M = $('memo'); if (M._) { M.classList.toggle('on', t >= M._.t0 && t < M._.t1); for (const [d, q] of M._.on) d.classList.toggle('on', t >= q); }
    tickTrace(t); if (x.t) x.t(t); const P = T[c].b[b].s; let i = P.length - 1; while (i > 0 && P[i][0] > t + T[c].b[b].t + .05) i--; if (i !== ph) { ph = i; $('sous').textContent = U.regl.sous ? esc(P[i][1]) : ''; }
    return t;
  }
  const temps = () => sansSon ? horloge : son.currentTime;
  function trouve(t) { const B = T[c].b; let i = B.length - 1; while (i > 0 && B[i].t > t + .02) i--; return i; }

  function prog() { const k = ordre().indexOf(c); [...$('prog').children].forEach((x, i) => { x.firstElementChild.style.width = (i < k ? 100 : i > k ? 0 : 100 * avance(c, temps())) + '%'; x.setAttribute('aria-current', i === k ? 'true' : 'false'); }); $('fTitre').lastElementChild.textContent = F[c].titre; [...$('lParties').children].forEach((x, i) => x.classList.toggle('cours', i === k)); U.garde('film' + niv(), [c, Math.max(0, b)]); }
  const suivante = i => { const o = ordre(), k = o.indexOf(i); return k < 0 || k + 1 >= o.length ? -1 : o[k + 1]; };
  // l'écran reste allumé pendant le film, sinon le téléphone se verrouille faute de toucher
  let veille = null; const eveil = async on => { try { if (on && !veille && navigator.wakeLock) { const v = await navigator.wakeLock.request('screen'); if (!joue || veille) return v.release(); veille = v; v.addEventListener('release', () => { if (veille === v) veille = null; }); } else if (!on && veille) { const v = veille; veille = null; v.release(); } } catch (e) {} };
  const icone = () => { eveil(joue); $('fIc').setAttribute('d', joue ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'); $('fJoue').setAttribute('aria-label', joue ? 'Pause' : 'Lecture'); };
  const carton = t => { const k = $('carton'); k.firstElementChild.textContent = t; k.classList.add('on'); clearTimeout(carton.t); carton.t = setTimeout(() => k.classList.remove('on'), 2300); };

  function debloque() { if (ouvert) return; ouvert = true; son.src = SILENCE; son.dataset.c = ''; const p = son.play(); if (p) p.catch(() => {}); } // dans le geste : autorise la suite
  async function va(ci, bi, direct) { // aller à une partie / un plan
    const j = ++jeton; attente = true; joue = true; icone(); debloque(); if (!direct) { U.voile(true); son.pause(); await U.pause(340); if (j !== jeton) return; }
    const url = U.regl.son === false ? null : await Promise.race([charge(ci), U.pause(9000).then(() => null)]); if (j !== jeton) return;
    const t0 = bi ? T[ci].b[bi].t - .05 : 0; attente = false; plan(ci, bi, true); horloge = t0; dernier = -1; sansSon = !url;
    if (url) { if (son.dataset.c !== '' + ci) { son.src = url; son.dataset.c = ci; } son.playbackRate = U.regl.vit; try { son.currentTime = t0; } catch (e) {} const poser = () => { if (Math.abs(son.currentTime - t0) > .3) try { son.currentTime = t0; } catch (e) {} }; son.addEventListener('loadedmetadata', poser, { once: true }); try { if (joue) await son.play(); if (!joue && j === jeton) son.pause(); } catch (e) { if (j !== jeton) return; if (e && e.name === 'NotAllowedError') { joue = false; icone(); } else if (e && e.name !== 'AbortError') sansSon = true; } if (j !== jeton) return; son.playbackRate = U.regl.vit; }
    U.voile(false); if (!bi) carton(F[ci].titre); charge(suivante(ci));
  }
  function fini() { const n = suivante(c); if (n >= 0) va(n, 0); else { joue = false; icone(); U.finFilm(); } }
  function pause() { if (!joue) return; joue = false; son.pause(); icone(); }
  function lecture() { if (joue) return; joue = true; icone(); if (!sansSon) { const p = son.play(); if (p) p.catch(() => { sansSon = true; horloge = son.currentTime; }); } }
  son.addEventListener('ended', () => { if (actif && joue && !sansSon && son.dataset.c === '' + c) fini(); });

  function image(dt) { // appelé à chaque image
    if (!actif || b < 0 || attente) return; if (sansSon && joue) { horloge += dt * U.regl.vit; if (horloge >= T[c].d) { fini(); return; } }
    if (tr && tr.live && tr.on) mon.trace(U.R, window.ECG.par(tr.live, 'D2', 1), dt, { k: 4.6 }); let t = temps(); const z = saut(t); if (z != null) { if (z >= T[c].d - .1) { if (joue) fini(); return; } horloge = z; if (!sansSon) { try { son.currentTime = z; } catch (e) {} } t = z; }
    if (t < T[c].b[b].t - .4 || (b + 1 < T[c].b.length && t >= T[c].b[b + 1].t - .02)) { const n = trouve(t); if (n !== b) { const coupe = F[c].b[n].m !== F[c].b[b].m; plan(c, n, n !== b + 1 || coupe); if (coupe) U.voile(false); } } else if (joue && b + 1 < T[c].b.length && F[c].b[b + 1].m !== F[c].b[b].m && t > T[c].b[b + 1].t - .45) U.voile(true);
    tick(Math.max(0, t - T[c].b[b].t)); if (Math.abs(t - dernier) > .4) { dernier = t; const k = $('prog').children[ordre().indexOf(c)]; if (k) k.firstElementChild.style.width = 100 * avance(c, t) + '%'; }
  }
  function apres() { S.placeEtiquettes(actif && b >= 0 ? Math.max(0, temps() - T[c].b[b].t) : 1e6); }

  /* ---------- commandes ---------- */
  let fait = 0; function construit() { if (fait === niv()) return; fait = niv(); $('prog').textContent = ''; $('lParties').textContent = ''; for (const i of ordre()) { const k = el('button'); k.setAttribute('aria-label', F[i].titre); k.append(el('span')); k.onclick = () => va(i, 0); $('prog').append(k); const l = el('button', 'lig'), d = Math.round(nette(i)); l.append(el('span', '', F[i].titre), el('small', '', Math.floor(d / 60) + ':' + String(d % 60).padStart(2, '0'))); l.onclick = () => { U.ferme(); va(i, 0); }; $('lParties').append(l); } }
  $('fJoue').onclick = () => joue ? pause() : lecture();
  const pas = d => { if (b < 0) return; const o = ordre(), r = o.indexOf(c); let P = plans(c), p = P.indexOf(b) + d, k = c; if (d < 0 && temps() - T[c].b[b].t > 2) p = P.indexOf(b); if (p < 0) { if (r <= 0) p = 0; else { k = o[r - 1]; P = plans(k); p = P.length - 1; } } if (p >= P.length) { if (suivante(k) < 0) return fini(); k = suivante(k); P = plans(k); p = 0; } const n = P[p]; if (k === c) { jeton++; attente = false; U.voile(false); const t0 = T[c].b[n].t; plan(c, n, true); horloge = t0; if (!sansSon) { try { son.currentTime = t0; } catch (e) {} } joue = false; lecture(); } else va(k, n); };
  $('fAp').onclick = () => pas(1); $('fAv').onclick = () => pas(-1);
  $('fListe').onclick = () => { pause(); U.ouvre('shParties'); }; $('fReg').onclick = () => { pause(); U.ouvre('shRegl'); };
  $('fFin').onclick = () => U.accueil();
  const reg = () => { document.querySelectorAll('#vit button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.r === U.regl.vit)); $('rSous').setAttribute('aria-pressed', U.regl.sous); $('rSon').setAttribute('aria-pressed', U.regl.son); };
  document.querySelectorAll('#vit button').forEach(x => x.onclick = () => { U.regl.vit = +x.dataset.r; son.playbackRate = U.regl.vit; U.gardeRegl(); reg(); });
  $('rSous').onclick = () => { U.regl.sous = !U.regl.sous; ph = -1; $('sous').textContent = ''; U.gardeRegl(); reg(); }; $('rSon').onclick = () => { U.regl.son = !U.regl.son; son.muted = !U.regl.son; U.gardeRegl(); reg(); }; son.muted = !U.regl.son; reg();
  document.addEventListener('visibilitychange', () => { if (document.hidden && actif) pause(); });

  return {
    F, T, charge, quand,
    ouvre(ci, bi) { actif = true; construit(); $('film').hidden = false; va(ci, bi); }, // appelé depuis un geste
    ferme() { jeton++; attente = false; pause(); if (!actif) return; actif = false; b = -1; $('film').hidden = true; $('memo').classList.remove('on'); S.etiquettes([]); S.videFx(); trace(null); V.net(true); },
    image, apres, pause, lecture, bascule: () => joue ? pause() : lecture(), pas, get actif() { return actif; }, get joue() { return joue; }, range: () => { if (actif && b >= 0) { if (tr) dessineTrace(tr.vu); regleMarges(F[c].b[b]); } },
    duree, ordre, plans, suivante, saut, plan, tick, get c() { return c; }, get b() { return b; },
    simule(ci) { window.J.ferme(); construit(); actif = true; $('accueil').hidden = true; $('film').hidden = false; sansSon = true; joue = true; horloge = 0; dernier = -1; plan(ci, 0, true); },
    // pour les essais : rejoue un plan jusqu'à un instant donné, image par image
    essai(ci, bi, t) { construit(); actif = true; $('film').hidden = false; $('carton').classList.remove('on'); plan(ci, bi, true); const x = F[ci].b[bi]; sansSon = true; joue = false; let q = 0; while (q < t) { q = Math.min(t, q + 1 / 30); horloge = T[ci].b[bi].t + q; tick(q); S.pas(1 / 30); S.camera(1 / 30, false); } icone(); prog(); return x.E.map(e => +e.t.toFixed(2)); }
  };
};
