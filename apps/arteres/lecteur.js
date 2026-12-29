'use strict';
/* Lecteur du film : le son enregistré donne l'heure, l'image suit. */
window.makeLecteur = (S, U) => {
  const $ = id => document.getElementById(id), { clamp } = E, F = window.makeFilm(S), T = window.TEMPS, son = $('son'), CC = window.C;
  const esc = x => x.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  let c = 0, b = -1, actif = false, joue = false, jeton = 0, faits = new Set(), horloge = 0, sansSon = false, debutPlan = 0, vol = null, dernier = -1, bh = false, ph = -1, attente = false; // attente : on change de partie, l'image reste figée
  const pret = {}, SILENCE = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAACQAAAnAAYmJiYmJiYmJiYmJ2dnZ2dnZ2dnZ2domJiYmJiYmJiYmJnZ2dnZ2dnZ2dnZ2xsbGxsbGxsbGxscTExMTExMTExMTE2NjY2NjY2NjY2Njs7Ozs7Ozs7Ozs7P//////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQD8AAAAAAAAAJwK+AjNgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//MkxAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBV//MkxCMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FMy4xMDBV//MkxEYAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxGkAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxIwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxK8AAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxNIAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxNwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//MkxNwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'; let ouvert = false;
  const blobs = {}, charge = i => { if (i < 0 || i >= F.length) return Promise.resolve(null); return blobs[i] = blobs[i] || fetch(ADR('audio/p' + i + '.mp3')).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(x => pret[i] = URL.createObjectURL(new Blob([x], { type: 'audio/mpeg' }))).catch(() => { delete blobs[i]; return null; }); };

  /* ---------- film simple ou complet ---------- */
  // ordre des parties par niveau ; au niveau simple, certains plans (ou une fin de plan) sont passés
  const ORDRES = { 1: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 2: [0, 1, 2, 3, 4, 5, 10, 6, 11, 7, 12, 8, 9] }, SAUTS = { 3: [5], 4: [5, 6], 6: [4, 5], 9: ['2 Les trois H'] }, niv = () => U.regl.niv === 2 ? 2 : 1, ordre = () => ORDRES[niv()];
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
    for (const k of ['memo', 'corps', 'champ', 'dessin', 'vache', 'irm']) if (x[k]) { const o = x[k]; o.t0 = Array.isArray(o.d) ? 0 : q(o.d); o.t1 = k === 'corps' && o.f != null ? q(o.f) : 1e9; if (Array.isArray(o.d)) o.T = o.d.map(q); if (o.w) o.T = o.w.map(q); }
    if (x.liste) x.liste.T = x.liste.map(l => q(l[3])); if (x.amp) x.ampT = x.amp.map(q); if (x.compteur) x.compT = q(x.compteur); if (x.bonhomme != null && x.bonhomme !== false) x.bhT = q(x.bonhomme);
  }));

  /* ---------- affichages par-dessus la 3D ---------- */
  const el = (n, cl, t) => { const e = document.createElement(n); if (cl) e.className = cl; if (t != null) e.textContent = t; return e; };
  const VACHE = [['V', 'Vertiges'], ['A', 'Anesthésie alterne'], ['C', 'Claude Bernard-Horner'], ['H', 'Hémisyndrome cérébelleux'], ['E', 'Enrouement, fausses routes']];
  function memo(x) {
    const M = $('memo'); M.className = ''; M.textContent = ''; M._ = null; if (!x) return; let on = [];
    if (x.amp) { const L = el('div', 'lettres'), D = [['A', 'Avancer', CC.COL.aca], ['M', 'Main, mimique, mots', CC.COL.acm], ['P', 'Prunelles', CC.COL.acp]]; D.forEach(([a, s, col], i) => { const d = el('div'), bb = el('b', '', a); bb.style.color = col; d.append(bb); if (x.ampx) d.append(el('span', '', s)); L.append(d); on.push([d, x.ampT[i]]); }); M.append(L); M._ = { t0: 0, on }; return; }
    if (x.vache) { const C = el('div', 'col'); VACHE.forEach(([a, s], i) => { const d = el('div'); d.append(el('b', '', a), el('span', '', s)); C.append(d); const t = i < x.vache.n ? (x.vache.T && x.vache.T[i] != null ? x.vache.T[i] : 0) : 1e9; on.push([d, x.vache.n ? t : 1e9]); }); M.append(C); M._ = { t0: x.vache.t0, on }; return; }
    const m = x.memo; if (!m) return;
    if (m.h) { const C = el('div', 'col'); m.h.forEach((s, i) => { const d = el('div'); d.append(el('b', '', 'H'), el('span', '', s)); C.append(d); on.push([d, m.T[i]]); }); M.append(C); M._ = { t0: Math.max(0, m.T[0] - 1.6), on }; return; }
    if (m.l) { const d = el('div', 'une'), bb = el('b', '', m.l); bb.style.color = m.col; d.append(bb, el('span', '', m.x)); M.append(d); } else { M.append(el('div', 'gros', m.x)); if (m.s) M.append(el('div', 'petit', m.s)); }
    M._ = { t0: m.t0, on };
  }
  function champVisuel(ty, s) { // vu par le patient. ty : 'HLH' et 'quad' = moitié ou quart perdu du côté s, 'mono' = œil s perdu
    let h = ''; const n = '#10141f', k = s === 'D' ? 1 : 0; [['G', 32, 'Œil gauche'], ['D', 100, 'Œil droit']].forEach(([oe, x, nom]) => {
      h += `<circle cx="${x}" cy="31" r="28" fill="#f4f1e6"/>`; if (ty === 'noir' || (ty === 'mono' && oe === s)) h += `<circle cx="${x}" cy="31" r="28" fill="${n}"/>`; if (ty === 'HLH') h += `<path d="M${x} 3a28 28 0 0 ${k} 0 56z" fill="${n}"/>`; if (ty === 'quad') h += `<path d="M${x} 31V3a28 28 0 0 ${k} ${k ? 28 : -28} 28z" fill="${n}"/>`;
      h += `<circle cx="${x}" cy="31" r="28" fill="none" stroke="#fff" stroke-width="1.6"/><circle cx="${x}" cy="31" r="2.2" fill="${ty === 'noir' || (ty === 'mono' && oe === s) ? '#fff' : '#d8262f'}"/><text x="${x}" y="76" font-family="IBM Plex Sans Condensed,sans-serif" font-size="12.5" font-weight="600" fill="#dbe4f1" text-anchor="middle">${nom}</text>`; }); return h;
  }
  function horlogeNeg() { let h = '<circle cx="59" cy="59" r="47" fill="none" stroke="#1b2233" stroke-width="2.6"/>'; const P = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; P.forEach((n, i) => { const a = -Math.PI / 2 + (i + .1) * Math.PI / 11.4, r = 36 - (i % 3); h += `<text x="${59 + r * Math.cos(a) * .92}" y="${59 + r * Math.sin(a) + 3.6}" font-family="IBM Plex Sans,sans-serif" font-size="9.6" font-weight="600" fill="#1b2233" text-anchor="middle">${n}</text>`; }); h += '<path d="M59 59 78 44M59 59 85 66" stroke="#1b2233" stroke-width="2.4" stroke-linecap="round"/>'; $('dessin').firstElementChild.innerHTML = h; $('dessin').lastElementChild.textContent = "Il a dessiné une horloge"; }
  function range() { // place les affichages selon l'écran
    const W = S.W, H = S.H, port = W < H, haut = $('fHaut').offsetHeight + 6, bas = $('fBas').offsetHeight - 14;
    S.zones(haut, bas); const h = port ? clamp(H * .27, 170, 270) : clamp(H * .5, 150, 340), w = h * .46;
    S.inc.rect = [W - w - (port ? 6 : 26), H - bas - h - (port ? 2 : 0), w, h]; const P = $('patient'); Object.assign(P.style, { left: S.inc.rect[0] + 'px', top: S.inc.rect[1] - 20 + 'px', width: w + 'px', height: '18px' });
    Object.assign($('memo').style, port ? { top: haut + 4 + 'px', left: 0, right: 0, textAlign: 'center' } : { top: haut + (H < 460 ? 2 : 24) + 'px', left: '12px', right: 'auto', maxWidth: '34%', textAlign: 'left' }); $('champ').style.top = 'auto'; Object.assign($('champ').style, port ? { left: '14px', bottom: bas + 10 + 'px' } : { left: '30px', bottom: bas + 20 + 'px' }); Object.assign($('dessin').style, port ? { left: '16px', bottom: bas + 10 + 'px' } : { left: '30px', bottom: bas + 20 + 'px' });
    $('irm').style.bottom = bas + (port ? 8 : 20) + 'px'; Object.assign($('liste').style, { left: (port ? 14 : 34) + 'px', bottom: bas + (port ? 14 : 24) + 'px', right: (port ? w + 14 : W * .66) + 'px' }); Object.assign($('compteur').style, { top: haut + 10 + 'px' });
    return { haut, bas, port };
  }
  function bonhomme(on) { // deux yeux et un sourire dans le polygone
    const B = $('bonhomme'); B.classList.toggle('on', on); if (!on) return; const P = p => S.proj(p), a = P(S.pt('A1L@.55')), d = P(S.pt('A1R@.55')), q = P(S.pt('PCOML@.6')), r = P(S.pt('PCOMR@.6')), t = P(S.pt('BA@.96')); if (!a || !d || !q || !r || !t) return;
    const cx = (a[0] + d[0]) / 2, haut = (a[1] + d[1]) / 2, w = Math.abs(q[0] - r[0]), cy = haut + (t[1] - haut) * .52, e = w * .15; for (const [id, k] of [['bh1', -1], ['bh2', 1]]) { $(id).setAttribute('cx', cx + k * e); $(id).setAttribute('cy', cy - w * .08); $(id).setAttribute('r', Math.max(2, w * .035)); }
    $('bh3').setAttribute('d', `M${cx - e * 1.15} ${cy + w * .07}q${e * 1.15} ${w * .16} ${e * 2.3} 0`); $('bonhomme').firstElementChild.setAttribute('stroke-width', Math.max(2.2, w * .028));
  }

  /* ---------- plans ---------- */
  function regleMarges(x) { const g = range(); S.marges({ haut: g.haut + (x.vache ? (g.port ? 118 : 0) : x.compteur ? (g.port ? 64 : 40) : x.memo && x.memo.s ? (g.port ? 86 : 0) : x.memo || x.amp ? (g.port ? 52 : 0) : 0), bas: g.bas + (g.port ? (x.liste ? 150 : x.corps || x.champ || x.dessin || x.irm ? 104 : 0) : 0), gauche: !g.port && (x.memo || x.amp || x.vache || x.liste) ? S.W * .24 : 0, droite: 0 }); }
  function plan(ci, bi, sec) { // sec = état immédiat (saut), sinon transition douce
    const ch = F[ci], x = ch.b[bi]; c = ci; b = bi; faits = new Set(); ph = -1; S.videFx(); S.patient(null);
    if (sec) { S.net(true); if (x.garde && !x.prep) { const p = ch.b[bi - 1]; p.E.forEach(e => { if (typeof e.f === 'function') e.f(S, true); }); S.videFx(); } } else if (!x.garde) S.net(false);
    S.etat(x.s, sec); if (x.prep) x.prep(S, sec); if (sec) for (const o of S.objs) o.snap();
    S.inc.y = .28; memo(x); regleMarges(x); if (sec) S.marges({}, true);
    if (sec) S.vers(x.c0 || (bi && ch.b[bi - 1].c) || x.c, 0); S.cam.derive = U.calme ? 0 : (x.der != null ? x.der : .012); S.vers(x.c, x.T || 2.4);
    S.etiquettes((x.l || []).map(l => ({ ...l, a: l.a === 'bord' ? bordPt() : /\^$/.test(l.a) ? S.K_fibre(l.a) : l.a })));
    if (x.irm && U.irm) { const D = $('irm'); D.textContent = ''; D.append(U.irm.image(x.irm.a, x.irm.s), document.createTextNode('IRM simulée')); D.style.left = x.irm.dr ? 'auto' : (S.W < S.H ? 14 : 30) + 'px'; D.style.right = x.irm.dr ? (S.W < S.H ? 12 : 30) + 'px' : 'auto'; }
    if (x.corps && x.liste) S.patient(x.corps.o); if (x.champ) { $('champ').firstElementChild.innerHTML = champVisuel(...x.champ.o); $('champ').style.left = x.champ.dr ? 'auto' : $('champ').style.left; $('champ').style.right = x.champ.dr ? '8px' : 'auto'; $('champ').classList.toggle('pt', !!x.champ.dr && S.W < 600); } if (x.dessin) horlogeNeg(); const L = $('liste'); L.textContent = ''; (x.liste || []).forEach(l => { const d = el('div'); d.style.setProperty('--c', l[2]); d.append(el('b', '', l[0]), el('span', '', l[1])); L.append(d); });
    prog();
  }
  let bp = null; const bordPt = () => { if (bp) return bp; const m = S.K.cortexL; let bd = 1e9; for (let i = 0; i < m.v; i++) { if (m.b[i] > 4) continue; const p = [m.lo[0] + m.p[i * 3] / 65535 * m.ex[0], m.lo[1] + m.p[i * 3 + 1] / 65535 * m.ex[1], m.lo[2] + m.p[i * 3 + 2] / 65535 * m.ex[2]], d = E.v.len(E.v.sub(p, [.28, .62, .12])); if (d < bd) { bd = d; bp = p; } } return bp; };
  S.K_fibre = a => { const m = S.O[a.slice(0, -1)].mesh; return [m.lo[0] + m.p[0] / 65535 * m.ex[0], m.lo[1] + m.p[1] / 65535 * m.ex[1], m.lo[2] + m.p[2] / 65535 * m.ex[2]]; };

  const fr = new Intl.NumberFormat('fr-FR');
  function tick(t) { // t = secondes depuis le début du plan
    const x = F[c].b[b]; for (const e of x.E) if (!faits.has(e.i) && t >= e.t) { faits.add(e.i); if (typeof e.f === 'function') e.f(S, false); else S.applique(e.f); }
    const M = $('memo'); if (M._) { M.classList.toggle('on', t >= M._.t0); for (const [d, q] of M._.on) d.classList.toggle('on', t >= q); }
    const co = x.corps && t >= x.corps.t0 && t < x.corps.t1; if (co && !faits.has('corps')) { faits.add('corps'); if (!x.liste) S.patient(x.corps.o); } if (!co && S.inc.on) S.patient(null); $('patient').classList.toggle('on', !!co);
    $('champ').classList.toggle('on', !!(x.champ && t >= x.champ.t0)); $('dessin').classList.toggle('on', !!(x.dessin && t >= x.dessin.t0)); $('irm').classList.toggle('on', !!(x.irm && U.irm && t >= x.irm.t0 + 1.2)); if (x.liste) [...$('liste').children].forEach((d, i) => d.classList.toggle('on', t >= x.liste.T[i]));
    const cp = x.compteur && t >= x.compT; $('compteur').classList.toggle('on', !!cp); if (cp) $('compteur').firstElementChild.textContent = fr.format(Math.floor((t - x.compT) * 2e6 / 60)); bh = x.bhT != null && t >= x.bhT;
    const P = T[c].b[b].s; let i = P.length - 1; while (i > 0 && P[i][0] > t + T[c].b[b].t + .05) i--; if (i !== ph) { ph = i; $('sous').textContent = U.regl.sous ? esc(P[i][1]) : ''; }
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
    let t = temps(); const z = saut(t); if (z != null) { if (z >= T[c].d - .1) { if (joue) fini(); return; } horloge = z; if (!sansSon) { try { son.currentTime = z; } catch (e) {} } t = z; }
    if (t < T[c].b[b].t - .4 || (b + 1 < T[c].b.length && t >= T[c].b[b + 1].t - .02)) { const n = trouve(t); if (n !== b) plan(c, n, n !== b + 1); }
    tick(Math.max(0, t - T[c].b[b].t)); if (Math.abs(t - dernier) > .4) { dernier = t; const k = $('prog').children[ordre().indexOf(c)]; if (k) k.firstElementChild.style.width = 100 * avance(c, t) + '%'; }
  }
  function apres() { S.placeEtiquettes(actif && b >= 0 ? Math.max(0, temps() - T[c].b[b].t) : 1e6); bonhomme(actif && bh); }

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
    F, T, charge, quand, champVisuel,
    ouvre(ci, bi) { actif = true; construit(); $('film').hidden = false; va(ci, bi); }, // appelé depuis un geste
    ferme() { jeton++; attente = false; pause(); actif = false; b = -1; bh = false; $('film').hidden = true; for (const k of ['memo', 'patient', 'champ', 'dessin', 'irm', 'compteur', 'bonhomme']) $(k).classList.remove('on'); $('liste').textContent = ''; S.etiquettes([]); S.patient(null); S.net(true); S.videFx(); },
    image, apres, pause, lecture, bascule: () => joue ? pause() : lecture(), pas, get actif() { return actif; }, get joue() { return joue; }, range: () => { if (actif && b >= 0) regleMarges(F[c].b[b]); },
    duree, ordre, plans, suivante, saut, plan, tick, get c() { return c; }, get b() { return b; },
    simule(ci) { J.ferme(); construit(); actif = true; $('accueil').hidden = true; $('film').hidden = false; sansSon = true; joue = true; horloge = 0; dernier = -1; plan(ci, 0, true); },
    // pour les essais : affiche un plan à un instant donné
    essai(ci, bi, t) { construit(); actif = true; $('film').hidden = false; $('carton').classList.remove('on'); plan(ci, bi, true); const x = F[ci].b[bi]; S.vers(x.c, 0); let n = 0; for (const e of x.E) if (t >= e.t) { faits.add(e.i); if (typeof e.f === 'function') e.f(S, true); else S.applique(e.f); n++; } if (S.cam.b) S.vers(S.cam.b, 0); for (const o of S.objs) o.snap(); tick(t); S.inc.vu = S.inc.on; S.pas(.6); if (x.compteur || n) S.pas(.9); for (const o of S.objs) if (!o.libre) o.snap(); horloge = T[ci].b[bi].t + t; sansSon = true; joue = false; icone(); prog(); return x.E.map(e => e.t); }
  };
};
