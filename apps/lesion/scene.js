'use strict';
/* La scène : patient articulé, table, os, muscles, cerveau, moelle, racines et nerfs, instruments, cartes de la peau, caméra, étiquettes.
   Suffixe L = gauche du patient, R = droite. */
window.makeScene = (cv, json, keep) => {
  const { v, clamp, ease, hex, sstep } = E, B = E.octets(json.b64), K = E.decode(json, B), R = new E.Renderer(cv, keep), O = {}, objs = [], REP = json.rep;
  const PEAU = '#d9ab90', PEAU2 = '#8f5a47';
  const DEF = {
    peau: { col: PEAU, col2: PEAU2, spec: .15, mott: .05, peau: 1, rim: .62, order: 30, rate: 4 }, short: { col: '#2b4a80', col2: '#101d36', spec: .06, rim: .8, order: 29 }, cheveux: { col: '#3a271b', col2: '#120b07', spec: .22, order: 31 }, oreilles: { col: PEAU, col2: PEAU2, spec: .15, rim: .6, peau: 1, order: 30 }, sourcils: { col: '#3a271b', spec: .05, order: 31 }, levres: { col: '#b9685c', col2: '#6d2f2a', spec: .34, peau: 1, order: 31 },
    oeil: { col: '#f4f1ea', spec: .7, order: 28 }, iris: { col: '#4f7a93', spec: .5, order: 28 }, pupille: { col: '#07090d', spec: .9, order: 28 }, cornee: { col: '#dfeaf5', spec: 1, order: 28 },
    os: { col: '#e9dfc8', col2: '#8f8064', spec: .24, order: 6 }, disques: { col: '#9fc0d8', col2: '#55758c', spec: .3, order: 5 }, musL: { col: '#b8443f', col2: '#5a1a1a', spec: .3, order: 8 }, musR: { col: '#b8443f', col2: '#5a1a1a', spec: .3, order: 8 },
    cortex: { col: '#eebca6', col2: '#7c3a3c', spec: .34, mott: .1, order: 4 }, cereb: { col: '#e6ad98', col2: '#70383a', spec: .3, order: 4 }, tronc: { col: '#efd3bd', col2: '#94705f', spec: .32, order: 3 }, capsule: { col: '#f4ecd9', order: 2 }, thalamus: { col: '#f0c469', order: 2 }
  };
  const base = n => /[^A-Z][LR]$/.test(n) && !/^mus/.test(n) ? n.slice(0, -1) : n;
  const ajoute = (n, m, o) => { R.upload(m); const x = new E.Obj(n, m, o); x.col0 = o.col || '#cccccc'; O[n] = x; objs.push(x); return x; };
  for (const n of ['peau', 'short', 'os', 'disques', 'musL', 'musR', 'cortexL', 'cortexR', 'cerebL', 'cerebR', 'tronc']) { const m = K[n]; m.c = new Uint8Array(m.v * 4); m.d = new Uint8Array(m.v * 4); if (n === 'peau' || n === 'short') m.k = new Uint8Array(m.v); }
  for (const n in K) ajoute(n, K[n], DEF[base(n)] || DEF[n] || {});
  for (const n of ['peau', 'levres']) O[n].visage = true; for (const n of ['peau', 'short', 'oreilles', 'sourcils', 'cheveux']) O[n].two = true;
  const H = window.makeCorps(json, K, R), JI = H.IX;

  /* ---------- moelle, racines, nerfs ---------- */
  const lg = json.lignes, u16 = new Uint16Array(B.slice(lg.p[0], lg.p[0] + lg.p[1]).buffer), LJ = B.slice(lg.j[0], lg.j[0] + lg.j[1]), LW = B.slice(lg.w[0], lg.w[0] + lg.w[1]);
  const PT = i => [0, 1, 2].map(k => lg.lo[k] + u16[i * 3 + k] / 65535 * lg.ex[k]), LIG = {}; // nom -> points, poids, rayon
  for (const [nom, a, n, r] of lg.L) LIG[nom] = { nom, n, r, X: Array.from({ length: n }, (_, i) => PT(a + i)), J: LJ.slice(a * 4, (a + n) * 4), W: LW.slice(a * 4, (a + n) * 4) };
  // chaque nerf part vraiment de son tronc : on reprend les derniers points du parent
  for (const [e, q] of [['n_median', 'n_plexbr_moy'], ['n_musculocutane', 'n_plexbr_sup'], ['n_radial', 'n_plexbr_moy'], ['n_axillaire', 'n_plexbr_sup'], ['n_ulnaire', 'n_plexbr_inf'], ['n_cutmedial', 'n_plexbr_inf'], ['n_obturateur', 'n_femoral_rL3'], ['n_cutlat', 'n_femoral_rL2'], ['n_sural', 'n_tibial'], ['n_cutpost', 'n_sciatique']]) for (const c of 'LR') {
    const l = LIG[e + c], m = LIG[q + c]; if (!l || !m) continue; let i = 0, b = 9; m.X.forEach((x, k) => { const d = v.len(v.sub(x, l.X[0])); if (d < b) { b = d; i = k; } }); const a = Math.max(0, i - 3), X = m.X.slice(a, i + 1).map(x => x.slice()), J = [...m.J.slice(a * 4, i * 4 + 4)], W = [...m.W.slice(a * 4, i * 4 + 4)]; X.push(v.lerp(m.X[i], l.X[0], .55)); J.push(...l.J.slice(0, 4)); W.push(...l.W.slice(0, 4)); X.push(...l.X.slice(1)); J.push(...l.J.slice(4)); W.push(...l.W.slice(4)); Object.assign(l, { X, n: X.length, J: new Uint8Array(J), W: new Uint8Array(W) });
  }
  { // moelle : renflements cervical et lombaire, cône terminal
    const m = LIG.moelle, y = n => REP.seg[n][1], rY = q => { const g = (c, l, h) => h * Math.exp(-(((q - c) / l) ** 2)), top = y('C1') + .1, fin = REP.can.L1[1] - .17; return (.040 + g((y('C5') + y('T1')) / 2, .34, .020) + g(y('L4'), .22, .014) + (q > top - .15 ? .012 : 0)) * sstep(fin - .02, fin + .42, q) + .004; };
    m.ry = rY; ajoute('moelle', E.tube('moelle', m.X, (t, i) => rY(m.X[i][1]), { k: 18, u: [1, 0, 0], rz: .8, J: m.J, W: m.W, bouts: true }), { col: '#ffe9bd', col2: '#c9a56a', spec: .35, order: 2 }); const q = O.moelle.mesh; q.c = new Uint8Array(q.v * 4); q.d = new Uint8Array(q.v * 4); K.moelle = q; R.maj(q, 'c'); R.maj(q, 'd');
  }
  // voies : motrice, vibration et position, douleur et température
  const tete4 = n => { const j = new Uint8Array(n * 4), w = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { j[i * 4] = JI.tete; w[i * 4] = 255; } return [j, w]; };
  const moelleA = y => { const X = LIG.moelle.X; let i = 0; while (i < X.length - 2 && X[i + 1][1] > y) i++; const t = clamp((X[i][1] - y) / (X[i][1] - X[i + 1][1] || 1), 0, 1); return { p: v.lerp(X[i], X[i + 1], t), i }; };
  function voie(nom, haut, dx, dz, y1, y0, bas) { // haut : points du cerveau (de haut en bas), puis cordon jusqu'au segment, puis bas : points finaux [p, i]
    const c = E.courbe(haut, 9), [ja, wa] = tete4(c.length), X = c.slice(), J = [...ja], W = [...wa]; for (let y = y0; y > y1; y -= .07) { const q = moelleA(y), r = LIG.moelle.ry(y) / .05; X.push(v.add(q.p, [dx * r, 0, dz * r])); J.push(...LIG.moelle.J.slice(q.i * 4, q.i * 4 + 4)); W.push(...LIG.moelle.W.slice(q.i * 4, q.i * 4 + 4)); }
    { const q = moelleA(y1), r = LIG.moelle.ry(y1) / .05; for (const [a, b] of bas || [[dx, dz]]) { X.push(v.add(q.p, [a * r, 0, b * r])); J.push(...LIG.moelle.J.slice(q.i * 4, q.i * 4 + 4)); W.push(...LIG.moelle.W.slice(q.i * 4, q.i * 4 + 4)); } }
    LIG[nom] = { nom, n: X.length, r: .0085, X, J: new Uint8Array(J), W: new Uint8Array(W) };
  }
  const zoneC = (s, g, f) => { const m = K['cortex' + s], Q = H.repos(m), gi = json.gyri.indexOf(g); let b = null, bd = 1e9; for (let i = 0; i < m.v; i++) if (m.y[i] === gi) { const p = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]], d = f(p); if (d < bd) { bd = d; b = p; } } return b; };
  for (const s of 'LR') {
    const k = s === 'L' ? 1 : -1, cap = [k * .185, .0, .04], y0 = REP.seg.C1[1] - .06, mot = { jambe: zoneC(s, 'precentral', p => Math.abs(p[0] - k * .09) + Math.abs(p[1] - .62)), bras: zoneC(s, 'precentral', p => Math.abs(p[0] - k * .42) + Math.abs(p[1] - .5)), visage: zoneC(s, 'precentral', p => Math.abs(p[0] - k * .6) + Math.abs(p[1] - .2)) }, sen = { jambe: zoneC(s, 'postcentral', p => Math.abs(p[0] - k * .09) + Math.abs(p[1] - .62)), bras: zoneC(s, 'postcentral', p => Math.abs(p[0] - k * .42) + Math.abs(p[1] - .5)) };
    const dep = (p, c) => [v.lerp(p, c, .03), v.add(v.lerp(p, c, .5), [0, .05, 0])], tr = d => [[cap[0] + d * .012, .02, .03], [k * .12, -.20, .02 + d * .012], [k * .07, -.42, .10 + d * .01], [k * .045, -.62, .02], [k * .022, -.80, -.06], [-k * .012, -.90, -.115]];
    voie('pyr_bras' + s, [...dep(mot.bras, cap), ...tr(0)], -k * .026, -.012, REP.seg.C7[1], y0, [[-k * .022, .006], [-k * .016, .016]]); voie('pyr_jambe' + s, [...dep(mot.jambe, cap), ...tr(-1)], -k * .032, -.013, REP.seg.L4[1], y0, [[-k * .022, .006], [-k * .016, .016]]);
    { const c = E.courbe([...dep(mot.visage, cap), ...tr(1).slice(0, 3), [-k * .03, -.50, .06], [-k * .06, -.54, .06]], 9), [j, w] = tete4(c.length); LIG['pyr_visage' + s] = { nom: 'pyr_visage' + s, n: c.length, r: .0085, X: c, J: j, W: w }; }
    // sensibilité du côté s du corps : arrive dans l'hémisphère opposé (-k)
    const o = -k, so = s === 'L' ? 'R' : 'L'; LIG['_sen' + s] = sen; const th = [o * .10, -.05, -.02];
    const cx = q => { const p = q === 'bras' ? zoneC(so, 'postcentral', p => Math.abs(p[0] - o * .42) + Math.abs(p[1] - .5)) : zoneC(so, 'postcentral', p => Math.abs(p[0] - o * .09) + Math.abs(p[1] - .62)); return [v.lerp(p, th, .03), v.add(v.lerp(p, th, .5), [0, .06, 0]), th]; };
    voie('lem_jambe' + s, [...cx('jambe'), [o * .07, -.24, -.02], [o * .045, -.5, .0], [o * .025, -.74, -.05], [k * .008, -.86, -.12]], k * .008, -.028, REP.seg.L4[1], y0, [[k * .016, -.022], [k * .034, -.018]]);
    voie('lem_bras' + s, [...cx('bras'), [o * .08, -.24, -.03], [o * .055, -.5, -.01], [o * .03, -.74, -.05], [k * .014, -.86, -.12]], k * .016, -.026, REP.seg.C7[1], y0, [[k * .02, -.02], [k * .034, -.016]]);
    voie('spi_jambe' + s, [...cx('jambe'), [o * .10, -.26, -.06], [o * .085, -.5, -.06], [o * .06, -.76, -.08], [o * .04, -.88, -.12]], o * .034, .010, REP.seg.L4[1], y0, [[o * .012, .004], [k * .018, -.010], [k * .034, -.016]]);
    voie('spi_bras' + s, [...cx('bras'), [o * .11, -.26, -.07], [o * .092, -.5, -.07], [o * .066, -.76, -.09], [o * .045, -.88, -.12]], o * .030, .014, REP.seg.C7[1], y0, [[o * .012, .004], [k * .018, -.010], [k * .034, -.016]]); delete LIG['_sen' + s];
  }
  const NOMS = Object.keys(LIG).filter(n => n !== 'moelle'); // un seul maillage pour tous les fils
  { const P = [], N = [], I = [], J = [], W = [], r = []; NOMS.forEach((nom, i) => { const l = LIG[nom], o = P.length / 3, rac = nom[0] === 'r', t = E.tube('', l.X, (q, a) => { let x = l.r * (nom[0] === 'n' || rac ? 1 : 1); if (rac) { const d = l.gang == null ? (l.gang = l.X.findIndex(p => v.len(v.sub(p, REP.trou[nom.slice(2)] || [9, 9, 9])) < .03)) : l.gang; if (d > 0) x *= 1 + .75 * Math.exp(-(((a - d) / 2.1) ** 2)); } return x * (1 - .35 * Math.pow(q, 6) * (nom[0] === 'n' ? 1 : 0)); }, { k: /^(pyr|lem|spi)/.test(nom) ? 6 : 8, J: l.J, W: l.W, brut: true, bouts: true }); l.a = o; for (const x of t.P) P.push(x); for (const x of t.N) N.push(x); for (const x of t.I) I.push(x + o); for (const x of t.J) J.push(x); for (const x of t.W) W.push(x); l.b = P.length / 3; l.k = (l.b - l.a - 2) / l.n; for (let q = l.a; q < l.b; q++) r.push(i + 1); l.id = i + 1; });
    const m = E.fromFloat('fils', P, N, I); m.j = new Uint8Array(J); m.w = new Uint8Array(W); m.r = new Uint8Array(r); m.c = new Uint8Array(m.v * 4); K.fils = m; ajoute('fils', m, { col: '#ffffff', spec: .4, fil: true, order: 1, rate: 5 }); }
  // couleurs des fils : fn(nom) -> [couleur, force] ou [couleur, force, couleur2, force2, coupure 0..1] ou null ; transition douce
  const FC = new Float32Array(NOMS.length * 9), FT = new Float32Array(NOMS.length * 9); let filsActifs = true;
  function colore(fn, sec) { NOMS.forEach((nom, i) => { const c = fn(nom), o = i * 9; if (!c) { FT[o + 3] = 0; FT[o + 7] = 0; FT[o + 8] = 2; return; } const h = hex(c[0]), g = c[2] ? hex(c[2]) : h; FT.set([...h, c[1], ...g, c[2] ? c[3] : c[1], c[4] ?? 2], o); if (FC[o + 3] < .02) { FC.set(FT.subarray(o, o + 3), o); FC.set(FT.subarray(o + 4, o + 7), o + 4); } FC[o + 8] = FT[o + 8]; }); if (sec) FC.set(FT); filsActifs = true; }
  function pasFils(dt) {
    if (!filsActifs) return; const k = 1 - Math.exp(-dt * 6), c = K.fils.c; let b = false; for (let i = 0; i < FC.length; i++) { const d = FT[i] - FC[i]; if (Math.abs(d) > .004) { FC[i] += d * k; b = true; } else FC[i] = FT[i]; }
    NOMS.forEach((nom, i) => { const l = LIG[nom], o = i * 9, cp = FC[o + 8] * (l.n - 1); for (let q = 0; q < l.n; q++) { const z = q > cp ? 4 : 0, a = FC[o + z + 3] * 255, r = FC[o + z] * a, g = FC[o + z + 1] * a, e = FC[o + z + 2] * a; for (let j = l.a + q * l.k; j < l.a + (q + 1) * l.k; j++) { c[j * 4] = r; c[j * 4 + 1] = g; c[j * 4 + 2] = e; c[j * 4 + 3] = a; } } for (const [d, b] of [[l.b - 2, l.a], [l.b - 1, l.b - 3]]) c.copyWithin(d * 4, b * 4, b * 4 + 4); }); R.maj(K.fils, 'c'); filsActifs = b;
  }

  /* ---------- cartes de couleurs : 8 couleurs au plus, frontières nettes ---------- */
  const voisins = m => { if (m.adj) return m.adj; const I = m.i, d = new Uint32Array(m.v + 1); for (const i of I) d[i + 1] += 2; for (let i = 0; i < m.v; i++) d[i + 1] += d[i]; const e = new Uint32Array(d[m.v]), p = d.slice(); for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) { const x = I[t + a]; e[p[x]++] = I[t + (a + 1) % 3]; e[p[x]++] = I[t + (a + 2) % 3]; } return m.adj = [d, e]; };
  // fn(i, zone r, nerf y, longueur mm, côté) -> numéro de couleur 0..7 ou -1. lisse : adoucissement des frontières
  function peins(n, fn, pal, lisse = 3) {
    const m = K[n], q = H.repos(m); let A = new Float32Array(m.v * 8); const [d, e] = voisins(m); for (let i = 0; i < m.v; i++) { const c = fn(i, m.r ? m.r[i] : 0, m.y ? m.y[i] : 0, m.l ? m.l[i] * 5 : 0, q[i * 3] >= 0 ? 'L' : 'R', q); if (c >= 0) A[i * 8 + c] = 1; }
    for (let t = 0; t < lisse; t++) { const Z = new Float32Array(A.length); for (let i = 0; i < m.v; i++) { const a = d[i], b = d[i + 1], w = 1 / (b - a + 4); for (let c = 0; c < 8; c++) { let s = A[i * 8 + c] * 4; for (let x = a; x < b; x++) s += A[e[x] * 8 + c]; Z[i * 8 + c] = s * w; } } A = Z; }
    for (let i = 0; i < m.v; i++) for (let c = 0; c < 4; c++) { m.c[i * 4 + c] = A[i * 8 + c] * 255; m.d[i * 4 + c] = A[i * 8 + 4 + c] * 255; } R.maj(m, 'c'); R.maj(m, 'd'); if (pal) palette(n, pal);
  }
  const palette = (n, pal) => pal.forEach((h, i) => { if (h) O[n].pal.set(hex(h), i * 3); });
  // peau découverte peu à peu par l'examen
  function masque(on) { for (const n of ['peau', 'short']) { O[n].masque = on ? 1 : 0; if (on) { K[n].k.fill(0); R.maj(K[n], 'k'); } } }
  function decouvre(p, r) { let nb = 0; for (const n of ['peau', 'short']) { const m = K[n], Q = H.repos(m), r2 = r * r; let ch = false; for (let i = 0; i < m.v; i++) { const d = (Q[i * 3] - p[0]) ** 2 + (Q[i * 3 + 1] - p[1]) ** 2 + (Q[i * 3 + 2] - p[2]) ** 2; if (d > r2) continue; const k = 255 * Math.min(1, 2.4 * (1 - Math.sqrt(d) / r)); if (k > m.k[i]) { m.k[i] = k; ch = true; nb++; } } if (ch) R.maj(m, 'k'); } return nb; }
  const toutDecouvrir = () => { for (const n of ['peau', 'short']) { K[n].k.fill(255); R.maj(K[n], 'k'); } };

  /* ---------- objets ajoutés : table, instruments, ombre ---------- */
  const TY = -8.52, SOL = -16.78, tab = [E.boite('table', [0, TY - .42, -.75], [13.2, .84, 7.6], .3, 5), E.boite('pied', [0, (TY - .84 + SOL) / 2, -1.5], [9.6, TY - .84 - SOL, 4.4], .14, 3), E.boite('drap', [0, TY + .012, -.75], [6.6, .06, 7.62], .028, 3)];
  ajoute('table', tab[0], { col: '#157f83', col2: '#07393f', spec: .22, rim: .7, order: -2 }); ajoute('pied', tab[1], { col: '#86b4af', col2: '#37706e', spec: .3, order: -3 }); ajoute('drap', tab[2], { col: '#d9f4f0', col2: '#9cc4c0', spec: .08, rim: .4, order: -1 });
  { // ombre douce sous le patient
    const P = [], N = [], I = [], C = [], n = 40, m = 7; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28318, r = j / m; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); N.push(0, 1, 0); C.push(0, 0, 0, 255 * .62 * Math.pow(1 - r, 1.5)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); }
    const g = E.fromFloat('ombre', P, N, I); g.c = new Uint8Array(C); const o = ajoute('ombre', g, { fil: true, two: true, order: -.5 }); o.voile = true;
  }
  { // la salle : un sol rond aux bords fondus, et l'ombre de la table dessus
    const rond = (nom, rx, rz, cz, y, col, alpha, order) => { const P = [], N = [], I = [], C = [], n = 64, m = 10, [a, b, c] = hex(col); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = i / n * 6.28318, r = j / m, o = alpha(r); P.push(Math.cos(t) * r * rx, y, cz + Math.sin(t) * r * rz); N.push(0, 1, 0); C.push(a * o * 255, b * o * 255, c * o * 255, o * 255); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } const g = E.fromFloat(nom, P, N, I); g.c = new Uint8Array(C.map(x => Math.round(Math.max(0, Math.min(255, x))))); const o = ajoute(nom, g, { fil: true, two: true, order, libre: true, rim: 0, spec: 0, rate: 5 }); o.voile = true; return o; };
    rond('sol', 15.5, 15.5, 0, SOL - .02, '#8fd3bf', r => 1 - sstep(.90, .985, r), -6); O.sol.clair = [.05, .13, .11]; O.pied.clair = [.34, .38, .37]; O.drap.clair = [.10, .16, .15]; O.table.clair = [0, .04, .04]; rond('contact', 10.5, 6.6, -1.0, SOL + .01, '#123a35', r => .40 * Math.pow(1 - r, 1.3), -5);
  }
  const M4 = (X, Y, Z, p) => new Float32Array([X[0], Y[0], Z[0], p[0], X[1], Y[1], Z[1], p[1], X[2], Y[2], Z[2], p[2]]);
  const pose = (o, X, Y, Z, p, s = 1) => { o.M.set(M4(v.mul(X, s), v.mul(Y, s), v.mul(Z, s), p)); };
  { // instruments : la pointe à l'origine, l'axe vers +z (dehors) ; marteau : manche vers +x
    const cyl = (a, b, r, k = 16) => E.tube('', [a, v.lerp(a, b, .5), b], r, { k, brut: true, bouts: true }), ligne = (L, r, k = 14) => E.tube('', L, typeof r === 'function' ? r : r, { k, brut: true, bouts: true });
    ajoute('marteau_tete', E.joint('mt', [ligne([[0, 0, 0], [0, 0, .02], [0, 0, .07], [0, 0, .15], [0, 0, .22]], t => .135 * Math.sqrt(1 - Math.pow(1 - Math.min(1, t * 1.5 + .12), 2.4)), 24), ligne([[0, 0, .40], [0, 0, .47], [0, 0, .55], [0, 0, .60], [0, 0, .62]], t => .135 * Math.sqrt(1 - Math.pow(Math.max(0, t * 1.5 - .5), 2.4) * .985), 24)]), { col: '#f0642f', col2: '#8d3212', spec: .3, order: 40 });
    ajoute('marteau_corps', E.joint('mc', [cyl([0, 0, .215], [0, 0, .405], .142, 24), cyl([.1, 0, .31], [2.25, 0, .31], .034), ligne([[1.45, 0, .31], [1.5, 0, .31], [1.95, 0, .31], [2.3, 0, .31], [2.36, 0, .31]], t => .062 * Math.sqrt(Math.max(.05, 1 - Math.pow(Math.abs(t * 2 - 1), 8))))]), { col: '#d6dde6', col2: '#6d7886', spec: 1, order: 40 });
    ajoute('aiguille_pointe', E.joint('ap', [ligne([[0, 0, 0], [0, 0, .12], [0, 0, .3], [0, 0, .5]], t => .003 + .016 * t, 12)]), { col: '#e6edf5', col2: '#7f8b99', spec: 1.2, order: 40 }); ajoute('aiguille_corps', E.joint('ac', [ligne([[0, 0, .44], [0, 0, .5], [0, 0, .9], [0, 0, 1.5], [0, 0, 1.56]], t => .052 * Math.sqrt(Math.max(.08, 1 - Math.pow(Math.abs(t * 2 - 1), 10))), 18)]), { col: '#25b3a6', col2: '#0c4f4a', spec: .5, order: 40 });
    const br = k => ligne([[0, 0, .62], [k * .07, 0, .66], [k * .12, 0, .78], [k * .125, 0, 1.0], [k * .125, 0, 1.55], [k * .125, 0, 1.95]], .038, 14), pd = k => cyl([k * .125, 0, 1.6], [k * .125, 0, 1.84], .072, 18); ajoute('diapason', E.joint('di', [cyl([0, 0, 0], [0, 0, .05], .11, 24), cyl([0, 0, .04], [0, 0, .66], .036), br(1), br(-1), pd(1), pd(-1)]), { col: '#cfd6df', col2: '#5f6b7a', spec: 1.1, order: 40 });
    for (const n of ['marteau_tete', 'marteau_corps', 'aiguille_pointe', 'aiguille_corps', 'diapason']) { O[n].libre = true; O[n].two = true; O[n].rate = 9; }
    const C = E.fromFloat('cone', ...(() => { const P = [], N = [], I = [], k = 20; for (let j = 0; j <= k; j++) { const a = j / k * 6.28318; P.push(Math.cos(a), 0, Math.sin(a), 0, 1.7, 0); N.push(Math.cos(a) * .86, .5, Math.sin(a) * .86, Math.cos(a) * .86, .5, Math.sin(a) * .86); } for (let j = 0; j < k; j++) I.push(j * 2, j * 2 + 1, j * 2 + 2); return [P, N, I]; })()); ajoute('pointe', C, { col: '#ffffff', spec: .3, order: 41, two: true, libre: true });
    ajoute('masse', E.sphere(16, .07), { col: '#ff5a4a', col2: '#7a1a16', spec: .5, order: 20, libre: true, rate: 5 });
  }

  /* ---------- tranche de moelle, agrandie : +x gauche du patient, +z devant ---------- */
  const TRA = []; {
    const sur = (n, C, y0, y1, o, b) => { ajoute(n, E.plaque(n, C, y0, y1, b), o); O[n].two = true; TRA.push(n); }, el = (cx, cz, a, b, r = 0, n = 30) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.28318, x = a * Math.cos(t), z = b * Math.sin(t); return [cx + x * Math.cos(r) - z * Math.sin(r), cz + x * Math.sin(r) + z * Math.cos(r)]; }), mir = (L, k) => L.map(([x, z]) => [x * k, z]);
    const g = (t, c, l) => { const d = ((t - c + 540) % 360) - 180; return Math.exp(-((d / l) ** 2)); }, bord = (a, b, f = 1) => { const L = []; for (let t = a; t < b; t += 3) { const r = f * (1 - .36 * g(t, 90, 6) - .09 * g(t, 270, 5)); L.push([r * Math.cos(t * Math.PI / 180), .8 * r * Math.sin(t * Math.PI / 180)]); } return L; };
    const corneA = [[.06, .05], [.15, .30], [.27, .45], [.42, .40], [.47, .22], [.38, .04], [.24, -.06], [.06, -.05]], corneP = [[.12, -.02], [.32, .06], [.36, -.10], [.42, -.32], [.53, -.55], [.45, -.62], [.31, -.42], [.20, -.18]], cord = [[.02, -.13], [.13, -.19], [.24, -.42], [.38, -.655], [.22, -.735], [.02, -.70]];
    sur('tr_fond', [bord(0, 360)], -.16, 0, { col: '#f4ecda', col2: '#a99a80', spec: .25, rim: .7, order: .1 }, .035);
    sur('tr_gris', [...[1, -1].flatMap(k => [mir(E.lisse(corneA), k), mir(E.lisse(corneP), k)]), E.lisse([[-.16, -.07], [.16, -.07], [.16, .06], [-.16, .06]])], -.02, .022, { col: '#c9968c', col2: '#7d514d', spec: .2, order: .2 }, .012); sur('tr_canal', [el(0, 0, .035, .03, 0, 16)], .0, .03, { col: '#5b3a3c', spec: .2, order: .3 }, .004);
    for (const [s, k] of [['L', 1], ['R', -1]]) { sur('tr_mot' + s, [el(k * .665, -.22, .145, .165)], -.02, .045, { col: '#ff7b54', col2: '#a13a1c', spec: .35, order: .3 }, .016); sur('tr_vib' + s, [mir(E.lisse(cord), k)], -.02, .045, { col: '#63aef7', col2: '#235a96', spec: .35, order: .3 }, .016); sur('tr_piq' + s, [el(k * .665, .30, .115, .16, k * .5)], -.02, .045, { col: '#ffd052', col2: '#a57410', spec: .35, order: .3 }, .016); }
    const L = { tout: bord(0, 360, 1.015), demiL: [...bord(-90, 90, 1.015), [.015, .40], [.015, -.6]], demiR: null, centre: el(0, .0, .40, .24), avant: bord(-10, 190, 1.015), arriere: E.lisse([[-.40, -.68], [-.13, -.15], [0, -.09], [.13, -.15], [.40, -.68], [.22, -.76], [0, -.72], [-.22, -.76]]) }; L.demiR = mir(L.demiL, -1); for (const n in L) sur('tl_' + n, [L[n]], -.17, .085, { col: '#7d1220', col2: '#3a0710', spec: .5, order: .5 }, .03);
  }
  function tranche(y, r) { const p = moelleP(y), q = moelleP(y - .12), Y = v.norm(v.sub(p, q)), X = [1, 0, 0], Z = v.norm(v.cross(X, Y)); for (const n of TRA) pose(O[n], X, Y, Z, p, r); return { p, X, Y, Z, r, pt: (x, z, h = .05) => v.add(p, v.add(v.mul(X, x * r), v.add(v.mul(Y, h * r), v.mul(Z, z * r)))) }; }

  /* ---------- haut et cheveux des patientes : la peau du thorax, gonflée et lissée ---------- */
  { const m = K.peau, Q = H.repos(m), P = H.P, dans = i => { const x = Math.abs(Q[i * 3]), y = Q[i * 3 + 1], z = Q[i * 3 + 2], haut = z > 0 ? -2.62 + Math.max(0, x - .55) * .75 : -2.75 + Math.max(0, x - .5) * .7; if (y > haut || y < -4.12) return false; let w = 0; for (let k = 0; k < 4; k++) if (m.j[i * 4 + k] === JI.epauleL || m.j[i * 4 + k] === JI.epauleR || m.j[i * 4 + k] === JI.coudeL || m.j[i * 4 + k] === JI.coudeR) w += m.w[i * 4 + k]; return w < 150; };
    const id = new Int32Array(m.v).fill(-1), T = [], L = []; let n = 0; for (let i = 0; i < m.i.length; i += 3) { const a = [m.i[i], m.i[i + 1], m.i[i + 2]]; if (!a.every(dans)) continue; for (const k of a) { if (id[k] < 0) { id[k] = n++; L.push(k); } T.push(id[k]); } }
    const X = new Float32Array(n * 3), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4), cle = {}, rep = new Int32Array(n); L.forEach((i, q) => { const no = H.normale(m, i), x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; let g = 0; if (z > .1) for (const s of [1, -1]) { const dx = (x - s * .60) / .50, dy = (y + 3.36) / (y > -3.36 ? .60 : .40); g += .40 * Math.exp(-(dx * dx + dy * dy)); } for (let k = 0; k < 3; k++) X[q * 3 + k] = Q[i * 3 + k] + no[k] * .035 + [0, -.10, .95][k] * g; for (let k = 0; k < 4; k++) { J[q * 4 + k] = m.j[i * 4 + k]; W[q * 4 + k] = m.w[i * 4 + k]; } const c = [0, 1, 2].map(k => Math.round(Q[i * 3 + k] * 400)).join(); rep[q] = cle[c] = cle[c] ?? q; });
    const V = Array.from({ length: n }, () => new Set()), cpt = {}; for (let i = 0; i < T.length; i += 3) for (let k = 0; k < 3; k++) { const a = rep[T[i + k]], b = rep[T[i + (k + 1) % 3]]; V[a].add(b); V[b].add(a); const c = a < b ? a + '_' + b : b + '_' + a; cpt[c] = (cpt[c] || 0) + 1; } const bord = new Uint8Array(n); for (const c in cpt) if (cpt[c] === 1) c.split('_').forEach(q => { bord[+q] = 1; });
    for (let t = 0; t < 10; t++) { const Y = X.slice(); for (let q = 0; q < n; q++) { if (rep[q] !== q || !V[q].size) continue; const a = [0, 0, 0]; let c = 0; for (const b of V[q]) { if (bord[q] && !bord[b]) continue; c++; for (let k = 0; k < 3; k++) a[k] += X[b * 3 + k]; } if (c) for (let k = 0; k < 3; k++) Y[q * 3 + k] = X[q * 3 + k] * .5 + a[k] / c * .5; } X.set(Y); }
    const N = new Float32Array(n * 3); L.forEach((i, q) => { const r = rep[q], no = H.normale(m, i); if (r === q) for (let k = 0; k < 3; k++) X[q * 3 + k] += no[k] * .045; }); for (let q = 0; q < n; q++) if (rep[q] !== q) for (let k = 0; k < 3; k++) X[q * 3 + k] = X[rep[q] * 3 + k]; for (let i = 0; i < T.length; i += 3) { const R3 = [T[i], T[i + 1], T[i + 2]].map(q => rep[q]), p = q => [X[q * 3], X[q * 3 + 1], X[q * 3 + 2]], w = v.cross(v.sub(p(R3[1]), p(R3[0])), v.sub(p(R3[2]), p(R3[0]))); for (const q of R3) for (let k = 0; k < 3; k++) N[q * 3 + k] += w[k]; } for (let q = 0; q < n; q++) { const r = rep[q] * 3, l = Math.hypot(N[r], N[r + 1], N[r + 2]) || 1; if (rep[q] !== q) for (let k = 0; k < 3; k++) N[q * 3 + k] = N[r + k] / l; } for (let q = 0; q < n; q++) if (rep[q] === q) { const l = Math.hypot(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[q * 3 + k] /= l; }
    const M = E.fromFloat('haut', [...X], [...N], T); M.j = J; M.w = W; ajoute('haut', M, { col: '#2b4a80', col2: '#101d36', spec: .06, rim: .8, order: 32, two: true, libre: true, rate: 9 }); O.haut.libre = true;
    // carré : une nappe qui suit le crâne, des tempes à la nuque
    const c = K.cheveux, B = H.repos(c), P2 = [], N2 = [], I2 = [], na = 48, nh = 16, AZ = 1.86, YS = [.06, -.08, -.22, -.36], rayonH = (az, y) => { let b = 0; for (let i = 0; i < c.v; i++) { const x = B[i * 3], z = B[i * 3 + 2] + .12; if (Math.abs(B[i * 3 + 1] - y) > .08) continue; const a = Math.atan2(x, -z), d = Math.abs(Math.atan2(Math.sin(a - az), Math.cos(a - az))); if (d < .17) b = Math.max(b, Math.hypot(x, z)); } return b; };
    const AN = YS.map(y => { let r = []; for (let i = 0; i <= na; i++) r.push(rayonH(-AZ + 2 * AZ * i / na, y) || .74); for (let t = 0; t < 8; t++) r = r.map((x, i) => i && i < na ? x * .5 + (r[i - 1] + r[i + 1]) * .25 : x); return r; }), anneau = (i, y) => { if (y <= YS[3]) return AN[3][i]; let k = 0; while (k < 2 && y < YS[k + 1]) k++; const t = Math.max(0, Math.min(1, (YS[k] - y) / (YS[k] - YS[k + 1]))); return AN[k][i] * (1 - t) + AN[k + 1][i] * t; };
    const pt3 = (i, j) => { const az = -AZ + 2 * AZ * i / na, u = j / nh, cote = Math.abs(az) / AZ, y = .05 + (-1.44 + .16 * (1 - cote) - .05) * u, m = E.sstep(.0, .3, u), r = anneau(i, y) * (.965 + .075 * m) + .035 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - .17 * E.sstep(.72, 1, u) - .05 * E.sstep(.78, 1, cote) * m; return [Math.sin(az) * r, y, -.12 - Math.cos(az) * r]; };
    for (let j = 0; j <= nh; j++) for (let i = 0; i <= na; i++) { const p = pt3(i, j), a = pt3(Math.min(na, i + 1), j), b = pt3(Math.max(0, i - 1), j), d = pt3(i, Math.min(nh, j + 1)), e2 = pt3(i, Math.max(0, j - 1)); let q = v.norm(v.cross(v.sub(a, b), v.sub(d, e2))); if (v.dot(q, [p[0], 0, p[2] + .12]) < 0) q = v.mul(q, -1); P2.push(...p); N2.push(...q); } for (let j = 0; j < nh; j++) for (let i = 0; i < na; i++) { const q = j * (na + 1) + i; I2.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1); }
    const G = E.fromFloat('carre', P2, N2, I2); G.jt = JI.tete; ajoute('carre', G, { col: '#3a271b', col2: '#120b07', spec: .22, order: 31, two: true, libre: true, rate: 9 }); O.carre.libre = true; }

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
  // jour : la salle d'examen, claire ; nuit : le fond sombre du corps en verre
  const AMB = { nuit: { bg: ['#1d3c48', '#0f2029', '#081217'], rim: '#a9cdf7', sol: 0 }, jour: { bg: ['#f6fbf8', '#d3e9e1', '#a9d2c5'], rim: '#ffffff', sol: 1 } }; let amb = 'nuit', ambT = null;
  function ambiance(n, sec) { if (n !== amb || sec) { amb = n; document.documentElement.classList.toggle('jour', n === 'jour'); const A = AMB[n]; ambT = { bg: A.bg.map(hex), rim: hex(A.rim) }; O.sol.put({ op: A.sol }); O.contact.put({ op: A.sol }); if (sec) { R.bg = ambT.bg.map(x => x.slice()); R.rim = ambT.rim.slice(); O.sol.snap(); O.contact.snap(); ambT = null; R.jour = A.sol; } } }
  function pasAmbiance(dt) { R.jour = (R.jour || 0) + (AMB[amb].sol - (R.jour || 0)) * (1 - Math.exp(-dt * 5.5)); R.cx = amb === 'jour' ? (mg.gauche + W - mg.droite) / 2 / W : .5; if (!ambT) return; const k = 1 - Math.exp(-dt * 5.5); let d = 0; R.bg.forEach((c, i) => c.forEach((x, j) => { const e = ambT.bg[i][j] - x; c[j] += e * k; d = Math.max(d, Math.abs(e)); })); R.rim = [...R.rim].map((x, j) => x + (ambT.rim[j] - x) * k); if (d < .003) { R.bg = ambT.bg; R.rim = ambT.rim; ambT = null; } }
  const ZERO = () => ({ op: 0, glass: 0, emis: [0, 0, 0], peint: 0, fade: [-99, -98] }), noms = {}; for (const n in O) { const b = base(n); (noms[b] = noms[b] || []).push(n); noms[n] = noms[n] || [n]; }
  noms.mus = ['musL', 'musR']; noms.visage = ['cheveux', 'oreilles', 'sourcils', 'levres', 'oeilL', 'oeilR', 'irisL', 'irisR', 'pupilleL', 'pupilleR', 'fondirisL', 'fondirisR']; noms.meuble = ['table', 'pied', 'drap']; noms.tranche = TRA.filter(n => n[1] === 'r');
  const cible = k => k.split(',').flatMap(x => { const l = noms[x]; if (!l) throw new Error('objet inconnu : ' + x); return l; });
  function applique(st) { for (const k in st) for (const n of cible(k)) O[n].put(st[k]); }
  function etat(st, sec) { for (const o of objs) if (!o.libre) { o.put(ZERO()); o.put({ col: o.colP || o.col0 }); } applique(st); if (sec) for (const o of objs) o.snap(); }
  // apparence du patient : teint, cheveux
  const TEINT = { clair: ['#d9ab90', '#8f5a47', '#b56c60'], pale: ['#e3b89f', '#9a6450', '#bd7469'], mat: ['#c08a63', '#6f4229', '#96544a'], fonce: ['#8a5a3c', '#43261a', '#6d3a35'], noir: ['#5f3d2b', '#2a1711', '#573230'] }, CHEV = { brun: '#3a271b', noir: '#15110f', chatain: '#6b4a2e', gris: '#9a9ca0', blanc: '#d3d5d8', roux: '#8a4320' };
  function allure(t, c) { const T = TEINT[t] || TEINT.clair; for (const n of ['peau', 'oreilles', 'paupiereL', 'paupiereR']) { O[n].colP = T[0]; O[n].put({ col: T[0] }); O[n].col2 = hex(T[1]); } O.levres.colP = T[2]; O.levres.put({ col: T[2] }); const h = CHEV[c] || CHEV.brun; for (const n of ['cheveux', 'sourcils', 'carre']) { O[n].colP = h; O[n].put({ col: h }); O[n].col2 = hex(h).map(x => x * .32); } }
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
  const choisir = (x, y, ok, L, R0) => R.pick(L || [[O.fils, 1]], C, Math.round(x * dpr), Math.round(y * dpr), cv.width, cv.height, ok, R0 || Math.round(15 * dpr));
  // point d'un fil : fraction t de sa longueur, posture actuelle
  function surFil(nom, t) { const l = LIG[nom], x = clamp(t, 0, 1) * (l.n - 1), i = Math.min(l.n - 2, Math.floor(x)), a = H.place(l.X[i], l.J, l.W, i * 4), b = H.place(l.X[i + 1], l.J, l.W, i * 4 + 4); return v.lerp(a, b, x - i); }
  const moelleP = (y, dx = 0, dz = 0) => { const q = moelleA(y); return H.place(v.add(q.p, [dx, 0, dz]), LIG.moelle.J, LIG.moelle.W, q.i * 4); };

  /* ---------- effets lumineux ---------- */
  let fx = []; const effet = fn => { const e = { fn, t0: temps }; fx.push(e); return e; }, videFx = () => { fx = []; }, oteFx = e => { fx = fx.filter(x => x !== e); };
  // influx : étapes [[nom, de, à], …] parcourues dans l'ordre ; boucle ou un seul passage
  function chemin(et) { const p = []; for (const [n, a, b] of et) { const k = Math.max(4, Math.round(LIG[n].n * Math.abs(b - a) * .8)); for (let i = 0; i <= k; i++) p.push([n, a + (b - a) * i / k]); } return p; }
  function influx(et, o = {}) { const c = chemin(et), col = hex(o.c || '#ffe27a'); let L = null, P = null, ver = -1; const maj = () => { if (ver === H.version) return; ver = H.version; P = c.map(([n, t]) => surFil(n, t)); L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + v.len(v.sub(P[i], P[i - 1]))); };
    const ou = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; return v.lerp(P[i - 1], P[i], clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1)); };
    return effet(t => { maj(); const T = L[L.length - 1], V = o.v || 6, n = o.n || 1, s = o.s || .2; if (o.une && t * V > T + 1) return; for (let i = 0; i < n; i++) { const d = o.une ? t * V - i * .35 : (t * V + i / n * T) % T; if (d < 0 || d > T) continue; const f = o.stop ? 1 - sstep(o.stop * T - .15, o.stop * T, d) : 1; if (f < .01) continue; for (let q = 0; q < 5; q++) { const e = d - q * s * .5; if (e > 0) R.point(ou(e), col, (.8 - q * .15) * f, s * (1 - q * .12)); } R.point(ou(d), [1, 1, 1], .9 * f, s * .4); } }); }
  const choc = (p, c, s = .6) => effet(t => { const u = t / .7; if (u > 1) return; const col = hex(c || '#ff9a5c'); R.point(pt(p), col, (1 - u) * 1.1, s * (.3 + u)); R.point(pt(p), [1, 1, 1], (1 - u) * (1 - u), s * .3); });
  const halo = (p, c, s = .5, o = {}) => effet(t => { const k = Math.min(1, t * 2) * (.72 + .28 * Math.sin(t * 4.2)), col = hex(c), q = pt(p); R.point(q, col, .8 * k * (o.a || 1), s); R.point(q, [1, .95, .9], .55 * k * (o.a || 1), s * .32); });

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
  function taille(w, h, d) { W = w; Ht = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  let MA = null; const masse = (a, r, op = .95) => { if (a == null) { O.masse.put({ op: 0 }); return; } if (O.masse.cur.op < .02) O.masse.snap(); MA = [a, r]; O.masse.put({ op }); suitMasse(); }, suitMasse = () => { if (MA && O.masse.cur.op + O.masse.tgt.op > .01) pose(O.masse, [1, 0, 0], [0, 1, 0], [0, 0, 1], pt(MA[0]), MA[1]); }; // la lésion suit le corps
  function pas(dt) { temps += dt; H.image(dt); suitMasse(); for (const f of avant) f(temps, dt); for (const o of objs) o.step(dt); pasAmbiance(dt); pasFils(dt); pasBouche(dt); pasYeux(dt); }
  function dessine(dt, doux) { camera(dt, doux); O.fils.gros = clamp(C.d * .00062 - .006, 0, .016); for (const e of fx) e.fn(temps - e.t0); const s = O.sol.cur, c = O.contact.cur, a = s.op, b = c.op, k = clamp((C.eye[1] - SOL - .2) / 2.4, 0, 1); s.op = a * k; c.op = b * k; R.render(objs, C); s.op = a; c.op = b; } // vu d'en dessous, le sol s'efface : on regarde la plante des pieds
  colore(() => null, true); pasFils(0); pasBouche(1); pasYeux(0);
  return { R, O, K, H, objs, LIG, NOMS, REP, JI, DERM: json.derm, NERF: json.nerf, MUS: json.mus, OS: json.os, gyri: json.gyri, noms, etat, applique, ambiance, AMB, colore, peins, palette, masque, decouvre, toutDecouvrir, pose, masse, allure, sourire, yeux, vers, marges, mg, cam, tourne, glisse, zoom, fixe, proj, rayon, choisir, surFil, moelleP, moelleA, tranche, effet, videFx, oteFx, influx, choc, halo, calques, etiquettes, placeEtiquettes, zones: (a, b) => { haut = a; bas = b; }, taille, pas, dessine, camera, chaque, oteChaque, TY, SOL, get amb() { return amb; }, get C() { return C; }, get W() { return W; }, get H2() { return Ht; }, get t() { return temps; }, get labs() { return labs; }, get dpr() { return dpr; } };
};
