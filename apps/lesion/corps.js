'use strict';
/* Le corps articulé : articulations, postures, gestes (réflexes, mouvements demandés, marche), points posés sur la peau.
   Repère du modèle : x > 0 = côté GAUCHE du patient, y vers le haut, z vers l'avant, debout, paumes vers l'avant.
   Une posture donne pour chaque articulation [flexion, rotation, écartement] en degrés : tourne autour de x, puis z, puis y. */
window.makeCorps = (json, K, R) => {
  const { v, clamp } = E, A = json.art, N = A.n, n = N.length, IX = {}, P = A.p, PAR = A.par, G = R.J, rad = Math.PI / 180; N.forEach((x, i) => IX[x] = i);
  const cur = new Float32Array(n * 3), tgt = new Float32Array(n * 3), add = new Float32Array(n * 3), M = new Float32Array(n * 12), axe = {}; // axe : torsion de l'avant-bras
  for (const s of 'LR') { const u = v.norm(v.sub(P[IX['poignet' + s]], P[IX['coude' + s]])); axe[IX['avb1' + s]] = u; axe[IX['avb2' + s]] = u; }
  let version = 0, gestes = [], racine = { p: [0, 0, 0], y: 0 }, racT = { p: [0, 0, 0], y: 0 }, vit = 5, marche = null, temps = 0;

  /* ---------- matrices ---------- */
  const L9 = new Float32Array(9);
  function local(i, rx, ry, rz) { // 3x3 en lignes
    const u = axe[i]; if (u) { const a = rx * rad, c = Math.cos(a), s = Math.sin(a), k = 1 - c, [x, y, z] = u; L9[0] = c + x * x * k; L9[1] = x * y * k - z * s; L9[2] = x * z * k + y * s; L9[3] = y * x * k + z * s; L9[4] = c + y * y * k; L9[5] = y * z * k - x * s; L9[6] = z * x * k - y * s; L9[7] = z * y * k + x * s; L9[8] = c + z * z * k; return; }
    const a = rx * rad, b = ry * rad, d = rz * rad, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cd = Math.cos(d), sd = Math.sin(d); // Ry * Rz * Rx
    L9[0] = cb * cd; L9[1] = -cb * sd * ca + sb * sa; L9[2] = cb * sd * sa + sb * ca; L9[3] = sd; L9[4] = cd * ca; L9[5] = -cd * sa; L9[6] = -sb * cd; L9[7] = sb * sd * ca + cb * sa; L9[8] = -sb * sd * sa + cb * ca;
  }
  function calcule() {
    for (let i = 0; i < n; i++) {
      const o = i * 3, q = i * 12, p = P[i], a = PAR[i]; local(i, cur[o] + add[o], cur[o + 1] + add[o + 1], cur[o + 2] + add[o + 2]);
      const tx = p[0] - (L9[0] * p[0] + L9[1] * p[1] + L9[2] * p[2]), ty = p[1] - (L9[3] * p[0] + L9[4] * p[1] + L9[5] * p[2]), tz = p[2] - (L9[6] * p[0] + L9[7] * p[1] + L9[8] * p[2]);
      let B; if (a < 0) { const c = Math.cos(racine.y * rad), s = Math.sin(racine.y * rad), [X, Y, Z] = racine.p; B = [c, 0, s, X + p[0] - c * p[0] - s * p[2], 0, 1, 0, Y, -s, 0, c, Z + p[2] + s * p[0] - c * p[2]]; } else B = M.subarray(a * 12, a * 12 + 12);
      for (let r = 0; r < 3; r++) { const x = B[r * 4], y = B[r * 4 + 1], z = B[r * 4 + 2], w = B[r * 4 + 3]; M[q + r * 4] = x * L9[0] + y * L9[3] + z * L9[6]; M[q + r * 4 + 1] = x * L9[1] + y * L9[4] + z * L9[7]; M[q + r * 4 + 2] = x * L9[2] + y * L9[5] + z * L9[8]; M[q + r * 4 + 3] = x * tx + y * ty + z * tz + w; }
    }
    G.set(M); version++;
  }
  const xf = (i, p) => { const q = i * 12; return [0, 4, 8].map(r => M[q + r] * p[0] + M[q + r + 1] * p[1] + M[q + r + 2] * p[2] + M[q + r + 3]); };
  const vec = (i, p) => { const q = i * 12; return [0, 4, 8].map(r => M[q + r] * p[0] + M[q + r + 1] * p[1] + M[q + r + 2] * p[2]); };
  const place = (p, J, W, o) => { let x = 0, y = 0, z = 0, s = 0; for (let k = 0; k < 4; k++) { const w = W[o + k]; if (!w) continue; const q = J[o + k] * 12; s += w; x += w * (M[q] * p[0] + M[q + 1] * p[1] + M[q + 2] * p[2] + M[q + 3]); y += w * (M[q + 4] * p[0] + M[q + 5] * p[1] + M[q + 6] * p[2] + M[q + 7]); z += w * (M[q + 8] * p[0] + M[q + 9] * p[1] + M[q + 10] * p[2] + M[q + 11]); } return [x / s, y / s, z / s]; };
  const tourne = (p, J, W, o) => { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = W[o + k]; if (!w) continue; const q = J[o + k] * 12; x += w * (M[q] * p[0] + M[q + 1] * p[1] + M[q + 2] * p[2]); y += w * (M[q + 4] * p[0] + M[q + 5] * p[1] + M[q + 6] * p[2]); z += w * (M[q + 8] * p[0] + M[q + 9] * p[1] + M[q + 10] * p[2]); } return v.norm([x, y, z]); };

  /* ---------- sommets de la peau ---------- */
  const repos = m => { if (m.P) return m.P; const Q = m.P = new Float32Array(m.v * 3); for (let i = 0; i < m.v * 3; i++) { const k = i % 3; Q[i] = m.lo[k] + m.p[i] / 65535 * m.ex[k]; } return Q; };
  const normale = (m, i) => { let x = m.q[i * 2] / 127, y = m.q[i * 2 + 1] / 127, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); } return v.norm([x, y, z]); };
  function pose(m) { // positions actuelles de tous les sommets (toucher du doigt)
    if (m.pv === version) return m.PP; const Q = repos(m), o = m.PP = m.PP || new Float32Array(m.v * 3), J = m.j, W = m.w;
    if (!J) { const q = m.jt * 12; for (let i = 0; i < m.v; i++) { const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; for (let r = 0; r < 3; r++) o[i * 3 + r] = M[q + r * 4] * x + M[q + r * 4 + 1] * y + M[q + r * 4 + 2] * z + M[q + r * 4 + 3]; } }
    else for (let i = 0; i < m.v; i++) { const x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; let X = 0, Y = 0, Z = 0, s = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const w = W[k]; if (!w) continue; const q = J[k] * 12; s += w; X += w * (M[q] * x + M[q + 1] * y + M[q + 2] * z + M[q + 3]); Y += w * (M[q + 4] * x + M[q + 5] * y + M[q + 6] * z + M[q + 7]); Z += w * (M[q + 8] * x + M[q + 9] * y + M[q + 10] * z + M[q + 11]); } o[i * 3] = X / s; o[i * 3 + 1] = Y / s; o[i * 3 + 2] = Z / s; }
    m.pv = version; return o;
  }
  // point de la peau, collé au sommet i : position et normale actuelles
  const sommet = (m, i) => { const Q = repos(m), p = [Q[i * 3], Q[i * 3 + 1], Q[i * 3 + 2]]; return m.j ? place(p, m.j, m.w, i * 4) : xf(m.jt, p); };
  const dehors = (m, i) => m.j ? tourne(normale(m, i), m.j, m.w, i * 4) : v.norm(vec(m.jt, normale(m, i)));
  // repère cylindrique d'un segment de membre : t le long, angle 0 devant, 90 dehors, 180 derrière, -90 dedans
  const SEG = { bras: ['epaule', 'coude'], avantbras: ['coude', 'poignet'], cuisse: ['hanche', 'genou'], jambe: ['genou', 'cheville'] }, cache = {};
  function surPeau(seg, s, t0, ang) { // sommet de peau le plus proche
    const c = seg + s + t0 + '_' + ang; if (cache[c] != null) return cache[c]; const m = K.peau, Q = repos(m), a = P[IX[SEG[seg][0] + s]], b = P[IX[SEG[seg][1] + s]], k = s === 'L' ? 1 : -1, u = v.norm(v.sub(b, a)), L = v.len(v.sub(b, a)), av = v.norm(v.sub([0, 0, 1], v.mul(u, u[2]))); let la = v.cross(u, av); if (la[0] * k < 0) la = v.mul(la, -1); let best = 0, bd = 1e9;
    const bras = seg === 'bras' || seg === 'avantbras'; for (let i = 0; i < m.v; i++) { const x = Q[i * 3] - a[0], y = Q[i * 3 + 1] - a[1], z = Q[i * 3 + 2] - a[2], d = x * u[0] + y * u[1] + z * u[2]; if (Math.abs(d - t0 * L) > .3) continue; const X = x - d * u[0], Y = y - d * u[1], Z = z - d * u[2], r = Math.hypot(X, Y, Z); if (r > (bras ? .75 : 1.25)) continue; let f = Math.atan2(X * la[0] + Y * la[1] + Z * la[2], X * av[0] + Y * av[1] + Z * av[2]) / rad - ang; f = ((f + 540) % 360) - 180; const e = (d - t0 * L) ** 2 + (f * rad * r) ** 2; if (e < bd) { bd = e; best = i; } }
    return cache[c] = best;
  }
  function presDe(p, ok) { const m = K.peau, Q = repos(m); let best = 0, bd = 1e9; for (let i = 0; i < m.v; i++) { if (ok && !ok(i)) continue; const d = (Q[i * 3] - p[0]) ** 2 + (Q[i * 3 + 1] - p[1]) ** 2 + (Q[i * 3 + 2] - p[2]) ** 2; if (d < bd) { bd = d; best = i; } } return best; }

  /* ---------- postures ---------- */
  const deux = f => { const o = {}; for (const [s, k] of [['L', 1], ['R', -1]]) { const p = f(k, s); for (const j in p) o[j + s] = p[j]; } return o; };
  const POSES = {
    debout: { }, repos: deux(k => ({ epaule: [2, 0, -5 * k], coude: [-10, 0, 0], avb1: [38 * k, 0, 0], avb2: [38 * k, 0, 0], index: [-14, 0, 0], majeur: [-18, 0, 0], annulaire: [-22, 0, 0], auriculaire: [-24, 0, 0], index2: [-16, 0, 0], majeur2: [-20, 0, 0], annulaire2: [-22, 0, 0], auriculaire2: [-22, 0, 0] })),
    assis: { ...deux(k => ({ hanche: [-86, 8 * k, 0], genou: [82, 0, 0], cheville: [12, 0, 0], epaule: [-17, 0, -2 * k], coude: [-37, -13 * k, 0], index: [-8, 0, 0], majeur: [-10, 0, 0], annulaire: [-12, 0, 0], auriculaire: [-12, 0, 0], index2: [-10, 0, 0], majeur2: [-12, 0, 0], annulaire2: [-14, 0, 0], auriculaire2: [-14, 0, 0] })), thorax: [3, 0, 0], cou: [2, 0, 0] }
  };
  function poser(p, o = {}) { const q = typeof p === 'string' ? POSES[p] : p; tgt.fill(0); for (const j in q) tgt.set(q[j], IX[j] * 3); racT = { p: o.p || [0, 0, 0], y: o.y || 0 }; vit = o.v || 5; if (o.sec) { cur.set(tgt); racine = { p: racT.p.slice(), y: racT.y }; add.fill(0); calcule(); } }
  // où sont les articulations dans une posture donnée, sans toucher à la posture en cours
  function articulations(q) { const c = cur.slice(), a = add.slice(), r = racine, g = version; cur.fill(0); add.fill(0); racine = { p: [0, 0, 0], y: 0 }; const Q = typeof q === 'string' ? POSES[q] : q; for (const j in Q) cur.set(Q[j], IX[j] * 3); calcule(); const o = {}; N.forEach((x, i) => { o[x] = xf(i, P[i]); }); cur.set(c); add.set(a); racine = r; calcule(); return o; }
  const regle = (j, a) => { tgt.set(a, IX[j] * 3); };

  /* ---------- gestes : fonctions du temps ajoutées à la posture ---------- */
  const geste = (nom, fn, T) => { gestes = gestes.filter(g => g.nom !== nom); gestes.push({ nom, fn, T, t0: temps }); };
  const arrete = nom => { gestes = nom ? gestes.filter(g => g.nom !== nom) : []; };
  // secousse d'un réflexe : départ sec, retour amorti
  const secousse = (t, T = .55, osc = 0) => { if (t < 0) return 0; const m = t < .09 ? E.sstep(0, .09, t) : Math.exp(-(t - .09) / (T * .42)) * (osc ? Math.cos((t - .09) * osc) : 1); return m; };
  // mouvement demandé : monte, tient, redescend. f : fraction de l'amplitude normale
  const effort = (t, T = 2.6) => E.sstep(0, .55, t) * (1 - E.sstep(T - .6, T, t));

  /* ---------- marche sur place ---------- */
  const bosse = (x, c, l) => { let d = Math.abs(((x - c) % 1 + 1.5) % 1 - .5); return Math.exp(-(d * d) / (l * l)); };
  function pas(ty, cote, t) { // ty : normale, steppage, fauchage, spastique, ataxique, dandinante ; cote : 'L', 'R' ou '2'
    const V = { normale: .92, steppage: .86, fauchage: .6, traine: .62, spastique: .55, ataxique: .7, dandinante: .8 }[ty] || .9, f = t * V, o = {}; let by = .10 * Math.cos(4 * Math.PI * f), rx = 0;
    for (const [s, k, d] of [['L', 1, 0], ['R', -1, .5]]) {
      const x = ((f + d) % 1 + 1) % 1, mal = cote === '2' || cote === s, c = Math.cos(2 * Math.PI * x), w = bosse(x, .76, .13); let h = -(9 + 21 * c), g = 6 + 11 * bosse(x, .14, .08) + 54 * bosse(x, .73, .11), a = -8 * bosse(x, .42, .13) + 16 * bosse(x, .62, .07) - 3 * w, ab = 0, rot = 0, sh = 17 * c, el = -18 - 7 * c;
      if (ty === 'steppage' && mal) { h -= 25 * w; g += 24 * w; a = 32 * bosse(x, .8, .2) + 12 * bosse(x, .02, .08) - 6 * bosse(x, .4, .13); }
      if ((ty === 'fauchage' || ty === 'traine') && mal) { h = -(5 + 13 * c); g = 7 + 7 * w; a = 17; ab = 15 * w; rot = 10 * w * k; }
      if (ty === 'spastique') { h = -(7 + 12 * c); g = 13 + 9 * w; a = 14; ab = -3.5 + 4 * w; by *= .5; }
      if (ty === 'ataxique') { const z = Math.sin(f * 7.3 + d * 9) * 3; h -= 15 * w + z; g += 8 * w - 6 * bosse(x, .96, .06); ab = 9 + z; a -= 8 * w; }
      if (ty === 'dandinante') { ab = 5; sh *= .6; }
      o['hanche' + s] = [h, rot, ab * k]; o['genou' + s] = [Math.max(0, g), 0, 0]; o['cheville' + s] = [a, 0, 0];
      if (ty === 'fauchage' && mal) { Object.assign(o, { ['epaule' + s]: [-6, 26 * -k, 3 * k], ['coude' + s]: [-84, -14 * k, 0], ['avb1' + s]: [48 * k, 0, 0], ['avb2' + s]: [48 * k, 0, 0], ['poignet' + s]: [-32, 0, 0] }); for (const d2 of ['index', 'majeur', 'annulaire', 'auriculaire']) { o[d2 + s] = [-52, 0, 0]; o[d2 + '2' + s] = [-62, 0, 0]; } }
      else { o['epaule' + s] = [-sh * (ty === 'ataxique' ? .5 : 1), 0, (ty === 'ataxique' ? 15 : 3) * k]; o['coude' + s] = [el, 0, 0]; o['avb1' + s] = [36 * k, 0, 0]; o['avb2' + s] = [36 * k, 0, 0]; for (const d2 of ['index', 'majeur', 'annulaire', 'auriculaire']) { o[d2 + s] = [-20, 0, 0]; o[d2 + '2' + s] = [-22, 0, 0]; } }
    }
    const q = Math.cos(2 * Math.PI * f); o.bassin = [0, -4 * q, ty === 'dandinante' ? 8 * Math.sin(2 * Math.PI * f) : 1.6 * Math.sin(2 * Math.PI * f)]; o.thorax = [ty === 'ataxique' ? 4 : 1, 7 * q, ty === 'dandinante' ? -17 * Math.sin(2 * Math.PI * f) : ty === 'ataxique' ? 4 * Math.sin(f * 5) : -1.6 * Math.sin(2 * Math.PI * f)]; if (ty === 'ataxique') o.cou = [14, 0, 0]; if (ty === 'fauchage') { const k = cote === 'L' ? 1 : -1; o.thorax[2] -= 5 * k * bosse(((f + (cote === 'L' ? 0 : .5)) % 1), .76, .14); }
    return { o, y: by };
  }
  const marcher = (ty, cote) => { marche = ty ? { ty, cote, t0: temps } : null; };

  /* ---------- une image ---------- */
  let calme = 0;
  function image(dt) {
    temps += dt; let b = 0; const k = 1 - Math.exp(-dt * vit);
    if (marche) { const { o, y } = pas(marche.ty, marche.cote, temps - marche.t0), kk = 1 - Math.exp(-dt * 14); tgt.fill(0); for (const j in o) tgt.set(o[j], IX[j] * 3); racT.p = [racT.p[0], y, racT.p[2]]; for (let i = 0; i < cur.length; i++) cur[i] += (tgt[i] - cur[i]) * kk; b = 1; }
    else for (let i = 0; i < cur.length; i++) { const d = tgt[i] - cur[i]; if (Math.abs(d) > .02) { cur[i] += d * k; b = 1; } else cur[i] = tgt[i]; }
    for (let i = 0; i < 3; i++) { const d = racT.p[i] - racine.p[i]; if (Math.abs(d) > .0005) { racine.p[i] += d * k; b = 1; } } { const d = racT.y - racine.y; if (Math.abs(d) > .02) { racine.y += d * k; b = 1; } }
    if (gestes.length) { add.fill(0); gestes = gestes.filter(g => temps - g.t0 < g.T); for (const g of gestes) { const o = g.fn(temps - g.t0); for (const j in o) { const i = IX[j] * 3; for (let q = 0; q < 3; q++) add[i + q] += o[j][q]; } } b = 1; calme = 0; } else if (calme++ < 1) { add.fill(0); b = 1; }
    if (b) calcule();
  }
  poser('debout', { sec: true });
  return { N, IX, P, POSES, articulations, poser, regle, geste, arrete, secousse, effort, marcher, image, calcule, xf, vec, place, tourne, repos, normale, pose, sommet, dehors, surPeau, presDe, cur, tgt, get version() { return version; }, get marche() { return marche; }, get t() { return temps; }, get racine() { return racine; } };
};
