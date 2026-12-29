'use strict';
/* Le jeu.
   zones  : je touche la bonne zone du cerveau.          bouche : je choisis l'artère, je devine les signes.
   trouve : on me donne le patient, je touche l'artère.  libre  : exploration, par zones ou par artères.
   Le niveau (1 simple, 2 difficile) change les artères, les zones, les signes et les patients. */
window.makeJeu = (S, U, L) => {
  const $ = id => document.getElementById(id), C = window.C, { Z, QZ, t, autre, COL, FAM } = C, G = S.G, SUF = { G: 'L', D: 'R' }, JA = '#ffe27a';
  let mode = null, sel = null, phase = '', cortex = false, dedans = null, prof = false, vueNom = '', jeton = 0, q = null, serie = null, essais = 0, examen = false, poly = 'incomplet', etatMort = null, dernierHasard = null;
  let indZ = []; // zones éclairées par l'indice (niveau simple)
  let carte = true, zoneVue = null, tache = null, avecArt = false; // zones : carte affichée, zone choisie, point touché, artère montrée

  /* ---------- niveau ---------- */
  const niveau = () => U.regl.niv === 2 ? 2 : 1, simple = () => niveau() === 1;
  let ART, CAS, PICK, PICKL; const A = id => ART[id] || C.NIV[2].ART[id];
  function regleNiveau() { const N = C.NIV[niveau()]; ART = N.ART; CAS = N.CAS; PICK = {}; for (const id in ART) for (const g of ART[id].pick) PICK[G[g]] = id; PICKL = { ...PICK }; for (const id of ['ACOM', 'PCOM', 'VA']) PICKL[G[id]] = PICKL[G[id]] || id; }
  regleNiveau();

  /* ---------- petits outils d'affichage ---------- */
  const pan = $('pan').firstElementChild;
  const nb = x => String(x).replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const el = (n, cl, tx) => { const e = document.createElement(n); if (cl) e.className = cl; if (tx != null) e.textContent = nb(tx); return e; };
  const ico = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
  const COCHE = 'M5 12.5l4.5 4.5L19 7.5', CROIX = 'M6.5 6.5l11 11M17.5 6.5l-11 11', OUBLI = 'M12 6.5v7M12 17.2v.3';
  const bt = (tx, cl, fn) => { const b = el('button', 'bt' + (cl ? ' ' + cl : ''), tx); b.onclick = fn; return b; };
  const rang = (...b) => { const r = el('div', 'rang'); r.append(...b.filter(Boolean)); return r; };
  const colle = r => { r.classList.add('colle'); return r; };
  const seg = (nom, L, actif, fn) => { const P = el('div', 'seg'); P.setAttribute('role', 'group'); P.setAttribute('aria-label', nom); L.forEach(([k, tx]) => { const b = el('button', '', tx); b.setAttribute('aria-pressed', actif === k); b.onclick = () => fn(k); P.append(b); }); return P; };
  const melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const petit = x => x[0].toLowerCase() + x.slice(1);
  const truc = x => { const b = el('div', 'truc'); b.append(el('b', '', 'Pour retenir'), document.createTextNode(nb(x))); return b; };
  const retour = m => { if (!m) return null; const d = el('div', 'res'), l = el('div', m.cl), z = el('div'); z.append(el('b', '', m.t)); if (m.d) z.append(el('small', '', m.d)); l.append(ico(m.cl === 'faux' ? CROIX : OUBLI), z); d.append(l); return d; };
  const panneau = (...k) => { pan.textContent = ''; pan.append(...k.filter(Boolean)); $('pan').scrollTop = 0; place(); requestAnimationFrame(place); };

  /* ---------- noms ---------- */
  const cote = s => s === 'G' ? 'gauche' : 'droite', plur = id => !!A(id).plur, au = s => 'à ' + cote(s);
  const accord = (n, s, p) => { const i = n.indexOf(','), c = cote(s) + (p ? 's' : ''); return i < 0 ? n + ' ' + c : n.slice(0, i) + ' ' + c + n.slice(i); };
  const nomDe = (id, s) => A(id).milieu ? A(id).nom : accord(A(id).nom, s, plur(id)), nomCourt = (id, s) => nomDe(id, s).replace(', dès son origine', ' (M1)');
  const deQui = (id, s) => A(id).milieu ? A(id).de : accord(A(id).de, s, plur(id));
  const cest = (id, s, maj) => (plur(id) ? (maj ? 'Ce sont ' : 'ce sont ') : (maj ? 'C’est ' : 'c’est ')) + deQui(id, s);
  const nomZ = (id, s) => { const o = Z[id]; return o.s || o.milieu || !s ? o.n : o.gn === 'h' ? o.n + ' (hémisphère ' + (s === 'D' ? 'droit' : 'gauche') + ')' : o.gn ? o.n + ' ' + (o.gn === 'm' && s === 'D' ? 'droit' : cote(s)) : o.n + ', ' + au(s); };
  const laZ = (id, s) => (/^l'/.test(Z[id].ar) ? "l'" : Z[id].ar.split(' ')[0] + ' ') + petit(nomZ(id, s)); // avec l'article
  const vraisDe = (a, s) => a.vrais.concat(a['vrais' + s] || []), fauxDe = (a, s) => a.faux.concat(a['faux' + s] || []);
  const chip = r => { const e = el('i', 'rg r' + r, 'Rang ' + r); return e; };

  /* ---------- couleurs et artères affichées ---------- */
  const PETITES = ['ACHA', 'THAL', 'AICA', 'PONT', 'ASA'], gid = p => typeof p === 'string' ? G[p] : p;
  const teinte = (c, d, k) => { const x = E.hex(c), y = E.hex(d); return '#' + x.map((v, i) => Math.round((v + (y[i] - v) * k) * 255).toString(16).padStart(2, '0')).join(''); };
  const vis = v => { const o = { ...(v || {}) }; if (simple()) for (const p of PETITES) if (o.reste === 0) delete o[G[p]]; else o[G[p]] = 0; return o; };
  const familles = (k = .86) => { const g = {}; if (simple()) for (const n in G) g[G[n]] = [COL[FAM[n]] || '#d32732', k]; return g; };
  const base = (v, min = 330) => ({ op: 1, min, vis: vis(v), g: familles() });
  const seuls = (...ids) => ({ reste: 0, ...Object.fromEntries(ids.map(x => [G[x], 1])) });

  /* ---------- la scène selon l'état du jeu ---------- */
  const NEC = a => ['#4a3550', -a], noir = ids => Object.fromEntries(ids.map(x => [gid(x), 0]));
  const YEUX = { oeil: { op: 1 }, iris: { op: 1 }, pupille: { op: 1 }, nerfopt: { op: .85 }, chiasma: { op: .85 } }, VOILE = { oeil: { op: .3 }, iris: { op: .75 }, pupille: { op: .85 }, nerfopt: { op: .35 }, chiasma: { op: .3 } };
  const surZones = () => mode === 'zones' || (mode === 'libre' && carte);
  function decor() {
    if (surZones()) return decorZ();
    const si = simple(), m = { ...VOILE, cortex: { op: cortex ? 1 : si ? .17 : .2 }, cereb: { op: cortex ? 1 : .3 }, tronc: { op: cortex ? 1 : .5 }, calleux: { op: cortex ? 1 : 0 }, artL: base(), artR: base() };
    if (dedans) { const a = SUF[dedans], b = SUF[autre(dedans)]; Object.assign(m, { ['cortex' + a]: { op: cortex ? 1 : .34 }, ['cortex' + b]: { op: 0 }, ['cereb' + b]: { op: 0 }, ['cereb' + a]: { op: cortex ? 1 : .4 }, calleux: { op: cortex ? 1 : .5 }, ['oeil' + b]: { op: 0 }, ['iris' + b]: { op: 0 }, ['pupille' + b]: { op: 0 }, ['nerfopt' + b]: { op: 0 } }); m['art' + b] = b === 'L' ? base(seuls('BA', 'ACOM')) : { op: 0, g: {} }; }
    for (const n of indZ) m[n] = { op: 1 };
    if (sel) { // l'artère choisie en jaune, les autres s'assombrissent
      const a = A(sel.id), n = a.milieu ? 'artL' : 'art' + SUF[sel.s]; for (const x of ['artL', 'artR']) for (const k in G) m[x].g[G[k]] = si ? [teinte(COL[FAM[k]] || '#d32732', '#0a0f1b', .62), .94] : ['#5e1f2b', .62];
      if (mode !== 'trouve') for (const p of a.g) m[n].g[gid(p)] = si ? [teinte(COL[FAM[p]] || '#d32732', JA, .35), .95] : ['#f2b46a', .75]; for (const p of a.pick) m[n].g[G[p]] = [JA, 1];
    }
    return m;
  }
  const VUE = {
    profil: k => ({ t: [0, 0, 0], r: 1.0, y: 1.2 * k, p: .1 }), dedans: k => ({ t: [0, .02, -.02], r: .96, y: -1.5 * k, p: .06 }), interne: k => ({ t: [.08 * k, -.08, -.12], r: .86, y: -1.86 * k, p: -.22 }), profond: k => ({ t: [.18 * k, -.06, .04], r: .5, y: .85 * k, p: .06 }),
    internearr: k => ({ t: [.06 * k, -.06, -.2], r: .8, y: -1.95 * k, p: -.05 }), nuque: k => ({ t: [.1 * k, -.12, -.1], r: 1.0, y: k ? 2.5 * k : Math.PI, p: .02 }), dessus: () => ({ t: [0, .05, .05], r: 1.0, y: .45, p: .9 }),
    oeil: k => ({ t: [.12 * k, -.38, .42], r: .52, y: .78 * k, p: .1 }), tronc: k => ({ t: [.03 * k, -.52, .02], r: .62, y: .55 * k, p: -.03 }), cervelet: k => ({ t: [.08 * k, -.42, -.28], r: .62, y: 2.35 * k, p: .32 }), dessous: () => ({ t: [0, -.27, .2], r: .42, y: 0, p: -1.5 }),
    coupe: () => ({ t: [0, -.05, .0], r: .86, y: 0, p: -1.5 }), ventre: k => ({ t: [.1 * k, -.12, -.05], r: .95, y: .2 * k, p: -1.4 })
  };
  // vers où regarde la surface qui porte l'étiquette, dans chaque vue
  const DIR = { profil: k => [k, 0, 0], dedans: k => [-k, 0, 0], interne: k => [-k, 0, 0], internearr: k => [-k, 0, -.3], nuque: k => [.25 * k, 0, -1], dessus: () => [0, 1, 0], dessous: () => [0, -1, 0], ventre: () => [0, -1, 0], tronc: k => [.3 * k, 0, 1], cervelet: k => [.3 * k, .3, -1], profond: k => [k, .2, .4], oeil: () => [0, 0, 1] };
  const vueDe = (a, deux) => deux ? (a.id === 'ACA' ? 'dessus' : 'nuque') : a.vue, kDe = (a, s, deux) => a.milieu || deux ? 0 : s === 'G' ? 1 : -1;

  // l'artère est bouchée. fin : null = rien encore, false = plus de sang, true = la zone est morte
  function mort(a, s, fin, deux) {
    const x = SUF[s], o = SUF[autre(s)], cs = deux ? ['L', 'R'] : [x], P = ['putamen', 'caude', 'pallidum', 'capsule', 'thalamus'], V = vueDe(a, deux), m = { artL: base(), artR: base() }, artere = (...ids) => { m.artL = base(seuls(...ids)); m.artR = base(seuls(...ids)); };
    if (V === 'profil' || V === 'nuque' || V === 'dessus') { Object.assign(m, { cortex: { op: 1 }, cereb: { op: 1 }, tronc: { op: 1 }, calleux: { op: 1 } }); if (!fin) for (const c of cs) m['cortex' + c] = { op: .3 }; }
    else if (V === 'dedans' || V === 'interne') { Object.assign(m, { ['cortex' + x]: { op: 1 }, ['cereb' + x]: { op: 1 }, tronc: { op: 1 }, calleux: { op: 1 } }); m['art' + o] = o === 'L' ? base(seuls('BA', 'ACOM')) : { op: 0, g: {} }; }
    else if (V === 'profond') { Object.assign(m, { coque: { op: .42, glass: 1 }, tronc: { op: .25 } }); for (const p of P) m[p + x] = { op: a.inf[p] ? .95 : a.id === 'THAL' ? .09 : .3 }; if (a.id !== 'THAL') m['thalamus' + x] = { op: .25 }; else { m['thalamus' + o] = { op: .8 }; m.tronc = { op: .4 }; } artere('ICA', 'M1', 'LSA', 'ACHA', 'THAL', 'P1', 'PCA', 'BA', 'A1'); }
    else if (V === 'oeil') { Object.assign(m, YEUX, { nerfopt: { op: 1 }, chiasma: { op: 1 }, cornee: { op: .5, glass: 1 }, peau: { op: .5, glass: 1, fade: [-2.2, -1.6] }, coque: { op: .25, glass: 1 } }); artere('ICA', 'OPH', 'M1', 'A1', 'ACOM'); m.artL.min = m.artR.min = 300; }
    else if (V === 'tronc') { Object.assign(m, { tronc: { op: 1 }, cereb: { op: 1 }, coque: { op: .2, glass: 1 } }); artere('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT', 'ASA'); }
    else if (V === 'cervelet') { Object.assign(m, { tronc: { op: 1 }, cereb: { op: 1 }, coque: { op: .3, glass: 1 } }); artere('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA'); }
    else { Object.assign(m, { coque: { op: .42, glass: 1 }, tronc: { op: .16 } }); artere('ICA', 'A1', 'ACA', 'ACOM', 'M1', 'P1', 'PCA', 'PCOM', 'BA', 'VA', 'MSUP', 'MINF', 'MX'); }
    if (fin !== null) for (const c of a.milieu ? ['L', 'R'] : cs) { const k = m['art' + c]; k.flux = noir(a.g); if (simple()) for (const p of a.g) k.g[gid(p)] = ['#4b3346', .88]; }
    if (a.oeil && fin) { m['oeil' + x] = { op: 1, col: '#3a3f4c' }; m['iris' + x] = { op: 1, col: '#20242e' }; m['pupille' + x] = { op: 1 }; if (V !== 'oeil') { m['oeil' + o] = { op: 1 }; m['iris' + o] = { op: 1 }; m['pupille' + o] = { op: 1 }; } }
    if (fin) for (const n in a.inf) for (const c of cs) { const T = {}, sc = c === 'L' ? 'G' : 'D'; for (const r in a.inf[n]) { const v = NEC(-a.inf[n][r]); if (n === 'tronc') T[r[0] === 'S' ? r[1] + sc : r] = v; else T[r] = v; } const cle = n === 'tronc' || n === 'calleux' ? n : n + c; m[cle] = { ...(m[cle] || m[n] || { op: 1 }), ter: T }; }
    return m;
  }
  const pose = st => { if (!surZones() || etatMort) S.coupe(false); S.etat(st); for (const n of peintes) S.O[n].put({ peint: 1 }); };

  /* ---------- étiquettes ---------- */
  const FRAC = { ICA: .8, VA: .85, PICA: .2, SCA: .15, ACA: .12, PCA: .12, MSUP: .12, MINF: .12, LSA: .35, THAL: .25, ACHA: .3, AICA: .35, ACM: .55 };
  const surZ = (ids, s, V, k, c) => ids.filter(z => !Z[z].s || Z[z].s === s).map(z => ({ t: Z[z].ct, a: z === 'oeil' ? S.EY[SUF[s]] : ancre(z, s, V, k), cl: 'sur', c: c ? Z[z].c : null }));
  function etiquette() {
    const l = [];
    if (etatMort) { const { a, s, deux, zones } = etatMort, [g, f] = a.caillot; if (!zones || (zones.length < 4 && vueDe(a, deux) !== 'profond')) l.push({ t: 'Caillot', a: g + (a.milieu ? '' : SUF[s]) + '@' + f, c: '#ff8a5c', s: 1, y: -.1 }); if (zones) for (const c of deux ? ['G', 'D'] : [s]) l.push(...surZ(zones, c, vueDe(a, deux), c === 'G' ? 1 : -1).map(x => c === 'D' && deux ? { ...x, t: x.t + ' ' } : x)); }
    else if (surZones()) l.push(...etiqZ());
    else if (sel) { const a = A(sel.id), g = a.caillot[0], ou = g + (a.milieu ? '' : SUF[sel.s]) + '@' + (FRAC[sel.id] || Math.max(a.caillot[1], .4)); l.push({ t: nomCourt(sel.id, sel.s), a: ou, c: JA, s: a.milieu ? 1 : (S.C && S.proj(S.pt(ou)) || [0])[0] > S.W * .5 ? 1 : -1, y: -.1 }); }
    S.etiquettes(l);
  }
  const rafraichir = () => { if (etatMort) return; pose(decor()); if (avecArt && zoneVue && Z[zoneVue.id].m === 'cereb') for (const n of peintes) S.O[n].put({ peint: .25 }); etiquette(); };

  /* ---------- zones du cerveau : appartenance, peinture ---------- */
  const NOYAUX = ['putamen', 'caude', 'pallidum', 'capsule', 'thalamus'], objetZ = (id, s) => Z[id].m === 'tronc' ? 'tronc' : Z[id].m + SUF[s];
  const dans = (id, s, x) => { const o = Z[id]; return o.t(x) && (o.m !== 'tronc' || !!o.milieu || (x.r > 7) === (s === 'D')); };
  const ANC = {}; function ancre(id, s, V, k) { V = V || Z[id].v; const c = id + s + V; return ANC[c] = ANC[c] || S.centre(objetZ(id, s), x => dans(id, s, x), DIR[V](k || (s === 'G' ? 1 : -1))); }
  const peintes = new Set(); function efface() { for (const n of peintes) S.O[n].put({ peint: 0 }); peintes.clear(); }
  function peins(L, plus) { // L : [zone, côté, force] ; la première qui contient le point gagne. plus : retouche par point
    const M = {}; for (const x of L) (M[objetZ(x[0], x[1])] = M[objetZ(x[0], x[1])] || []).push(x); for (const n of [...peintes]) if (!M[n]) { S.O[n].put({ peint: 0 }); peintes.delete(n); }
    for (const n in M) { S.peint(n, (i, x, y, z, r, g) => { const e = plus && plus(n, x, y, z); if (e) return e; const p = { r, g }; for (const [id, s, f] of M[n]) if (dans(id, s, p)) return [Z[id].c, f]; return null; }); if (!peintes.has(n)) S.O[n].cur.peint = 0; S.O[n].put({ peint: 1 }); peintes.add(n); }
  }
  // tache douce autour du point touché
  const aut = (p, x, y, z, a, b) => { const d = Math.hypot(x - p[0], y - p[1], z - p[2]); return d >= b ? 0 : d <= a ? 1 : 1 - (d - a) / (b - a); };
  function pointe(x) { tache = x; for (const n of [...peintes]) if (n !== x.n) { S.O[n].put({ peint: 0 }); peintes.delete(n); } const r = .058; S.effet(t => { const k = Math.max(0, 1 - t * 1.6); if (k) S.R.point(x.p, [1, .9, .45], k, .16); }); S.peint(x.n, (i, X, Y, Q) => { if (prof) return NOYAUX.includes(x.n.slice(0, -1)) ? ['#ffef7a', .95] : null; const d = Math.hypot(X - x.p[0], Y - x.p[1], Q - x.p[2]); return d < r ? ['#ffef7a', 1] : d < r * 1.42 ? ['#1a1408', .9] : null; }); S.O[x.n].cur.peint = 1; S.O[x.n].put({ peint: 1 }); peintes.add(x.n); }
  function pres(id, s, p, tol) { const m = S.K[objetZ(id, s)], P = S.pos(m), t2 = tol * tol; for (let i = 0; i < m.v; i++) { const a = P[i * 3] - p[0], b = P[i * 3 + 1] - p[1], c = P[i * 3 + 2] - p[2]; if (a * a + b * b + c * c < t2 && dans(id, s, { r: m.r ? m.r[i] : 0, g: m.y ? S.GYR[m.y[i]] : '' })) return true; } return false; }
  const FINES = () => simple() ? ['broca', 'wernicke', 'jambe', 'bras', 'visage'] : ['broca', 'wernicke', 'jambe', 'bras', 'visage', 'regard', 'visuel'], LOBES = ['frontal', 'parietal', 'temporal', 'occipital'], ETAGES = ['mesen', 'pont', 'bulbe'];
  const cible = (x, y) => { const r = prof && !avecArt ? S.surCoupe(x, y, ['capsule', 'thalamus', 'pallidum', 'caude', 'putamen'].flatMap(n => [n + 'L', n + 'R'])) : prof ? null : S.rayon(x, y, ['cortexL', 'cortexR', 'cerebL', 'cerebR', 'tronc']); if (r) r.s = r.n === 'tronc' ? (r.r > 7 ? 'D' : 'G') : r.n.slice(-1) === 'L' ? 'G' : 'D'; return r; };
  function idTouche(x, but) { // zone la plus précise sous le doigt ; but : la question porte-t-elle sur le cortex moteur ou sensitif ?
    const b = x.n.replace(/[LR]$/, ''), p = { r: x.r, g: x.g }; if (b === 'cortex') return (['moteur', 'sensitif'].includes(but) ? ['moteur', 'sensitif'] : []).concat(FINES(), LOBES).find(id => (!Z[id].s || Z[id].s === x.s) && dans(id, x.s, p)) || null; if (b === 'cereb') return 'cervelet'; if (b === 'tronc') return ETAGES.find(id => dans(id, x.s, p)) || 'tronc'; return Z[b] ? b : null;
  }
  const AUTRES = { insula: 'l’insula', cingulate: 'le gyrus cingulaire' };
  const nomTouche = (x, but) => { const id = idTouche(x, but); return id ? Z[id].ar + (Z[id].s || Z[id].milieu ? '' : ', ' + au(x.s)) : AUTRES[x.g] || AUTRES[x.n.replace(/[LR]$/, '')] || 'une autre zone'; };
  // questions d'étage : le tronc cérébral est montré seul, sinon les lobes temporaux le cachent
  const seulTronc = () => mode === 'zones' && phase === 'zone' && serie && !prof && ETAGES.includes(serie.L[serie.i].z);
  function decorZ() {
    const m = { artL: { op: 0, g: {} }, artR: { op: 0, g: {} } }; if (prof && avecArt) { Object.assign(m, { coque: { op: .42, glass: 1 }, tronc: { op: .3 } }); for (const n of NOYAUX) m[n] = { op: Z[zoneVue.id].m === n ? .96 : .16 }; } else { Object.assign(m, { cortex: { op: 1 }, cereb: { op: 1 }, tronc: { op: 1 }, calleux: { op: 1 } }); if (prof) for (const n of NOYAUX) m[n] = { op: 1 }; } S.coupe(prof && !avecArt);
    if (seulTronc()) { m.cortex = { op: 0 }; m.calleux = { op: 0 }; m.coque = { op: .22, glass: 1 }; }
    if (dedans && !prof) { const b = SUF[autre(dedans)]; m['cortex' + b] = { op: 0 }; m['cereb' + b] = { op: 0 }; }
    if (avecArt && zoneVue) { // l'artère de la zone, par transparence
      const o = Z[zoneVue.id], g = {}; for (const k in G) g[G[k]] = ['#38435c', .97]; for (const k of o.g) g[G[k]] = [COL[FAM[k]], .95]; for (const x of ['L', 'R']) if (!dedans || SUF[dedans] === x) m['art' + x] = { op: 1, min: 330, g: { ...g }, vis: o.m === 'cortex' ? {} : o.prof ? seuls('ICA', 'M1', 'LSA', 'ACHA', 'BA', 'P1', 'THAL', ...o.g) : seuls('VA', 'BA', 'P1', 'SCA', 'AICA', 'PICA', 'PONT', ...o.g) }; if (!prof) { const v = o.m === 'cortex' ? ['cortexL', 'cortexR'] : []; for (const n of v) if (!dedans || n.endsWith(SUF[dedans])) m[n] = { op: .55 }; }
      if (o.m !== 'cortex' && !prof) { m.cortex = { op: 0 }; m.calleux = { op: 0 }; m.coque = { op: .2, glass: 1 }; }
    } else if (zoneVue && Z[zoneVue.id].v === 'tronc' && phase === 'solz') { m.cortex = { op: 0 }; m.calleux = { op: 0 }; m.coque = { op: .22, glass: 1 }; }
    return m;
  }
  const EXTERNES = ['broca', 'wernicke', 'bras', 'visage', 'regard'], NOMS = () => prof ? NOYAUX : [...FINES(), ...LOBES, 'cervelet', ...ETAGES];
  function etiqZ() { // carte : tous les noms, posés sur la surface qui regarde vers nous
    if (zoneVue && (phase === 'solz' || mode === 'libre')) { const { id, s } = zoneVue, k = s === 'G' ? 1 : -1, V = Z[id].v, ou = prof ? S.centreCoupe(objetZ(id, s)) : ancre(id, s, dedans ? 'dedans' : V, k), q = S.C && S.proj(ou); return [{ t: Z[id].ct, a: ou, c: Z[id].c, s: prof ? k : q && q[0] > S.W * .5 ? 1 : -1, y: -.11 }]; } if (mode !== 'libre') return []; const l = []; for (const s of dedans ? [dedans] : ['G', 'D']) for (const id of NOMS()) { const o = Z[id]; if ((o.s && o.s !== s) || (o.milieu && s === 'D' && !dedans) || (id === 'mesen' && !dedans && !prof) || (dedans && EXTERNES.includes(id))) continue; const k = s === 'G' ? 1 : -1, V = prof ? 'profond' : dedans ? 'dedans' : id === 'cervelet' ? 'nuque' : id === 'jambe' ? 'dessus' : id === 'visuel' ? 'nuque' : o.m === 'tronc' ? 'tronc' : 'profil', d = DIR[V](k); l.push(prof ? { t: o.ct, a: S.centreCoupe(objetZ(id, s)), c: o.c, s: k, y: { caude: -.16, capsule: -.1, putamen: -.03, pallidum: .05, thalamus: .12 }[id], g: .6 } : { t: o.ct + (s === 'D' ? '\u200b' : ''), a: ancre(id, s, V, k), cl: 'sur', n: E.v.norm(d) }); } return prof ? l.filter(x => x.s > 0) : l;
  }
  const toutesZones = () => { const f = zoneVue ? .3 : .92, L = []; for (const s of ['G', 'D']) { const m = zoneVue && (zoneVue.s === s || Z[zoneVue.id].milieu) ? zoneVue.id : null; if (m) L.push([m, s, .97]); for (const id of [...FINES().filter(x => !dedans || !EXTERNES.includes(x)), ...(prof ? NOYAUX : []), 'cervelet', ...ETAGES]) if (!Z[id].s || Z[id].s === s) L.push([id, s, f]); for (const id of LOBES) L.push([id, s, zoneVue ? .22 : .62]); } return L.filter(x => prof === NOYAUX.includes(x[0])); };

  /* ---------- vues ---------- */
  const tourneVers = (n, f) => { dedans = null; prof = false; S.vers(f(), 1.3); };
  const VB = [['Dessous', () => tourneVers('', () => ({ t: [0, -.12, .06], r: .96, y: 0, p: -1.56 }))], ['Gauche', () => tourneVers('', () => ({ t: [0, 0, 0], r: 1.0, y: 1.35, p: .06 }))], ['Droite', () => tourneVers('', () => ({ t: [0, 0, 0], r: 1.0, y: -1.35, p: .06 }))], ['Arrière', () => tourneVers('', () => ({ t: [0, -.06, 0], r: 1.0, y: Math.PI, p: .04 }))], ['Dedans', () => { prof = false; dedans = dedans === 'G' ? 'D' : 'G'; S.vers({ t: [0, 0, 0], r: .98, y: dedans === 'G' ? -1.5 : 1.5, p: .05 }, 1.3); }], ['Coupe', () => { dedans = null; prof = true; S.vers(VUE.coupe(), 1.3); }]];
  VB.forEach(([n, f]) => { const b = el('button', '', n); b.dataset.n = n; b.onclick = () => { S.fixe(); const p = prof; vueNom = n; f(); if (surZones() && p !== prof && phase !== 'solz') { tache = null; efface(); if (mode === 'libre') { zoneVue = null; avecArt = false; } } boutonsVue(); if (mode === 'libre' && carte) libre(); else if (!etatMort) { rafraichir(); if (mode === 'zones' && phase === 'zone' && p !== prof) panZ(); } }; $('vues').append(b); });
  { const b = el('button', '', 'Cortex'); b.id = 'bCortex'; b.dataset.n = 'Cortex'; b.onclick = () => { cortex = !cortex; boutonsVue(); rafraichir(); }; $('vues').append(b); }
  function boutonsVue() { const zo = surZones(); [...$('vues').children].forEach(b => { const n = b.dataset.n; b.hidden = n === 'Cortex' ? zo : n === 'Arrière' ? !zo : n === 'Coupe' ? !zo || simple() : false; b.setAttribute('aria-pressed', n === 'Cortex' ? cortex : vueNom === n); }); $('vues').classList.toggle('six', zo && !simple()); }
  function place() {
    if (!mode) return; const W = S.W, H = S.H, large = W >= 860, cotePan = !large && H <= 460, P = $('pan'), h = P.offsetHeight, haut = $('jHaut').offsetHeight + 2, bas = large ? 20 : cotePan ? 10 : h; $('vues').style.bottom = bas + 10 + 'px'; $('vues').style.visibility = etatMort ? 'hidden' : '';
    const d = large ? 430 : cotePan ? W * .46 : 0; S.marges({ haut: haut + 2, bas: bas + (etatMort ? 8 : 54), gauche: 0, droite: d }); S.zones(haut, bas + (etatMort ? 4 : 52));
    const libre = H - haut - bas, ih = Math.max(120, Math.min(260, libre * (large ? .42 : .62))), iw = ih * .46; S.inc.rect = [W - d - iw - 4, haut + 14, iw, ih]; const E2 = $('patient'); Object.assign(E2.style, { left: S.inc.rect[0] + 'px', top: S.inc.rect[1] - 14 + 'px', width: iw + 'px', height: '16px' });
    Object.assign($('champ').style, { left: '12px', right: 'auto', top: haut + 6 + 'px', bottom: 'auto' }); $('champ').classList.remove('pt');
  }

  /* ---------- progression ---------- */
  const vide = () => ({ b1: {}, b2: {}, t1: {}, t2: {}, z1: {}, z2: {} }), lu = U.lit('jeu', null) || {}, carnet = lu.b2 ? { ...vide(), ...lu } : { ...vide(), b2: lu.b || {} };
  const K = k => carnet[k + niveau()], note = (k, id, ok) => { const c = K(k), o = c[id] = c[id] || { n: 0, ok: 0, d: 0 }; o.n++; if (ok) o.ok++; o.d = ok ? 1 : 0; U.garde('jeu', carnet); };
  const cle = c => c.a + CAS.indexOf(c), zonesNiv = () => [...new Set(QZ.filter(x => niveau() === 2 || x[3] === 1).map(x => x[0]))], faits = (k, L) => L.filter(x => K(k)[x] && K(k)[x].d).length;
  function score() {
    const s = $('jScore'); if (mode === 'bouche') { const J = Object.keys(ART); s.textContent = faits('b', J) + ' sur ' + J.length; s.title = 'Artères réussies'; } else if ((mode === 'trouve' || mode === 'zones') && serie) { s.textContent = `${Math.min(serie.i + 1, serie.L.length)} sur ${serie.L.length}`; s.title = ''; } else s.textContent = '';
    $('jNiv').textContent = C.NIV[niveau()].nom; $('jNiv').setAttribute('aria-label', 'Niveau : ' + C.NIV[niveau()].nom + '. Changer de niveau');
  }
  const resume = () => { let fait = 0, total = 0; const f = (k, L) => { const n = faits(k, L); fait += n; total += L.length; return n ? n + ' sur ' + L.length : ''; }; return { z: f('z', zonesNiv()), b: f('b', Object.keys(ART)), t: f('t', CAS.map(cle)), fait, total }; };
  const points = () => { const p = el('div', 'pts'); p.setAttribute('aria-hidden', 'true'); serie.L.forEach((x, i) => p.append(el('i', x.r || (i === serie.i ? 'c' : '')))); return p; };
  // 10 éléments, d'abord ce qui n'est pas su
  const tirage = (L, k, id, n = 10) => { const c = K(k); return L.map(x => { const o = c[id(x)]; return [(o ? (o.d ? 3 : 0) : 1) + Math.random() * 1.6, x]; }).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]); };

  /* ---------- 1. les zones ---------- */
  function serieZones(L) {
    if (!L) L = melange(tirage(zonesNiv(), 'z', x => x)); serie = { i: 0, zones: 1, L: L.map(z => { let P = QZ.filter(x => x[0] === z && x[3] <= niveau()); if (!simple() && P.some(x => x[3] === 2)) P = P.filter(x => x[3] === 2); const x = P[Math.floor(Math.random() * P.length)]; return { z, s: x[1] === 'x' ? Math.random() < .5 ? 'G' : 'D' : x[1], txt: x[2], r: null, n: 0 }; }) }; zoneSuivante(true);
  }
  function zoneSuivante(debut) { if (!debut) serie.i++; if (serie.i >= serie.L.length) return bilan(); const etait = prof; phase = 'zone'; tache = null; zoneVue = null; avecArt = false; dedans = null; prof = false; vueNom = ''; efface(); boutonsVue(); rafraichir(); const x = S.cam.cur.y; if (seulTronc()) S.vers(VUE.tronc(Math.sin(x) < 0 ? -1 : 1), 1.3); else if (!debut) S.vers({ t: [0, -.03, 0], r: 1.0, y: etait || Math.abs(Math.sin(x)) < .2 ? .7 : x, p: .08 }, 1.2); panZ(); }
  function panZ(m) {
    score(); const x = serie.L[serie.i], o = Z[x.z], v = bt('Valider', 'pri', valideZ); v.disabled = !tache; let Q; if (x.txt) { const y = t(x.txt, x.s), i = Math.max(y.lastIndexOf('. '), y.lastIndexOf('» ')) + 1, a = y.slice(0, i), b = y.slice(i).trim(); Q = [el('p', 'tx', a), el('h3', '', b)]; } else Q = [el('h3', '', 'Touche ' + o.ar + '.')];
    panneau(points(), ...Q, o.prof && !x.txt && !prof ? el('p', 'ss', 'Elle est en profondeur : ouvre la coupe.') : !serie.i && !tache && !m ? el('p', 'ss', 'Tourne le cerveau avec le doigt, puis touche la zone.') : null, x.ind ? el('p', 'ss', 'Indice : ' + petit(o.ou)) : null, retour(m), rang(v, x.ind ? null : bt('Indice', '', () => { x.ind = true; panZ(m); })));
  }
  function valideZ() {
    const x = serie.L[serie.i], o = Z[x.z], T = tache; if (!T) return; x.n++; const m = T.n.replace(/[LR]$/, '') === o.m || (prof && !!o.prof), tol = prof ? .025 : o.tol || .06, libreCote = !x.txt && !o.s, s = libreCote ? T.s : x.s, ici = c => m && ((prof && T.n === objetZ(x.z, c)) || pres(x.z, c, T.p, tol)), ok = ici(s), miroir = !ok && m && !o.milieu && !libreCote && ici(autre(s));
    if (ok) { x.s = s; x.r = x.n === 1 && !x.ind ? 'o' : 'd'; note('z', x.z, x.r === 'o'); return solZ(x.n === 1 ? 'Exact, c’est ' : 'Oui, c’est '); }
    if (x.n >= 2) { x.r = 'x'; note('z', x.z, false); return solZ('C’était ', T); }
    const d = miroir ? { cl: 'rate', t: 'Bonne zone, mauvais côté.', d: o.cm } : { cl: 'faux', t: 'Ce n’est pas là.', d: 'Tu as touché ' + nomTouche(T, x.z) + '.' }; tache = null; efface(); rafraichir(); panZ(d);
  }
  const ficheZ = (id, s, court) => { const o = Z[id], d = el('div'); d.append(el('p', 'ss', 'Si elle est touchée'), el('p', 'tx', t(o.si, s))); return [el('p', 'tx', o.role), d, court ? null : el('p', 'ss', 'Repère : ' + petit(o.ou)), el('p', 'ss', 'Son artère : ' + o.a + '.'), o.truc ? truc(o.truc) : null]; };
  const montreArt = () => { avecArt = !avecArt; if (prof) { S.fixe(); S.vers(avecArt ? VUE.profond(zoneVue.s === 'G' ? 1 : -1) : VUE.coupe(), 1.3); } rafraichir(); }; // l'artère d'une zone profonde se voit de côté, pas sur la coupe
  function solZ(ti, T) {
    const x = serie.L[serie.i], o = Z[x.z], k = x.s === 'G' ? 1 : -1, der = serie.i + 1 >= serie.L.length; phase = 'solz'; zoneVue = { id: x.z, s: x.s }; tache = null; avecArt = false; prof = !!o.prof; dedans = ['interne', 'internearr', 'dedans'].includes(o.v) ? x.s : null; vueNom = dedans ? 'Dedans' : prof ? 'Coupe' : ''; boutonsVue();
    peins([[x.z, x.s, .95]], T ? (n, X, Y, Q) => n === T.n && aut(T.p, X, Y, Q, .03, .045) > .5 ? ['#ff4d4f', .95] : null : null); rafraichir(); S.fixe(); S.vers(VUE[prof ? 'coupe' : o.v === 'dessous' ? 'ventre' : o.v](k), 1.4); score();
    const b = bt('Voir son artère', '', () => { montreArt(); b.textContent = avecArt ? 'Masquer l’artère' : 'Voir son artère'; }); panneau(points(), el('h3', '', ti + laZ(x.z, o.milieu ? null : x.s) + '.'), ...ficheZ(x.z, x.s, !T), colle(rang(bt(der ? 'Voir le bilan' : 'Zone suivante', 'pri', () => zoneSuivante()), b)));
  }
  function toucheZ(x, y) {
    if (mode === 'zones' && phase !== 'zone') return; const r = cible(x, y); if (!r) { if (mode === 'libre' && zoneVue) { zoneVue = null; avecArt = false; libre(); } return; }
    if (mode === 'zones') { const premier = !tache; pointe(r); if (premier) panZ(); return; } const id = idTouche(r); if (!id || (prof && !Z[id].prof)) return; zoneVue = { id, s: Z[id].milieu ? 'G' : r.s }; avecArt = false; libre();
  }

  /* ---------- 2. je bouche, je devine ---------- */
  function accueilBouche() {
    phase = 'choix'; etatMort = null; S.patient(null); $('patient').classList.remove('on'); rafraichir(); score(); const n = Object.keys(ART).length;
    if (!sel) return panneau(el('h3', '', 'Quelle artère veux-tu boucher ?'), el('p', 'ss', `Fais tourner le cerveau et touche une artère. Il y en a ${n} en mode ${C.NIV[niveau()].nom.toLowerCase()}.`), rang(bt('Choisis pour moi', 'pri', hasard), bt('Liste', '', liste)));
    const P = sel.id === 'ICA' && !simple() ? seg('Polygone de Willis', [['complet', 'Polygone complet'], ['incomplet', 'Polygone incomplet']], poly, x => { poly = x; accueilBouche(); }) : null;
    panneau(el('h3', '', nomDe(sel.id, sel.s)), P, rang(bt('Boucher', 'sang', () => boucher()), bt('Choisis pour moi', '', hasard), bt('Liste', '', liste)));
  }
  const versArtere = (id, s, z) => { dedans = null; vueNom = ''; boutonsVue(); const a = A(id), v = VUE[a.vue === 'dedans' ? 'dessous' : a.vue](s === 'G' ? 1 : -1); S.fixe(); S.vers({ ...v, r: Math.min(1, v.r * z) }, 1.35); };
  function hasard() {
    let J = Object.keys(ART).filter(k => k !== dernierHasard); const F = J.filter(k => !(K('b')[k] && K('b')[k].d)); if (F.length) J = F; const id = J[Math.floor(Math.random() * J.length)]; dernierHasard = id;
    sel = { id, s: ART[id].milieu ? 'G' : Math.random() < .5 ? 'G' : 'D' }; poly = Math.random() < .6 ? 'incomplet' : 'complet'; versArtere(id, sel.s, 1.35); accueilBouche();
  }
  const fiche = () => !simple() && sel.id === 'ICA' && poly === 'complet' ? C.NIV[2].ICA_OK : A(sel.id);
  async function occlusion(a, s, o = {}) { // animation commune. o.deux : des deux côtés, o.zones : noms des zones mortes, o.anev : anévrisme au lieu d'un caillot
    const j = ++jeton, deux = !!o.deux, k = kDe(a, s, deux), V = vueDe(a, deux); phase = 'mort'; etatMort = { a, s, deux, zones: null }; dedans = null; S.net(true); S.videFx(); S.fixe(); efface();
    if (o.anev) return anevrisme(a, s, j); pose(mort(a, s, null, deux)); S.vers(VUE[V](k || (deux ? 0 : .7)), 1.5); etiquette(); place();
    await U.pause(U.calme ? 100 : 950); if (j !== jeton) return false;
    const [g, f] = a.caillot, kc = { k: a.pl ? 2.4 : a.id === 'ICA' ? 1.4 : 1.6 }; S.caillot(0, [g, a.milieu ? '' : SUF[s], f], kc); if (deux) S.caillot(1, [g, SUF[autre(s)], f], kc); pose(mort(a, s, false, deux)); S.choc(S.pt(g + (a.milieu ? '' : SUF[s]) + '@' + f), '#ff8a4c');
    if (a.variante) { const x = SUF[s], y = SUF[autre(s)]; S.courant(S.parcours([['ICA', y, .8, 1], ['A1', y, 0, 1], ['ACOM', '', s === 'G' ? 0 : 1, s === 'G' ? 1 : 0], ['A1', x, 1, 0], ['M1', x, 0, .9]]), { c: '#ffe9a8', v: .22 }); S.courant(S.parcours([['BA', '', .1, 1], ['P1', x, 0, 1], ['PCOM', x, 1, 0], ['M1', x, 0, .9]]), { c: '#a8f0ff', v: .2 }); S.vers({ t: [.02 * k, -.30, .2], r: .44, y: .15 * k, p: -1.15 }, 1.6); }
    await U.pause(U.calme ? 100 : 900); if (j !== jeton) return false; pose(a.variante ? mort({ ...a, vue: 'dessous' }, s, true) : mort(a, s, true, deux)); await U.pause(U.calme ? 100 : a.piege || a.variante ? 500 : 1500); if (j !== jeton) return false;
    if (o.zones && o.zones.length) { etatMort.zones = o.zones; etiquette(); } return true;
  }
  async function anevrisme(a, s, j) { // communicante postérieure : la poche écrase le nerf III
    const x = SUF[s], k = s === 'G' ? 1 : -1; S.etat({ peau: { op: .5, glass: 1, fade: [-2.2, -1.6] }, oeil: { op: 1 }, iris: { op: 1 }, pupille: { op: 1 }, cornee: { op: .5, glass: 1 }, artL: base(seuls('ICA', 'A1', 'ACOM', 'M1', 'P1', 'PCA', 'PCOM', 'BA', 'SCA'), 338), artR: base(seuls('ICA', 'A1', 'ACOM', 'M1', 'P1', 'PCA', 'PCOM', 'BA', 'SCA'), 338), ['nerf3' + x]: { op: 1 }, tronc: { op: .5 }, coque: { op: .22, glass: 1 }, ['paupiere' + x]: { op: 1, rot: [0, .37] }, ['paupiere' + SUF[autre(s)]]: { op: 1, rot: [0, -.06] }, ['pupille' + x]: { op: 1, scl: 2.05, off: [0, 0, -.1304] } });
    const c = S.surArtere('PCOM', x, .3); S.anevrisme(0, E.v.add(c.p, [.012 * k, -.036, -.012]), .04); S.vers({ t: S.pt('PCOM' + x + '@.4'), r: .26, y: .95 * k, p: -.42 }, 1.6); place(); S.etiquettes([{ t: 'Anévrisme', a: 'PCOM' + x + '@.25', c: '#ff5a5f', s: -k, y: -.1 }, { t: 'Nerf III', a: [.115 * k, -.335, .30], c: '#ffe08a', s: k, y: .1 }]); await U.pause(U.calme ? 100 : 1500); return j === jeton;
  }
  const zonesDe = (a, s, c) => ((c && c.z) || a.zones || []).filter(z => !Z[z].s || Z[z].s === s);
  async function boucher() {
    const a = fiche(), s = sel.s; panneau(el('h3', '', nomDe(sel.id, s)), el('p', 'ss', a.piege || a.variante ? 'Le sang ne passe plus par là…' : 'Le sang ne passe plus. La zone commence à mourir…')); if (!await occlusion(a, s, { zones: simple() ? zonesDe(a, s) : null })) return;
    const T = vraisDe(a, s), F = fauxDe(a, s), n = simple() ? 3 : 4, v = T.length > n ? melange(T).slice(0, n) : T, f = melange(F).slice(0, Math.max(2, (simple() ? 4 : 6) - v.length)); q = { a, s, T, opts: melange([...v.map(([x, r]) => ({ x: t(x, s), ok: 1, rg: r })), ...f.map(([x, r]) => ({ x: t(x, s), ok: 0, r }))]), choix: new Set() };
    S.patient({ ter: {} }); $('patient').classList.add('on'); question();
  }
  function question() {
    const un = q.a.piege || q.a.variante, D = el('div', 'choix'), val = bt('Valider', 'pri', corrige); val.disabled = true;
    q.opts.forEach((o, i) => { const b = el('button'), c = el('i'); c.append(ico(COCHE)); b.append(c, el('span', '', o.x)); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { if (un) { q.choix.clear(); [...D.children].forEach(y => y.setAttribute('aria-pressed', 'false')); } const on = q.choix.has(i); on ? q.choix.delete(i) : q.choix.add(i); b.setAttribute('aria-pressed', !on); val.disabled = !q.choix.size; }; D.append(b); });
    const av = q.a.variante ? 'Ce patient a un polygone complet. ' : q.a.id === 'ICA' ? (simple() ? 'Ici, le polygone ne compense pas. ' : 'Ce patient a un polygone incomplet. ') : '';
    panneau(el('h3', '', un ? 'Que va-t-il arriver au patient ?' : 'Quels signes chez ton patient ?'), el('p', 'ss', av + (un ? 'Une seule réponse.' : q.opts.filter(o => o.ok).length > 1 ? 'Plusieurs réponses.' : 'Attention aux pièges.')), D, colle(rang(val)));
  }
  function imagerie(a, s, court, deux) { // coupe simulée, comme aux urgences
    const c = simple() && a.id === 'ACM' ? 'ACMs' : a.id; if (!U.irm || (!U.irm.existe(c) && !court)) return null; const id = U.irm.existe(c) ? c : 'normale', d = el('div', 'duo2'); d.append(U.irm.image(id, deux ? '2' : s), el('p', 'ss', (id === 'normale' ? 'IRM de diffusion normale (image simulée).' : 'IRM de diffusion (image simulée). La zone qui meurt est en blanc.') + ' Comme sur une vraie coupe, la droite du patient est à gauche de l’image.')); return d;
  }
  const dessinChamp = (ty, s) => L.champVisuel(ty, ty === 'mono' ? s : autre(s));
  function explications(a, s, c = {}) { // pourquoi, IRM, champ visuel, pense-bête, pour aller plus loin
    const k = [el('p', 'tx', t(c.exp || a.pourquoi, s))], deux = !!c.deux, I = a.variante || c.anev ? null : imagerie(a, s, false, deux), champ = deux && a.id === 'PCA' ? 'noir' : deux ? null : a.champ; if (I) k.push(I);
    if (champ) { const d = el('div', 'duo2'), sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('viewBox', '0 0 132 80'); sv.style.cssText = 'width:132px;flex:none'; sv.innerHTML = dessinChamp(champ, s); d.append(sv, el('p', 'ss', champ === 'noir' ? 'Ce que voit le patient : rien. Les yeux marchent, c’est le cortex qui ne voit plus.' : 'Ce que voit le patient. En noir : la partie perdue.')); k.push(d); }
    if (!c.anev) k.push(truc(t(c.truc || a['truc' + s] || a.truc, s))); for (const x of [c.plus, a['plus' + s], a.plus]) if (x && !c.exp) k.push(el('p', 'ss', t(x, s))); const lg = deux || c.anev ? null : legende(a.corps); if (lg) k.push(lg); return k;
  }
  function legende(c) { const v = Object.values(c || {}), l = el('div', 'leg'), T = [[C.MOT, 'paralysé'], [C.SEN, 'insensible'], [C.COO, 'maladroit'], ['noir', 'ne voit plus']]; let n = 0; for (const [k, x] of T) if (v.includes(k)) { const s = el('span'), i = el('i'); i.style.background = k === 'noir' ? '#000' : k; if (k === 'noir') i.style.boxShadow = '0 0 0 1px #8fa0bd'; s.append(i, document.createTextNode(x)); l.append(s); n++; } return n ? l : null; }
  const corpsDe = (a, s, deux) => deux ? { ter: {}, lesion: [0, a.id === 'ACA' ? .3 : .05, 0] } : { ter: S.teinteCorps(a.corps, s), lesion: Object.keys(a.inf).length ? [(a.milieu ? 0 : a.vue === 'tronc' ? .12 : .45) * (s === 'G' ? 1 : -1), a.vue === 'tronc' ? -.55 : a.vue === 'cervelet' ? -.45 : .1, 0] : null };
  function corrige() {
    const { a, s, T, opts, choix } = q, bons = opts.filter((o, i) => o.ok && choix.has(i)).length, tot = opts.filter(o => o.ok).length, err = opts.filter((o, i) => !o.ok && choix.has(i)).length, R = el('div', 'res');
    const ajoute = (cl, d, o, r) => { const l = el('div', cl), z = el('div'); z.append(el('b', '', o.x)); if (r) z.append(el('small', '', r)); l.append(ico(d), z); if (o.rg) l.append(chip(o.rg)); R.append(l); };
    opts.forEach((o, i) => { if (o.ok && choix.has(i)) ajoute('ok', COCHE, o); }); if (bons < tot) { R.append(el('p', 'tete', bons || err ? 'Tu as oublié' : 'Il fallait trouver')); opts.forEach((o, i) => { if (o.ok && !choix.has(i)) ajoute('rate', OUBLI, o); }); } if (err) { R.append(el('p', 'tete', 'À éliminer')); opts.forEach((o, i) => { if (!o.ok && choix.has(i)) ajoute('faux', CROIX, o, t(o.r, s)); }); }
    const reste = T.filter(([x]) => !opts.some(o => o.x === t(x, s))), ok = bons === tot && !err; note('b', a.id, ok); S.patient(corpsDe(a, s)); phase = 'mort'; if (etatMort && !etatMort.zones && !a.piege && !a.variante) { etatMort.zones = zonesDe(a, s); etiquette(); } score();
    const ti = ok ? 'Exact.' : bons === tot ? 'Tout y est, mais il y a un intrus.' : bons ? `${bons} signe${bons > 1 ? 's' : ''} sur ${tot}.` : 'Pas cette fois.';
    panneau(el('h3', '', ti), R, reste.length ? el('p', 'ss', 'On peut voir aussi : ' + reste.map(([x, r]) => petit(t(x, s)) + (r ? ` (rang ${r})` : '')).join(' ; ') + '.') : null, ...explications(a, s), rang(bt('Déboucher et continuer', 'pri', () => { finOcclusion(); sel = null; accueilBouche(); S.vers({ t: [0, -.06, .02], r: 1.0, y: .6, p: -.25 }, 1.5); }), a.milieu ? null : bt('La même à ' + cote(autre(s)), '', () => { finOcclusion(); sel = { id: a.id, s: autre(s) }; boucher(); })));
  }
  function finOcclusion() { jeton++; etatMort = null; indZ = []; phase = 'choix'; efface(); S.net(); S.videFx(); S.patient(null); $('patient').classList.remove('on'); $('champ').classList.remove('on'); }

  /* ---------- 3. on me donne le patient ---------- */
  function nouvelleSerie(L) {
    if (!L) { const R = [], M = melange(tirage(CAS, 't', cle)); while (M.length) { let i = M.findIndex(c => !R.length || c.a !== R[R.length - 1].a); if (i < 0) i = 0; R.push(M.splice(i, 1)[0]); } L = R; }
    serie = { i: 0, L: L.map(c => ({ c, s: c.cote === 'x' ? Math.random() < .5 ? 'G' : 'D' : c.cote === 'M' ? 'G' : c.cote, r: null })) }; patientSuivant(true);
  }
  function patientSuivant(debut) { if (!debut) serie.i++; if (serie.i >= serie.L.length) return bilan(); finOcclusion(); sel = null; essais = 0; examen = false; phase = 'cherche'; dedans = null; vueNom = ''; boutonsVue(); rafraichir(); if (!debut) S.vers({ t: [0, -.06, .02], r: 1.0, y: .55, p: -.35 }, 1.5); cas(); }
  const liste2 = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1];
  function cas(message, indice) {
    score(); const X = serie.L[serie.i], { c, s } = X, a = A(c.a), deux = !!c.deux, cb = corpsDe(a, s, deux), ch = deux ? (a.id === 'PCA' ? 'noir' : null) : a.champ; phase = 'cherche'; if (indice) X.ind = true; const ind = !!X.ind, zo = zonesDe(a, s, c);
    if (ind && simple() && !peintes.size && !etatMort) { const L = zo.filter(z => z !== 'oeil' && !Z[z].prof); if (L.length) { peins(L.map(z => [z, s, .92])); indZ = [...new Set(L.map(z => objetZ(z, s)))]; rafraichir(); S.fixe(); const v = VUE[Z[L[0]].v](s === 'G' ? 1 : -1); S.vers({ ...v, r: Math.max(.8, v.r) }, 1.3); } }
    const ex = bt(examen ? 'Masquer l’examen' : 'Examiner', '', () => { examen = !examen; if (examen) { S.patient({ ter: c.anev ? {} : cb.ter }); if (ch) { $('champ').firstElementChild.innerHTML = dessinChamp(ch, s); $('champ').classList.add('on'); } } else { S.patient(null); $('champ').classList.remove('on'); } $('patient').classList.toggle('on', examen); cas(message); });
    const texteInd = simple() ? (zo[0] === 'oeil' ? 'c’est l’œil lui-même qui ne reçoit plus de sang.' : `zone${zo.length > 1 ? 's' : ''} touchée${zo.length > 1 ? 's' : ''} : ${liste2(zo.map(z => z === 'espace' ? 'espace (pariétal droit)' : ['broca', 'wernicke'].includes(z) ? Z[z].ct : petit(Z[z].ct)))}.`) : petit(t(c.i, s));
    panneau(points(), el('h3', '', c.q), el('p', 'tx', t(c.x, s)), examen ? (deux || c.anev ? null : legende(a.corps)) || (ch ? null : el('p', 'ss', c.anev ? 'Force et sensibilité des membres : normales.' : 'Force, sensibilité et coordination : normales.')) : null, ind ? el('p', 'ss', 'Indice : ' + texteInd) : null, X.irm ? imagerie(c.anev ? { id: 'normale' } : a, s, true, deux) : null, retour(message),
      sel ? rang(bt(cest(sel.id, sel.s, 1).replace(', dès son origine', ' (M1)'), 'pri', verifie)) : el('p', 'ss', c.demande || (deux ? 'Touche l’artère bouchée. Ici, les deux côtés comptent.' : 'Touche l’artère bouchée sur le cerveau.')), rang(ex, ind ? null : bt('Indice', '', () => cas(message, true)), X.irm || !U.irm ? null : bt('IRM', '', () => { X.irm = true; cas(message); }), bt('Liste', '', liste)));
  }
  const PRES = { ACM: ['LSA', 'ICA'], MSUP: ['M1'], MINF: ['M1'], M1: ['MSUP', 'MINF', 'LSA', 'ICA'], LSA: ['M1', 'ACM'], PCA: ['THAL'], THAL: ['PCA'], ICA: ['M1', 'ACM', 'OPH'], OPH: ['ICA'], ACHA: ['LSA'], PICA: ['AICA', 'SCA', 'VA'], AICA: ['PICA', 'SCA'], SCA: ['AICA', 'PICA'], BA: ['PONT'], PONT: ['BA'], PCOM: ['ICA', 'P1'] };
  function verifie() {
    const x = serie.L[serie.i], { c, s } = x, a = A(c.a), bonneArt = sel.id === c.a, bonCote = a.milieu || c.deux || sel.s === s; essais++;
    if (bonneArt && bonCote) { const seul = essais === 1 && !x.irm && !(x.ind && simple()); x.r = seul ? 'o' : 'd'; note('t', cle(c), seul); return solution(essais === 1 ? 'Exact, ' + (c.deux ? 'ce sont ' + a.les2 : cest(c.a, s)) + '.' : 'Cette fois, c’est ' + (c.deux ? 'bon.' : 'elle.')); }
    let m; if (bonneArt) m = { cl: 'rate', t: 'Bonne artère, mauvais côté.', d: c.anev || c.a === 'OPH' ? 'L’œil est l’exception : il est du même côté que son artère.' : ['PICA', 'SCA', 'AICA', 'PONT'].includes(c.a) ? 'Au tronc cérébral et au cervelet, fie-toi au visage et à la maladresse : ils sont du côté de la lésion.' : c.a === 'ICA' ? 'L’œil perdu donne le côté de la carotide.' : 'Le corps et le champ visuel sont touchés du côté opposé à l’artère.' };
    else { const b = A(sel.id), v = vraisDe(b, sel.s).slice(0, 2).map(y => petit(t(y[0], sel.s))).join(', et '), pr = (PRES[c.a] || []).includes(sel.id); m = { cl: pr ? 'rate' : 'faux', t: pr ? 'Tu brûles, mais ce n’est pas la bonne.' : 'Ce n’est pas elle.', d: b.piege ? 'Bouchée toute seule, elle ne donne en général aucun signe.' : `Avec ${b.de}, tu aurais : ${v}.` }; }
    if (essais >= 3) { x.r = 'x'; note('t', cle(c), false); return solution((plur(c.a) || c.deux ? 'C’étaient ' : 'C’était ') + (c.deux ? a.les2 : deQui(c.a, s)) + '.'); }
    sel = null; rafraichir(); cas(m, essais >= 2);
  }
  async function solution(ti) {
    const { c, s } = serie.L[serie.i], a = A(c.a); sel = { id: c.a, s }; $('champ').classList.remove('on'); if (c.anev) S.patient(null); else S.patient(corpsDe(a, s, c.deux)); $('patient').classList.toggle('on', !c.anev); const der = serie.i + 1 >= serie.L.length;
    phase = 'mort'; etatMort = { a, s, deux: !!c.deux, zones: null }; panneau(points(), el('h3', '', ti), ...explications(a, s, c), rang(bt(der ? 'Voir le bilan' : 'Patient suivant', 'pri', () => patientSuivant()))); score(); await occlusion(a, s, { deux: c.deux, anev: c.anev, zones: zonesDe(a, s, c) }); place();
  }

  /* ---------- bilan d'une série ---------- */
  function bilan() {
    serie.i = serie.L.length - 1; const zo = !!serie.zones, moi = zo ? serieZones : nouvelleSerie; finOcclusion(); sel = null; zoneVue = null; avecArt = false; dedans = null; prof = false; vueNom = ''; phase = 'bilan'; boutonsVue(); rafraichir(); const o = serie.L.filter(x => x.r === 'o').length, B = $('lBilan'); B.textContent = '';
    B.append(el('p', 'fort', zo ? `${o} zone${o > 1 ? 's' : ''} sur ${serie.L.length} trouvée${o > 1 ? 's' : ''} du premier coup.` : `${o} patient${o > 1 ? 's' : ''} sur ${serie.L.length} trouvé${o > 1 ? 's' : ''} du premier coup, sans l’IRM.`));
    serie.L.forEach(x => { const l = el('div', 'lig'), d = zo ? el('small', '', { o: 'du premier coup', d: 'avec une aide', x: 'à revoir' }[x.r]) : el('small', '', nomCourt(x.c.a, x.s).replace('Cérébrale moyenne', 'Moyenne')); d.className = 'v' + x.r; l.append(el('span', '', zo ? Z[x.z].n : x.c.q.split(',')[0]), d); B.append(l); });
    const R = serie.L.filter(x => x.r !== 'o').map(x => zo ? x.z : x.c), r = rang(bt('Nouvelle série', 'pri', () => { U.ferme(); moi(); }), R.length ? bt('Rejouer mes erreurs', '', () => { U.ferme(); moi(R); }) : null); r.style.marginTop = '18px'; B.append(r);
    panneau(el('h3', '', 'Série terminée'), rang(bt('Nouvelle série', 'pri', () => { U.ferme(); moi(); }), bt('Voir le bilan', '', () => U.ouvre('shBilan')), zo ? bt('Revoir la carte', '', () => { U.ferme(); carte = true; J.ouvre('libre'); }) : null)); U.ouvre('shBilan'); score();
  }

  /* ---------- 4. exploration ---------- */
  const choixCarte = () => seg('Que veux-tu explorer ?', [['z', 'Zones'], ['a', 'Artères']], carte ? 'z' : 'a', k => { const z = k === 'z'; if (z === carte) return; carte = z; sel = null; zoneVue = null; avecArt = false; dedans = null; prof = false; vueNom = ''; cortex = false; efface(); boutonsVue(); S.fixe(); S.vers(z ? { t: [0, -.03, 0], r: 1.0, y: 1.2, p: .1 } : { t: [0, -.06, .02], r: 1.0, y: .55, p: -.35 }, 1.4); libre(); });
  function libre() {
    phase = 'choix'; etatMort = null; score();
    if (carte) {
      peins(toutesZones()); rafraichir(); if (!zoneVue) return panneau(choixCarte(), el('h3', '', 'Touche une zone'), el('p', 'ss', prof ? 'Coupe horizontale, comme au scanner : la droite du patient est à gauche de l’image.' : 'Tu verras à quoi elle sert, ce qui arrive si elle est touchée, et quelle artère la nourrit.'), rang(bt('Me tester sur les zones', 'pri', () => J.ouvre('zones'))));
      const { id, s } = zoneVue, b = bt(avecArt ? 'Masquer l’artère' : 'Voir son artère', '', () => { montreArt(); b.textContent = nb(avecArt ? 'Masquer l’artère' : 'Voir son artère'); }); return panneau(choixCarte(), el('h3', '', nomZ(id, s)), ...ficheZ(id, s, true), rang(b, bt('Toute la carte', '', () => { zoneVue = null; avecArt = false; libre(); })));
    }
    rafraichir(); if (!sel) return panneau(choixCarte(), el('h3', '', 'Touche une artère'), el('p', 'ss', 'Un doigt pour tourner, deux doigts pour zoomer. Tu verras ce qu’elle nourrit et ce qui arrive quand elle se bouche.'), rang(bt('Liste', '', liste)));
    const a = A(sel.id), s = sel.s, R = el('div'), N = el('div'); R.append(el('p', 'ss', 'Si elle se bouche'), el('p', 'tx', vraisDe(a, s).map(x => t(x[0], s)).join('. ') + '.')); N.append(el('p', 'ss', 'Elle nourrit'), el('p', 'tx', a.nourrit));
    panneau(choixCarte(), el('h3', '', nomDe(sel.id, s)), N, R, truc(t(a['truc' + s] || a.truc, s)), rang(bt('Boucher pour voir', 'sang', async () => { panneau(el('h3', '', nomDe(sel.id, s)), el('p', 'ss', 'Le sang ne passe plus…')); S.patient(corpsDe(a, s)); $('patient').classList.add('on'); if (await occlusion(a, s, { zones: zonesDe(a, s) })) panneau(el('h3', '', nomDe(a.id, s)), R, legende(a.corps), imagerie(a, s), rang(bt('Déboucher', 'pri', () => { finOcclusion(); libre(); }))); }), bt('Liste', '', liste)));
  }

  /* ---------- liste des artères, choix au doigt ---------- */
  function liste() {
    const Lq = $('lArt'); Lq.textContent = '';
    for (const [n, I] of C.NIV[niveau()].groupes) { Lq.append(el('h3', '', n)); for (const id of I) { const a = ART[id], l = el('div', 'lig'), g = el('div', 'gd'), nm = el('span', '', a.court); if (simple()) { const p = el('i', 'pas'); p.style.background = COL[a.fam]; nm.prepend(p); } l.append(nm); (a.milieu ? [['Choisir', 'G']] : [['G', 'G'], ['D', 'D']]).forEach(([x, s]) => { const b = el('button', '', x); b.setAttribute('aria-label', nomDe(id, s)); b.onclick = () => { U.ferme(); choisir(id, s, true); }; g.append(b); }); l.append(g); Lq.append(l); } }
    U.ouvre('shArt');
  }
  function choisir(id, s, tourner) {
    if (etatMort || (mode === 'trouve' && phase !== 'cherche')) return; sel = { id, s: A(id).milieu ? 'G' : s }; if (tourner) versArtere(id, s, 1.3);
    rafraichir(); if (mode === 'bouche') accueilBouche(); else if (mode === 'libre') libre(); else cas();
  }
  function touche(x, y) {
    if (!mode || etatMort) return; if (surZones()) return toucheZ(x, y); const P = mode === 'libre' ? PICKL : PICK, r = S.choisir(x, y, g => !!P[g]);
    if (r) choisir(P[r.g], r.side ? 'D' : 'G'); else if (sel && mode !== 'trouve') { sel = null; mode === 'bouche' ? accueilBouche() : libre(); }
  }

  /* ---------- repères gauche / droite ---------- */
  const RG = el('div', 'lab rep', 'Gauche'), RD = el('div', 'lab rep', 'Droite'); $('etiq').append(RG, RD); [RG, RD].forEach(e => { e.style.transition = 'opacity .3s'; });
  function apres() {
    S.placeEtiquettes(1e6); const a = S.proj([.80, -.05, .05]), b = S.proj([-.80, -.05, .05]), on = mode && !etatMort && a && b, d = S.mg.droite, e = E.v.norm(E.v.sub(S.C.eye, S.cam.cur.t)), profil = Math.abs(e[0]) > .62; RG.classList.toggle('on', !!on && (!profil || e[0] > 0)); RD.classList.toggle('on', !!on && (!profil || e[0] < 0)); if (!on) return;
    const tx = dedans ? (dedans === 'G' ? 'Hémisphère gauche, face interne' : 'Hémisphère droit, face interne') : null; RG.lastChild.data = profil ? tx || 'Côté gauche' : 'Gauche'; RD.lastChild.data = profil ? tx || 'Côté droit' : 'Droite';
    const y = S.H - S.mg.bas - (etatMort ? 24 : 16), A = profil ? [[e[0] > 0 ? RG : RD, 0]] : a[0] < b[0] ? [[RG, 0], [RD, 1]] : [[RD, 0], [RG, 1]]; // toujours dans les coins du bas, jamais sur le cerveau
    for (const [x, dr] of A) x.style.transform = `translate(${(dr ? S.W - d - (x.offsetWidth || 50) - 14 : 14).toFixed(0)}px,${y.toFixed(0)}px)`;
  }

  /* ---------- changement de niveau ---------- */
  function choisirNiveau(n) { if (n === niveau()) return; U.regl.niv = n; U.gardeRegl(); regleNiveau(); if (mode) { finOcclusion(); J.ouvre(mode); } }
  $('jNiv').onclick = () => {
    const B = $('lNiv'); B.textContent = ''; for (const n of [1, 2]) { const b = el('button', 'niv'), i = el('i'), d = el('span'); i.append(ico(COCHE)); d.append(el('b', '', C.NIV[n].nom), el('small', '', C.NIV[n].dit)); b.append(i, d); b.setAttribute('aria-pressed', n === niveau()); b.onclick = () => { U.ferme(); choisirNiveau(n); }; B.append(b); }
    if (serie && (mode === 'trouve' || mode === 'zones') && serie.i) B.append(el('p', 'ss', 'Si tu changes de niveau, une nouvelle série commence.')); U.ouvre('shNiv');
  };
  $('jRet').onclick = () => U.accueil();
  const J = {
    ouvre(m) {
      if (mode === 'trouve' || mode === 'bouche') finOcclusion(); mode = m; sel = null; serie = null; cortex = false; dedans = null; prof = false; vueNom = ''; etatMort = null; tache = null; zoneVue = null; avecArt = false; phase = 'choix'; efface(); S.R.gros = simple() ? .0032 : 0; $('jeu').hidden = false; $('jHaut').querySelector('h2').textContent = { zones: 'Les zones', bouche: 'Bouche une artère', trouve: 'Trouve l’artère', libre: 'Explorer' }[m];
      S.net(true); S.videFx(); S.patient(null); $('patient').classList.remove('on'); S.fixe(); S.cam.derive = 0; boutonsVue(); pose(decor()); S.vers(surZones() ? { t: [0, -.03, 0], r: 1.0, y: 1.2, p: .1 } : { t: [0, -.06, .02], r: 1.0, y: .55, p: -.35 }, 1.6);
      if (m === 'bouche') accueilBouche(); else if (m === 'trouve') nouvelleSerie(); else if (m === 'zones') serieZones(); else libre();
    },
    ferme() { finOcclusion(); mode = null; sel = null; S.R.gros = 0; $('jeu').hidden = true; S.etiquettes([]); RG.classList.remove('on'); RD.classList.remove('on'); },
    fond() { S.R.gros = simple() ? .0032 : 0; return { cortex: { op: .3 }, cereb: { op: .42 }, tronc: { op: .6 }, artL: base(null, 345), artR: base(null, 345) }; }, // cerveau de l'accueil : ses artères montrent déjà le niveau
    touche, apres, place, resume, niveau, choisirNiveau, vueLibre: () => { if (vueNom && vueNom !== 'Dedans' && vueNom !== 'Coupe') { vueNom = ''; boutonsVue(); } }, get actif() { return !!mode; }, get etat() { return { mode, sel, phase, q, serie, essais, tache, zoneVue, prof, dedans }; },
    // pour les essais
    choisir, boucher, corrige, verifie, valideZ, nouvelleSerie, serieZones, patientSuivant, zoneSuivante, hasard, question, pourTest: rafraichir, setCarte: x => { carte = x; }, setPoly: p => { poly = p; }, setCas: (i, s) => { serie.L[serie.i] = { c: CAS[i], s: s || (CAS[i].cote === 'x' || CAS[i].cote === 'M' ? 'G' : CAS[i].cote), r: null }; essais = 0; sel = null; cas(); }, setZone: (z, s, txt) => { const P = QZ.filter(x => x[0] === z && (txt ? x[2] : !x[2])); serie.L[serie.i] = { z, s: Z[z].s || s || 'G', txt: P.length ? P[P.length - 1][2] : null, r: null, n: 0 }; tache = null; panZ(); }, toucheEn: p => { tache = p; pointe(p); panZ(); }, ancre, vueB: n => [...$('vues').children].find(b => b.dataset.n === n).click()
  };
  return J;
};
