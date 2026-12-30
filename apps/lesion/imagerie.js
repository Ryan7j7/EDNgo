'use strict';
/* Images d'imagerie et photos cliniques : fichiers, endroit de l'anomalie, crédits. Feuilles de biologie.
   v : vues [fichier, nom] ; c : anomalie [x, y, rayon] en fraction de l'image, plusieurs possibles ; fl : une flèche la montre déjà ; cr : auteur et licence */
window.IMA = (() => {
  const { el, ico, question } = window.OU, WC = ', Wikimedia Commons';
  const IMG = {
    avcdwi: { n: 'IRM cérébrale', v: [['avcdwi', 'Diffusion'], ['avcadc', 'ADC'], ['avct2', 'T2']], c: [[.70, .41, .14]], cr: 'J.-M. Shen et coll., CC BY 2.0' },
    reveil: { n: 'IRM cérébrale', v: [['revdwi', 'Diffusion'], ['revflair', 'FLAIR']], c: [[.665, .47, .10]], cr: 'Image simulée à partir d’une IRM réelle de Kinchip, CC BY-SA 3.0', sim: 1 },
    densmca: { n: 'Scanner cérébral sans injection', v: [['densmca', 'Coupe axiale']], c: [[.62, .41, .10]], cr: 'J. Heilman, CC BY-SA 4.0, image retournée' },
    wallen2: { n: 'IRM cérébrale, diffusion', v: [['wallen2', 'Coupe du bulbe']], c: [[.52, .37, .08]], cr: 'J. S. To, domaine public' },
    carot: { n: 'Angioscanner du cou', v: [['carot', 'Coupe axiale']], fl: 1, cr: 'J. Heilman, CC BY-SA 4.0, image retournée' },
    disa: { n: 'Angioscanner de l’aorte', v: [['disa', 'Coupes axiale et coronale']], fl: 1, cr: 'J. R. Young, CC BY-SA 4.0' },
    sep1: { n: 'IRM cérébrale, T2', v: [['sep1', 'Coupe axiale']], c: [[.26, .33, .09], [.68, .33, .09], [.37, .65, .09]], cr: 'J. Heilman, CC BY-SA 4.0' },
    myel1: { n: 'IRM médullaire, T2', v: [['myel1', 'Coupe sagittale']], c: [[.64, .47, .10]], cr: 'F. Gaillard, CC BY-SA 3.0' },
    hd1: { n: 'IRM lombosacrée, T2', v: [['hd1', 'Coupe sagittale']], c: [[.37, .73, .11]], cr: 'J. Moore, CC0' }, hd2: { n: 'IRM lombosacrée, T2', v: [['hd2', 'Coupe sagittale']], c: [[.49, .57, .12]], cr: 'Edave, CC BY-SA 3.0' }, hd5: { n: 'IRM lombosacrée, T2', v: [['hd5', 'Coupe sagittale']], fl: 1, cr: 'Volde, domaine public' },
    hc1: { n: 'IRM cervicale, T2', v: [['hc1', 'Coupe sagittale']], c: [[.48, .60, .11]], cr: 'Anthonp, CC BY-SA 3.0' }, meta: { n: 'IRM du rachis, T1', v: [['meta', 'Coupe sagittale']], c: [[.44, .42, .15], [.40, .33, .12], [.40, .53, .12], [.36, .62, .12]], cr: 'Hellerhoff, CC BY-SA 3.0' },
    menin: { n: 'IRM médullaire', v: [['menin', 'T1 injecté, puis T2 frontal']], c: [[.285, .43, .07], [.73, .34, .08]], cr: 'Hellerhoff, CC BY-SA 3.0' }, cerv1: { n: 'IRM cervicale, T2', v: [['cerv1', 'Coupe sagittale']], c: [[.585, .62, .09]], cr: 'Jmarchn, CC BY-SA 3.0' },
    syr2: { n: 'IRM médullaire, T2', v: [['syr2', 'Coupe sagittale']], c: [[.80, .78, .11], [.77, .63, .10], [.68, .47, .09], [.60, .33, .08]], cr: 'L. Monfils, CC BY-SA 3.0' }, chiari2: { n: 'IRM de la charnière cervico-occipitale', v: [['chiari2', 'Coupe sagittale, T2']], fl: 1, cr: 'R. F. Sekula et coll., CC BY 2.0' },
    b12a: { n: 'IRM cervicale, T2', v: [['b12a', 'Sagittale et axiales']], fl: 1, cr: 'C. Briani et coll., CC BY-SA 3.0' }, thym1: { n: 'Scanner thoracique', v: [['thym1', 'Coupe axiale']], c: [[.68, .36, .13]], cr: 'M. Kurukumbi et coll., CC BY 2.0' }, panc1: { n: 'Scanner thoracique', v: [['panc1', 'Coupe frontale']], fl: 1, cr: 'Aspérule, CC BY-SA 4.0' },
    bmus: { n: 'Biopsie musculaire, HES', v: [['bmus', '']], clair: 1, cr: 'Jensflorian, CC BY-SA 4.0' }, amyl: { n: 'Rouge Congo', v: [['amyl', '']], clair: 1, cr: 'E. Uthman, CC BY-SA 2.0. Ganglion, à titre d’exemple' }, vnerf: { n: 'Biopsie de nerf, coupe semi-fine', v: [['vnerf', '']], clair: 1, cr: 'Nephron, CC BY-SA 3.0' },
    // photos cliniques
    mal: { n: 'Mal perforant plantaire', v: [['mal', '']], cr: 'M. A. Dreyer, CC BY 4.0' }, thenar: { n: 'Éminences thénar creusées', v: [['thenar', '']], cr: 'H. Gouvas' }, griffe: { n: 'Griffe ulnaire', v: [['griffe', '']], cr: 'Mcstrother, CC BY 3.0. Main saine qui imite la griffe' }, ptos: { n: 'Ptosis myasthénique', v: [['ptos', '']], cr: 'M. Kurukumbi et coll., CC BY 2.0' }, purp: { n: 'Purpura vasculaire', v: [['purp', '']], cr: 'Diasbuenasio, CC0' },
    cmt: { n: 'Pied creux', v: [['cmt', '']], cr: 'Benefros, CC BY-SA 3.0' }, em1: { n: 'Érythème migrant', v: [['em1', '']], cr: 'J. Gathany, CDC, domaine public' }, gott: { n: 'Papules de Gottron', v: [['gott', '']], cr: 'Mohammad2018, CC BY-SA 4.0' }, mios: { n: 'Claude Bernard-Horner', v: [['mios', '']], cr: 'A. Nautiyal et coll., CC BY 2.5, image retournée' }
  };
  const adr = n => (window.ADR || (x => x))('img/' + n + '.webp');

  // image avec ses vues ; cherche(ok) : demande de toucher l'anomalie
  function vue(k, o = {}) {
    const I = IMG[k], F = el('figure', 'ima' + (I.clair || o.photo ? ' clair' : '')), B = el('div', 'ib'), m = el('img'), R = el('div', 'ir'); m.alt = I.n; m.decoding = 'async'; m.draggable = false; B.append(m, R); let i = 0; const met = x => { i = x; m.src = adr(I.v[x][0]); [...S.children].forEach((b, j) => b.setAttribute('aria-pressed', j === x)); };
    const S = el('div', 'iv'); S.setAttribute('role', 'group'); S.setAttribute('aria-label', 'Séquences'); if (I.v.length > 1) I.v.forEach((v, j) => { const b = el('button', '', v[1]); b.onclick = () => met(j); S.append(b); }); F.append(B); if (I.v.length > 1) F.append(S); const c = el('figcaption'); if (I.v.length < 2 && I.v[0][1]) c.append(el('span', '', I.v[0][1])); c.append(el('small', '', I.cr + (I.sim || I.cr === 'H. Gouvas' ? (I.sim ? '' : ', libre avec attribution') : '') + WC)); F.append(c); met(0);
    const rond = (x, y, r, cl) => { const d = el('i', cl); d.style.left = x * 100 + '%'; d.style.top = y * 100 + '%'; d.style.width = r * 200 + '%'; R.append(d); return d; };
    const montre = () => { for (const [x, y, r] of I.c || []) rond(x, y, r * .82, 'cib'); };
    // touche l'anomalie : deux essais, puis la réponse
    function cherche(fin) { let n = 0, fait = false; F.classList.add('cherche'); B.addEventListener('click', e => { if (fait) return; const q = m.getBoundingClientRect(), x = (e.clientX - q.left) / q.width, y = (e.clientY - q.top) / q.height, a = q.height / q.width; if (x < 0 || y < 0 || x > 1 || y > 1) return; if (i) met(0); n++; const ok = I.c.some(([cx, cy, r]) => Math.hypot(x - cx, (y - cy) * a) < r * 1.25); if (ok || n > 1) { fait = true; F.classList.remove('cherche'); R.textContent = ''; montre(); fin(ok && n === 1, ok); } else { const d = rond(x, y, .035, 'rate'); setTimeout(() => d.remove(), 900); fin(null); } }); }
    return { n: F, cherche, montre, a: !!I.c && !I.fl, titre: I.n };
  }

  // feuille de résultats : [examen, résultat, unité, limites, anormal]
  function labo(v, guide) { const T = el('div', 'labo' + (guide ? ' guide' : '')); const h = el('div', 'll tete'); h.append(el('span', '', 'Examen'), el('span', '', 'Résultat'), el('span', '', 'Limites')); T.append(h); for (const [n, r, u, l, mal] of v) { const d = el('div', 'll' + (mal ? ' mal' : '')); const b = el('span', 'lr'); b.append(el('b', '', r), u ? el('i', '', u) : ''); d.append(el('span', '', n), b, el('span', 'lm', l || '')); T.append(d); } return T; }
  const LCS = { nor: ['Liquide normal', 'Ni cellules, ni excès de protéines.'], dis: ['Protéines hautes, cellules normales : dissociation', 'La barrière des racines laisse passer les protéines, sans infection.'], lym: ['Méningite lymphocytaire', 'Plus de cinquante lymphocytes et des protéines hautes : infection ou inflammation des méninges.'], oli: ['IgG fabriquées dans le système nerveux', 'Des bandes présentes dans le liquide et absentes du sang.'], cell: ['Protéines hautes avec réaction cellulaire', 'Quelques cellules de trop : inflammation, à relier à sa cause.'] };
  const lcs = (k, fin) => question('Ta conclusion ?', Object.keys(LCS).filter(x => x !== (k === 'cell' ? 'oli' : 'cell')).map(x => [LCS[x][0], x === k, x === k ? LCS[x][1] : '']), fin);
  return { IMG, vue, labo, lcs, LCS };
})();
