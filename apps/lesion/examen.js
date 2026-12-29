'use strict';
/* L'examen du patient : force, réflexes, piqûre, vibration, marche, visage. Chaque geste joue la vraie réponse, calculée d'après la lésion. */
window.makeExamen = (S, U) => {
  const { v, clamp, sstep } = E, C = window.C, H = S.H, J = n => H.xf(S.JI[n], H.P[S.JI[n]]), K = { G: 1, D: -1 }, SU = { G: 'L', D: 'R' }, COTES = ['G', 'D'], DOIGTS = ['index', 'majeur', 'annulaire', 'auriculaire'];
  let e = C.vide(), jeton = 0, outil = null, piqPrete = false;
  const attends = async ms => { const j = jeton; await U.pause(U.calme ? Math.min(ms, 260) : ms); return j === jeton; };
  // les cadrages visent la posture finale, pas celle du moment
  const PLANTE = { ...H.POSES.assis }; for (const c of COTES) { PLANTE['genou' + SU[c]] = [34, 0, 0]; PLANTE['cheville' + SU[c]] = [-2, 0, 0]; PLANTE['hanche' + SU[c]] = [-86, 9 * K[c], 0]; }
  const PA = H.articulations('assis'), PP = H.articulations(PLANTE), milieu = (...L) => v.mul(L.map(n => PA[n]).reduce(v.add), 1 / L.length), milieuP = (...L) => v.mul(L.map(n => PP[n]).reduce(v.add), 1 / L.length);

  /* ---------- cadrages ---------- */
  const large = () => S.W >= 860;
  const VUES = { tout: () => ({ t: [0, -6.35, 1.3], r: 6.4, y: .5, p: .1 }), bras: () => ({ t: v.add(milieu('coudeL', 'coudeR', 'epauleL', 'epauleR'), [0, -.4, .9]), r: 4.6, y: .42, p: .12 }), mains: () => ({ t: v.add(milieu('poignetL', 'poignetR'), [0, .5, .6]), r: 4.3, y: .12, p: .32 }), genoux: () => ({ t: v.add(milieu('genouL', 'genouR'), [0, -1.5, .6]), r: 4.3, y: .62, p: .1 }), pieds: () => ({ t: v.add(milieu('chevilleL', 'chevilleR'), [0, .35, .5]), r: 3.7, y: .5, p: .14 }), hanches: () => ({ t: v.add(milieu('genouL', 'genouR'), [0, .4, -.6]), r: 4.3, y: .42, p: .3 }), visage: () => ({ t: [0, -.72, .2], r: 1.75, y: .06, p: .0 }), plante: () => ({ t: v.add(milieuP('chevilleL', 'chevilleR'), [0, .35, .3]), r: 4.3, y: .16, p: -.16 }), dosbras: () => ({ t: v.add(milieu('coudeL', 'coudeR'), [0, .2, 0]), r: 4.2, y: 2.55, p: .1 }) };
  const cadre = (n, T = 1.1) => { S.fixe(); S.vers(VUES[n](), T); };

  /* ---------- installation ---------- */
  const DECOR = { peau: { op: 1 }, short: { op: 1 }, visage: { op: 1 }, paupiere: { op: 1 }, meuble: { op: 1 } };
  let pose = {};
  function posture() { // assis, avec ce que la lésion change au repos
    pose = { ...H.POSES.assis }; for (const c of COTES) { const s = SU[c], k = K[c]; if (e.f.piedR[c] <= 1) pose['cheville' + s] = [26, 0, 0]; if (e.r.bicipital[c] === 'v' && e.f.bras[c] <= 2) { pose['epaule' + s] = [-14, 20 * -k, 2 * k]; pose['coude' + s] = [-72, -22 * k, 0]; pose['avb1' + s] = [30 * k, 0, 0]; pose['avb2' + s] = [30 * k, 0, 0]; pose['poignet' + s] = [-24, 0, 0]; for (const d of DOIGTS) { pose[d + s] = [-42, 0, 0]; pose[d + '2' + s] = [-55, 0, 0]; } } }
    return pose;
  }
  function installe(ex, o = {}) { jeton++; e = ex || C.vide(); range(); piqPrete = false; H.marcher(null); H.poser(posture(), { v: o.v || 4, sec: o.sec }); S.etat(DECOR, o.sec); S.masque(false); visageRepos(); outil = null; }
  function range() { for (const n of ['marteau_tete', 'marteau_corps', 'aiguille_pointe', 'aiguille_corps', 'diapason']) S.O[n].put({ op: 0 }); if (suivi) { S.oteChaque(suivi); suivi = null; } if (vibro) { S.oteFx(vibro); vibro = null; } }
  let suivi = null, vibro = null;
  const force = (m, c) => e.f[m][c], AMP = [0, .05, .2, .5, .8, 1];
  const debout = () => H.marche || !!deboutOn; let deboutOn = false;
  function assieds(T) { if (H.marche || deboutOn) { deboutOn = false; H.marcher(null); H.poser(posture(), { v: 3.2 }); S.etat({ ...DECOR, peau: { op: 1, peint: S.O.peau.tgt.peint }, short: { op: 1, peint: S.O.short.tgt.peint } }); } }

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
  function frappe(r, c, fin) { // le marteau arrive, frappe, repart
    const T0 = .55, D = 1.35; let t = 0, tape = false; range(); for (const n of ['marteau_tete', 'marteau_corps']) S.O[n].put({ op: 1 });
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
  return { installe, testeForce, testeReflexe, outilPique, pique, balaie, vibre, marche, visage, visageRepos, range, cadre, VUES, SITE, OSV, MV, ptSite, sent, leve: leveLeve, assieds, posture, stop() { jeton++; H.arrete(); range(); }, get e() { return e; }, get outil() { return outil; }, get debout() { return deboutOn; }, frappe, reponse, montre, gratte, monte, PLANTE, tape: (r, c, et) => frappe(r, c, () => reponse(r, c, et)), prepPique: ex => { e = ex; piqPrete = false; prepPique(); } };
};
