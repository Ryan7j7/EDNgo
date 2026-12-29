'use strict';
/* Scène partagée par le film et le jeu : modèle, états, caméra, étiquettes, caillots, patient en incrustation.
   Suffixe L = gauche du patient, R = droite. */
window.makeScene = (cv, json, keep) => {
  const { v, clamp, ease, hex, sstep } = E, K = E.decode(json), R = new E.Renderer(cv, keep), O = {}, objs = [];
  const DEF = {
    cortex: { col: '#eebca6', col2: '#7c3a3c', spec: .38, mott: .16 }, calleux: { col: '#f3e6d2', col2: '#a98a74', spec: .3 }, cereb: { col: '#e6ad98', col2: '#70383a', spec: .3, mott: .12 }, tronc: { col: '#efd3bd', col2: '#94705f', spec: .32 },
    caude: { col: '#8fb0ea' }, putamen: { col: '#7f9fe0' }, pallidum: { col: '#7fd3bb' }, thalamus: { col: '#f0c469' }, capsule: { col: '#f1ece4', col2: '#a59a90' }, hippo: { col: '#d58ad6' }, amygdale: { col: '#c86a8a' },
    nerfopt: { col: '#f0dc9a' }, chiasma: { col: '#f0dc9a' }, oeil: { col: '#f6f4ef', spec: .8 }, iris: { col: '#5b8fb8', spec: .5 }, pupille: { col: '#07090d', spec: .9 }, cornee: { col: '#dfeaf5', spec: 1 },
    coque: { col: '#bcd4f0' }, peau: { col: '#c9d9ee' }, corps: { col: '#c9d9ee', doux: 1.5 }, vertebres: { col: '#ece1c9', col2: '#8f7f66', spec: .3 }, gros: { col: '#d2333d', spec: .5, kind: 'artere' }, art: { col: '#d32732', spec: .6, kind: 'artere' }
  };
  const base = n => n.replace(/[LR]$/, '');
  const ajoute = (n, m, o) => { R.upload(m); const x = new E.Obj(n, m, o); x.col0 = (o && o.col) || '#cccccc'; O[n] = x; objs.push(x); return x; };
  for (const n in K) { const b = base(n), o = ajoute(n, K[n], DEF[b] || {}); if (b === 'tronc') o.sided = true; if (b === 'gros' || b === 'vertebres' || b === 'art') o.two = true; if (b === 'art') o.pick = n === 'artR' ? 1 : 0; const cp = { cortex: '#e9dccb', cereb: '#e3cdbd', tronc: '#ead2bd', calleux: '#f4ebdc', caude: '#8fb0ea', putamen: '#7f9fe0', pallidum: '#7fd3bb', thalamus: '#f0c469', capsule: '#fbf7f0', hippo: '#d58ad6', amygdale: '#c86a8a' }[b]; if (cp) { o.cap = hex(cp); o.pri = { capsule: 3, pallidum: 5, thalamus: 4, caude: 4, putamen: 2, calleux: 1 }[b] || 0; } }

  /* ---------- repères ---------- */
  const G = {}; json.groups.forEach((g, i) => G[g] = i + 1);
  const V3 = (m, i) => [m.lo[0] + m.p[i * 3] / 65535 * m.ex[0], m.lo[1] + m.p[i * 3 + 1] / 65535 * m.ex[1], m.lo[2] + m.p[i * 3 + 2] / 65535 * m.ex[2]];
  const cacheA = {}, cacheZ = {};
  function art(g, s) { // sommets d'un groupe d'artères
    const mid = g === 'ACOM' || g === 'BA', k = g + (mid ? '' : s); if (cacheA[k]) return cacheA[k];
    const m = K[mid ? 'artL' : 'art' + s], id = G[g], P = [], D = []; for (let i = 0; i < m.v; i++) if (m.r[i] === id) { P.push(V3(m, i)); D.push(m.d[i] / 64); }
    let lo = 1e9, hi = -1e9; for (const d of D) { if (d < lo) lo = d; if (d > hi) hi = d; } if (g === 'ICA' || g === 'VA') lo = 262;
    return cacheA[k] = { P, D, lo, hi };
  }
  function surArtere(g, s, f) { // point central et rayon à la fraction f du trajet
    const a = art(g, s), T = a.lo + (a.hi - a.lo) * f; let bi = 0, bd = 1e9; for (let i = 0; i < a.D.length; i++) { const d = Math.abs(a.D[i] - T); if (d < bd) { bd = d; bi = i; } }
    let c = [0, 0, 0], n = 0; const q = []; for (let i = 0; i < a.D.length; i++) if (Math.abs(a.D[i] - T) < 4 && v.len(v.sub(a.P[i], a.P[bi])) < .085) { c = v.add(c, a.P[i]); n++; q.push(a.P[i]); } c = v.mul(c, 1 / n);
    return { p: c, r: q.reduce((x, p) => x + v.len(v.sub(p, c)), 0) / n };
  }
  function zone(n, test) { // point de surface au centre d'une région
    const m = K[n]; let c = [0, 0, 0], k = 0; const L = []; for (let i = 0; i < m.v; i++) if (test(m.r[i])) { const p = V3(m, i); c = v.add(c, p); k++; L.push(p); } c = v.mul(c, 1 / k);
    let b = L[0], bd = 1e9; for (const p of L) { const d = v.len(v.sub(p, c)); if (d < bd) { bd = d; b = p; } } return b;
  }
  // « M1L@.3 » artère, « z:L2 » zone fonctionnelle, « t:L1 » territoire, « troncL4 » région du tronc, nom d'objet, ou [x,y,z]
  function pt(a) {
    if (Array.isArray(a)) return a; if (cacheZ[a]) return cacheZ[a]; let m, r;
    if ((m = /^([A-Z0-9]+?)([LR]?)@([\d.]+)$/.exec(a))) r = surArtere(m[1], m[2], +m[3]).p;
    else if ((m = /^z:([LR])(\d)$/.exec(a))) r = zone('cortex' + m[1], x => x >> 3 === +m[2]);
    else if ((m = /^t:([LR])(\d)$/.exec(a))) r = zone('cortex' + m[1], x => (x & 7) === +m[2]);
    else if ((m = /^tronc([LR])(\d)$/.exec(a))) r = zone('tronc', x => (x & 7) === +m[2] && (x > 7) === (m[1] === 'R'));
    else if ((m = /^cereb([LR])(\d)$/.exec(a))) r = zone('cereb' + m[1], x => x === +m[2]);
    else if ((m = /^corps([LR])(\d)$/.exec(a))) r = zone('corps', x => (x & 7) === +m[2] && (x > 7) === (m[1] === 'R'));
    else if (K[a]) r = K[a].center; else throw new Error('repère inconnu : ' + a);
    return cacheZ[a] = r;
  }

  /* ---------- zones du cerveau : peinture par sommet et toucher ---------- */
  const GYR = json.gyri || [], pos = m => { if (m.P) return m.P; const P = m.P = new Float32Array(m.v * 3); for (let i = 0; i < m.v * 3; i++) { const k = i % 3; P[i] = m.lo[k] + m.p[i] / 65535 * m.ex[k]; } return P; };
  // fn(i, x, y, z, region, gyrus) -> [couleur, force] ou null
  function peint(n, fn) { const m = K[n], P = pos(m), d = new Uint8Array(m.v * 4), hx = {}; for (let i = 0; i < m.v; i++) { const c = fn(i, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], m.r ? m.r[i] : 0, m.y ? GYR[m.y[i]] : ''); if (!c) continue; const h = hx[c[0]] = hx[c[0]] || hex(c[0]), a = c[1]; d[i * 4] = h[0] * a * 255; d[i * 4 + 1] = h[1] * a * 255; d[i * 4 + 2] = h[2] * a * 255; d[i * 4 + 3] = a * 255; } R.peindre(m, d); }
  const normale = (m, i) => { let x = m.q[i * 2] / 127, y = m.q[i * 2 + 1] / 127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } return v.norm([x, y, z]); };
  // point de surface au centre d'une zone, du côté qui regarde vers dir
  function centre(n, test, dir) {
    const m = K[n], P = pos(m), L = []; let c = [0, 0, 0]; for (let i = 0; i < m.v; i++) { if (!test({ r: m.r ? m.r[i] : 0, g: m.y ? GYR[m.y[i]] : '' })) continue; if (dir && v.dot(normale(m, i), dir) < .3) continue; const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; L.push(p); c = v.add(c, p); }
    if (!L.length) return dir ? centre(n, test) : m.center; c = v.mul(c, 1 / L.length); let b = L[0], bd = 1e9; const u = dir && v.norm(dir);
    for (const p of L) { const q = v.sub(p, c); let d = v.len(q); if (u) { const h = v.dot(q, u); d = Math.sqrt(Math.max(0, d * d - h * h)) - h * .8; } if (d < bd) { bd = d; b = p; } } return b; // au milieu de la zone, mais en surface plutôt qu'au fond d'un sillon
  }
  // point touché sur un ensemble d'objets : rayon contre triangles
  function rayon(px, py, L) {
    const c = C, t2 = Math.tan(FOV / 2), dx = (px / W * 2 - 1 + c.dec[0]) * t2 * W / H, dy = (1 - py / H * 2 + c.dec[1]) * t2, o = c.eye, d = v.norm([0, 1, 2].map(k => c.x[k] * dx + c.y[k] * dy - c.z[k])); let best = null, bt = 1e9;
    for (const n of L) { const ob = O[n], m = K[n]; if (!m || ob.cur.op < .12) continue; const P = pos(m), I = m.i;
      for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, e = I[k + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[e] - ax, e2y = P[e + 1] - ay, e2z = P[e + 2] - az, hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (det < 1e-12) continue; const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (w < 0 || u + w > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > .02 && t < bt) { bt = t; best = { n, i: u + w < .5 ? I[k] : u > w ? I[k + 1] : I[k + 2] }; } } }
    if (!best) return null; best.p = v.add(o, v.mul(d, bt)); const m = K[best.n]; best.r = m.r ? m.r[best.i] : 0; best.g = m.y ? GYR[m.y[best.i]] : ''; return best;
  }

  /* ---------- coupe horizontale, vue par en dessous comme au scanner ---------- */
  const NIVC = -.05; let cpv = -1, cpc = -1; const coupe = (on, sec) => { cpv = on ? NIVC : -1; if (sec) cpc = cpv; };
  const pasCoupe = dt => { if (cpc !== cpv) { const d = cpv - cpc, q = dt * (1.1 + Math.abs(d) * 1.4); cpc = Math.abs(d) <= q ? cpv : cpc + Math.sign(d) * q; } R.coupe = cpc <= -.99 ? null : [0, -1, 0, -cpc]; };
  const contient = (n, p) => { const m = K[n], P = pos(m), I = m.i; let c = 0; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, e = I[k + 2] * 3, ax = P[a] - p[0], az = P[a + 2] - p[2], bx = P[b] - p[0], bz = P[b + 2] - p[2], ex = P[e] - p[0], ez = P[e + 2] - p[2], u = bx * ez - ex * bz, w = ex * az - ax * ez, t = ax * bz - bx * az; if ((u < 0 || w < 0 || t < 0) && (u > 0 || w > 0 || t > 0)) continue; const s = u + w + t; if (!s) continue; if ((u * P[a + 1] + w * P[b + 1] + t * P[e + 1]) / s > p[1]) c += s > 0 ? 1 : -1; } return c !== 0; };
  function surCoupe(px, py, L) { // ce qui est coupé sous le doigt
    const t2 = Math.tan(FOV / 2), dx = (px / W * 2 - 1 + C.dec[0]) * t2 * W / H, dy = (1 - py / H * 2 + C.dec[1]) * t2, o = C.eye, d = v.norm([0, 1, 2].map(k => C.x[k] * dx + C.y[k] * dy - C.z[k])); if (d[1] < .05) return null; const p = v.add(o, v.mul(d, (NIVC - o[1]) / d[1]));
    for (const n of L) if (contient(n, p)) return { n, i: 0, p, r: 0, g: '' }; const n = p[0] > 0 ? 'cortexL' : 'cortexR', m = K[n], P = pos(m); let b = 0, bd = .03; for (let i = 0; i < m.v; i++) { const q = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2; if (q < bd) { bd = q; b = i + 1; } } return b ? { n, i: b - 1, p, r: m.r[b - 1], g: GYR[m.y[b - 1]] } : null;
  }
  const centreCoupe = n => { const m = K[n], P = pos(m), L = []; let c = [0, 0, 0]; for (let i = 0; i < m.v; i++) if (Math.abs(P[i * 3 + 1] - NIVC) < .02) { const p = [P[i * 3], NIVC, P[i * 3 + 2]]; L.push(p); c = v.add(c, p); } if (!L.length) return m.center; c = v.mul(c, 1 / L.length); if (contient(n, c)) return c; let b = L[0], bd = 9; for (const p of L) { const d = v.len(v.sub(p, c)); if (d < bd) { bd = d; b = p; } } return b; };

  /* ---------- objets ajoutés : yeux, nerf III, voie motrice, caillots, anévrismes ---------- */
  const EY = { L: K.oeilL.center, R: K.oeilR.center }, rOeil = K.oeilL.ex[0] / 2;
  const calotte = (c, r, h) => { const P = [], N = [], I = [], n = 28, m = 12; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const el = Math.PI / 2 - (Math.PI / 2 - h) * (j / m), az = -1.75 + 3.5 * i / n, d = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; P.push(...v.add(c, v.mul(d, r))); N.push(...d); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } return E.fromFloat('pau', P, N, I); };
  for (const s of 'LR') {
    const p = ajoute('paupiere' + s, calotte(EY[s], rOeil * 1.05, .30), { col: '#e9b9a2', col2: '#b98270', spec: .25, piv: EY[s] }); p.two = true;
    for (const n of ['iris', 'pupille', 'cornee', 'oeil']) O[n + s].piv = EY[s];
  }
  const caillots = [0, 1, 2].map(i => { const o = ajoute('caillot' + i, i ? O.caillot0.mesh : E.sphere(16, .16), { col: '#4a0d18', col2: '#22060c', spec: .55, rate: 5 }); o.libre = true; return o; });
  const anev = [0, 1, 2].map(i => { const o = ajoute('anevrisme' + i, i ? O.anevrisme0.mesh : E.sphere(18, .03), { col: '#e2323c', spec: .75, rate: 2.4 }); o.libre = true; return o; });
  { // nerf III : sort du mésencéphale entre cérébrale postérieure et cérébelleuse supérieure, longe la communicante postérieure
    for (const s of 'LR') { const k = s === 'L' ? 1 : -1, pc = surArtere('PCOM', s, .5).p, a = surArtere('P1', s, .5).p; const m = E.tube('nerf3', [[k * .035, a[1] - .035, a[2] - .03], [k * .07, a[1] - .05, a[2] + .03], [pc[0] + k * .035, pc[1] - .045, pc[2] - .01], [k * .14, -.33, .40], [EY[s][0] * .75, -.36, .52], [EY[s][0], -.35, .66]], .0105, { k: 10 }); ajoute('nerf3' + s, m, { col: '#ffe08a', spec: .35, kind: 'artere' }); }
  }
  { // voie motrice : cortex > capsule interne > avant du tronc > croisement dans le bulbe > moelle
    const cap = pt('capsuleL'), by = K.tronc.lo[1];
    for (const s of 'LR') {
      const k = s === 'L' ? 1 : -1, c = [Math.abs(cap[0]) * k, cap[1], cap[2]], bas = [[c[0], c[1], c[2] - .02], [k * .12, -.20, .02], [k * .07, -.42, .10], [k * .045, -.62, .02], [k * .02, -.80, -.06], [-k * .035, -.92, -.10], [-k * .045, by - .15, -.13]];
      const dep = { jambe: pt('z:' + s + '1'), bras: pt('z:' + s + '2'), visage: pt('z:' + s + '3') };
      for (const n in dep) { const p = dep[n], q = v.lerp(p, c, .5); const pts = [v.lerp(p, c, .06), [q[0], q[1] + .06, q[2]], ...bas.map((b, i) => [b[0] + (n === 'jambe' ? .012 : n === 'visage' ? -.012 : 0) * (i < 4 ? 1 : .3), b[1], b[2] + (n === 'jambe' ? -.018 : n === 'visage' ? .018 : 0)])]; const m = E.tube('fib', n === 'visage' ? pts.slice(0, 6) : pts, .0085, { k: 8 }); ajoute('fibre_' + n + s, m, { col: '#ffd76a', spec: .3, kind: 'artere' }); }
      // suite dans le corps, du côté opposé
      const kk = -k, y0 = by - .15; ajoute('moelle_bras' + s, E.tube('mb', [[kk * .045, y0, -.13], [kk * .05, -2.2, -.3], [kk * .30, -2.75, -.35], [kk * 1.6, -3.1, -.25], [kk * 2.1, -4.6, -.2], [kk * 2.45, -6.3, .2], [kk * 2.75, -7.9, .5]], .055, { k: 8 }), { col: '#ffd76a', spec: .3, kind: 'artere' });
      ajoute('moelle_jambe' + s, E.tube('mj', [[kk * .03, y0, -.15], [kk * .05, -3, -.5], [kk * .06, -5.4, -.55], [kk * .35, -7.0, -.45], [kk * .85, -8.6, -.2], [kk * .82, -11.4, -.1], [kk * .75, -14.6, .1]], .055, { k: 8 }), { col: '#ffd76a', spec: .3, kind: 'artere' });
    }
  }

  { // faisceau arqué : de Wernicke à Broca, en contournant le sillon latéral par l'arrière
    const w = pt('z:L5'), b = pt('z:L4'), m = centre('cortexL', x => x.g === 'smg', [1, 0, 0]), f = pt('z:L3'), d = (p, k) => [p[0] - k, p[1], p[2]];
    ajoute('arque', E.tube('arque', [d(w, .06), [m[0] - .13, (w[1] + m[1]) / 2, Math.min(w[2], m[2]) - .05], d(m, .13), [f[0] - .15, m[1] - .02, (m[2] + f[2]) / 2], [f[0] - .15, (f[1] + b[1]) / 2 + .04, (f[2] + b[2]) / 2], d(b, .06)], .017, { k: 12, seg: 16 }), { col: '#ffe08a', spec: .35, kind: 'artere' });
  }

  /* ---------- états ---------- */
  const ZERO = () => ({ op: 0, glass: 0, emis: [0, 0, 0], off: [0, 0, 0], scl: 1, bord: 0, rot: [0, 0], peint: 0, ter: {}, fon: {}, g: {}, flux: {}, vis: {}, bornes: {}, min: 0, fade: [-99, -98], bordW: 1.6, bordC: '#ffffff' });
  const noms = {}; for (const n in O) { (noms[base(n)] = noms[base(n)] || []).push(n); noms[n] = noms[n] || [n]; }
  const cible = k => k.split(',').flatMap(x => { const l = noms[x]; if (!l) throw new Error('objet inconnu : ' + x); return l; });
  function applique(st) { for (const k in st) for (const n of cible(k)) O[n].put(st[k]); }
  function etat(st, sec) { for (const o of objs) if (!o.libre) { o.put(ZERO()); o.put({ col: o.col0 }); if (o.kind === 'artere') o.put({ rev: 1e4 }); } applique(st); if (sec) for (const o of objs) o.snap(); }
  function caillot(i, spec, o = {}) { // spec : [groupe, côté, fraction] ou null
    const c = caillots[i]; if (!spec) { c.put({ scl: .0001, op: 0 }); if (o.sec) c.snap(); c.ou = null; return; }
    const q = surArtere(spec[0], spec[1], spec[2]), r = o.r || Math.max(q.r * (o.k || 1.5), .014); c.put({ off: q.p, scl: r, op: 1 }); c.cur.off = q.p.slice(); if (o.sec) c.snap(); else { c.cur.scl = r * .05; c.cur.op = 1; } c.ou = q.p; c.ne = o.sec ? -9 : temps; c.ray = r;
  }
  function anevrisme(i, p, r, sec) { const c = anev[i]; if (!p) { c.put({ scl: .0001, op: 0 }); if (sec) c.snap(); return; } c.put({ off: p, scl: r, op: 1 }); c.cur.off = p.slice(); if (sec) c.snap(); else { c.cur.scl = r * .05; c.cur.op = 1; } }
  const net = sec => { [0, 1, 2].forEach(i => { caillot(i, null, { sec }); anevrisme(i, null, 0, sec); }); };
  net(true);

  /* ---------- caméra : t cible, r rayon à montrer, y lacet, p tangage ---------- */
  const FOV = .72; let W = 0, H = 0, dpr = 1, temps = 0;
  const cam = { cur: { t: [0, 0, 0], r: 1, y: .5, p: .1 }, a: null, b: null, k: 0, T: 1, uy: 0, up: 0, uz: 0, vy: 0, vp: 0, derive: 0 };
  const mg = { haut: 0, bas: 0, gauche: 0, droite: 0 }, mgT = { ...mg };
  const court = (a, b) => { let d = (b - a) % 6.28318531; if (d > Math.PI) d -= 6.28318531; if (d < -Math.PI) d += 6.28318531; return a + d; };
  function vers(q, T = 2.4) { q = { t: pt(q.t), r: q.rl && W > H ? q.rl : q.r, y: q.y, p: q.p }; if (T <= 0) { cam.cur = { ...q, t: q.t.slice() }; cam.b = null; return; } cam.a = { ...cam.cur, t: cam.cur.t.slice() }; cam.b = { ...q, y: court(cam.cur.y, q.y) }; cam.k = 0; cam.T = T; }
  function marges(o, sec) { Object.assign(mgT, o); if (sec) Object.assign(mg, mgT); }
  let C = null;
  function camera(dt, doux) {
    const km = 1 - Math.exp(-dt * 6); for (const k in mg) mg[k] += (mgT[k] - mg[k]) * km;
    if (cam.b) { cam.k += dt; const e = ease(clamp(cam.k / cam.T, 0, 1)), a = cam.a, b = cam.b, c = cam.cur; c.t = v.lerp(a.t, b.t, e); c.r = Math.exp(Math.log(a.r) + (Math.log(b.r) - Math.log(a.r)) * e); c.y = a.y + (b.y - a.y) * e; c.p = a.p + (b.p - a.p) * e; if (cam.k >= cam.T) cam.b = null; }
    else if (cam.derive) cam.cur.y += dt * cam.derive;
    if (doux) { const k = Math.exp(-dt * 1.5); cam.uy *= k; cam.up *= k; cam.uz *= k; }
    const f = Math.exp(-dt * 3.2); if (Math.abs(cam.vy) + Math.abs(cam.vp) > .002) { cam.uy += cam.vy * dt; cam.up += cam.vp * dt; cam.vy *= f; cam.vp *= f; }
    const c = cam.cur, pit = clamp(c.p + cam.up, -1.5706, 1.5706); cam.up = pit - c.p;
    const wf = Math.max(80, W - mg.gauche - mg.droite), hf = Math.max(80, H - mg.haut - mg.bas), eff = Math.pow(Math.min(wf, hf), .82) * Math.pow(Math.max(wf, hf), .18), d = c.r * H / (Math.tan(FOV / 2) * eff) * Math.exp(cam.uz);
    C = E.camera(c.t, d, c.y + cam.uy, pit, W, H, { top: mg.haut, bot: mg.bas, left: mg.gauche, right: mg.droite, fov: FOV }); C.d = d; return C;
  }
  const tourne = (dx, dy) => { cam.uy -= dx * .0062; cam.up += dy * .0062; };
  const zoom = k => { cam.uz = clamp(cam.uz + k, -1.5, .9); };
  // rend permanents les gestes du doigt (jeu)
  const fixe = () => { cam.cur.y += cam.uy; cam.cur.p = clamp(cam.cur.p + cam.up, -1.5706, 1.5706); cam.cur.r *= Math.exp(cam.uz); cam.uy = cam.up = cam.uz = 0; };
  const proj = p => { const q = E.M.xf(C.VP, p); return q[3] <= .02 ? null : [(q[0] / q[3] * .5 + .5) * W, (.5 - q[1] / q[3] * .5) * H]; };

  /* ---------- patient en incrustation ---------- */
  const inc = { on: 0, vu: 0, rect: [0, 0, 100, 200], y: .28, lesion: null };
  const CORPS = O.corps; let incObj = null; { const o = new E.Obj('corpsInc', CORPS.mesh, DEF.corps); o.rate = 3; incObj = o; }
  // map : {i1:'#..', o2:…, b3:…} avec s = côté de l'artère ('G'/'D')
  function teinteCorps(map, s) { const t = {}, op = s === 'G' ? 'D' : 'G'; for (const k in map || {}) { const c = map[k] === 'noir' ? '#05060a' : map[k] === 'horner' ? '#b98cff' : map[k], a = .96, n = k[1]; if (k[0] === 'b') t[n] = [c, a]; else t[n + (k[0] === 'i' ? s : op)] = [c, a]; } return t; }
  function patient(o) { if (!o) { inc.on = 0; return; } inc.on = 1; incObj.put({ op: .95, glass: 1, ter: o.ter || {} }); inc.lesion = o.lesion || null; if (o.sec) { incObj.snap(); inc.vu = 1; } }

  /* ---------- effets lumineux ---------- */
  let fx = []; const P0 = [];
  const effet = fn => { const e = { fn, t0: temps }; fx.push(e); return e; };
  const videFx = () => { fx = []; };
  const lueur = (p, c, a, s) => { R.point(p, c, a, s); };
  function parcours(etapes) { // suite de points le long d'artères : [['ICA','R',.7,1],['A1','R',0,1]…]
    const out = []; for (const [g, s, a, b] of etapes) { const n = 9; for (let i = 0; i <= n; i++) { const q = surArtere(g, s, a + (b - a) * i / n).p; if (!out.length || v.len(v.sub(q, out[out.length - 1])) > .012) out.push(q); } }
    let l = [0]; for (let i = 1; i < out.length; i++) l.push(l[i - 1] + v.len(v.sub(out[i], out[i - 1]))); return { p: out, l, L: l[l.length - 1] };
  }
  const sur = (c, d) => { let i = 1; while (i < c.l.length - 1 && c.l[i] < d) i++; const u = clamp((d - c.l[i - 1]) / (c.l[i] - c.l[i - 1] || 1), 0, 1); return v.lerp(c.p[i - 1], c.p[i], u); };
  function courant(c, o = {}) { const col = hex(o.c || '#ffd2c0'), n = o.n || 16; return effet(t => { for (let i = 0; i < n; i++) { const u = ((t * (o.v || .16) / c.L + i / n) % 1), k = Math.sin(Math.PI * u) * Math.min(1, t * 1.2); const p = sur(c, u * c.L); R.point(p, col, .8 * k, o.s || .035); R.point(p, [1, 1, 1], .7 * k, (o.s || .035) * .35); } }); }
  const choc = (p, c) => effet(t => { const u = t / 1.1; if (u > 1) return; const col = hex(c || '#ff9a5c'); R.point(p, col, (1 - u) * 1.1, .05 + .22 * u); R.point(p, [1, 1, 1], (1 - u) * (1 - u), .06); });

  /* ---------- étiquettes ---------- */
  let labs = [], racine = null, traits = null, haut = 60, bas = 150; const NS = 'http://www.w3.org/2000/svg';
  function calques(a, b) { racine = a; traits = b; }
  function etiquettes(list) {
    const garde = []; list = list || [];
    labs.forEach(l => { const n = list.find(x => x.t === l.d.t); if (n && !l.mort) { l.d = n; garde.push(l); } else { l.mort = true; l.el.classList.remove('on'); l.g.classList.remove('on'); setTimeout(() => { l.el.remove(); l.g.remove(); }, 420); } });
    list.forEach(d => {
      if (garde.find(l => l.d === d)) return; const el = document.createElement('div'); el.className = 'lab' + (d.cl ? ' ' + d.cl : ''); if (d.c) { const i = document.createElement('i'); i.style.background = d.c; el.append(i); } const tx = document.createElement('span'); tx.textContent = d.t; el.append(tx);
      const g = document.createElementNS(NS, 'g'), ln = document.createElementNS(NS, 'path'), ci = document.createElementNS(NS, 'circle'); ci.setAttribute('r', 3.5); ci.setAttribute('fill', d.c || '#fff'); if (d.cl === 'rep' || d.cl === 'sur') g.style.display = 'none'; g.append(ln, ci); racine.append(el); traits.append(g); garde.push({ d, el, g, ln, ci, w: 0, h: 0 });
    }); labs = garde;
  }
  function placeEtiquettes(bt) {
    const boites = [], gap = clamp(W * .055, 20, 60), t0 = haut + 4, b0 = H - bas - 4;
    for (const l of labs) {
      const d = l.d, p3 = pt(d.a), s = proj(p3), on = s && (d.d == null || bt >= d.d) && (d.f == null || bt < d.f) && s[0] > -40 && s[0] < W + 40 && (!d.n || v.dot(d.n, v.norm(v.sub(C.eye, p3))) > .12); l.el.classList.toggle('on', !!on); l.g.classList.toggle('on', !!on); l.s = s; if (!on) continue;
      if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
      if (d.cl === 'sur') { l.el.style.transform = `translate(${clamp(s[0] - l.w / 2, 4, W - 4 - l.w).toFixed(1)}px,${clamp(s[1] - l.h / 2, t0 - 4, b0 - l.h + 4).toFixed(1)}px)`; continue; }
      const sd = d.s || 1; let x = sd > 0 ? s[0] + gap * (d.g || 1) : s[0] - gap * (d.g || 1) - l.w; x = clamp(x, 8, W - 8 - l.w); l.x = x; l.y = clamp(s[1] + (d.y || 0) * H - l.h / 2, t0, b0 - l.h); boites.push(l);
    }
    boites.sort((a, b) => a.y - b.y);
    for (let n = 0; n < 3; n++) for (let i = 1; i < boites.length; i++) for (let j = 0; j < i; j++) { const a = boites[j], b = boites[i]; if (b.x < a.x + a.w + 4 && b.x + b.w + 4 > a.x && b.y < a.y + a.h + 6) b.y = Math.min(a.y + a.h + 6, b0 - b.h); }
    for (const l of boites) {
      l.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; const my = l.y + l.h / 2, mx = l.x > l.s[0] ? l.x : l.x + l.w < l.s[0] ? l.x + l.w : l.s[0], ey = mx === l.s[0] ? (l.y > l.s[1] ? l.y : l.y + l.h) : my;
      l.ln.setAttribute('d', `M${l.s[0].toFixed(1)} ${l.s[1].toFixed(1)}L${mx.toFixed(1)} ${ey.toFixed(1)}`); l.ci.setAttribute('cx', l.s[0]); l.ci.setAttribute('cy', l.s[1]);
    }
  }

  const camPas = dt => { camera(dt, true); };
  /* ---------- image ---------- */
  function taille(w, h, d) { W = w; H = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  function pas(dt) { temps += dt; pasCoupe(dt); for (const o of objs) o.step(dt); incObj.step(dt); inc.vu += (inc.on - inc.vu) * (1 - Math.exp(-dt * 5)); }
  function dessine(dt, doux) {
    camera(dt, doux); for (const e of fx) e.fn(temps - e.t0);
    for (const c of caillots) if (c.ou && temps - c.ne < 1.4) { const u = (temps - c.ne) / 1.4; R.point(c.ou, [1, .55, .3], (1 - u) * .9, c.ray * (3 + 9 * u)); }
    R.render(objs, C, temps);
    if (inc.vu > .02) {
      const [x, y, w, h] = inc.rect; const c2 = E.camera([0, -7.35, 0], 9.0 * 2 / (2 * Math.tan(.18)), inc.y, .02, w, h, { fov: .36 });
      const op = incObj.cur.op; incObj.cur.op = op * inc.vu; if (inc.lesion) { R.point(inc.lesion, [1, .45, .2], 1.0 * inc.vu * (.75 + .25 * Math.sin(temps * 4)), 1.5); R.point(inc.lesion, [1, .9, .8], .8 * inc.vu, .5); }
      R.render([incObj], c2, temps, [x * dpr, y * dpr, w * dpr, h * dpr]); incObj.cur.op = op;
    }
  }
  const choisir = (x, y, ok) => R.pick(objs, C, x * dpr, y * dpr, cv.width, cv.height, ok);

  return { R, O, K, G, objs, EY, pt, surArtere, art, etat, applique, caillot, anevrisme, net, vers, marges, mg, cam, tourne, zoom, fixe, proj, patient, teinteCorps, inc, effet, videFx, lueur, parcours, sur, courant, choc, calques, etiquettes, placeEtiquettes, zones: (a, b) => { haut = a; bas = b; }, taille, pas, camPas, dessine, peint, rayon, coupe, surCoupe, centreCoupe, get coupee() { return cpv > -1; }, centre, pos, GYR, choisir, noms, get C() { return C; }, get W() { return W; }, get H() { return H; }, get t() { return temps; }, get labs() { return labs; } };
};
