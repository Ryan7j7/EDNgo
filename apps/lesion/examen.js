'use strict';
/* L'examen du patient : force, réflexes, piqûre, vibration, marche, visage, et les manœuvres (Barré, Mingazzini, tonus, Lasègue, Romberg, Tinel…).
   Chaque geste joue la vraie réponse, calculée d'après la lésion. */
window.makeExamen = (S, U) => {
  const { v, clamp, sstep } = E, C = window.C, H = S.H, J = n => H.xf(S.JI[n], H.P[S.JI[n]]), K = { G: 1, D: -1 }, SU = { G: 'L', D: 'R' }, COTES = ['G', 'D'], DOIGTS = ['index', 'majeur', 'annulaire', 'auriculaire'];
  let e = C.vide(), jeton = 0, outil = null, piqPrete = false;
  const attends = async ms => { const j = jeton; await U.pause(U.calme ? Math.min(ms, 260) : ms); return j === jeton; };
  // les cadrages visent la posture finale, pas celle du moment
  const PLANTE = { ...H.POSES.assis }; for (const c of COTES) { PLANTE['genou' + SU[c]] = [34, 0, 0]; PLANTE['cheville' + SU[c]] = [-2, 0, 0]; PLANTE['hanche' + SU[c]] = [-86, 9 * K[c], 0]; }
  const PA = H.articulations('assis'), PP = H.articulations(PLANTE), milieu = (...L) => v.mul(L.map(n => PA[n]).reduce(v.add), 1 / L.length), milieuP = (...L) => v.mul(L.map(n => PP[n]).reduce(v.add), 1 / L.length);

  /* ---------- cadrages ---------- */
  const large = () => S.W >= 860;
  const VUES = { tout: () => ({ t: [0, -6.35, 1.3], r: 6.4, y: .5, p: .1 }), bras: () => ({ t: v.add(milieu('coudeL', 'coudeR', 'epauleL', 'epauleR'), [0, -.4, .9]), r: 4.6, y: .42, p: .12 }), mains: () => ({ t: v.add(milieu('poignetL', 'poignetR'), [0, .5, .6]), r: 4.3, y: .12, p: .32 }), genoux: () => ({ t: v.add(milieu('genouL', 'genouR'), [0, -1.5, .6]), r: 4.3, y: .62, p: .1 }), pieds: () => ({ t: v.add(milieu('chevilleL', 'chevilleR'), [0, .35, .5]), r: 3.7, y: .5, p: .14 }), hanches: () => ({ t: v.add(milieu('genouL', 'genouR'), [0, .4, -.6]), r: 4.3, y: .42, p: .3 }), visage: () => ({ t: [0, -.72, .2], r: 1.75, y: .06, p: .0 }), plante: () => ({ t: v.add(milieuP('chevilleL', 'chevilleR'), [0, .35, .3]), r: 4.3, y: .16, p: -.16 }), dosbras: () => ({ t: v.add(milieu('coudeL', 'coudeR'), [0, .2, 0]), r: 4.2, y: 2.55, p: .1 }), barre: () => ({ t: [0, -3.5, 2.0], r: 4.9, y: .86, p: .2 }), lit: () => ({ t: [.7, -7.2, 0], r: S.W >= 860 ? 7.2 : 6.7, y: .92, p: .3 }), ventre: () => ({ t: [0, -4.6, .4], r: 3.5, y: .2, p: .06 }), dos: () => ({ t: [0, -4.1, -.4], r: 3.9, y: 2.72, p: .1 }), epaules: () => ({ t: [0, -3.0, .2], r: 3.6, y: .3, p: .1 }), jambes: () => ({ t: [0, -11.6, .8], r: 5.2, y: .5, p: .14 }), debout: () => ({ t: [0, -8.0, 0], r: 8.8, y: .5, p: .05 }), cou: () => ({ t: [0, -3.2, -.3], r: 4.6, y: 2.0, p: .1 }) };
  let ech = 1; const cadre = (n, T = 1.1) => { const q = VUES[n](); S.fixe(); S.vers({ ...q, r: q.r * ech }, T); }; // ech : recul quand la scène est petite

  /* ---------- installation ---------- */
  const DECOR = { peau: { op: 1 }, short: { op: 1 }, visage: { op: 1 }, paupiere: { op: 1 }, meuble: { op: 1 } };
  let pose = {};
  function posture() { // assis, avec ce que la lésion change au repos
    pose = { ...H.POSES.assis }; for (const c of COTES) { const s = SU[c], k = K[c]; if (e.f.piedR[c] <= 1) pose['cheville' + s] = [26, 0, 0]; if (e.r.bicipital[c] === 'v' && e.f.bras[c] <= 2) { pose['epaule' + s] = [-14, 20 * -k, 2 * k]; pose['coude' + s] = [-72, -22 * k, 0]; pose['avb1' + s] = [30 * k, 0, 0]; pose['avb2' + s] = [30 * k, 0, 0]; pose['poignet' + s] = [-24, 0, 0]; for (const d of DOIGTS) { pose[d + s] = [-42, 0, 0]; pose[d + '2' + s] = [-55, 0, 0]; } } }
    return pose;
  }
  function installe(ex, o = {}) { jeton++; e = ex || C.vide(); range(); piqPrete = false; deboutOn = false; if (alite) { alite = false; TABLE(false); } H.marcher(null); H.poser(posture(), { v: o.v || 4, sec: o.sec }); S.etat(DECOR, o.sec); S.masque(false); visageRepos(); outil = null; }
  function range() { for (const n of ['marteau_tete', 'marteau_corps', 'aiguille_pointe', 'aiguille_corps', 'diapason']) S.O[n].put({ op: 0 }); if (suivi) { S.oteChaque(suivi); suivi = null; } if (vibro) { S.oteFx(vibro); vibro = null; } }
  let suivi = null, vibro = null;
  const force = (m, c) => e.f[m][c], AMP = [0, .05, .2, .5, .8, 1];
  const debout = () => H.marche || !!deboutOn; let deboutOn = false;
  function assieds(T) { if (alite) { U.voile(true); setTimeout(() => U.voile(false), 200); alite = false; TABLE(false); H.poser(posture(), { sec: true }); } if (H.marche || deboutOn) { deboutOn = false; H.marcher(null); H.poser(posture(), { v: 3.2 }); S.etat({ ...DECOR, peau: { op: 1, peint: S.O.peau.tgt.peint }, short: { op: 1, peint: S.O.short.tgt.peint } }); } }

  /* ---------- force : les deux côtés en même temps ---------- */
  const MV = {
    bras: [k => ({ epaule: [6, 0, 74 * k] }), 'bras'], coudeF: [k => ({ coude: [-74, 6 * k, 0], epaule: [6, 0, 0] }), 'bras'], coudeE: [k => ({ epaule: [-46, 0, 3 * k], coude: [35, 12 * k, 0] }), 'bras'],
    doigtsF: [() => ({ index: [-66, 0, 0], majeur: [-68, 0, 0], annulaire: [-70, 0, 0], auriculaire: [-70, 0, 0], index2: [-84, 0, 0], majeur2: [-84, 0, 0], annulaire2: [-84, 0, 0], auriculaire2: [-84, 0, 0], thenar: [-22, 0, 0], pouce: [-26, 0, 0] }), 'mains'],
    doigtsA: [k => ({ index: [4, 0, 13 * k], majeur: [5, 0, 2 * k], annulaire: [6, 0, -9 * k], auriculaire: [7, 0, -21 * k], thenar: [0, 0, 14 * k], pouce: [0, 0, 6 * k] }), 'mains'], pouce: [k => ({ thenar: [-30, -34 * k, -26 * k], pouce: [-34, -10 * k, -14 * k], auriculaire: [-34, 0, 0], auriculaire2: [-30, 0, 0] }), 'mains'],
    hanche: [() => ({ hanche: [-24, 0, 0], genou: [10, 0, 0] }), 'hanches'], genou: [() => ({ genou: [-74, 0, 0] }), 'genoux'], fesse: [k => ({ hanche: [0, 24 * k, 0] }), 'hanches'], piedR: [() => ({ cheville: [-34, 0, 0], hallux: [-26, 0, 0], orteils: [-20, 0, 0] }), 'pieds'], piedP: [() => ({ cheville: [26, 0, 0], hallux: [8, 0, 0] }), 'pieds'],
    poignet: [() => ({ poignet: [88, 0, 0], index: [12, 0, 0], majeur: [14, 0, 0], annulaire: [16, 0, 0], auriculaire: [16, 0, 0] }), 'mains']
  };
  const ajoute = (o, f, s, a) => { for (const j in f) { const x = f[j]; o[j + s] = [x[0] * a, x[1] * a, x[2] * a]; } };
  async function testeForce(m) {
    const j = ++jeton; range(); assieds(); H.arrete(); outil = 'force'; const [fn, vue] = MV[m]; cadre(vue);
    if (m === 'poignet') { for (const c of COTES) { const s = SU[c], k = K[c], q = [-.2, 0, 0]; H.regle('avb1' + s, [74 * k, 0, 0]); H.regle('avb2' + s, [74 * k, 0, 0]); H.regle('coude' + s, [-62, -4 * k, 0]); H.regle('epaule' + s, [-14, 0, 4 * k]); H.regle('poignet' + s, [-50, 0, 0]); } } else H.poser(posture(), { v: 5 });
    if (!await attends(m === 'poignet' ? 1150 : 700)) return null; const reps = e.fat ? 4 : 1, T = e.fat ? 1.25 : 2.4;
    H.geste('force', t => { const o = {}, n = Math.min(reps - 1, Math.floor(t / T)), u = t - n * T; for (const c of COTES) { let a = AMP[e.fat ? Math.max(1, 5 - n * (m === 'bras' || m === 'hanche' ? 1.35 : 1.1)) | 0 : force(m, c)] ?? 1; const f5 = force(m, c); if (!e.fat && f5 > 0 && f5 < 5) a *= 1 + .06 * Math.sin(t * 31 + K[c]); ajoute(o, fn(K[c]), SU[c], a * H.effort(u, T)); } return o; }, reps * T + .05);
    if (!await attends(reps * T * 1000 * .8)) return null; const r = { G: force(m, 'G'), D: force(m, 'D') }; attends(900).then(ok => { if (ok) H.poser(posture(), { v: 3 }); }); return j === jeton ? r : null;
  }

  // le même mouvement, sans attente : forces de chaque côté, pendant T secondes (film)
  function montre(m, G, D, T = 2.6) { const fn = MV[m][0], f = { G, D }; H.geste('force', t => { const o = {}; for (const c of COTES) { if (f[c] == null) continue; const g = typeof f[c] === 'function' ? f[c](t) : AMP[f[c]] * (f[c] > 0 && f[c] < 5 ? 1 + .06 * Math.sin(t * 31 + K[c]) : 1); ajoute(o, fn(K[c]), SU[c], g * H.effort(t, T)); } return o; }, T + .05); }

  /* ---------- marteau ---------- */
  const SITE = { bicipital: ['bras', .965, -8, 'bras'], styloradial: ['avantbras', .86, 78, 'mains'], tricipital: ['bras', .84, 172, 'dosbras'], rotulien: ['jambe', .045, 0, 'genoux'], achilleen: ['jambe', .9, 180, 'pieds'] };
  const REP = { bicipital: k => ({ coude: [-17, 0, 0] }), styloradial: k => ({ coude: [-15, 0, 0], avb2: [-10 * k, 0, 0] }), tricipital: k => ({ coude: [17, 0, 0] }), rotulien: k => ({ genou: [-23, 0, 0] }), achilleen: k => ({ cheville: [17, 0, 0], hallux: [5, 0, 0] }) };
  const site = (r, c) => H.surPeau(SITE[r][0], SU[c], SITE[r][1], SITE[r][2]), ptSite = (r, c) => H.sommet(S.K.peau, site(r, c)), nSite = (r, c) => H.dehors(S.K.peau, site(r, c));
  function frappe(r, c, fin) { // le marteau arrive, frappe, repart ; r : réflexe, ou sommet de la peau
    const T0 = .55, D = 1.35, ptSite = (a, b) => typeof a === 'number' ? H.sommet(S.K.peau, a) : H.sommet(S.K.peau, site(a, b)), nSite = (a, b) => typeof a === 'number' ? H.dehors(S.K.peau, a) : H.dehors(S.K.peau, site(a, b)); let t = 0, tape = false; range(); for (const n of ['marteau_tete', 'marteau_corps']) S.O[n].put({ op: 1 });
    suivi = S.chaque((_, dt) => {
      t += dt; const p = ptSite(r, c), n = nSite(r, c), cam = S.C ? S.C.x : [1, 0, 0]; let X = v.norm(v.sub(cam, v.mul(n, v.dot(cam, n)))); if (r === 'achilleen' || r === 'tricipital') X = v.norm(v.sub([K[c] * .8, .2, r === 'tricipital' ? -.3 : -.4], v.mul(n, v.dot([K[c] * .8, .2, r === 'tricipital' ? -.3 : -.4], n)))); else if (v.dot(X, [K[c], 0, 0]) < 0 && Math.abs(X[0]) > .3) X = v.mul(X, 1);
      const a = t < T0 * .6 ? .75 * sstep(0, T0 * .5, t) + .05 : t < T0 ? .8 * (1 - ((t - T0 * .6) / (T0 * .4)) ** 2) : t < T0 + .18 ? .42 * sstep(T0, T0 + .16, t) : .42 + .5 * sstep(T0 + .18, D, t), loin = (1 - sstep(0, T0 * .5, t)) * 1.6 + sstep(D - .45, D, t) * 2.2, Y = v.cross(n, X), ca = Math.cos(a), sa = Math.sin(a), X2 = v.add(v.mul(X, ca), v.mul(n, sa * -1)), Z2 = v.add(v.mul(n, ca), v.mul(X, sa)), piv = v.add(p, v.add(v.mul(X, 2.2), v.mul(n, .31))), q = v.add(v.sub(piv, v.add(v.mul(X2, 2.2), v.mul(Z2, .31))), v.mul(n, loin));
      for (const m of ['marteau_tete', 'marteau_corps']) S.pose(S.O[m], X2, Y, Z2, q); if (!tape && t >= T0) { tape = true; S.choc(() => ptSite(r, c), '#ffd9a8', .5); fin && fin(); } if (t > D) range();
    });
  }
  const reponse = (r, c, et) => { if (et === 'a') return; const A = et === 'v' ? 1.75 : 1, os = r === 'rotulien' ? (et === 'v' ? 9 : 6.5) : et === 'v' ? 13 : 0; H.geste('ref' + r + c, t => { const o = {}; ajoute(o, REP[r](K[c]), SU[c], A * H.secousse(t - .04, r === 'rotulien' || et === 'v' ? 1.5 : .75, os)); return o; }, 2.4); };
  async function testeReflexe(r, cs = COTES) {
    const j = ++jeton; H.arrete(); assieds(); outil = 'marteau'; if (r === 'plantaire') return plantaire(cs); H.poser(posture(), { v: 5 }); if (r === 'tricipital') for (const c of COTES) { H.regle('epaule' + SU[c], [-2, 0, 16 * K[c]]); H.regle('coude' + SU[c], [-86, -48 * K[c], 0]); } if (r === 'styloradial') for (const c of COTES) { H.regle('avb1' + SU[c], [44 * K[c], 0, 0]); H.regle('avb2' + SU[c], [44 * K[c], 0, 0]); }
    cadre(SITE[r][3]); if (!await attends(950)) return null;
    for (const c of cs) { frappe(r, c, () => reponse(r, c, e.r[r][c])); if (!await attends(cs.length > 1 ? 1900 : 1700)) return null; } range(); return j === jeton ? { G: e.r[r].G, D: e.r[r].D } : null;
  }
  // l'aiguille remonte le bord externe de la plante ; q : f flexion, e extension (Babinski), i rien
  function gratte(c, q) {
    const s = SU[c], P0 = plante(c); let t = 0; range(); for (const n of ['aiguille_pointe', 'aiguille_corps']) S.O[n].put({ op: 1 }); let rep = false;
      suivi = S.chaque((_, dt) => { t += dt; const u = sstep(.35, 1.45, t), i = u * (P0.length - 1), a = P0[Math.floor(i)], b = P0[Math.min(P0.length - 1, Math.floor(i) + 1)], p = v.lerp(H.sommet(S.K.peau, a), H.sommet(S.K.peau, b), i % 1), n = H.dehors(S.K.peau, a), Z = v.norm(v.add(n, [K[c] * .5, -.75, 0])), X = v.norm(v.cross([0, 1, 0], Z)), l = (1 - sstep(0, .35, t)) * 1.2 + sstep(1.6, 2, t) * 1.8; for (const m of ['aiguille_pointe', 'aiguille_corps']) S.pose(S.O[m], X, v.cross(Z, X), Z, v.add(p, v.mul(Z, l))); if (!rep && t > .95) { rep = true; if (q !== 'i') H.geste('pl' + c, x => { const k = sstep(0, .28, x) * (1 - sstep(1.5, 2.1, x)); return q === 'e' ? { ['hallux' + s]: [-46 * k, 0, 0], ['orteils' + s]: [-12 * k, 0, 0], ['cheville' + s]: [-7 * k, 0, 0] } : { ['hallux' + s]: [22 * k, 0, 0], ['orteils' + s]: [26 * k, 0, 0] }; }, 2.2); } });
  }
  async function plantaire(cs) {
    const j = jeton; range(); H.poser(posture(), { v: 5 }); for (const c of COTES) for (const j of ['genou', 'cheville', 'hanche']) H.regle(j + SU[c], PLANTE[j + SU[c]]); cadre('plante'); if (!await attends(1150)) return null;
    for (const c of cs) { gratte(c, e.p[c]);
      if (!await attends(2500)) return null; }
    range(); return j === jeton ? { G: e.p.G, D: e.p.D } : null;
  }
  const plCache = {}; function plante(c) { if (plCache[c]) return plCache[c]; const s = SU[c], k = K[c], a = H.P[S.JI['cheville' + s]], b = H.P[S.JI['orteils' + s]], L = []; for (let i = 0; i <= 8; i++) { const u = i / 8, x = a[0] + k * (.12 + .42 * u - (u > .82 ? .5 * (u - .82) / .18 : 0)), z = a[2] - .25 + (b[2] - a[2] + .2) * u; L.push(H.presDe([x, -16.55, z], q => S.K.peau.y[q] === S.NERF.indexOf('tibial') || S.K.peau.r[q] === S.DERM.indexOf('S1'))); } return plCache[c] = L; }

  /* ---------- piqûre : la peau se découvre sous le doigt ---------- */
  const sent = (f, n, i) => { const m = S.K[n], Q = H.repos(m); return !(f && f(S.DERM[m.r[i]], S.NERF[m.y[i]], m.l[i] * 5, Q[i * 3] >= 0 ? 'G' : 'D')); };
  function prepPique() { if (piqPrete) return; piqPrete = true; for (const n of ['peau', 'short']) S.peins(n, i => sent(e.piq, n, i) ? 1 : 0, [C.NUM, melange(S.O[n].colP || S.O[n].col0, C.OK, n === 'peau' ? .52 : .4)]); S.masque(true); }
  const melange = (a, b, k) => { const x = E.hex(a), y = E.hex(b); return '#' + x.map((c, i) => Math.round((c + (y[i] - c) * k) * 255).toString(16).padStart(2, '0')).join(''); };
  function sortAiguille(p, n) { let X = v.sub(S.C.x, v.mul(n, v.dot(S.C.x, n))); X = v.norm(X); const Z = v.norm(v.add(v.mul(n, .8), v.mul(S.C.x, .55))); X = v.norm(v.cross(Z, v.cross(X, Z))); for (const m of ['aiguille_pointe', 'aiguille_corps']) { S.O[m].put({ op: 1 }); S.pose(S.O[m], X, v.cross(Z, X), Z, p); } }
  function outilPique() { jeton++; H.arrete(); assieds(); range(); outil = 'aiguille'; prepPique(); S.applique({ 'peau,short': { op: 1, peint: .95 } }); if (!debout()) H.poser(posture(), { v: 4 }); }
  // touche la peau en (x, y) : renvoie ce que sent le patient
  function pique(x, y) { const r = S.rayon(x, y, ['peau', 'short']); if (!r) return null; const m = S.K[r.n], ok = sent(e.piq, r.n, r.i), petit = r.l > 700 ? .34 : .62; S.decouvre(r.q, petit); sortAiguille(r.p, H.dehors(m, r.i)); return { ok, z: S.DERM[r.r], n: S.NERF[r.y], c: r.s === 'L' ? 'G' : 'D', p: r.p, l: r.l }; }
  // l'aiguille remonte le ventre, en T secondes (film)
  function monte(T = 3.4, x = .3, y0 = -6.9, y1 = -2.7) { let t = 0; const I = []; for (let i = 0; i <= 40; i++) I.push(H.presDe([x, y0 + (y1 - y0) * i / 40, .95])); if (suivi) S.oteChaque(suivi); suivi = S.chaque((_, dt) => { t += dt; const u = clamp(t / T, 0, 1) * 40, i = Math.min(40, Math.round(u)), m = S.K.peau, Q = H.repos(m), a = I[i], q = [Q[a * 3], Q[a * 3 + 1], Q[a * 3 + 2]]; if (t < T) for (const dx of [-.55, 0, .35]) S.decouvre([q[0] + dx, q[1], q[2]], .75); sortAiguille(v.lerp(H.sommet(m, I[Math.floor(u)]), H.sommet(m, I[Math.min(40, Math.ceil(u))]), u % 1), H.dehors(m, a)); if (t > T + .3) { S.oteChaque(suivi); suivi = null; for (const n of ['aiguille_pointe', 'aiguille_corps']) S.O[n].put({ op: 0 }); } }); }
  async function balaie() { // toute la peau, de bas en haut
    const j = ++jeton; range(); prepPique(); S.applique({ 'peau,short': { op: 1, peint: .95 } }); const P = ['peau', 'short'].map(n => [n, H.repos(S.K[n])]); let y = -16.6; const f = S.chaque((_, dt) => { y += dt * 7.5; for (const [n, Q] of P) { const k = S.K[n].k; let b = false; for (let i = 0; i < S.K[n].v; i++) { const a = clamp((y - Q[i * 3 + 1]) * 2, 0, 1) * 255; if (a > k[i]) { k[i] = a; b = true; } } if (b) S.R.maj(S.K[n], 'k'); } if (y > 1.8 || j !== jeton) S.oteChaque(f); }); await attends(2500); return j === jeton;
  }
  const leveLeve = on => { if (on) { deboutOn = true; H.poser('repos', { v: 3.2 }); S.etat({ peau: { op: 1, peint: S.O.peau.tgt.peint }, short: { op: 1, peint: S.O.short.tgt.peint }, visage: { op: 1 }, paupiere: { op: 1 } }); } else assieds(); };

  /* ---------- diapason ---------- */
  const OSV = { main: { n: 'Mains', f: c => H.surPeau('avantbras', SU[c], .97, 88), v: 'mains' }, genou: { n: 'Genoux', f: c => H.surPeau('jambe', SU[c], .13, 0), v: 'genoux' }, cheville: { n: 'Chevilles', f: c => H.surPeau('jambe', SU[c], .985, 90), v: 'pieds' }, orteil: { n: 'Gros orteils', f: c => { const s = SU[c]; return H.presDe(v.add(H.P[S.JI['hallux' + s]], [0, .2, .12])); }, v: 'pieds' } };
  async function vibre(o, cs = COTES) {
    const j = ++jeton; H.arrete(); assieds(); range(); outil = 'diapason'; H.poser(posture(), { v: 5 }); cadre(OSV[o].v); if (!await attends(900)) return null; const res = {};
    for (const c of cs) { const i = OSV[o].f(c); let t = 0; res[c] = sent(e.vib, 'peau', i); S.O.diapason.put({ op: 1 }); if (suivi) S.oteChaque(suivi); suivi = S.chaque((_, dt) => { t += dt; const p = H.sommet(S.K.peau, i), n = H.dehors(S.K.peau, i), Z = v.norm(v.add(n, v.mul(S.C.x, .15))), l = (1 - sstep(0, .4, t)) * 1.4, X = v.norm(v.cross(Math.abs(Z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], Z)), tr = t > .4 ? .014 * Math.sin(t * 190) : 0; S.pose(S.O.diapason, X, v.cross(Z, X), Z, v.add(p, v.add(v.mul(Z, l), v.mul(X, tr)))); });
      if (!await attends(430)) return null; const p = () => H.sommet(S.K.peau, i), col = E.hex(res[c] ? C.OK : C.NUM); vibro = S.effet(q => { for (let a = 0; a < 3; a++) { const u = (q * 1.5 + a / 3) % 1; S.R.point(p(), col, (1 - u) * (res[c] ? .8 : .35), .15 + u * (res[c] ? 1.0 : .3)); } }); if (!await attends(1250)) return null; S.oteFx(vibro); vibro = null; }
    range(); return j === jeton ? res : null;
  }

  /* ---------- marche ---------- */
  async function marche() { const j = ++jeton; H.arrete(); range(); outil = 'marche'; const [ty, c] = e.marche; deboutOn = true; S.etat({ peau: { op: 1, peint: S.O.peau.tgt.peint }, short: { op: 1, peint: S.O.short.tgt.peint }, visage: { op: 1 }, paupiere: { op: 1 } }); S.fixe(); S.vers({ t: [0, -8.0, 0], r: 8.6, y: .85, p: .06 }, 1.3); if (ty === 'impossible') { H.poser('repos', { v: 3 }); if (!await attends(900)) return null; H.geste('chute', t => { const k = sstep(0, .7, t) * (1 - sstep(1.6, 2.3, t)); return { hancheL: [-34 * k, 0, 0], hancheR: [-34 * k, 0, 0], genouL: [58 * k, 0, 0], genouR: [58 * k, 0, 0], chevilleL: [-22 * k, 0, 0], chevilleR: [-22 * k, 0, 0], thorax: [16 * k, 0, 0] }; }, 2.4); if (!await attends(2300)) return null; assieds(); cadre('tout'); return ty; } H.marcher(ty, c === '2' || !c ? '2' : SU[c]); return await attends(2600) && j === jeton ? ty : null; }

  /* ---------- visage ---------- */
  function visageRepos() { S.sourire(0, 0); S.yeux({ G: [0, 1], D: [0, 1] }); const w = e.vis || {}, y = { G: [0, 1], D: [0, 1] }; if (w.horner) y[w.horner] = [.38, .55]; if (w.ptosis) y[w.ptosis] = [.62, 1]; if (w.per) { S.sourire(w.per === 'G' ? -5 : 0, w.per === 'D' ? -5 : 0); y[w.per] = [-.16, 1]; } if (w.cen) S.sourire(w.cen === 'G' ? -3 : 0, w.cen === 'D' ? -3 : 0); S.yeux(y); }
  async function visage() {
    const j = ++jeton; H.arrete(); range(); assieds(); outil = 'visage'; cadre('visage'); visageRepos(); if (!await attends(900)) return null; const w = e.vis || {}, g = c => w.deux ? 1.5 : w.cen === c ? 0 : w.per === c ? -5 : 9; S.sourire(g('G'), g('D')); if (!await attends(1900)) return null; visageRepos(); if (!await attends(500)) return null;
    const y = { G: [1, 1], D: [1, 1] }; if (w.per) y[w.per] = [.2, 1]; if (w.deux) y.G = y.D = [.35, 1]; S.yeux(y); if (!await attends(1300)) return null; visageRepos(); return j === jeton ? w : null;
  }

  /* ---------- couché sur la table ---------- */
  const COUCHE = { bassin: [-90, 0, 0], tronc: [3, 0, 0], thorax: [4, 0, 0], cou: [5, 0, 0], tete: [3, 0, 0], hancheL: [-2, 5, 3], hancheR: [-2, -5, -3], genouL: [4, 0, 0], genouR: [4, 0, 0], chevilleL: [20, 0, 0], chevilleR: [20, 0, 0], epauleL: [2, 0, 12], coudeL: [-14, -6, 0], epauleR: [2, 0, -12], coudeR: [-14, 6, 0], avb1L: [30, 0, 0], avb2L: [30, 0, 0], avb1R: [-30, 0, 0], avb2R: [-30, 0, 0] }, PC = [-1.7, S.TY + 1.12 - H.P[S.JI.bassin][1], -.75];
  let alite = false; const TABLE = on => { for (const [n, x] of [['table', 1.44], ['pied', 1.44], ['drap', 2.66]]) S.pose(S.O[n], [on ? x : 1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); };
  const au = (p, o = {}) => H.poser(p, { y: 90, p: PC, ...o });
  async function allonge() { if (alite) { au(COUCHE, { v: 4 }); cadre('lit', .9); return true; } const j = jeton; U.voile(true); if (!await attends(300)) { U.voile(false); return false; } if (deboutOn || H.marche) { deboutOn = false; H.marcher(null); } alite = true; TABLE(true); H.arrete(); au(COUCHE, { sec: true }); S.etat({ ...DECOR, peau: { op: 1, peint: S.O.peau.tgt.peint }, short: { op: 1, peint: S.O.short.tgt.peint } }, true); cadre('lit', 0); U.voile(false); return j === jeton; }
  const ferme = on => { if (on) S.yeux({ G: [1, 1], D: [1, 1] }); else visageRepos(); }, central = c => e.p[c] === 'e' || e.r.bicipital[c] === 'v' || e.r.rotulien[c] === 'v';

  /* ---------- manœuvres ---------- */
  // Barré : bras tendus, paumes en haut, yeux fermés. Main en avant, paumes en bas, si seul le poignet est touché
  async function barre(long) {
    const j = ++jeton; range(); assieds(); H.arrete(); outil = 'barre'; const bras = c => Math.min(e.f.bras[c], e.f.coudeE[c], e.f.coudeF[c]), tombe = COTES.some(c => e.f.poignet[c] <= 2 && bras(c) === 5), p = { ...posture() };
    for (const c of COTES) { const s = SU[c], k = K[c], a = tombe ? 74 * k : 0; p['epaule' + s] = [-80, 0, -3 * k]; p['coude' + s] = [-3, 0, 0]; p['avb1' + s] = [a, 0, 0]; p['avb2' + s] = [a, 0, 0]; p['poignet' + s] = tombe && e.f.poignet[c] <= 2 ? [-62, 0, 0] : [-3, 0, 0]; for (const d of DOIGTS) { p[d + s] = tombe && e.f.poignet[c] <= 2 ? [-24, 0, 0] : [-3, 0, 0]; p[d + '2' + s] = [-4, 0, 0]; } }
    cadre('barre'); H.poser(p, { v: 3.4 }); ferme(true); if (!await attends(1250)) return null; const T = long ? 5.6 : 4.4;
    H.geste('barre', t => { const o = {}; for (const c of COTES) { const s = SU[c], k = K[c]; if (e.fat) { const u = sstep(long ? 1.4 : 2.6, T - .8, t); ajoute(o, { epaule: [58 * u, 0, 0], coude: [-10 * u, 0, 0] }, s, 1); continue; } const w = bras(c), a = (5 - w) / 5; if (!a) continue; const u = sstep(.35, w < 2 ? 1.4 : 3.3, t), ce = central(c); ajoute(o, { epaule: [(w < 2 ? 74 : 68 * a + 8) * u, 0, 0], coude: [-(ce ? 16 : 5) * u, 0, 0], avb1: [(ce ? 40 * k : 0) * u, 0, 0], avb2: [(ce ? 40 * k : 0) * u, 0, 0], index: [-(ce ? 22 : 6) * u, 0, 0], majeur: [-(ce ? 24 : 6) * u, 0, 0], annulaire: [-(ce ? 26 : 6) * u, 0, 0], auriculaire: [-(ce ? 28 : 6) * u, 0, 0] }, s, 1); } return o; }, T);
    if (!await attends(T * 1000 - 500)) return null; ferme(false); H.poser(posture(), { v: 2.6 }); return j === jeton;
  }
  // Mingazzini : couché, cuisses verticales, jambes horizontales
  async function ming() {
    const j = ++jeton; range(); outil = 'ming'; if (!await allonge()) return null; au({ ...COUCHE, hancheL: [-88, 4, 0], hancheR: [-88, -4, 0], genouL: [88, 0, 0], genouR: [88, 0, 0], chevilleL: [4, 0, 0], chevilleR: [4, 0, 0] }, { v: 3 }); ferme(true); if (!await attends(1500)) return null;
    const T = 4.2; H.geste('ming', t => { const o = {}; for (const c of COTES) { const w = Math.min(e.f.hanche[c], e.f.genou[c]), a = e.fat ? .6 : (5 - w) / 5; if (!a) continue; const u = sstep(e.fat ? 1.6 : .3, w < 2 ? 1.2 : 3.2, t), g = w < 2 ? 1 : .35 + a * .75; ajoute(o, { hanche: [80 * g * u, 0, 0], genou: [-66 * g * u, 0, 0] }, SU[c], 1); } return o; }, T);
    if (!await attends(T * 1000 - 400)) return null; ferme(false); au(COUCHE, { v: 2.6 }); return j === jeton;
  }
  // tonus : mobilisation passive du coude, puis du genou. Spasticité : ça résiste, puis ça cède. Hypotonie : ça ballotte
  async function tonus() {
    const j = ++jeton; range(); assieds(); H.arrete(); outil = 'tonus'; H.poser(posture(), { v: 5 }); const etat = (c, haut) => { const v2 = haut ? ['bicipital', 'styloradial', 'tricipital'].some(r => e.r[r][c] === 'v') : e.r.rotulien[c] === 'v' || e.r.achilleen[c] === 'v', f = haut ? e.f.bras[c] : Math.min(e.f.hanche[c], e.f.genou[c]); return v2 ? 's' : f <= 3 && e.r[haut ? 'bicipital' : 'rotulien'][c] === 'a' ? 'h' : 'n'; };
    const course = (q, t, T) => { const u = clamp(t / T, 0, 1), al = u < .5 ? u * 2 : 2 - u * 2; if (q === 's') { const m = al < .42 ? al * 1.05 : al < .74 ? .44 + .012 * Math.sin(t * 46) : .44 + .56 * sstep(.74, .92, al); return m; } return q === 'h' ? sstep(0, 1, al) * 1.12 + .07 * Math.sin(t * 9) * al : sstep(0, 1, al); };
    for (const haut of [true, false]) { cadre(haut ? 'bras' : 'genoux'); if (!await attends(750)) return null; const T = 2.3; H.geste('tonus', t => { const o = {}; for (const c of COTES) { const d = c === 'D' ? 0 : T, x = t - d; if (x < 0 || x > T) continue; const q = etat(c, haut), a = course(q, x, T); ajoute(o, haut ? { coude: [-72 * a, 0, 0], ...(q === 'h' ? { poignet: [-34 * a, 0, 8 * Math.sin(x * 11) * a] } : {}) } : { genou: [-66 * a, 0, 0], ...(q === 'h' ? { cheville: [12 * a * Math.sin(x * 8), 0, 0] } : {}) }, SU[c], 1); } return o; }, T * 2); if (!await attends(T * 2000 + 100)) return null; }
    return j === jeton;
  }
  // Lasègue : jambe tendue levée jusqu'à la douleur ; an : angle de chaque côté
  async function lasegue(an = {}) { const j = ++jeton; range(); outil = 'lasegue'; if (!await allonge()) return null; if (!await attends(500)) return null; for (const c of COTES.slice().reverse()) { const A = an[c] || 82, T = 2.9; H.geste('las', t => { const u = sstep(.1, 1.5, t) * (1 - sstep(2.1, T, t)), tr = A < 70 && t > 1.4 && t < 2.2 ? 1.3 * Math.sin(t * 40) : 0; const o = {}; ajoute(o, { hanche: [-A * u + tr, 0, 0], genou: [-4 * u, 0, 0] }, SU[c], 1); if (A < 70 && t > 1.3 && t < 2.3) o.cou = [9, 0, 0]; return o; }, T); if (A < 70) setTimeout(() => { if (j === jeton) S.yeux({ G: [.8, 1], D: [.8, 1] }); }, 1300); if (!await attends(T * 1000)) return null; visageRepos(); } return j === jeton; }
  // debout, yeux fermés ; g : 0 stable, 1 oscille, 2 tombe
  async function romberg(g) { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'romberg'; deboutOn = true; S.etat({ peau: { op: 1, peint: S.O.peau.tgt.peint }, short: { op: 1, peint: S.O.short.tgt.peint }, visage: { op: 1 }, paupiere: { op: 1 } }); H.poser({ ...H.POSES.repos, hancheL: [0, 0, -4], hancheR: [0, 0, 4] }, { v: 3.2 }); cadre('debout'); if (!await attends(1200)) return null; ferme(true); const T = 3.8; H.geste('romb', t => { const a = g === 2 ? 3 + 13 * sstep(.8, 3, t) : g ? 5 : 1.1, x = Math.sin(t * 2.6) * a, z = Math.sin(t * 1.9 + 1) * a * .6; return { bassin: [z * .6, 0, x * .45], thorax: [z * .5, 0, x * .55], ...(g ? { epauleL: [-10 * g * sstep(.8, 2.4, t), 0, (12 + 14 * g) * sstep(.8, 2.4, t)], epauleR: [-10 * g * sstep(.8, 2.4, t), 0, -(12 + 14 * g) * sstep(.8, 2.4, t)] } : {}), ...(g === 2 ? { hancheL: [0, 0, 11 * sstep(2.2, 2.8, t)], hancheR: [-10 * sstep(2.6, 3.1, t), 0, -5 * sstep(2.2, 2.8, t)], genouR: [14 * sstep(2.6, 3.1, t), 0, 0] } : {}) }; }, T); if (!await attends(T * 1000 - 200)) return null; ferme(false); if (!await attends(500)) return null; assieds(); cadre('tout'); return j === jeton; }
  // Lhermitte : tête en avant ; la décharge descend le dos
  async function lhermitte(oui) { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'lherm'; H.poser({ ...posture(), cou: [30, 0, 0], tete: [14, 0, 0], thorax: [7, 0, 0] }, { v: 3 }); cadre('cou'); if (!await attends(1000)) return null; if (oui && !U.calme) { const col = E.hex('#ffd75e'), f = S.effet(q => { for (let w = 0; w < 2; w++) { const u = q * 1.5 - w * .55; if (u < 0 || u > 1.15) continue; for (let i = 0; i < 7; i++) { const y = -2.0 - (u - i * .035) * 6.4; if (y > -1.9 || y < -8.2) continue; const m = S.moelleP(y); S.R.point([m[0], m[1], m[2] - .62], col, .85 * (1 - i / 7), .34 - i * .03); } } }); setTimeout(() => S.oteFx(f), 1900); } if (!await attends(1700)) return null; H.poser(posture(), { v: 3 }); return j === jeton; }
  // percussion du rachis, de haut en bas ; y : hauteur de la douleur, ou null
  async function rachis(y) { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'marteau'; H.poser({ ...posture(), thorax: [8, 0, 0], cou: [10, 0, 0] }, { v: 4 }); cadre('dos'); if (!await attends(900)) return null; const L = [-2.7, -4.2, -5.7]; if (y != null) { let k = 0; L.forEach((a, i) => { if (Math.abs(a - y) < Math.abs(L[k] - y)) k = i; }); L[k] = y; } for (const a of L) { const i = H.presDe([0, a, -2.2]), mal = y != null && a === y; frappe(i, 'G', () => { if (mal) { S.choc(() => H.sommet(S.K.peau, i), '#ff5a4e', 1.1); S.yeux({ G: [.85, 1], D: [.85, 1] }); } }); if (!await attends(1350)) return null; visageRepos(); } range(); H.poser(posture(), { v: 3 }); return j === jeton; }
  // percussion d'un nerf : poignet, coude ou genou ; oui : décharge en aval
  const NERFT = { poignet: ['avantbras', .955, -6, 'mains', c => H.xf(S.JI['majeur' + SU[c]], H.P[S.JI['majeur' + SU[c]]])], coude: ['bras', .985, -118, 'dosbras', c => H.xf(S.JI['auriculaire' + SU[c]], H.P[S.JI['auriculaire' + SU[c]]])], genou: ['jambe', .06, 112, 'genoux', c => H.xf(S.JI['orteils' + SU[c]], H.P[S.JI['orteils' + SU[c]]])] };
  async function tinel(ou, oui, cs = COTES) { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'marteau'; const [seg, t0, an, vue, bout] = NERFT[ou]; H.poser(posture(), { v: 5 }); if (ou === 'coude') for (const c of COTES) { H.regle('epaule' + SU[c], [-8, 0, 20 * K[c]]); H.regle('coude' + SU[c], [-92, -20 * K[c], 0]); } cadre(vue); if (!await attends(950)) return null; for (const c of cs) { const i = H.surPeau(seg, SU[c], t0, an); frappe(i, c, () => { if (oui && oui[c]) setTimeout(() => { if (j === jeton) S.choc(() => bout(c), '#ffd75e', .8); }, 220); }); if (!await attends(1650)) return null; } range(); H.poser(posture(), { v: 3 }); return j === jeton; }
  async function position() { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'position'; H.poser(posture(), { v: 5 }); cadre('pieds'); ferme(true); if (!await attends(900)) return null; for (const c of ['D', 'G']) { H.geste('pos', t => ({ ['hallux' + SU[c]]: [-30 * Math.sin(Math.min(t, 1.6) / 1.6 * Math.PI * 2), 0, 0] }), 1.7); if (!await attends(1750)) return null; } ferme(false); return j === jeton; }
  async function glacon() { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'visage'; cadre('visage'); visageRepos(); if (!await attends(1000)) return null; const w = e.vis || {}; if (w.ptosis) { const a = S.O.peau; ferme(true); if (!await attends(1500)) return null; const y = { G: [0, 1], D: [0, 1] }; y[w.ptosis] = [.12, 1]; S.yeux(y); if (!await attends(2600)) return null; } visageRepos(); return j === jeton; }
  async function limite() { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'aiguille'; prepPique(); S.applique({ 'peau,short': { op: 1, peint: .95 } }); H.poser(posture(), { v: 4 }); cadre('ventre'); if (!await attends(700)) return null; monte(2.9); if (!await attends(3300)) return null; range(); return j === jeton; }
  // simple regard sur une région ; tressaute : fasciculations des doigts
  async function regarde(vue, tressaute) { const j = ++jeton; range(); H.arrete(); assieds(); outil = 'inspection'; H.poser(posture(), { v: 5 }); cadre(vue); if (tressaute && !U.calme) H.geste('fasc', t => { const o = {}; for (const [n, f, d] of [['indexR', 5.3, 0], ['annulaireR', 7.1, .4], ['pouceL', 6.2, .9], ['auriculaireL', 4.7, .2]]) o[n] = [-7 * Math.max(0, Math.sin(t * f + d * 6)) ** 14, 0, 0]; return o; }, 6); return await attends(1300) && j === jeton; }

  return { installe, barre, ming, tonus, lasegue, romberg, lhermitte, rachis, tinel, position, glacon, limite, regarde, allonge, central, get alite() { return alite; }, set ech(x) { ech = x; }, testeForce, testeReflexe, outilPique, pique, balaie, vibre, marche, visage, visageRepos, range, cadre, VUES, SITE, OSV, MV, ptSite, sent, leve: leveLeve, assieds, posture, stop() { jeton++; H.arrete(); range(); }, get e() { return e; }, get outil() { return outil; }, get debout() { return deboutOn; }, frappe, reponse, montre, gratte, monte, PLANTE, tape: (r, c, et) => frappe(r, c, () => reponse(r, c, et)), prepPique: ex => { e = ex; piqPrete = false; prepPique(); } };
};
