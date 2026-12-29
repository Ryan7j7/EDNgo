'use strict';
/* Le film : pour chaque plan, l'état complet de la scène (s), la caméra (c), les étiquettes (l), les changements au fil de la voix (e).
   Les moments sont donnés par un mot de la narration : 'anneau' ou 'deux#3' (3e fois que le mot est dit). */
window.makeFilm = S => {
  const { G, EY } = S, C = window.C, COL = C.COL, v = E.v, pi = Math.PI;
  const g = (c, a, ...ids) => Object.fromEntries(ids.map(x => [G[x], [c, a]]));
  const TOUS = Object.keys(G), seuls = (...ids) => ({ reste: 0, ...Object.fromEntries(ids.map(x => [G[x], 1])) });
  const ETE = '#38435c', foyer = (...ids) => g(ETE, .97, ...TOUS.filter(x => !ids.includes(x))); // tout s'éteint sauf…
  const noir = (...ids) => Object.fromEntries(ids.map(x => [G[x], 0]));
  const ISC = '#4a3550', NEC = a => [ISC, -a];
  const ACM = ['M1', 'LSA', 'MSUP', 'MX', 'MINF'], ACMs = ['M1', 'MSUP', 'MX', 'MINF'], ACA = ['A1', 'ACA'], ACP = ['P1', 'PCA', 'THAL'];
  const cerveau = { cortex: { op: 1 }, cereb: { op: 1 }, tronc: { op: 1 }, calleux: { op: 1 }, art: { op: 1, min: 345 } };
  const verre = { coque: { op: .5, glass: 1 }, art: { op: 1, min: 345 } };
  const mix = (...o) => Object.assign({}, ...o);
  const familles = { ...g(COL.aca, .9, ...ACA), ...g(COL.acm, .9, ...ACM), ...g(COL.acp, .9, ...ACP) };
  const terr = a => ({ 1: [COL.aca, a], 2: [COL.acm, a], 3: [COL.acm, a], 4: [COL.acp, a] });
  const vue = (t, r, y, p) => ({ t, r, y, p });
  const PG = vue([0, 0, 0], 1.02, 1.28, .12), PD = vue([0, 0, 0], 1.02, -1.28, .12), DEDANS = vue([0, .02, -.02], .98, -1.5, .06), WILLIS = vue([0, -.27, .22], .27, 0, -1.5), BAS = vue([0, -.1, 0], 1.0, 0, -1.57);
  const TRONC = vue([0, -.5, .02], .66, 0, -.02), PROF = vue([.17, -.02, .05], .52, .85, .1), CORPS = { t: [0, -7.35, 0], r: 6.3, rl: 10.2, y: 0, p: .02 };
  const corps = (map, s, lesion) => ({ ter: S.teinteCorps(map, s), lesion: lesion || null });
  const LES = { G: [.45, .1, 0], D: [-.45, .1, 0] }, MOT = C.MOT, SEN = C.SEN, COO = C.COO;
  const yeux = { oeil: { op: 1 }, iris: { op: 1 }, pupille: { op: 1 }, cornee: { op: .5, glass: 1 }, nerfopt: { op: 1 }, chiasma: { op: 1 } };
  const visage = { peau: { op: .6, glass: 1, fade: [-2.2, -1.6] }, oeil: { op: 1 }, iris: { op: 1 }, pupille: { op: 1 }, cornee: { op: .5, glass: 1 } };
  const lid = (a) => ({ op: 1, rot: [0, a] });
  const BON = { [G.ICA]: [374, 1e4], [G.ACA]: [0, 446], [G.MSUP]: [0, 432], [G.MX]: [0, 426], [G.MINF]: [0, 432], [G.PCA]: [0, 512] };
  const VALL = ['ICA', 'A1', 'ACA', 'ACOM', 'M1', 'P1', 'PCA', 'PCOM', 'BA', 'VA', 'MSUP', 'MX', 'MINF'];
  const POLY = ['A1', 'ACOM', 'PCOM', 'P1'], JA = '#ffe27a';
  // peint des zones du cortex par leur nom ; suite : change la couleur sans repartir de zéro
  const peinsZ = (S, n, L, suite) => { S.peint(n, (i, x, y, z, r, q) => { for (const [id, c, a] of L) if (C.Z[id].t({ r, g: q })) return [c, a]; return null; }); if (!suite) S.O[n].cur.peint = 0; S.applique({ [n]: { peint: 1 } }); };
  let lac = null; const lacune = S => { if (lac) return lac; const m = S.K.putamenL, P = S.pos(m); let b = -9; for (let i = 0; i < m.v; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], k = x - Math.abs(y - .0) * .8 - Math.abs(z - .2) * .8; if (k > b) { b = k; lac = [x, y, z]; } } return lac; }; // point bien visible sur le flanc du putamen
  let ore = null; const oreille = S => { if (ore) return ore; const m = S.K.peau, P = S.pos(m); let b = -9; for (let i = 0; i < m.v; i++) if (P[i * 3 + 1] > -.62 && P[i * 3 + 1] < -.3 && P[i * 3 + 2] < .1 && P[i * 3] > b) { b = P[i * 3]; ore = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; } return ore; };

  return [
    /* 0 ------------------------------------------------------------------ */
    { id: 'pourquoi', titre: "Pourquoi c'est si important", b: [
      { s: cerveau, c0: vue([0, 0, 0], 1.9, -.35, .22), c: vue([0, 0, 0], 1.02, .8, .1), T: 5.5, der: .05,
        e: [['consomme', { cortex: { op: .2 }, cereb: { op: .28 }, tronc: { op: .5 }, calleux: { op: 0 } }]] },
      { s: mix(cerveau, { cortexL: { op: .34 } }), c: vue([.12, 0, .02], .92, 1.22, .08), T: 2.6, compteur: 'bouche',
        e: [['bouche', (S, sec) => { S.caillot(0, ['M1', 'L', .3], { sec }); S.applique({ artL: { flux: noir(...ACM) } }); }], ['neurones', { cortexL: { op: 1, ter: { 2: NEC(.95), 3: NEC(.95) } } }]] },
      { s: cerveau, c: vue([.05, 0, 0], .98, 1.15, .12), T: 2.6, der: .02,
        e: [['territoire', { cortex: { ter: terr(.62) } }], ['métier', { cortex: { ter: terr(.0), fon: { 2: [COL.acm, .9], 3: ['#8fd0ff', .9], 4: ['#c79bff', .9], 5: ['#ff9fd0', .9], 6: [COL.acp, .9] } } }]],
        l: [{ t: 'Bras', a: 'z:L2', c: COL.acm, s: 1, y: -.1, d: 'métier' }, { t: 'Visage', a: 'z:L3', c: '#8fd0ff', s: -1, y: -.13, d: 'métier' }, { t: 'Parler', a: 'z:L4', c: '#c79bff', s: -1, y: .1, d: 'métier' }, { t: 'Comprendre', a: 'z:L5', c: '#ff9fd0', s: 1, y: .15, d: 'métier' }] }
    ] },
    /* 1 ------------------------------------------------------------------ */
    { id: 'tuyaux', titre: 'Quatre artères montent au cerveau', b: [
      { s: { peau: { op: .55, glass: 1, fade: [-2.35, -1.7] }, coque: { op: .3, glass: 1 }, gros: { op: 1, rev: 40 }, art: { op: 1, rev: 40 } }, c0: vue([0, -1.75, .1], 1.0, .5, .02), c: vue([0, -.95, .05], 1.62, .42, .02), T: 5,
        e: [[.4, { gros: { rev: 640, revV: 120 }, art: { rev: 640, revV: 120 } }]], l: [{ t: 'Vers le cœur', a: [.12, -2.45, .2], s: 1, y: .0, d: .8, f: 4.5 }] },
      { s: { peau: { op: .5, glass: 1, fade: [-2.35, -1.7] }, coque: { op: .3, glass: 1 }, gros: { op: 1, col: '#d2333d' }, art: { op: 1, g: foyer('ICA', 'M1', 'A1', 'ACA', 'MSUP', 'MINF', 'MX') } }, c: vue([0, -.95, .15], 1.5, .55, .04), T: 2.6,
        l: [{ t: 'Carotide interne droite', a: 'ICAR@.4', c: '#ff5a5f', s: -1, y: -.06, d: 'carotides' }, { t: 'Carotide interne gauche', a: 'ICAL@.4', c: '#ff5a5f', s: 1, y: .05, d: 'carotides' }] },
      { s: { peau: { op: .4, glass: 1, fade: [-2.35, -1.7] }, coque: { op: .3, glass: 1 }, vertebres: { op: 1 }, gros: { op: .3 }, art: { op: 1, g: foyer('VA', 'BA') } }, c: vue([0, -1.02, -.02], .98, 2.05, .05), T: 3.4,
        l: [{ t: 'Vertébrale gauche', a: 'VAL@.45', c: COL.tb, s: 1, y: -.08, d: 'vertébrales' }] },
      { s: { tronc: { op: .5 }, art: { op: 1, vis: seuls('VA', 'BA'), min: 262 }, coque: { op: .22, glass: 1 } }, c: vue([0, -.68, .05], .56, 0, -.06), T: 3,
        e: [['Regarde', { art: { g: g(COL.tb, .95, 'VA', 'BA') } }]],
        l: [{ t: 'Vertébrale droite', a: 'VAR@.8', c: COL.tb, s: -1, y: .05, d: .6 }, { t: 'Vertébrale gauche', a: 'VAL@.8', c: COL.tb, s: 1, y: .05, d: .6 }, { t: 'Tronc basilaire', a: 'BA@.55', c: COL.tb, s: 1, y: -.04, d: 'tronc' }] },
      { s: { peau: { op: .5, glass: 1, fade: [-2.35, -1.7] }, coque: { op: .2, glass: 1 }, art: { op: 1, vis: seuls('ICA', 'VA', 'BA'), min: 262, g: g(COL.tb, .95, 'VA', 'BA') } }, c: vue([0, -.75, .1], .92, .5, -.02), T: 3, memo: { x: '2 + 2 = 3', s: '2 carotides, et 2 vertébrales qui deviennent 1 tronc basilaire', d: 'deux' },
        l: [{ t: 'Carotides', a: 'ICAR@.55', c: '#ff5a5f', s: -1, y: .02, d: 'carotides' }, { t: 'Tronc basilaire', a: 'BA@.5', c: COL.tb, s: 1, y: .06, d: 'plus#2' }] }
    ] },
    /* 2 ------------------------------------------------------------------ */
    { id: 'willis', titre: 'Le polygone de Willis', b: [
      { s: mix(cerveau, yeux), c0: PG, c: vue([0, -.12, .1], 1.05, 0, -1.55), T: 3.2,
        e: [['milieu', { cortex: { op: 0 }, cereb: { op: 0 }, tronc: { op: .2 }, coque: { op: .5, glass: 1 }, calleux: { op: 0 }, oeil: { op: 0 }, iris: { op: 0 }, pupille: { op: 0 }, cornee: { op: 0 }, nerfopt: { op: 0 }, chiasma: { op: 0 } }], ['anneau', { art: { g: { ...foyer(...POLY, 'ICA', 'BA'), ...g(JA, .9, ...POLY) } } }]], c2: ['anneau', WILLIS, 2.6],
        l: [{ t: 'Avant', a: [-.10, -.35, 1.06], s: 1, y: 0, g: .1, d: "L'avant", f: 'milieu', cl: 'rep' }, { t: 'Arrière', a: [-.12, -.35, -1.0], s: 1, y: 0, g: .1, d: "l'arrière", f: 'milieu', cl: 'rep' }, { t: 'Polygone de Willis', a: 'PCOML@.5', c: JA, s: 1, y: .1, d: 'polygone' }] },
      { s: { coque: { op: .4, glass: 1 }, art: { op: 1, min: 345, vis: seuls('ICA') } }, c: vue([.0, -.27, .24], .42, 0, -1.46), T: 1.8,
        e: [['plus', { art: { vis: seuls('ICA', ...ACMs), g: g(COL.acm, .85, ...ACMs) } }]],
        l: [{ t: 'Carotide interne', a: 'ICAR@.86', c: '#ff5a5f', s: -1, y: .1, d: 'carotide' }, { t: 'Cérébrale moyenne', a: 'M1L@.6', c: COL.acm, s: 1, y: -.1, d: 'plus' }] },
      { s: { coque: { op: .4, glass: 1 }, art: { op: 1, min: 345, vis: seuls('ICA', ...ACMs, ...ACA), g: g(COL.aca, .85, ...ACA) } }, c: vue([0, -.25, .30], .32, 0, -1.42), T: 2,
        e: [['toute', { art: { vis: seuls('ICA', ...ACMs, ...ACA, 'ACOM'), g: { ...g(COL.aca, .85, ...ACA), ...g(JA, 1, 'ACOM') } } }]],
        l: [{ t: 'Cérébrale antérieure', a: 'A1L@.5', c: COL.aca, s: 1, y: -.09, d: 'antérieure' }, { t: 'Communicante antérieure', a: 'ACOM@.5', c: JA, s: -1, y: -.12, d: 'communicante' }] },
      { s: { coque: { op: .4, glass: 1 }, tronc: { op: .2 }, art: { op: 1, min: 345, vis: seuls('ICA', ...ACMs, ...ACA, 'ACOM', 'VA', 'BA', 'P1', 'PCA'), g: g(COL.acp, .85, 'P1', 'PCA') } }, c: vue([0, -.3, .1], .42, 0, -1.5), T: 2,
        l: [{ t: 'Tronc basilaire', a: 'BA@.4', c: '#ff5a5f', s: -1, y: .08, d: 'tronc' }, { t: 'Cérébrale postérieure', a: 'PCAL@.1', c: COL.acp, s: 1, y: .08, d: 'postérieures' }] },
      { s: { coque: { op: .4, glass: 1 }, tronc: { op: .14 }, art: { op: 1, min: 345, vis: seuls(...VALL), g: g(JA, 1, 'PCOM') } }, c: WILLIS, T: 2,
        e: [["L'anneau", { art: { g: { ...foyer(...POLY), ...g(JA, 1, ...POLY) } } }]],
        l: [{ t: 'Communicante postérieure', a: 'PCOML@.5', c: JA, s: 1, y: .1, d: 'communicante' }] },
      { s: { coque: { op: .3, glass: 1 }, art: { op: 1, min: 345, vis: seuls(...VALL), g: foyer(...POLY) } }, c: vue([0, -.27, .24], .2, 0, -1.5), T: 1.8, memo: { x: '1 + 2 + 2 + 2 = 7', s: 'les sept côtés du polygone', d: 'Un#1' },
        e: [['communicante', { art: { g: { ...foyer(...POLY), ...g(JA, 1, 'ACOM') } } }], ['antérieures', { art: { gAdd: g(COL.aca, 1, 'A1') } }], ['communicantes', { art: { gAdd: g('#ffffff', .8, 'PCOM') } }], ['postérieures', { art: { gAdd: g(COL.acp, 1, 'P1') } }]],
        l: [{ t: '1', a: 'ACOM@.5', c: JA, s: 1, y: -.06, d: 'communicante', cl: 'num' }, { t: '2', a: 'A1L@.5', c: COL.aca, s: 1, y: -.03, d: 'antérieures', cl: 'num' }, { t: '2 ', a: 'PCOML@.5', c: '#fff', s: 1, y: .0, d: 'communicantes', cl: 'num' }, { t: ' 2', a: 'P1L@.6', c: COL.acp, s: 1, y: .06, d: 'postérieures', cl: 'num' }] },
      { s: { coque: { op: .4, glass: 1 }, art: { op: 1, min: 345, vis: seuls(...VALL), g: { ...foyer(...POLY, ...ACMs), ...g(JA, 1, ...POLY), ...g(COL.acm, 1, ...ACMs) } } }, c: vue([0, -.25, .24], .40, 0, -1.46), T: 2, memo: { x: 'La moyenne n’en fait pas partie', s: 'elle part du polygone', d: 'moyenne', p: 1 },
        l: [{ t: 'Cérébrale moyenne', a: 'M1L@.6', c: COL.acm, s: 1, y: -.1, d: .4 }, { t: 'Polygone', a: 'P1L@.8', c: JA, s: 1, y: .09, d: .4 }] },
      { s: { coque: { op: .1, glass: 1 }, art: { op: 1, min: 330, bornes: BON, vis: seuls(...VALL), g: foyer() } }, c: vue([0, -.30, .20], .42, 0, -1.46), T: 2.4, bonhomme: 'tête',
        e: [['tête', { art: { gAdd: g(JA, 1, ...POLY) } }], ['antennes', { art: { gAdd: g(COL.aca, 1, 'ACA') } }], ['bras', { art: { gAdd: g(COL.acm, 1, ...ACMs) } }]],
        l: [{ t: 'Tête : polygone', a: 'PCOMR@.5', c: JA, s: -1, y: .05, d: 'tête' }, { t: 'Antennes : antérieures', a: 'ACAL@.12', c: COL.aca, s: 1, y: -.07, d: 'antennes' }, { t: 'Bras : moyennes', a: 'M1L@.7', c: COL.acm, s: 1, y: .05, d: 'bras' }] },
      { s: { coque: { op: .1, glass: 1 }, art: { op: 1, min: 330, bornes: BON, vis: seuls(...VALL), g: { ...foyer(), ...g(JA, 1, ...POLY), ...g(COL.aca, 1, 'ACA'), ...g(COL.acm, 1, ...ACMs) } } }, c: vue([0, -.36, .13], .48, 0, -1.4), T: 2.2, bonhomme: 0,
        e: [['écharpe', { art: { gAdd: g(COL.acp, 1, 'PCA') } }], ['corps', { art: { gAdd: g('#ff6b6b', 1, 'BA') } }], ['jambes', { art: { gAdd: g(COL.cer, 1, 'VA') } }]],
        l: [{ t: 'Écharpe : postérieures', a: 'PCAL@.12', c: COL.acp, s: 1, y: .03, d: 'écharpe' }, { t: 'Corps : tronc basilaire', a: 'BA@.45', c: '#ff6b6b', s: -1, y: .0, d: 'corps' }, { t: 'Jambes : vertébrales', a: 'VAL@.85', c: COL.cer, s: 1, y: .06, d: 'jambes' }] }
    ] },
    /* 3 ------------------------------------------------------------------ */
    { id: 'rondpoint', titre: 'À quoi sert cet anneau', b: [
      { s: { coque: { op: .4, glass: 1 }, art: { op: 1, min: 338, vis: seuls(...VALL), g: foyer('ICA', 'M1', ...POLY, 'BA') } }, c0: WILLIS, c: vue([.02, -.30, .22], .33, .18, -1.12), T: 2.4,
        e: [['bouche', (S, sec) => { S.caillot(0, ['ICA', 'L', .78], { sec }); S.applique({ artL: { flux: noir('ICA') } }); }],
          ["l'autre", S => S.courant(S.parcours([['ICA', 'R', .8, 1], ['A1', 'R', 0, 1], ['ACOM', '', 0, 1], ['A1', 'L', 1, 0], ['M1', 'L', 0, .9]]), { c: '#ffe27a', v: .2, s: .085, n: 12 })], ["l'arrière", S => S.courant(S.parcours([['BA', '', .1, 1], ['P1', 'L', 0, 1], ['PCOM', 'L', 1, 0], ['M1', 'L', 0, .9]]), { c: '#6fe4ff', v: .17, s: .085, n: 12 })]],
        l: [{ t: 'Caillot', a: 'ICAL@.78', c: '#ff8a5c', s: 1, y: .09, d: 'bouche' }, { t: "Par l'autre côté", a: 'ACOM@.5', c: '#ffe9a8', s: -1, y: -.1, d: "l'autre" }, { t: "Par l'arrière", a: 'PCOML@.6', c: '#a8f0ff', s: 1, y: .02, d: "l'arrière" }] },
      { s: mix(cerveau, { cortex: { op: .3 }, tronc: { op: .3 }, cereb: { op: .3 }, art: { op: 1, min: 338, flux: {} } }), c: vue([.08, -.06, .08], .92, .75, -.28), T: 2.6, garde: 1,
        e: [['condition', S => { S.applique({ cortex: { op: 0 }, cereb: { op: 0 }, tronc: { op: .12 }, calleux: { op: 0 }, coque: { op: .4, glass: 1 }, art: { g: foyer('ICA', 'M1', ...POLY, 'BA') } }); S.vers(vue([.02, -.30, .22], .32, .2, -1.15), 2.2); }], ['ne', (S, sec) => { S.applique({ art: { vis: { [G.ACOM]: 0, [G.PCOM]: 0 } } }); S.videFx(); S.applique({ artL: { g: foyer('ICA', 'M1', 'MSUP', 'MINF', 'MX', 'LSA', 'ACA', ...POLY, 'BA'), flux: noir('ICA', ...ACM, ...ACA) } }); }]],
        l: [{ t: 'Anneau incomplet', a: 'A1L@.9', c: JA, s: -1, y: -.12, d: 'ne' }] },
      { s: mix(cerveau, { cortexL: { op: .34 } }), c: vue([.12, -.02, .04], .92, 1.12, .02), T: 2.4,
        e: [['bouche', (S, sec) => { S.caillot(0, ['M1', 'L', .3], { sec }); S.applique({ artL: { flux: noir(...ACM) } }); }], ['presque', { cortexL: { op: 1, ter: { 2: NEC(.96), 3: NEC(.96) } } }]],
        l: [{ t: 'Caillot après le polygone', a: 'M1L@.3', c: '#ff8a5c', s: -1, y: .12, d: 'bouche', f: 'presque' }] },
      { s: { coque: { op: .4, glass: 1 }, art: { op: 1, min: 338, vis: seuls(...VALL), g: { ...foyer('ICA', ...ACMs), ...g(JA, 1, ...POLY) } } }, c: vue([.05, -.28, .22], .42, .2, -1.2), T: 2.2, memo: { x: 'Avant, ça compense. Après, ça nécrose.', s: 'par rapport au polygone', d: 'avant' },
        e: [['avant', (S, sec) => { S.caillot(0, ['ICA', 'L', .8], { sec }); }], ['Après', (S, sec) => { S.caillot(1, ['M1', 'L', .35], { sec }); S.applique({ artL: { flux: noir(...ACMs) } }); }]],
        l: [{ t: 'Avant', a: 'ICAL@.8', c: '#7fe0a8', s: 1, y: .1, d: 'avant' }, { t: 'Après', a: 'M1L@.35', c: '#ff7a6a', s: 1, y: -.1, d: 'Après' }] },
      { s: { coque: { op: .5, glass: 1 }, art: { op: 1, min: 338, vis: seuls(...VALL) }, tronc: { op: .16 } }, c: vue([.02, -.26, .26], .32, .35, -.95), T: 2.6,
        e: [['anévrismes', (S, sec) => { const a = S.surArtere('ACOM', '', .5), b = S.surArtere('M1', 'L', .92), c = S.surArtere('PCOM', 'L', .06); S.anevrisme(0, v.add(a.p, [0, -.012, .036]), .034, sec); S.anevrisme(1, v.add(b.p, [.03, -.02, .015]), .036, sec); S.anevrisme(2, v.add(c.p, [.004, -.03, -.02]), .028, sec); }],
          ['rompent', S => { const o = v.add(S.surArtere('ACOM', '', .5).p, [0, -.012, .036]), L = []; for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), k = .25 + Math.random() * .75; L.push([Math.sin(b) * Math.cos(a) * k, Math.cos(b) * k * .75, Math.sin(b) * Math.sin(a) * k]); } S.applique({ coque: { op: .6, glass: 1, emis: '#ff2030', emisK: .10 } }); S.effet(t => { const u = 1 - Math.exp(-t * .9); for (const d of L) S.R.point(v.add(o, v.mul(d, u * .95)), [1, .12, .14], .5 * Math.min(1, t * 3) * (1 - u * .55), .05 + .06 * u); }); }]],
        l: [{ t: 'Anévrismes', a: 'M1L@.92', c: '#ff5a5f', s: 1, y: -.1, d: 'anévrismes', f: 'rompent' }, { t: 'Hémorragie méningée', a: 'ACOM@.5', c: '#ff5a5f', s: -1, y: -.12, d: "l'hémorragie" }] },
      { s: mix(visage, { art: { op: 1, min: 338, vis: seuls(...VALL, 'SCA') }, nerf3L: { op: 1 }, tronc: { op: .5 }, coque: { op: .22, glass: 1 } }), c: vue('PCOML@.4', .24, .95, -.42), T: 2.4, garde: 1, prep: (S, sec) => { S.net(sec); const c = S.surArtere('PCOM', 'L', .3); S.anevrisme(0, v.add(c.p, [.012, -.036, -.012]), .04, sec); },
        e: [['paupière', S => { S.applique({ paupiereL: lid(.37), paupiereR: lid(-.06), pupilleL: { op: 1, scl: 2.05, off: [0, 0, -.1304] }, peau: { op: .75, glass: 1, fade: [-2.2, -1.6] } }); S.vers(vue([0, -.43, .62], .52, .12, .03), 2); }]],
        l: [{ t: 'Nerf III', a: [.115, -.335, .30], c: '#ffe08a', s: 1, y: .1, d: 'trois', f: 'paupière' }, { t: 'Anévrisme', a: 'PCOML@.25', c: '#ff5a5f', s: -1, y: -.1, d: 'anévrisme', f: 'paupière' }, { t: 'Paupière qui tombe, pupille dilatée', a: [.30, -.40, .83], c: '#ffe08a', s: 1, y: .13, d: 'pupille' }] }
    ] },
    /* 4 ------------------------------------------------------------------ */
    { id: 'territoires', titre: 'Trois artères, trois territoires', b: [
      { s: mix(verre, { coque: { op: .5, glass: 1 }, art: { op: 1, min: 345, g: foyer() } }), c0: vue([0, 0, 0], 1.3, .2, .3), c: vue([0, 0, 0], 1.0, 1.05, .16), T: 4, der: .03,
        e: [["l'antérieure", { art: { gAdd: g(COL.aca, .95, ...ACA) } }], ['moyenne', { art: { gAdd: g(COL.acm, .95, ...ACM) } }], ['postérieure', { art: { gAdd: g(COL.acp, .95, ...ACP) } }], ['partagent', { cortex: { op: 1, ter: terr(.7) }, cereb: { op: 1 }, tronc: { op: 1 } }]],
        l: [{ t: 'Antérieure', a: 'ACAL@.6', c: COL.aca, s: 1, y: -.12, d: "l'antérieure" }, { t: 'Moyenne', a: 'MSUPL@.5', c: COL.acm, s: -1, y: .02, d: 'moyenne' }, { t: 'Postérieure', a: 'PCAL@.6', c: COL.acp, s: 1, y: .12, d: 'postérieure' }] },
      { s: { cortexL: { op: 1 }, calleux: { op: 1 }, tronc: { op: 1 }, cerebL: { op: 1 }, artL: { op: 1, min: 345, g: g(COL.aca, .95, ...ACA) } }, c: DEDANS, T: 3.2,
        e: [['nourrit', { cortexL: { ter: { 1: [COL.aca, .72] } } }], ["C'est", S => { S.etat(mix(cerveau, visage, { cortex: { op: 1, ter: { 1: [COL.aca, .85] } }, art: { op: 0 } })); S.vers(vue([0, -.12, .05], 1.12, .62, .32), 2.2); }]],
        l: [{ t: 'Corps calleux', a: 'calleux', c: '#f3e6d2', s: 1, y: .1, d: 'corps', f: "C'est" }, { t: 'Cérébrale antérieure', a: 'ACAL@.3', c: COL.aca, s: -1, y: -.13, d: .5, f: "C'est" }, { t: "La crête de l'iroquois", a: [0, .62, .28], c: COL.aca, s: 1, y: -.09, d: "l'iroquois" }] },
      { s: mix(cerveau, { art: { op: 1, min: 345, g: g(COL.acm, .95, ...ACMs) } }), c: PG, T: 2.8,
        e: [['nourrit', { cortex: { ter: { 2: [COL.acm, .75], 3: [COL.acm, .75] } }, art: { g: g('#dff0ff', .5, ...ACMs) } }], ["C'est", S => { S.etat(mix(cerveau, visage, { cortex: { op: 1, ter: { 2: [COL.acm, .85], 3: [COL.acm, .85] } }, art: { op: 0 } })); S.vers(vue([0, -.15, .05], 1.12, .8, .1), 2); }]],
        l: [{ t: 'Cérébrale moyenne (sylvienne)', a: 'MSUPL@.3', c: COL.acm, s: -1, y: .13, d: 'moyenne', f: "C'est" }, { t: 'Le casque audio', a: 't:L3', c: COL.acm, s: 1, y: .1, d: 'casque' }] },
      { s: mix(cerveau, { cortexR: { op: 0 }, cerebR: { op: 0 }, artR: { op: 0 }, artL: { op: 1, min: 345, g: g(COL.acp, .95, 'P1', 'PCA') } }), c: vue([.1, -.1, -.08], .92, -1.9, -.28), T: 3,
        e: [['nourrit', { cortexL: { ter: { 4: [COL.acp, .75] } } }], ["C'est", S => { S.etat(mix(cerveau, visage, { cortex: { op: 1, ter: { 4: [COL.acp, .88] } }, art: { op: 0 } })); S.vers(vue([0, -.12, .02], 1.12, 2.35, .12), 2.2); }]],
        l: [{ t: 'Cérébrale postérieure', a: 'PCAL@.2', c: COL.acp, s: -1, y: .1, d: 'postérieure', f: "C'est" }, { t: 'Le chignon', a: [.0, .05, -.86], c: COL.acp, s: -1, y: -.12, d: 'chignon' }] },
      { s: mix(cerveau, visage, { cortex: { op: 1, ter: terr(.82) }, art: { op: 0 } }), c: vue([0, -.12, .02], 1.12, 1.75, .22), T: 2.6, der: .1, memo: { x: 'Iroquois, casque, chignon', d: 'Iroquois' } },
      { s: mix(cerveau, { cortex: { op: 1, bord: 1 } }), c: vue([0, .02, 0], 1.0, 1.0, .42), T: 2.6, prep: S => S.applique({ cortex: { bordW: 2.9, bordC: '#ffe27a' } }),
        e: [['souffre', { cortex: { bordW: 7.5, bordC: '#4a3550' } }]], l: [{ t: 'Le dernier pré', a: 'bord', c: '#fff3b0', s: 1, y: -.12, d: 'dernier#2' }] },
      { s: { coque: { op: .5, glass: 1 }, art: { op: 1, min: 345, vis: seuls('ICA', ...ACA, 'ACOM', ...ACMs, 'P1', 'PCA', 'BA', 'PCOM'), g: familles } }, c: vue([.1, -.2, .16], .52, .1, -1.32), T: 2.6,
        l: [{ t: 'A1', a: 'A1L@.5', c: COL.aca, s: -1, y: -.02, d: 'A1' }, { t: 'M1', a: 'M1L@.6', c: COL.acm, s: 1, y: -.07, d: 'A1#1+.7' }, { t: 'P1', a: 'P1L@.6', c: COL.acp, s: -1, y: .08, d: 'A1#1+1.4' }, { t: 'A2', a: 'ACAL@.12', c: COL.aca, s: 1, y: -.05, d: 'Plus' }, { t: 'M2', a: 'MINFL@.12', c: COL.acm, s: 1, y: .04, d: 'chiffre' }, { t: 'P2', a: 'PCAL@.12', c: COL.acp, s: 1, y: .07, d: 'monte' }] }
    ] },
    /* 5 ------------------------------------------------------------------ */
    { id: 'signes', titre: 'A, M, P : les signes', b: [
      { s: mix(cerveau, { cortex: { op: 1, ter: terr(.75) } }), c0: vue([0, 0, 0], 1.25, 1.9, .2), c: vue([0, 0, 0], 1.02, 1.1, .16), T: 3, amp: ['A', 'M', 'P'] },
      { s: { cortexL: { op: 1, ter: { 1: [COL.aca, .5] } }, calleux: { op: 1 }, tronc: { op: 1 }, cerebL: { op: 1 }, artL: { op: 1, min: 345, g: g(COL.aca, .95, ...ACA) } }, c: DEDANS, T: 2.8, memo: { l: 'A', x: 'Avancer', col: COL.aca, d: 'avancer' },
        e: [['jambe', { cortexL: { ter: { 1: [COL.aca, .28] }, fon: { 1: ['#ffd23f', .95] } } }]], corps: { d: 'jambe', o: corps({ o3: '#ffd23f' }, 'G') },
        l: [{ t: 'Zone de la jambe', a: 'z:L1', c: '#ffd23f', s: 1, y: -.1, d: 'jambe' }, { t: 'Lobe frontal', a: [.02, .22, .52], c: COL.aca, s: 1, y: -.13, d: 'frontal' }] },
      { s: { cortexL: { op: 1 }, calleux: { op: 1 }, tronc: { op: 1 }, cerebL: { op: 1 }, artL: { op: 1, min: 345 } }, c: vue([0, .04, .02], .9, -1.45, .1), T: 2, memo: { l: 'A', x: 'Avancer', col: COL.aca, d: 0 },
        e: [['bouche', (S, sec) => { S.caillot(0, ['ACA', 'L', .07], { sec, k: 1.7 }); S.applique({ artL: { flux: noir('ACA') }, cortexL: { ter: { 1: NEC(.95) } } }); }]], corps: { d: 'jambe', o: corps({ o3: MOT }, 'G', LES.G) }, irm: { d: 'bouche', a: 'ACA', s: 'G' } },
      { s: mix(cerveau, { cortex: { op: 1, ter: { 2: [COL.acm, .35], 3: [COL.acm, .35] } } }), c: vue([.04, .02, 0], .94, 1.22, .12), T: 2.6, memo: { l: 'M', x: 'Main, mimique, mots', col: COL.acm, d: 'main' },
        e: [['bras', { cortexL: { fonAdd: { 2: ['#ffd23f', .95] } } }], ['visage', { cortexL: { fonAdd: { 3: ['#ff9fd0', .95] } } }], ['langage', { cortexL: { fonAdd: { 4: ['#c79bff', .95], 5: ['#8fe3ff', .95] } } }]],
        l: [{ t: 'Bras', a: 'z:L2', c: '#ffd23f', s: 1, y: -.1, d: 'bras' }, { t: 'Visage', a: 'z:L3', c: '#ff9fd0', s: -1, y: -.13, d: 'visage' }, { t: 'Langage', a: 'z:L4', c: '#c79bff', s: -1, y: .1, d: 'langage' }] },
      { s: mix(cerveau, { cortexL: { op: 1 } }), c: vue([.04, .02, 0], .96, 1.15, .1), T: 1.8, memo: { l: 'M', x: 'Main, mimique, mots', col: COL.acm, d: 0 },
        e: [['bouche', (S, sec) => { S.applique({ artL: { flux: noir(...ACMs) }, cortexL: { ter: { 2: NEC(.95), 3: NEC(.95) } } }); }]], corps: { d: 'bras', o: corps({ o1: MOT, o2: MOT }, 'G', LES.G) }, irm: { d: 'bouche', a: 'ACMs', s: 'G' } },
      { s: mix(cerveau, { cortexL: { op: 1 } }), c: vue([.06, -.02, .06], .82, 1.18, .08), T: 2.2,
        e: [['Broca', { cortexL: { fonAdd: { 4: ['#c79bff', .98] } } }], ['Vernické', { cortexL: { fonAdd: { 5: ['#8fe3ff', .98] } } }]],
        l: [{ t: 'Broca', a: 'z:L4', c: '#c79bff', s: -1, y: -.16, d: 'Broca' }, { t: '«\u00a0Main… peux… pas…\u00a0»', a: 'z:L4', s: -1, y: .17, d: 'parle', cl: 'cite' }, { t: 'Wernicke', a: 'z:L5', c: '#8fe3ff', s: 1, y: -.16, d: 'Vernické' }, { t: '«\u00a0Je mets le voisin dans la pluie.\u00a0»', a: 'z:L5', s: 1, y: .19, d: 'parle#2', cl: 'cite' }] },
      { s: mix(cerveau, { cortexR: { op: 1 }, artR: { op: 1, min: 345, flux: noir('MINF', 'MX') } }), c: PD, T: 3, e: [[.8, { cortexR: { ter: { 3: NEC(.96) } } }]], dessin: { d: 'ignore', t: 'horloge' } },
      { s: mix(cerveau, { cortex: { op: 1, ter: { 4: [COL.acp, .45] }, fon: { 6: ['#ffe14d', .95] } } }), c: vue([.0, -.04, -.1], .92, 2.92, -.04), T: 3, memo: { l: 'P', x: 'Prunelles', col: COL.acp, d: 'prunelles' },
        e: [['bouche', (S, sec) => { S.applique({ artL: { flux: noir('PCA') }, cortexL: { ter: { 4: NEC(.96) }, fon: {} } }); }]], champ: { d: 'moitié', o: ['HLH', 'D'] },
        l: [{ t: 'Cortex visuel', a: 'z:L6', c: '#ffe14d', s: -1, y: -.12, d: 'cortex', f: 'bouche' }] },
      { s: mix(cerveau, { cortexL: { op: 1, ter: { 4: NEC(.96) } }, artL: { op: 1, min: 345, flux: noir('PCA') } }), c: vue([.0, -.05, -.1], .86, 2.84, -.06), T: 2, memo: { l: 'P', x: 'Prunelles', col: COL.acp, d: 0 }, champ: { d: 0, o: ['HLH', 'D'] }, irm: { d: 0, a: 'PCA', s: 'G', dr: 1 } },
      { s: mix(cerveau, { cortex: { op: 1, ter: terr(.0) } }), c: vue([0, .02, 0], 1.02, 1.05, .22), T: 2.6, amp: ['avancer', 'main', 'prunelles'], ampx: 1,
        e: [['avancer', { cortex: { terAdd: { 1: [COL.aca, .8] } } }], ['main', { cortex: { terAdd: { 2: [COL.acm, .8], 3: [COL.acm, .8] } } }], ['prunelles', { cortex: { terAdd: { 4: [COL.acp, .8] } } }]] }
    ] },
    /* 6 ------------------------------------------------------------------ */
    { id: 'profondes', titre: 'Les petites artères profondes', b: [
      { s: mix(verre, { coqueL: { op: .5, glass: 1 }, coqueR: { op: .2, glass: 1 }, artL: { op: 1, min: 345, vis: seuls('ICA', 'M1', 'LSA', 'A1', 'ACA', 'MSUP', 'MINF', 'MX') }, artR: { op: .0 }, caudeL: { op: .55 }, putamenL: { op: .55 }, pallidumL: { op: .55 }, capsuleL: { op: .5 } }), c0: vue([0, 0, 0], 1.05, 1.1, .1), c: vue([.2, -.04, .1], .42, .55, .02), T: 4.5,
        e: [['petites', { artL: { vis: seuls('ICA', 'M1', 'LSA'), g: g('#ffe27a', 1, 'LSA') } }]],
        l: [{ t: 'Lenticulo-striées', a: 'LSAL@.4', c: JA, s: -1, y: .12, d: 'petites' }, { t: 'Noyaux gris', a: 'putamenL', c: '#8fb0ea', s: 1, y: -.12, d: 'noyaux' }, { t: 'Capsule interne', a: 'capsuleL', c: '#f1ece4', s: -1, y: -.14, d: 'capsule' }] },
      { s: { coque: { op: .36, glass: 1 }, capsuleL: { op: .55 }, putamenL: { op: .3 }, caudeL: { op: .3 }, pallidumL: { op: .3 }, tronc: { op: .25 }, artL: { op: 1, min: 345, vis: seuls('ICA', 'M1', 'LSA') }, fibre_jambeL: { op: 1, col: COL.aca }, fibre_brasL: { op: 1, col: '#ffd23f' }, fibre_visageL: { op: 1, col: '#ff9fd0' } }, c: vue([.16, .05, .0], .74, .42, .1), T: 3,
        e: [['bouche', (S, sec) => { S.caillot(0, ['LSA', 'L', .1], { sec, r: .021 }); S.applique({ artL: { flux: noir('LSA') }, capsuleL: { op: .8, ter: { 1: NEC(.95) } }, putamenL: { op: .8, ter: { 1: NEC(.95) } }, caudeL: { op: .7, ter: { 1: NEC(.8) } }, fibre_jambeL: { flux: { 0: 0 } }, fibre_brasL: { flux: { 0: 0 } }, fibre_visageL: { flux: { 0: 0 } } }); }]], corps: { d: 'tombe', o: corps({ o1: MOT, o2: MOT, o3: MOT }, 'G', [.25, .0, .1]) }, irm: { d: 'bouche', a: 'LSA', s: 'G' },
        l: [{ t: 'Jambe', a: 'fibre_jambeL^', c: COL.aca, s: -1, y: -.04, d: 'fibres' }, { t: 'Bras', a: 'fibre_brasL^', c: '#ffd23f', s: 1, y: -.05, d: 'fibres' }, { t: 'Visage', a: 'fibre_visageL^', c: '#ff9fd0', s: 1, y: .04, d: 'fibres' }] },
      { s: { coque: { op: .5, glass: 1 }, cortexL: { op: .3 }, capsuleL: { op: .8 }, putamenL: { op: .7 }, art: { op: 1, min: 345, vis: seuls('ICA', ...ACM) } }, c: vue([.12, .0, .02], .86, .95, .1), T: 2.4, memo: { x: 'En surface, ça trie. En profondeur, ça prend tout.', d: 'surface' },
        e: [['surface', { cortexL: { op: .55, ter: { 2: [COL.acm, .8], 3: [COL.acm, .8] } } }], ['profondeur', { cortexL: { op: .14, ter: {} }, capsuleL: { op: 1, emis: '#ffd23f', emisK: .25 }, putamenL: { op: 1, emis: '#5aa8ff', emisK: .2 } }]] },
      { s: mix(cerveau, visage, { cortexL: { op: .34 }, peau: { op: .4, glass: 1, fade: [-2.2, -1.6] }, paupiere: { op: 1, rot: [0, -.1] } }), c: vue([.1, -.05, .05], .98, 1.0, .06), T: 2.6,
        e: [['bouche', (S, sec) => { S.caillot(0, ['M1', 'L', .15], { sec }); S.applique({ artL: { flux: noir(...ACM) } }); }], ["l'hémiplégie", { cortexL: { op: 1, ter: { 2: NEC(.97), 3: NEC(.97) } } }], ['tourne', S => { S.applique({ iris: { op: 1, rot: [.55, 0] }, pupille: { op: 1, rot: [.55, 0] }, cornee: { op: .5, glass: 1, rot: [.55, 0] }, peau: { op: .75, glass: 1, fade: [-2.2, -1.6] } }); S.vers(vue([.03, -.28, .3], .86, .12, .02), 2); }]], corps: { d: "l'hémiplégie", o: corps({ o1: MOT, o2: MOT, o3: MOT }, 'G', LES.G) }, irm: { d: "l'hémiplégie", a: 'M1', s: 'G' },
        l: [{ t: 'Il regarde sa lésion', a: [.30, -.42, .80], c: '#ff8a5c', s: 1, y: .15, d: 'regarde' }], memo: { x: 'Il regarde sa lésion', d: 'regarde' } },
      { s: { coque: { op: .42, glass: 1 }, capsuleL: { op: .6 }, thalamusL: { op: .4 }, putamenL: { op: .2 }, pallidumL: { op: .3 }, artL: { op: 1, min: 345, vis: seuls('ICA', 'M1', 'ACHA', 'A1'), g: g('#ffe27a', 1, 'ACHA') } }, c: vue([.2, -.1, .04], .42, 1.05, .04), T: 2.8,
        e: [["l'arrière", { capsuleL: { op: .8, ter: { 2: [JA, .85] } } }], ['trois', (S, sec) => { S.caillot(0, ['ACHA', 'L', .08], { sec, r: .017 }); S.applique({ artL: { flux: noir('ACHA'), g: {} }, capsuleL: { op: .9, ter: { 2: NEC(.95) } } }); }]],
        irm: { d: 'trois', a: 'ACHA', s: 'G' },
        memo: { h: ['Hémiplégie', 'Hémianesthésie', 'Hémianopsie'], d: ['hémiplégie', 'hémianesthésie', 'hémianopsie'] },
        l: [{ t: 'Choroïdienne antérieure', a: 'ACHAL@.35', c: JA, s: -1, y: .13, d: 'antérieure', f: 'trois' }] },
      { s: { coque: { op: .42, glass: 1 }, thalamus: { op: 1 }, capsuleL: { op: .16 }, tronc: { op: .35 }, art: { op: 1, min: 345, vis: seuls('BA', 'P1', 'PCA', 'THAL'), g: g('#ffe27a', 1, 'THAL') } }, c: vue([.06, -.08, -.02], .46, .75, .16), T: 2.8,
        e: [['bouchent', (S, sec) => { S.caillot(0, ['THAL', 'L', .08], { sec, r: .018 }); S.applique({ artL: { flux: noir('THAL'), g: {} }, thalamusL: { op: 1, ter: { 1: NEC(.96) } } }); }]], corps: { d: 'sensibilité', o: corps({ o1: SEN, o2: SEN, o3: SEN, o4: SEN }, 'G', [.12, 0, 0]) }, irm: { d: 'bouchent', a: 'THAL', s: 'G' },
        l: [{ t: 'Thalamus', a: 'thalamusL', c: '#f0c469', s: 1, y: -.14, d: 'thalamus' }, { t: 'Perforantes', a: 'THALL@.25', c: JA, s: -1, y: .13, d: 'fines', f: 'bouchent' }] }
    ] },
    /* 7 ------------------------------------------------------------------ */
    { id: 'tronc', titre: 'Le tronc cérébral et le cervelet', b: [
      { s: { tronc: { op: 1 }, cereb: { op: 1 }, coque: { op: .28, glass: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT') } }, c0: vue([0, -.1, 0], 1.05, .5, .05), c: TRONC, T: 3.4,
        e: [['supérieure', { art: { gAdd: g(COL.acm, 1, 'SCA') }, cereb: { terAdd: { 1: [COL.acm, .55] } } }], ['moyenne', { art: { gAdd: g(JA, 1, 'AICA') }, cereb: { terAdd: { 2: [JA, .55] } } }], ['inférieure', { art: { gAdd: g(COL.acp, 1, 'PICA') }, cereb: { terAdd: { 3: [COL.acp, .55] } } }]],
        l: [{ t: 'Supérieure', a: 'SCAL@.12', c: COL.acm, s: 1, y: -.1, d: 'supérieure' }, { t: 'Moyenne', a: 'AICAL@.4', c: JA, s: 1, y: .0, d: 'moyenne' }, { t: 'Inférieure', a: 'PICAL@.2', c: COL.acp, s: 1, y: .1, d: 'inférieure' }] },
      { s: { tronc: { op: 1 }, cereb: { op: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT'), g: g(COL.acp, 1, 'PICA') } }, c: vue([.06, -.66, .0], .42, .75, -.05), T: 2.8,
        e: [['côté', { tronc: { ter: { '4G': [COL.acp, .8] } } }], ['bouche', (S, sec) => { S.caillot(0, ['PICA', 'L', .06], { sec, r: .021 }); S.applique({ artL: { flux: noir('PICA'), g: {} }, tronc: { ter: { '4G': NEC(.97) } }, cerebL: { ter: { 3: NEC(.95) } } }); }]], vache: { d: 'vache', n: 0 }, irm: { d: 'bouche', a: 'PICA', s: 'G', dr: 1 },
        l: [{ t: 'Côté du bulbe', a: 'troncL4', c: COL.acp, s: -1, y: .1, d: 'côté' }] },
      { s: { tronc: { op: 1, ter: { '4G': NEC(.97) } }, cereb: { op: 1 }, cerebL: { op: 1, ter: { 3: NEC(.95) } }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT') }, artL: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT'), flux: noir('PICA') } }, c: vue([0, -.55, .0], .62, .5, -.02), T: 2.6, garde: 1, vache: { d: 0, n: 2, w: ['vertiges', 'anesthésie'] }, corps: { d: 'visage', o: corps({ i1: SEN, o2: SEN, o3: SEN, o4: SEN }, 'G', [.12, -.7, 0]) } },
      { s: mix(visage, { peau: { op: .75, glass: 1, fade: [-2.2, -1.6] }, tronc: { op: .5, ter: { '4G': NEC(.97) } }, coque: { op: .2, glass: 1 }, paupiereL: lid(.13), paupiereR: lid(-.10), pupilleL: { op: 1, scl: .52, off: [0, 0, .0596] } }), c: vue([0, -.43, .62], .52, .1, .03), T: 2.4, vache: { d: 0, n: 5, w: [null, null, 'Claude', 'hémisyndrome', 'enrouement'] },
        l: [{ t: 'Petite pupille, paupière basse', a: [.30, -.40, .83], c: COL.cer, s: 1, y: .13, d: 'petite', f: 'hémisyndrome' }] },
      { s: { tronc: { op: 1, ter: { '4G': NEC(.97) } }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'PICA', 'ASA') }, coque: { op: .12, glass: 1 } }, c: vue([.0, -.68, .02], .47, .38, -.12), T: 2.6, memo: { x: 'Pas de paralysie des membres', s: 'c’est ce qui trahit le Wallenberg', d: 'paralysie' },
        e: [['faisceau', { tronc: { ter: { '4G': NEC(.97), '5': ['#ffd23f', .85] } } }]], l: [{ t: 'Faisceau moteur, épargné', a: 'troncL5', c: '#ffd23f', s: -1, y: .12, d: 'faisceau' }, { t: 'Zone morte', a: 'troncL4', c: '#b98cff', s: 1, y: .1, d: .5 }] },
      { s: { tronc: { op: 1 }, cereb: { op: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT') } }, c: vue([0, -.5, .0], .62, .3, -.02), T: 2.4, memo: { x: 'Un nerf d’un côté, le corps de l’autre', s: 'syndrome alterne : tronc cérébral', d: 'nerf' },
        e: [['nerf', { tronc: { ter: { '2G': NEC(.96) } } }]], corps: { d: 'nerf', o: corps({ i1: MOT, o2: MOT, o3: MOT }, 'G', [.1, -.45, .05]) } },
      { s: { tronc: { op: 1 }, cereb: { op: 1 }, coque: { op: .2, glass: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT') } }, c: vue([0, -.45, .05], .5, 0, -.02), T: 2.4,
        e: [['bouche', (S, sec) => { S.caillot(0, ['BA', '', .45], { sec, k: 1.5 }); S.applique({ art: { flux: noir('BA', 'PONT', 'P1') }, tronc: { ter: { 2: NEC(.97), 3: NEC(.9) } } }); }],
          ['yeux', S => { S.applique(mix(visage, { peau: { op: .7, glass: 1, fade: [-2.2, -1.6] }, paupiere: { op: 1, rot: [0, -.25] }, cereb: { op: 0 }, art: { op: 0 }, tronc: { op: .4 } })); S.vers(vue([0, -.43, .6], .56, 0, .02), 1.6); S.effet(t => { const a = Math.sin(t * 2.2) * .38; for (const s of 'LR') for (const n of ['iris', 'pupille', 'cornee']) { S.O[n + s].tgt.rot = [0, a]; S.O[n + s].cur.rot = [0, a]; } }); }]],
        corps: { d: 'quatre', o: corps({ b1: MOT, b2: MOT, b3: MOT }, 'G', [0, -.45, .05]) }, irm: { d: 'bouche', a: 'BA', s: 'G' }, l: [{ t: 'Tronc basilaire', a: 'BA@.45', c: '#ff8a5c', s: 1, y: -.12, d: 'bouche', f: 'yeux' }] }
    ] },
    /* 8 ------------------------------------------------------------------ */
    { id: 'cote', titre: "Le côté, et l'œil", b: [
      { s: { cortex: { op: 1 }, cereb: { op: 1 }, tronc: { op: .5 }, corps: { op: .9, glass: 1 }, fibre_brasL: { op: 1 }, fibre_jambeL: { op: 1 }, moelle_brasL: { op: 1, rev: 0 }, moelle_jambeL: { op: 1, rev: 0 } }, c0: vue([0, -.2, 0], 1.3, .1, .05), c: CORPS, T: 4,
        e: [[.5, { cortexL: { op: .5, ter: { 1: NEC(.8), 2: NEC(.95), 3: NEC(.95) } }, cortexR: { op: .4 } }], ['signes', { moelle_brasL: { rev: 2000, revV: 900 }, moelle_jambeL: { rev: 2000, revV: 1300 } }], ['côté#2', { corps: { ter: S.teinteCorps({ o1: MOT, o2: MOT, o3: MOT }, 'G') } }]],
        l: [{ t: 'Lésion à gauche', a: [.5, .1, .2], c: '#ff8a5c', s: 1, y: -.03, d: 'cerveau' }, { t: 'Signes à droite', a: [-2.6, -6.6, .4], c: MOT, s: -1, y: .08, d: 'opposé' }] },
      { s: mix(yeux, { peau: { op: .5, glass: 1, fade: [-2.2, -1.6] }, coque: { op: .3, glass: 1 }, art: { op: 1, min: 300, vis: seuls('ICA', 'OPH', 'M1', 'A1'), g: g('#ffe27a', 1, 'OPH') } }), c: vue([.17, -.35, .48], .48, .85, .12), T: 3, memo: { x: 'L’œil : du même côté', d: "l'œil" },
        l: [{ t: 'Ophtalmique', a: 'OPHL@.35', c: JA, s: 1, y: -.12, d: "L'artère" }, { t: 'Carotide interne', a: 'ICAL@.7', c: '#ff5a5f', s: 1, y: .1, d: 'carotide' }] },
      { s: { cortexR: { op: 1 }, cortexL: { op: 1 }, cereb: { op: 1 }, tronc: { op: 1 }, artR: { op: 1, min: 300 }, artL: { op: 1, min: 300 }, oeil: { op: 1 }, iris: { op: 1 }, pupille: { op: 1 } }, c: vue([-.05, -.1, .12], 1.04, -.62, .0), T: 3,
        e: [["l'œil", { oeilR: { op: 1, col: '#3a3f4c' }, irisR: { op: 1, col: '#20242e' } }], ['corps', { cortexR: { op: .5 } }], ['carotide', (S, sec) => { S.caillot(0, ['ICA', 'R', .72], { sec, k: 1.5 }); S.applique({ artR: { flux: noir('ICA', 'OPH', 'A1', 'ACA', ...ACM) }, cortexR: { op: 1, ter: { 1: NEC(.5), 2: NEC(.96), 3: NEC(.96) } } }); }]], corps: { d: "l'œil", o: corps({ i5: 'noir', o1: MOT, o2: MOT, o3: MOT }, 'D', LES.D) }, irm: { d: 'carotide', a: 'ICA', s: 'D' },
        l: [{ t: 'Carotide droite', a: 'ICAR@.72', c: '#ff8a5c', s: -1, y: .13, d: 'carotide' }] },
      { s: mix(yeux, { peau: { op: .5, glass: 1, fade: [-2.2, -1.6] }, coque: { op: .3, glass: 1 }, gros: { op: 1 }, art: { op: 1, vis: seuls('ICA', 'OPH', 'M1', 'A1', 'ACA', 'MSUP', 'MINF', 'MX') } }), c: vue([-.2, -.75, .25], 1.0, -.7, .02), T: 3,
        e: [['carotide', (S, sec) => { S.caillot(0, ['ICA', 'R', .04], { sec, k: 1.4 }); }]], l: [{ t: 'La carotide se rétrécit', a: 'ICAR@.04', c: '#ff8a5c', s: -1, y: .08, d: 'carotide' }] }
    ] },
    /* 9 ------------------------------------------------------------------ */
    { id: 'recap', titre: 'On récapitule', b: [
      { s: cerveau, c0: vue([0, 0, 0], 1.7, 2.2, .3), c: vue([0, 0, 0], 1.02, 1.15, .12), T: 3, der: .04, corps: { d: .6, o: corps({}, 'G') } },
      { s: { cortex: { op: 1 }, cereb: { op: 1 }, tronc: { op: 1 }, art: { op: 1, min: 345 } }, c: vue([0, .04, .02], 1.0, .62, .52), T: 2,
        e: [['jambe', S => { S.applique({ cortexL: { ter: { 1: [COL.aca, .85] } } }); S.patient(corps({ o3: COL.aca }, 'G')); }], ['bras', S => { S.applique({ cortexL: { ter: { 1: [COL.aca, .0], 2: [COL.acm, .85], 3: [COL.acm, .85] } } }); S.patient(corps({ o1: COL.acm, o2: COL.acm }, 'G')); S.vers(PG, 1.5); }], ['champ', S => { S.applique({ cortexL: { ter: { 2: [COL.acm, 0], 3: [COL.acm, 0], 4: [COL.acp, .88] } } }); S.vers(vue([0, .0, -.05], .98, 2.2, .08), 1.6); }]], corps: { d: 0, f: 'champ', o: corps({}, 'G') }, champ: { d: 'champ', o: ['HLH', 'D'], dr: 1 },
        liste: [['Surtout la jambe', 'cérébrale antérieure', COL.aca, 'jambe'], ['Bras, visage, mots', 'cérébrale moyenne', COL.acm, 'bras'], ['Moitié du champ visuel', 'cérébrale postérieure', COL.acp, 'champ']] },
      { s: { coque: { op: .45, glass: 1 }, capsuleL: { op: .6 }, putamenL: { op: .5 }, caudeL: { op: .4 }, pallidumL: { op: .4 }, artL: { op: 1, min: 345, vis: seuls('ICA', 'M1', 'LSA', 'ACHA', 'A1') } }, c: vue([.18, -.04, .06], .5, .85, .05), T: 2.6,
        e: [['petites', { artL: { g: g(JA, 1, 'LSA') }, capsuleL: { op: 1, ter: { 1: [JA, .7] } } }], ['trois', { artL: { g: g(COL.cer, 1, 'ACHA') }, capsuleL: { op: 1, ter: { 2: [COL.cer, .8] } } }]], corps: { d: 0, o: corps({ o1: JA, o2: JA, o3: JA }, 'G') },
        liste: [['Visage, bras et jambe pareil', 'petites artères profondes', JA, 'pareil'], ['Les trois H', 'choroïdienne antérieure', COL.cer, 'trois']] },
      { s: { coque: { op: .4, glass: 1 }, tronc: { op: 1 }, cereb: { op: .5 }, art: { op: 1, min: 300, vis: seuls('ICA', 'OPH', 'VA', 'BA', 'M1', 'A1', 'P1') }, oeil: { op: 1 }, iris: { op: 1 }, pupille: { op: 1 } }, c: vue([0, -.32, .15], .78, .5, .04), T: 2.6,
        e: [['nerf', S => { S.applique({ tronc: { op: 1, ter: { '2': [COL.tb, .7], '3': [COL.tb, .7], '4': [COL.tb, .7], '5': [COL.tb, .7], '1': [COL.tb, .7] } } }); S.patient(corps({ i1: COL.tb, o2: COL.tb, o3: COL.tb }, 'G')); }], ["L'œil", S => { S.applique({ tronc: { op: 1, ter: {} }, art: { g: g('#ff8a7a', .6, 'ICA', 'OPH') } }); S.patient(corps({ i5: 'noir', o1: '#ff5a5f', o2: '#ff5a5f', o3: '#ff5a5f' }, 'G')); }]], corps: { d: 0, o: corps({}, 'G') },
        liste: [["Un nerf d'un côté, le corps de l'autre", 'tronc cérébral', COL.tb, 'nerf'], ["Un œil d'un côté, le corps de l'autre", 'carotide', '#ff5a5f', "L'œil"]] },
      { s: { cortex: { op: .24 }, cereb: { op: .3 }, tronc: { op: .5 }, art: { op: 1, min: 345 } }, c: vue([0, -.02, 0], 1.04, .6, .1), T: 3, der: .16 }
    ] },
    /* 10 : niveau difficile ------------------------------------------------ */
    { id: 'plus_cortex', titre: 'Le cortex, plus finement', b: [
      { s: mix(cerveau, { cortexL: { op: 1 } }), c0: vue([0, 0, 0], 1.3, .6, .2), c: vue([.06, -.02, .04], .86, 1.18, .08), T: 3, memo: { x: 'Aphasie globale', s: 'il ne parle plus et ne comprend plus', d: "l'aphasie" },
        e: [['Broca', { cortexL: { fonAdd: { 4: ['#c79bff', .98] } } }], ['Wernicke', { cortexL: { fonAdd: { 5: ['#8fe3ff', .98] } } }], ['patient', { cortexL: { fonAdd: { 4: [ISC, .96], 5: [ISC, .96] } } }]],
        l: [{ t: 'Broca', a: 'z:L4', c: '#c79bff', s: -1, y: -.13, d: 'Broca' }, { t: 'Wernicke', a: 'z:L5', c: '#8fe3ff', s: 1, y: -.13, d: 'Wernicke' }, { t: '«\u00a0…\u00a0»', a: 'z:L4', s: -1, y: .15, d: 'parle', cl: 'cite' }] },
      { s: mix(cerveau, { cortexL: { op: .42, fon: { 4: ['#c79bff', 1], 5: ['#8fe3ff', 1] } }, art: { op: 0 }, arque: { op: 1, col: JA } }), c: vue([.1, .0, .02], .74, 1.22, .08), T: 2.6, memo: { x: 'Aphasie de conduction', s: 'il comprend, il parle, il se trompe de sons', d: 'conduction' },
        prep: S => { S.O.arque.cur.rev = 0; S.O.arque.put({ rev: 0 }); },
        e: [['câble', { arque: { rev: 400, revV: 60 } }], ['coupé', S => { const p = [S.O.arque.mesh.center[0], S.O.arque.mesh.center[1] + .09, S.O.arque.mesh.center[2] - .05]; S.applique({ arque: { op: 1, col: '#6a5a72', flux: { 0: 0 } } }); S.choc(p, '#ff6a4c'); }]],
        l: [{ t: 'Faisceau arqué', a: S.O.arque.mesh.center, c: JA, s: 1, y: -.16, d: 'câble' }, { t: '«\u00a0Un chapeau\u2026 non, un château.\u00a0»', a: 'z:L4', s: -1, y: .17, d: 'trompe', cl: 'cite' }] },
      { s: mix(cerveau, { cortexL: { op: 1 } }), c: vue([.05, .03, -.04], .9, 1.55, .16), T: 2.6, memo: { x: 'Apraxie', s: 'la force est là, le mode d’emploi est perdu', d: "l'apraxie" },
        e: [['pariétal', S => peinsZ(S, 'cortexL', [['gestes', '#5aa8ff', .9]])], ['touché', S => peinsZ(S, 'cortexL', [['gestes', ISC, .96]], 1)]], corps: { d: 'force', o: corps({}, 'G') },
        l: [{ t: 'Les gestes', a: [.42, .42, -.38], c: '#8fc4ff', s: 1, y: -.1, d: 'pariétal' }, { t: '«\u00a0Au revoir\u2026 comment on fait, déjà\u00a0?\u00a0»', a: 'z:L3', s: -1, y: .19, d: 'dire', cl: 'cite' }] },
      { s: mix(cerveau, { cortexR: { op: 1, ter: { 3: NEC(.96) } }, artR: { op: 1, min: 345, flux: noir('MINF', 'MX') } }), c: vue([0, 0, 0], 1.0, -1.5, .12), T: 2.8, memo: { x: 'Anton-Babinski', s: 'hémisphère droit', d: "d'Anton" }, corps: { d: 0, o: corps({ o1: MOT, o2: MOT }, 'D', LES.D) },
        liste: [['Il néglige la gauche', 'héminégligence', COL.acm, 'néglige'], ['Ce bras n’est pas le sien', 'hémiasomatognosie', COL.cer, 'reconnaît'], ['Il ne sait pas qu’il est paralysé', 'anosognosie', JA, 'sait']] },
      { s: mix(cerveau, { cortex: { op: 1, ter: { 4: [COL.acp, .7] } } }), c: vue([0, -.06, -.05], .98, pi, .02), T: 3, memo: { x: 'Gauche : lire. Droite : les visages', d: 'visages' },
        e: [['gauche', { cortexL: { ter: { 4: NEC(.96) } } }], ['droite', { cortexL: { ter: { 4: [COL.acp, .7] } }, cortexR: { ter: { 4: NEC(.96) } } }]],
        l: [{ t: 'Il ne lit plus', a: 't:L4', c: COL.acp, s: -1, y: .14, d: 'écrit', f: 'droite' }, { t: 'Il ne reconnaît plus les visages', a: 't:R4', c: COL.acp, s: 1, y: .14, d: 'reconnaît' }] },
      { s: mix(cerveau, { cortex: { op: 1 } }), c: vue([0, -.06, -.05], .94, pi, .0), T: 2,
        e: [['postérieures', (S, sec) => { S.caillot(0, ['PCA', 'L', .1], { sec }); S.caillot(1, ['PCA', 'R', .1], { sec }); S.applique({ art: { flux: noir('PCA') }, cortex: { ter: { 4: NEC(.97) } } }); }], ['fixe', S => { S.applique({ cortex: { op: .26, ter: { 4: NEC(.97) } }, cereb: { op: .2 }, calleux: { op: 0 }, tronc: { op: .3 }, hippo: { op: 1, emis: '#d58ad6', emisK: .2 }, art: { vis: seuls('BA', 'P1', 'PCA') } }); S.vers(vue([0, -.16, -.05], .7, pi, .16), 1.8); }]], champ: { d: 'aveugle', o: ['noir', 'D'] },
        l: [{ t: 'Hippocampes : la mémoire', a: 'hippoR', c: '#e7a9e8', s: 1, y: -.13, d: 'fixe' }] },
      { s: mix(cerveau, visage, { cortex: { op: 1 }, peau: { op: .28, glass: 1, fade: [-2.2, -1.6] }, paupiere: { op: 1, rot: [0, -.14] } }), c: vue([0, -.02, .05], 1.04, .32, .62), T: 2.8, memo: { x: 'Mutisme akinétique', s: 'éveillé, mais plus aucun élan', d: 'mutisme' },
        e: [['antérieures', S => S.applique({ art: { flux: noir('ACA') }, cortex: { ter: { 1: NEC(.97) } } })], ['éveillé', S => { S.applique({ peau: { op: .7, glass: 1, fade: [-2.2, -1.6] } }); S.vers(vue([0, -.2, .15], 1.0, .2, .2), 2); }]] }
    ] },
    /* 11 ------------------------------------------------------------------- */
    { id: 'plus_petites', titre: 'Lacunes, jonctions et T carotidien', b: [
      { s: { coque: { op: .42, glass: 1 }, capsuleL: { op: .75 }, putamenL: { op: .75 }, pallidumL: { op: .6 }, caudeL: { op: .5 }, tronc: { op: .2 }, artL: { op: 1, min: 345, vis: seuls('ICA', 'M1', 'LSA'), g: g(JA, 1, 'LSA') } }, c0: vue([.1, 0, 0], .9, .9, .12), c: vue([.2, -.06, .06], .36, .62, .04), T: 3.4, memo: { x: 'Lacune', s: 'une toute petite artère, un tout petit trou', d: 'lacune' },
        e: [['bouche', (S, sec) => { S.caillot(0, ['LSA', 'L', .3], { sec, r: .013 }); const p = lacune(S); S.applique({ putamenL: { op: 1 }, artL: { g: { ...g(JA, 1, 'LSA') } } }); S.peint('putamenL', (i, x, y, z) => { const d = Math.hypot(x - p[0], y - p[1], z - p[2]); return d < .034 ? ['#2b1a2c', 1] : d < .052 ? ['#e08a5a', .9] : null; }); S.O.putamenL.cur.peint = 0; S.applique({ putamenL: { peint: 1 } }); }]], l: [{ t: 'Lacune', a: lacune(S), c: '#ff9a62', s: 1, y: -.13, d: 'lacune' }] },
      { s: { coque: { op: .42, glass: 1 }, capsuleL: { op: .75 }, putamenL: { op: .75 }, pallidumL: { op: .6 }, caudeL: { op: .5 }, thalamusL: { op: .5 }, tronc: { op: .35 }, artL: { op: 1, min: 345, vis: seuls('ICA', 'M1', 'LSA', 'BA', 'P1', 'THAL') } }, c: vue([.14, -.1, .04], .52, .75, .08), T: 2.6, der: .05, corps: { d: 0, o: corps({}, 'G') },
        e: [['hémiplégie', S => S.patient(corps({ o1: MOT, o2: MOT, o3: MOT }, 'G'))], ['sensibilité', S => S.patient(corps({ o1: SEN, o2: SEN, o3: SEN, o4: SEN }, 'G'))], ['ensemble', S => S.patient(corps({ o1: MOT, o2: MOT, o3: MOT, o4: SEN }, 'G'))], ['faiblesse', S => S.patient(corps({ o2: COO, o3: COO }, 'G'))], ['parole', S => S.patient(corps({ o1: COO, o2: COO }, 'G'))]],
        liste: [['', 'Hémiplégie pure', MOT, 'hémiplégie'], ['', 'Perte de sensibilité pure', SEN, 'sensibilité'], ['', 'Les deux ensemble', '#ff9a62', 'ensemble'], ['', 'Faiblesse et maladresse', COO, 'faiblesse'], ['', 'Parole et main maladroites', '#8fe3ff', 'parole']] },
      { s: mix(cerveau, { cortex: { op: 1, bord: 1, ter: { 1: [COL.aca, .3], 2: [COL.acm, .3], 3: [COL.acm, .3], 4: [COL.acp, .3] } } }), c: vue([0, .02, 0], 1.0, .95, .46), T: 2.8, prep: S => S.applique({ cortex: { bordW: 2.6, bordC: '#fff3b0' } }),
        e: [['jonction', { cortex: { bordW: 5, bordC: '#ffe27a' } }], ['meurt', { cortex: { bordW: 8, bordC: ISC } }]], irm: { d: 'blanches', a: 'JONC', s: 'G' },
        l: [{ t: 'Jonction des territoires', a: 'bord', c: '#fff3b0', s: 1, y: -.12, d: 'jonction' }] },
      { s: { coque: { op: .42, glass: 1 }, artL: { op: 1, min: 338, vis: seuls('ICA', 'A1', 'ACA', 'M1', 'LSA', 'MSUP', 'MX', 'MINF', 'ACOM'), g: { ...foyer('ICA'), ...g(COL.aca, .95, ...ACA), ...g(COL.acm, .95, ...ACM) } } }, c: vue([.13, -.2, .22], .34, .06, -.02), T: 2.6, memo: { x: 'Le T carotidien', s: 'antérieure et moyenne ensemble', d: 'T' },
        e: [['bout', (S, sec) => { S.caillot(0, ['ICA', 'L', .97], { sec, k: 1.5 }); S.applique({ artL: { flux: noir(...ACA, ...ACM) } }); }], ['antérieure', S => { S.applique(mix(cerveau, { coque: { op: 0 }, cortexL: { op: 1, ter: { 1: NEC(.96), 2: NEC(.96), 3: NEC(.96) } }, artL: { g: {} } })); S.vers(vue([.04, 0, .03], 1.0, .8, .28), 2.2); }]], corps: { d: 'moyenne', o: corps({ o1: MOT, o2: MOT, o3: MOT }, 'G', LES.G) }, irm: { d: 'moyenne', a: 'TCAR', s: 'G' },
        l: [{ t: 'Caillot au bout de la carotide', a: 'ICAL@.97', c: '#ff8a5c', s: -1, y: .14, d: 'bout', f: 'antérieure' }] }
    ] },
    /* 12 ------------------------------------------------------------------- */
    { id: 'plus_tronc', titre: 'Le tronc et le cervelet, plus finement', b: [
      { s: { tronc: { op: 1 }, cereb: { op: .5 }, coque: { op: .26, glass: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA') } }, c0: vue([0, -.3, 0], .95, .4, .05), c: vue([0, -.52, .02], .6, .5, -.02), T: 3, memo: { x: "Le nerf donne l'étage", d: "l'étage" },
        e: [['trois', { tronc: { terAdd: { 1: ['#5cc8d8', .85] } }, nerf3: { op: 1 } }], ['sept', { tronc: { terAdd: { 2: [COL.tb, .85], 3: [COL.tb, .85] } } }], ['neuf', { tronc: { terAdd: { 4: ['#ff9f5a', .88], 5: ['#ff9f5a', .88] } } }]],
        l: [{ t: 'III : mésencéphale', a: 'troncR1', c: '#5cc8d8', s: -1, y: -.06, d: 'trois' }, { t: 'VII : pont', a: 'troncL3', c: COL.tb, s: 1, y: .0, d: 'sept' }, { t: 'IX et X : bulbe', a: 'troncL4', c: '#ff9f5a', s: 1, y: .06, d: 'neuf' }] },
      { s: { tronc: { op: 1 }, cereb: { op: .6 }, coque: { op: .2, glass: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PONT', 'SCA', 'AICA'), g: g(JA, 1, 'PONT') } }, c: vue([.03, -.48, .06], .36, .34, -.04), T: 2.8,
        e: [['bouche', (S, sec) => { S.caillot(0, ['PONT', 'L', .04], { sec, r: .015 }); S.applique({ artL: { flux: noir('PONT'), g: {} }, artR: { g: {} }, tronc: { ter: { '2G': NEC(.97) } } }); }]], corps: { d: 'visage', o: corps({ i1: MOT, o2: MOT, o3: MOT }, 'G', [.1, -.45, .05]) }, irm: { d: 'visage', a: 'PONT', s: 'G' },
        l: [{ t: 'Perforantes du pont', a: 'PONTL@.5', c: JA, s: 1, y: -.13, d: 'petites', f: 'bouche' }, { t: 'Pont, côté gauche', a: 'troncL2', c: '#ff8a5c', s: 1, y: -.13, d: 'bouche' }] },
      { s: { tronc: { op: 1, ter: { '4G': NEC(.97) } }, cereb: { op: 1 }, cerebL: { op: 1, ter: { 3: NEC(.95) } }, artR: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT') }, artL: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA', 'PONT'), flux: noir('PICA') } }, c: vue([.05, -.62, .0], .48, .72, -.05), T: 2.8, memo: { x: 'Wallenberg, côté par côté', d: 'précis' }, corps: { d: 0, o: corps({}, 'G', [.12, -.7, 0]) },
        e: [['lésion', S => S.patient(corps({ i1: SEN, i5: 'horner', i2: COO, i3: COO }, 'G', [.12, -.7, 0]))], ['opposé', S => S.patient(corps({ i1: SEN, i5: 'horner', i2: COO, i3: COO, o2: SEN, o3: SEN, o4: SEN }, 'G', [.12, -.7, 0]))]],
        liste: [['Du côté de la lésion', 'Horner, visage, gorge, gestes', COL.cer, 'lésion'], ['Du côté opposé', 'douleur et température, sauf le visage', SEN, 'opposé']] },
      { s: { tronc: { op: 1 }, cereb: { op: 1 }, coque: { op: .12, glass: 1 }, peau: { op: .5, glass: 1, fade: [-2.2, -1.6] }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA'), g: g(JA, 1, 'AICA') } }, c: vue([.36, -.42, .0], .72, .72, .03), T: 2.8,
        e: [['bouche', (S, sec) => { S.caillot(0, ['AICA', 'L', .08], { sec, r: .017 }); S.applique({ artL: { flux: noir('AICA'), g: {} }, artR: { g: {} }, tronc: { ter: { '3G': NEC(.9) } }, cerebL: { ter: { 2: NEC(.95) } } }); }], ['oreille', S => { const p = oreille(S); S.effet(t => { const k = Math.min(1, t * 1.5) * (.55 + .25 * Math.sin(t * 5)); S.R.point(p, [.75, .6, 1], k, .2); S.R.point(p, [1, 1, 1], k * .5, .06); }); }]],
        l: [{ t: 'Cérébelleuse moyenne', a: 'AICAL@.4', c: JA, s: -1, y: .15, d: .5, f: 'oreille' }, { t: 'Surdité du même côté', a: oreille(S), c: '#c9b0ff', s: 1, y: -.13, d: 'oreille' }] },
      { s: { tronc: { op: 1 }, cereb: { op: 1 }, cerebL: { op: 1, ter: { 1: NEC(.95), 2: NEC(.95), 3: NEC(.95) } }, coque: { op: .3, glass: 1 }, art: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA') }, artL: { op: 1, min: 340, vis: seuls('VA', 'BA', 'P1', 'PCA', 'SCA', 'AICA', 'PICA'), flux: noir('SCA', 'AICA', 'PICA') } }, c: vue([.04, -.46, -.12], .66, 1.75, .06), T: 2.8, memo: { x: 'Urgence vitale', s: 'un gros infarctus du cervelet gonfle', d: 'urgence' },
        e: [['gonfle', S => { const c = S.K.cerebL.center, k = 1.13; S.applique({ cerebL: { scl: k, off: [c[0] * (1 - k), c[1] * (1 - k), c[2] * (1 - k) + .03], emis: '#ff3040', emisK: .1 } }); }], ['écrase', S => { S.applique({ tronc: { off: [0, 0, .035], emis: '#ff3040', emisK: .16 } }); }]],
        l: [{ t: 'Cervelet gonflé', a: 'cerebL', c: '#ff8a7a', s: 1, y: .15, d: 'gonfle' }, { t: 'Tronc cérébral écrasé', a: [.06, -.62, .08], c: '#ffb07a', s: -1, y: .17, d: 'écrase' }] }
    ] }
  ];
};
