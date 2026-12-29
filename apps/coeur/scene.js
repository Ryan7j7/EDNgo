'use strict';
/* La scène : le coeur qui bat, ses artères, et le patient sur son brancard.
   Repère : x > 0 = côté GAUCHE du patient, y vers le haut, z vers l'avant, unité 10 cm. */
window.makeScene = (cv, jc, jp, keep) => {
  const { v, clamp, ease, hex, sstep } = E, B = E.octets(jc.b64), K = E.decode(jc, B), B2 = E.octets(jp.b64), K2 = E.decode(jp, B2), R = new E.Renderer(cv, keep), O = {}, objs = [];
  const PEAU = '#d9ab90', PEAU2 = '#8f5a47';
  const DEF = {
    ventr: { col: '#b2473f', col2: '#4d1210', spec: .55, mott: .2, rim: .8, order: 4, rate: 4 }, dedans: { col: '#8c2f2b', col2: '#3d0f0e', spec: .3, order: 3 }, og: { col: '#b0564e', col2: '#52201c', spec: .45, mott: .16, order: 4 }, od: { col: '#a95149', col2: '#4c1d1a', spec: .45, mott: .16, order: 4 }, aorte: { col: '#cf4a42', col2: '#6b1b17', spec: .5, order: 3 }, pulm: { col: '#5876bd', col2: '#22335f', spec: .5, order: 3 }, vcs: { col: '#4f69ad', col2: '#1f2d57', spec: .5, order: 3 }, vci: { col: '#4f69ad', col2: '#1f2d57', spec: .5, order: 3 }, vp: { col: '#bf4b43', col2: '#5f1a16', spec: .5, order: 3 },
    peau: { col: PEAU, col2: PEAU2, spec: .15, mott: .05, peau: 1, rim: .62, order: 30, rate: 4 }, short: { col: '#2b4a80', col2: '#101d36', spec: .06, rim: .8, order: 29 }, cheveux: { col: '#3a271b', col2: '#120b07', spec: .22, order: 31 }, oreilles: { col: PEAU, col2: PEAU2, spec: .15, rim: .6, peau: 1, order: 30 }, sourcils: { col: '#3a271b', spec: .05, order: 31 }, levres: { col: '#b9685c', col2: '#6d2f2a', spec: .34, peau: 1, order: 31 },
    oeil: { col: '#f4f1ea', spec: .7, order: 28 }, iris: { col: '#4f7a93', spec: .5, order: 28 }, pupille: { col: '#07090d', spec: .9, order: 28 }, os: { col: '#e9dfc8', col2: '#8f8064', spec: .24, order: .5 }
  };
  const base = n => /[^A-Z][LR]$/.test(n) ? n.slice(0, -1) : n, ajoute = (n, m, o) => { R.upload(m); const x = new E.Obj(n, m, o); x.col0 = o.col || '#cccccc'; O[n] = x; objs.push(x); return x; };
  for (const m of [K.ventr, K.dedans, K.aorte, K2.peau]) { m.c = new Uint8Array(m.v * 4); m.d = new Uint8Array(m.v * 4); m.k = new Uint8Array(m.v).fill(255); }
  for (const n in K2) ajoute(n, K2[n], DEF[base(n)] || DEF[n] || {}); const H = window.makeCorps(jp, K2, R), JI = H.IX, TX = JI.thorax;
  for (const n in K) { K[n].jt = TX; ajoute(n, K[n], DEF[n]); } Object.assign(K, K2);
  for (const n of ['peau', 'levres']) O[n].visage = true; for (const n of ['peau', 'short', 'oreilles', 'sourcils', 'cheveux', 'aorte', 'pulm', 'vcs', 'vci', 'vp', 'og', 'od', 'ventr']) O[n].two = true;

  /* ---------- battement ---------- */
  const bs = jc.rep.base, ap = jc.rep.apex, LG = v.len(v.sub(ap, bs)), AX = v.norm(v.sub(ap, bs)); R.ba.set([...bs, LG, ...AX, 0, 0, 0, .16, .075], 0);
  O.ventr.ki = O.dedans.ki = 1; for (const n of ['og', 'od']) { O[n].ki = 2; O[n].ctr = K[n].center; } for (const n of ['aorte', 'pulm', 'vcs', 'vci', 'vp']) O[n].ki = 3;
  // même calcul que sur la carte graphique, pour poser étiquettes et lumières ; c : force de contraction locale (1 normale, 0 immobile)
  function bat(m, c = 1) { const b = R.ba, r = v.sub(m, bs), t = v.dot(r, AX), y = clamp(t / LG, 0, 1.15), s = b[8] * c, q = v.sub(r, v.mul(AX, t)), k = 1 - s * (.035 + .145 * sstep(0, .45, y)), a = b[10] * s * y, ca = Math.cos(a), sa = Math.sin(a), q2 = v.mul(v.add(v.mul(q, ca), v.mul(v.cross(AX, q), sa)), k); return v.add(bs, v.add(v.mul(AX, t + b[11] * LG * b[7] * (1 - Math.min(1, y))), q2)); }

  /* ---------- coronaires ---------- */
  const co = jc.cor, u16 = new Uint16Array(B.slice(co.p[0], co.p[0] + co.p[1]).buffer), LIG = co.L.map((l, i) => ({ ...l, i, X: Array.from({ length: l.n }, (_, k) => [0, 1, 2].map(q => co.lo[q] + u16[(l.a + k) * 3 + q] / 65535 * co.ex[q])), c: new Float32Array(l.n).fill(1), e: [] })); LIG.forEach(l => { if (l.p) LIG[l.p[0]].e.push([l.i, l.p[1]]); });
  LIG.forEach(l => { if (l.p && l.n) { const q = LIG[l.p[0]].X[l.p[1]]; if (v.len(v.sub(q, l.X[0])) > .004) { l.X = [q, ...l.X]; l.r = [l.r[0], ...l.r]; l.n++; l.dec = 1; l.c = new Float32Array(l.n).fill(1); } } if (l.n < 2) { l.X.push(v.add(l.X[0], [.002, 0, 0])); l.r.push(l.r[0]); l.n = 2; l.c = new Float32Array(2).fill(1); } });
  { const P = [], N = [], I = []; for (const l of LIG) { const o = P.length / 3, k = l.r[0] > .012 ? 12 : 9, t = E.tube('', l.X, (q, i) => l.r[i] * 1.12 * (l.e.length ? 1 : 1 - .45 * Math.pow(q, 5)), { k, brut: true, bouts: true }); l.va = o; l.k = k; for (const x of t.P) P.push(x); for (const x of t.N) N.push(x); for (const x of t.I) I.push(x + o); l.vb = P.length / 3; }
    const m = E.fromFloat('cor', P, N, I); m.c = new Uint8Array(m.v * 4); m.k = new Uint8Array(m.v).fill(255); m.r = new Uint8Array(m.v); LIG.forEach(l => m.r.fill(l.i + 1, l.va, l.vb)); m.jt = TX; K.cor = m; ajoute('cor', m, { col: '#ffffff', spec: .55, fil: true, order: 5, rate: 5 }); O.cor.ki = 1; }
  // graisse : le long des gros troncs et dans le sillon entre oreillettes et ventricules
  for (const n of ['ventr', 'og', 'od']) { const m = K[n], Q = H.repos(m), G = []; for (const l of LIG) { const q = l.r.slice().sort()[l.n >> 1]; if (q > .0078 && !/^SEP/.test(l.g)) for (let i = 0; i < l.n; i += 2) G.push([...l.X[i], q > .012 ? .075 : .036]); } m.d = m.d || new Uint8Array(m.v * 4); m.c = m.c || new Uint8Array(m.v * 4); for (let i = 0; i < m.v; i++) { let w = 0; const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; for (const g of G) { const d = (x - g[0]) ** 2 + (y - g[1]) ** 2 + (z - g[2]) ** 2, e = g[3] * g[3]; if (d < e * 5) w = Math.max(w, Math.exp(-d / e) * (g[3] > .05 ? 1 : .55)); } if (n === 'ventr') { const t = v.dot(v.sub([x, y, z], bs), AX) / LG; w = Math.max(w, .85 * (1 - sstep(-.06, .13, t))); } m.d[i * 4 + 3] = w * 255; } R.maj(m, 'c'); R.maj(m, 'd'); O[n].gras = true; }
  // couleurs : fn(branche, point) -> [couleur, force] ; transition douce
  const NP = LIG.reduce((s, l) => { l.o = s; return s + l.n; }, 0), CC = new Float32Array(NP * 4), CT = new Float32Array(NP * 4), KC = new Float32Array(NP).fill(1), KT = new Float32Array(NP).fill(1); let actif = true;
  function colore(fn, sec) { for (const l of LIG) for (let i = 0; i < l.n; i++) { const c = fn(l, i), o = (l.o + i) * 4; if (!c) { CT[o + 3] = 0; continue; } const h = hex(c[0]); CT.set([...h, c[1]], o); if (CC[o + 3] < .02) CC.set(h, o); } if (sec) CC.set(CT); actif = true; }
  function pasCor(dt) { if (!actif) return; const k = 1 - Math.exp(-dt * 5), c = K.cor.c, kk = K.cor.k; let b = false; for (let i = 0; i < CC.length; i++) { const d = CT[i] - CC[i]; if (Math.abs(d) > .004) { CC[i] += d * k; b = true; } else CC[i] = CT[i]; } for (let i = 0; i < NP; i++) { const d = KT[i] - KC[i]; if (Math.abs(d) > .004) { KC[i] += d * k; b = true; } else KC[i] = KT[i]; }
    for (const l of LIG) { for (let i = 0; i < l.n; i++) { const o = (l.o + i) * 4, a = CC[o + 3] * 255, r = CC[o] * a, g = CC[o + 1] * a, e = CC[o + 2] * a, q = 127.5 + 127.5 * KC[l.o + i]; for (let j = l.va + i * l.k; j < l.va + (i + 1) * l.k; j++) { c[j * 4] = r; c[j * 4 + 1] = g; c[j * 4 + 2] = e; c[j * 4 + 3] = a; kk[j] = q; } } for (const [d, s] of [[l.vb - 2, l.va], [l.vb - 1, l.vb - 3]]) { c.copyWithin(d * 4, s * 4, s * 4 + 4); kk[d] = kk[s]; } } R.maj(K.cor, 'c'); R.maj(K.cor, 'k'); actif = b; }

  /* ---------- occlusion : ce qui est en aval ---------- */
  // aval(b, i) : pour chaque branche, premier point privé de sang (n = aucun)
  function aval(b, i) { const M = new Int16Array(LIG.length).fill(999), va = (q, k) => { if (k >= M[q]) return; M[q] = k; for (const [e, p] of LIG[q].e) if (p + (LIG[q].dec || 0) >= k) va(e, 0); }; va(b, i); return M; }
  const VB = K.ventr.r, VP = K.ventr.y, mortV = M => i => VP[i] + (LIG[VB[i]].dec || 0) >= M[VB[i]];
  const voisins = m => { if (m.adj) return m.adj; const I = m.i, d = new Uint32Array(m.v + 1); for (const i of I) d[i + 1] += 2; for (let i = 0; i < m.v; i++) d[i + 1] += d[i]; const e = new Uint32Array(d[m.v]), p = d.slice(); for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) { const x = I[t + a]; e[p[x]++] = I[t + (a + 1) % 3]; e[p[x]++] = I[t + (a + 2) % 3]; } return m.adj = [d, e]; };
  function peins(n, fn, pal, lisse = 3) { const m = K[n]; let A = new Float32Array(m.v * 8); const [d, e] = voisins(m); for (let i = 0; i < m.v; i++) { const c = fn(i); if (c >= 0) A[i * 8 + c] = 1; } for (let t = 0; t < lisse; t++) { const Z = new Float32Array(A.length); for (let i = 0; i < m.v; i++) { const a = d[i], b = d[i + 1], w = 1 / (b - a + 4); for (let c = 0; c < 8; c++) { let s = A[i * 8 + c] * 4; for (let x = a; x < b; x++) s += A[e[x] * 8 + c]; Z[i * 8 + c] = s * w; } } A = Z; } for (let i = 0; i < m.v; i++) { for (let c = 0; c < 4; c++) m.c[i * 4 + c] = A[i * 8 + c] * 255; for (let c = 0; c < 3; c++) m.d[i * 4 + c] = A[i * 8 + 4 + c] * 255; } R.maj(m, 'c'); R.maj(m, 'd'); if (pal) pal.forEach((h, i) => { if (h) O[n].pal.set(hex(h), i * 3); }); }
  // force de contraction par sommet : fn(i) -> -0,3 (bombe) à 1 (normale) ; adoucie
  const FV = { cur: new Float32Array(K.ventr.v).fill(1), tgt: new Float32Array(K.ventr.v).fill(1), on: false };
  function contracte(fn, sec) { const m = K.ventr, [d, e] = voisins(m); let A = new Float32Array(m.v); for (let i = 0; i < m.v; i++) A[i] = fn(i); for (let t = 0; t < 9; t++) { const Z = new Float32Array(m.v); for (let i = 0; i < m.v; i++) { let s = A[i] * 2, w = 2; for (let x = d[i]; x < d[i + 1]; x++) { s += A[e[x]]; w++; } Z[i] = s / w; } A = Z; } FV.tgt = A; if (sec) FV.cur = A.slice(); FV.on = true; const Q = H.repos(m); LIG.forEach(l => { for (let i = 0; i < l.n; i++) { let b = 0, bd = 9; for (let q = 0; q < m.v; q += 3) { const x = (Q[q * 3] - l.X[i][0]) ** 2 + (Q[q * 3 + 1] - l.X[i][1]) ** 2 + (Q[q * 3 + 2] - l.X[i][2]) ** 2; if (x < bd) { bd = x; b = q; } } KT[l.o + i] = A[b]; } }); if (sec) KC.set(KT); actif = true; }
  function pasForce(dt) { if (!FV.on) return; const k = 1 - Math.exp(-dt * 2.2), a = K.ventr.k; let b = false; for (let i = 0; i < a.length; i++) { const d = FV.tgt[i] - FV.cur[i]; if (Math.abs(d) > .006) { FV.cur[i] += d * k; b = true; } else FV.cur[i] = FV.tgt[i]; a[i] = 127.5 + 127.5 * clamp(FV.cur[i], -1, 1); } R.maj(K.ventr, 'k'); FV.on = b; }

  /* ---------- salle d'urgences ---------- */
  const SA = window.makeSalle({ ajoute, K, H, JI }); SA.lie(O); H.poser('debout', { sec: true });

  /* ---------- paupières et pupilles ---------- */
  const REPOS = -.27, FERME = .56, OE = {}; for (const s of 'LR') {
    const m = K['oeil' + s], c = m.center, r = m.ex[0] / 2 * 1.045, P = [], N = [], I = [], n = 26, q = 10; for (let j = 0; j <= q; j++) for (let i = 0; i <= n; i++) { const el = Math.PI / 2 - (Math.PI / 2 - .30) * (j / q), az = -1.7 + 3.4 * i / n, d = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; P.push(...v.mul(d, r)); N.push(...d); } for (let j = 0; j < q; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
    ajoute('paupiere' + s, E.fromFloat('paup', P, N, I), { col: PEAU, col2: PEAU2, spec: .12, rim: .4, peau: 1, order: 30, two: true }); OE[s] = { c, a: REPOS, aT: REPOS, p: 1, pT: 1 }; { const f = { ...K['pupille' + s] }; f.jt0 = f.jt; f.jt = null; ajoute('fondiris' + s, f, { col: '#3f6379', spec: .3, order: 28 }); } K['pupille' + s].jt0 = K['pupille' + s].jt; K['pupille' + s].jt = null;
  }
  // {G: [fermeture 0..1, taille de la pupille], D: …}
  const yeux = o => { for (const [c, s] of [['G', 'L'], ['D', 'R']]) { OE[s].aT = REPOS + (FERME - REPOS) * o[c][0]; OE[s].pT = o[c][1]; } };
  const cligne = { t: 2, k: 0 };
  function pasYeux(dt) { const k = 1 - Math.exp(-dt * 9), jt = JI.tete * 12, G = R.J; cligne.t -= dt; if (cligne.t < 0) { cligne.k = 1; cligne.t = 2.6 + (temps * 7.3 % 1) * 3; } cligne.k = Math.max(0, cligne.k - dt * 6.5); const cl = Math.sin(Math.PI * Math.min(1, cligne.k));
    for (const s of 'LR') { const o = OE[s]; o.a += (o.aT - o.a) * k; o.p += (o.pT - o.p) * k; const a = Math.max(o.a, REPOS + (FERME - REPOS) * cl), ca = Math.cos(a), sa = Math.sin(a), mul = (M, sc, p, X, Y, Z) => { for (let r = 0; r < 3; r++) { const g = G.subarray(jt + r * 4, jt + r * 4 + 4); M[r * 4] = (g[0] * X[0] + g[1] * X[1] + g[2] * X[2]) * sc; M[r * 4 + 1] = (g[0] * Y[0] + g[1] * Y[1] + g[2] * Y[2]) * sc; M[r * 4 + 2] = (g[0] * Z[0] + g[1] * Z[1] + g[2] * Z[2]) * sc; M[r * 4 + 3] = g[0] * p[0] + g[1] * p[1] + g[2] * p[2] + g[3]; } };
      mul(O['paupiere' + s].M, 1, o.c, [1, 0, 0], [0, ca, sa], [0, -sa, ca]); const pc = K['pupille' + s].center; mul(O['pupille' + s].M, o.p, v.add(v.sub(pc, v.mul(pc, o.p)), [0, 0, .009 * Math.min(1, (1 - o.p) * 4)]), [1, 0, 0], [0, 1, 0], [0, 0, 1]); mul(O['fondiris' + s].M, 1.04, v.sub(v.sub(pc, v.mul(pc, 1.04)), [0, 0, -.0035 * Math.min(1, (1 - o.p) * 4)]), [1, 0, 0], [0, 1, 0], [0, 0, 1]); } }


  /* ---------- états ---------- */
  const ZERO = () => ({ op: 0, glass: 0, emis: [0, 0, 0], peint: 0, fade: [-99, -98] }), noms = {}; for (const n in O) { const b = base(n); (noms[b] = noms[b] || []).push(n); noms[n] = noms[n] || [n]; }
  noms.visage = ['cheveux', 'oreilles', 'sourcils', 'levres', 'oeilL', 'oeilR', 'irisL', 'irisR', 'pupilleL', 'pupilleR', 'fondirisL', 'fondirisR']; noms.coeur = ['ventr', 'og', 'od', 'aorte', 'pulm', 'vcs', 'vci', 'vp']; noms.gros = ['aorte', 'pulm', 'vcs', 'vci', 'vp']; noms.lit = ['matelas', 'dossier', 'oreiller', 'cadre', 'pied', 'roues']; noms.draps = ['drap', 'revers']; noms.perf = ['potence', 'poche', 'tubulure', 'pansement']; noms.scope = ['el_scope', 'el_scopeb', 'fils_scope', 'boitier', 'doigtier', 'brassard']; noms.ecg = ['el_std', 'el_stdb', 'fils_ecg']; noms.ecgsup = ['el_sup', 'el_supb']; noms.salle = SA.noms;
  const cible = k => k.split(',').flatMap(x => { const l = noms[x]; if (!l) throw new Error('objet inconnu : ' + x); return l; });
  function applique(st) { for (const k in st) for (const n of cible(k)) O[n].put(st[k]); }
  function etat(st, sec) { for (const o of objs) if (!o.libre) { o.put(ZERO()); o.put({ col: o.colP || o.col0 }); } applique(st); if (sec) for (const o of objs) o.snap(); }
  // apparence du patient : teint, cheveux
  const TEINT = { clair: ['#d9ab90', '#8f5a47', '#b56c60'], pale: ['#e3b89f', '#9a6450', '#bd7469'], mat: ['#c08a63', '#6f4229', '#96544a'], fonce: ['#8a5a3c', '#43261a', '#6d3a35'], noir: ['#5f3d2b', '#2a1711', '#573230'] }, CHEV = { brun: '#3a271b', noir: '#15110f', chatain: '#6b4a2e', gris: '#9a9ca0', blanc: '#d3d5d8', roux: '#8a4320' };
  function allure(t, c) { const T = TEINT[t] || TEINT.clair; for (const n of ['peau', 'oreilles', 'paupiereL', 'paupiereR']) { O[n].colP = T[0]; O[n].put({ col: T[0] }); O[n].col2 = hex(T[1]); } O.levres.colP = T[2]; O.levres.put({ col: T[2] }); const h = CHEV[c] || CHEV.brun; for (const n of ['cheveux', 'sourcils']) { O[n].colP = h; O[n].put({ col: h }); O[n].col2 = hex(h).map(x => x * .32); } }

  // coins de la bouche : [gauche, droite] en mm vers le haut
  const bouche = [0, 0], boucheT = [0, 0], CB = [[.262, -1.03, 1.04], [-.262, -1.03, 1.04]]; const sourire = (g, d) => { boucheT[0] = g; boucheT[1] = d; };
  function pasBouche(dt) { const k = 1 - Math.exp(-dt * 7); for (let i = 0; i < 2; i++) { bouche[i] += (boucheT[i] - bouche[i]) * k; const a = bouche[i] * .01, s = i ? -1 : 1; R.bo.set([...CB[i], 1 / (2 * .13 * .13)], i * 4); R.bd.set([s * a * .75, a, -Math.abs(a) * .35], i * 3); } }


  /* ---------- caméra : t cible, r rayon à montrer, y lacet, p tangage ---------- */
  const FOV = .62; let W = 0, Ht = 0, dpr = 1, temps = 0;
  const cam = { cur: { t: [0, -8, 0], r: 8, y: .3, p: .05 }, a: null, b: null, k: 0, T: 1, uy: 0, up: 0, uz: 0, vy: 0, vp: 0, derive: 0, pan: [0, 0, 0] };
  const mg = { haut: 0, bas: 0, gauche: 0, droite: 0 }, mgT = { ...mg };
  const court = (a, b) => { let d = (b - a) % 6.28318531; if (d > Math.PI) d -= 6.28318531; if (d < -Math.PI) d += 6.28318531; return a + d; };
  const pt = a => typeof a === 'function' ? a() : a;
  function vers(q, T = 1.6) { q = { t: pt(q.t).slice(), r: q.rl && W > Ht ? q.rl : q.r, y: q.y, p: q.p }; cam.pan = [0, 0, 0]; if (T <= 0) { cam.cur = q; cam.b = null; return; } cam.a = { ...cam.cur, t: cam.cur.t.slice() }; cam.b = { ...q, y: court(cam.cur.y, q.y) }; cam.k = 0; cam.T = T; }
  function marges(o, sec) { Object.assign(mgT, o); if (sec) Object.assign(mg, mgT); }
  let C = null;
  function camera(dt, doux) {
    const km = 1 - Math.exp(-dt * 6); for (const k in mg) mg[k] += (mgT[k] - mg[k]) * km;
    if (cam.b) { cam.k += dt; const e = ease(clamp(cam.k / cam.T, 0, 1)), a = cam.a, b = cam.b, c = cam.cur; c.t = v.lerp(a.t, b.t, e); c.r = Math.exp(Math.log(a.r) + (Math.log(b.r) - Math.log(a.r)) * e); c.y = a.y + (b.y - a.y) * e; c.p = a.p + (b.p - a.p) * e; if (cam.k >= cam.T) cam.b = null; } else if (cam.derive) cam.cur.y += dt * cam.derive;
    if (doux) { const k = Math.exp(-dt * 1.5); cam.uy *= k; cam.up *= k; cam.uz *= k; }
    const f = Math.exp(-dt * 3.2); if (Math.abs(cam.vy) + Math.abs(cam.vp) > .002) { cam.uy += cam.vy * dt; cam.up += cam.vp * dt; cam.vy *= f; cam.vp *= f; }
    const c = cam.cur, pit = clamp(c.p + cam.up, -1.5, 1.5); cam.up = pit - c.p; const wf = Math.max(80, W - mg.gauche - mg.droite), hf = Math.max(80, Ht - mg.haut - mg.bas);
    // r : demi-hauteur utile ; sur un écran étroit, la largeur compte (rapport 0,62)
    const eff = Math.min(hf, wf / .62), d = c.r * Ht / (Math.tan(FOV / 2) * eff) * Math.exp(cam.uz); C = E.camera(v.add(c.t, cam.pan), d, c.y + cam.uy, pit, W, Ht, { top: mg.haut, bot: mg.bas, left: mg.gauche, right: mg.droite, fov: FOV }); C.d = d; return C;
  }
  const tourne = (dx, dy) => { cam.uy -= dx * .0066; cam.up += dy * .0055; }, zoom = k => { cam.uz = clamp(cam.uz + k, -2.4, .8); };
  const glisse = (dx, dy) => { const u = C.d * Math.tan(FOV / 2) * 2 / Ht; cam.pan = v.add(cam.pan, v.add(v.mul(C.x, -dx * u), v.mul(C.y, dy * u))); };
  const fixe = () => { cam.cur.y += cam.uy; cam.cur.p = clamp(cam.cur.p + cam.up, -1.5, 1.5); cam.cur.r *= Math.exp(cam.uz); cam.cur.t = v.add(cam.cur.t, cam.pan); cam.pan = [0, 0, 0]; cam.uy = cam.up = cam.uz = 0; };
  const proj = p => { const q = E.M.xf(C.VP, p); return q[3] <= .02 ? null : [(q[0] / q[3] * .5 + .5) * W, (.5 - q[1] / q[3] * .5) * Ht, q[3]]; };


  /* ---------- toucher ---------- */
  const rai = (px, py) => { const t2 = Math.tan(FOV / 2), dx = (px / W * 2 - 1 + C.dec[0]) * t2 * W / Ht, dy = (1 - py / Ht * 2 + C.dec[1]) * t2; return [C.eye, v.norm([0, 1, 2].map(k => C.x[k] * dx + C.y[k] * dy - C.z[k]))]; };
  function rayon(px, py, L = ['peau', 'short', 'oreilles', 'cheveux'], dos) { // point touché, sur la posture actuelle
    const [o, d] = rai(px, py); let best = null, bt = 1e9; for (const n of L) { const m = K[n]; if (!m) continue; const P = H.pose(m), I = m.i;
      for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, e = I[k + 2] * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], e1x = P[b] - ax, e1y = P[b + 1] - ay, e1z = P[b + 2] - az, e2x = P[e] - ax, e2y = P[e + 1] - ay, e2z = P[e + 2] - az, hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (dos ? Math.abs(det) < 1e-12 : det < 1e-12) continue; const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (w < 0 || u + w > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > .02 && t < bt) { bt = t; best = { n, i: u + w < .5 ? I[k] : u > w ? I[k + 1] : I[k + 2] }; } } }
    if (!best) return null; const m = K[best.n]; best.p = v.add(o, v.mul(d, bt)); best.r = m.r ? m.r[best.i] : 0; best.y = m.y ? m.y[best.i] : 0; best.l = m.l ? m.l[best.i] * 5 : 0; const Q = H.repos(m); best.q = [Q[best.i * 3], Q[best.i * 3 + 1], Q[best.i * 3 + 2]]; best.s = best.q[0] >= 0 ? 'L' : 'R'; return best;
  }

  const choisir = (x, y, ok, R0) => R.pick([[O.ventr, 0], [O.cor, 1]], C, Math.round(x * dpr), Math.round(y * dpr), cv.width, cv.height, ok, R0 || Math.round(16 * dpr));
  // point d'une artère : branche b, fraction t ou numéro de point (i) ; suit le battement et la posture
  const thx = p => H.xf(TX, p), surCor = (b, t) => { const l = LIG[b], x = clamp(t, 0, 1) * (l.n - 1), i = Math.min(l.n - 2, Math.floor(x)), p = v.lerp(l.X[i], l.X[i + 1], x - i); return thx(bat(p, KC[l.o + i])); }, pointCor = (b, i) => { const l = LIG[b], k = clamp(i, 0, l.n - 1); return thx(bat(l.X[k], KC[l.o + k])); };
  const presCor = (b, p) => { let k = 0, d = 9; LIG[b].X.forEach((x, i) => { const q = v.len(v.sub(thx(bat(x)), p)); if (q < d) { d = q; k = i; } }); return k; };
  const surCoeur = i => { const m = K.ventr, Q = H.repos(m); return thx(bat([Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], FV.cur[i])); }, dirCoeur = i => H.vec(TX, H.normale(K.ventr, i));

  /* ---------- effets lumineux ---------- */
  let fx = []; const effet = fn => { const e = { fn, t0: temps }; fx.push(e); return e; }, videFx = () => { fx = []; }, oteFx = e => { fx = fx.filter(x => x !== e); };
  const choc = (p, c, s = .3) => effet(t => { const u = t / .7; if (u > 1) return; const col = hex(c || '#ff9a5c'); R.point(pt(p), col, (1 - u) * 1.1, s * (.3 + u)); R.point(pt(p), [1, 1, 1], (1 - u) * (1 - u), s * .3); });
  const halo = (p, c, s = .3, o = {}) => effet(t => { const k = Math.min(1, t * 2) * (.72 + .28 * Math.sin(t * 4.2)), col = hex(c), q = pt(p); R.point(q, col, .8 * k * (o.a || 1), s); R.point(q, [1, .95, .9], .5 * k * (o.a || 1), s * .32); });
  // sang : grains qui avancent dans les artères ouvertes. M : premier point bouché de chaque branche
  function sang(M, o = {}) { const L = LIG.filter(l => l.n > 6).map(l => ({ l, L: l.X.reduce((s, p, i) => (s.push(i ? s[i - 1] + v.len(v.sub(p, l.X[i - 1])) : 0), s), []) })), col = hex(o.c || '#ffd0c0'), pas = o.pas || .17, V = o.v || .34; return effet(t => { const g = .35 + 1.3 * (1 - R.ba[8]); for (const { l, L: D } of L) { const f = M ? Math.min(l.n - 1, M[l.i]) : l.n - 1, T = D[f] || 0; if (T < .06) continue; for (let d = (phaseSang * V + l.i * .037) % pas; d < T; d += pas) { let i = 1; while (i < l.n - 1 && D[i] < d) i++; const p = v.lerp(l.X[i - 1], l.X[i], clamp((d - D[i - 1]) / (D[i] - D[i - 1] || 1), 0, 1)), s = l.r[i] * 2.6; R.point(thx(bat(p, KC[l.o + i])), col, .5 * Math.min(1, (T - d) * 12 + .2), s); } } }); }
  let phaseSang = 0;
  /* ---------- étiquettes ---------- */
  let labs = [], racine = null, traits = null, haut = 60, bas = 150; const NS = 'http://www.w3.org/2000/svg'; const calques = (a, b) => { racine = a; traits = b; };
  function etiquettes(list) {
    const garde = []; list = list || []; labs.forEach(l => { const n = list.find(x => x.t === l.d.t && (x.k || '') === (l.d.k || '')); if (n && !l.mort) { l.d = n; garde.push(l); } else { l.mort = true; l.el.classList.remove('on'); l.g.classList.remove('on'); setTimeout(() => { l.el.remove(); l.g.remove(); }, 420); } });
    list.forEach(d => {
      if (garde.find(l => l.d === d)) return; const el = document.createElement(d.clic ? 'button' : 'div'); el.className = 'lab' + (d.cl ? ' ' + d.cl : ''); if (d.c) { const i = document.createElement('i'); i.style.background = d.c; el.append(i); } const tx = document.createElement('span'); tx.textContent = d.t; el.append(tx); if (d.clic) { el.onclick = e => { e.stopPropagation(); l.d.clic(); }; if (d.nom) el.setAttribute('aria-label', d.nom); }
      const g = document.createElementNS(NS, 'g'), ln = document.createElementNS(NS, 'path'), ci = document.createElementNS(NS, 'circle'); ci.setAttribute('r', 3.5); ci.setAttribute('fill', d.c || '#fff'); if (/rep|sur|pt/.test(d.cl || '')) g.style.display = 'none'; g.append(ln, ci); racine.append(el); traits.append(g); const l = { d, el, g, ln, ci, w: 0, h: 0 }; garde.push(l);
    }); labs = garde;
  }
  function placeEtiquettes(bt) {
    const boites = [], gap = clamp(W * .05, 18, 56), t0 = haut + 4, b0 = Ht - bas - 4;
    for (const l of labs) {
      const d = l.d, p3 = pt(d.a), s = proj(p3); let on = s && (d.d == null || bt >= d.d) && (d.f == null || bt < d.f) && s[0] > -30 && s[0] < W + 30 && (!d.n || v.dot(pt(d.n), v.norm(v.sub(C.eye, p3))) > (d.nv ?? .05)); if (on && (d.cl || '').includes('pt') && (s[1] < haut - 6 || s[1] > Ht - bas + 6)) on = false; l.el.classList.toggle('on', !!on); l.g.classList.toggle('on', !!on); l.s = s; if (!on) continue; if (!l.w) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
      if (/sur|pt/.test(d.cl || '')) { l.el.style.transform = `translate(${clamp(s[0] - l.w / 2, 2, W - 2 - l.w).toFixed(1)}px,${(d.cl === 'pt' ? s[1] - l.h / 2 : clamp(s[1] - l.h / 2, t0 - 4, b0 - l.h + 4)).toFixed(1)}px)`; continue; }
      const sd = d.s || (s[0] > (W - mg.droite + mg.gauche) / 2 ? 1 : -1); let x = sd > 0 ? s[0] + gap * (d.g || 1) : s[0] - gap * (d.g || 1) - l.w; x = clamp(x, 8 + mg.gauche, W - 8 - l.w - mg.droite); l.x = x; l.y = clamp(s[1] + (d.y || 0) * Ht - l.h / 2, t0, b0 - l.h); boites.push(l);
    }
    boites.sort((a, b) => a.y - b.y); for (let n = 0; n < 4; n++) for (let i = 1; i < boites.length; i++) for (let j = 0; j < i; j++) { const a = boites[j], b = boites[i]; if (b.x < a.x + a.w + 4 && b.x + b.w + 4 > a.x && b.y < a.y + a.h + 6) b.y = Math.min(a.y + a.h + 6, b0 - b.h); }
    for (const l of boites) { l.el.style.transform = `translate(${l.x.toFixed(1)}px,${l.y.toFixed(1)}px)`; const my = l.y + l.h / 2, mx = l.x > l.s[0] ? l.x : l.x + l.w < l.s[0] ? l.x + l.w : l.s[0], ey = mx === l.s[0] ? (l.y > l.s[1] ? l.y : l.y + l.h) : my; l.ln.setAttribute('d', `M${l.s[0].toFixed(1)} ${l.s[1].toFixed(1)}L${mx.toFixed(1)} ${ey.toFixed(1)}`); l.ci.setAttribute('cx', l.s[0]); l.ci.setAttribute('cy', l.s[1]); }
  }


  /* ---------- image ---------- */
  let avant = []; const chaque = fn => { avant.push(fn); return fn; }, oteChaque = fn => { avant = avant.filter(f => f !== fn); };
  let CY = () => ({ s: 0, a: 0 }), global = 1; const cycle = fn => { CY = fn; };
  function taille(w, h, d) { W = w; Ht = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  function pas(dt) { temps += dt; const c = CY(temps, dt); R.ba[8] = c.s; R.ba[9] = c.a; R.ba[7] = c.s * global; phaseSang += dt * (.45 + 1.5 * (1 - c.s)); H.image(dt); for (const f of avant) f(temps, dt); for (const o of objs) o.step(dt); pasCor(dt); pasForce(dt); pasBouche(dt); pasYeux(dt); SA.pas(dt); }
  function dessine(dt, doux) { camera(dt, doux); O.cor.gros = clamp(C.d * .00035 - .0012, 0, .007); for (const e of fx) e.fn(temps - e.t0); R.render(objs, C); }
  colore(() => ['#e0433c', 1], true); pasCor(0); pasForce(0); pasBouche(1); pasYeux(0);
  // objets ajoutés après coup (guide, stent…)
  const enPlus = (n, m, o) => { const x = ajoute(n, m, o); noms[n] = [n]; return x; }, retire = n => { const x = O[n]; if (!x) return; const i = objs.indexOf(x); if (i >= 0) objs.splice(i, 1); delete O[n]; delete noms[n]; };
  return { ajoute: enPlus, retire, SA, R, O, K, H, objs, LIG, JI, noms, bs, ap, AX, LG, bat, thx, aval, mortV, peins, contracte, colore, etat, applique, allure, sourire, yeux, vers, marges, mg, cam, tourne, glisse, zoom, fixe, proj, rayon, choisir, surCor, pointCor, presCor, surCoeur, dirCoeur, effet, videFx, oteFx, choc, halo, sang, calques, etiquettes, placeEtiquettes, zones: (a, b) => { haut = a; bas = b; }, taille, pas, dessine, camera, chaque, oteChaque, cycle, pose: SA.pose, get C() { return C; }, get W() { return W; }, get H2() { return Ht; }, get t() { return temps; }, get labs() { return labs; }, set global(x) { global = x; }, get dpr() { return dpr; } };
};
