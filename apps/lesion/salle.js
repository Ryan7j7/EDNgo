'use strict';
/* La salle de consultation : tout ce qui s'affiche autour du patient, sans rien savoir du cas.
   Panneau de gauche ou de droite, bulle du patient, légende du geste, carte d'explication, documents,
   repères reliés au corps, et la place de chaque chose selon l'écran. */
window.makeSalle = (S, U) => {
  const { $, nb, el } = window.OU, { pic } = window.PIC, { clamp } = E, CS = $('cs'), PAN = $('cPan'), Z = $('cZone'), DOC = $('cDoc'), AVI = $('cAvi'), VAL = $('cVal'), NS = 'http://www.w3.org/2000/svg';
  const ETAPES = /\b(parler|examiner|raisonner|explorer|traiter)\b/;

  /* ---------- petits éléments ---------- */
  // bouton ; cl : « k » couleur de l'étape en cours, ou le nom d'une étape pour prendre la sienne, « l » clair
  const B = (tx, cl, fn, p) => { const m = ETAPES.exec(cl || ''), b = el('button', 'btn ' + (m ? 'k' : cl || '')); if (m) b.dataset.k = m[1]; if (p) b.append(pic(p)); b.append(el('span', '', tx)); b.onclick = () => fn(); return b; };
  const H4 = (t, d) => { const h = el('div', 'tt4'); h.append(el('h4', '', t)); if (d) h.append(el('p', '', d)); return h; };
  const lot = (cl, L) => { const d = el('div', cl); d.append(...L.filter(Boolean)); return d; };
  const mot = (p, titre, texte, sur) => { const d = el('div', 'mot'), z = el('div'); if (sur) z.append(el('small', '', sur)); z.append(el('b', '', titre)); if (texte) z.append(el('p', '', texte)); d.append(pic(p), z); return d; };
  const croix = () => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.innerHTML = '<path d="M6 6l12 12M18 6 6 18"/>'; return s; };

  /* ---------- le panneau ---------- */
  function zone(k, titre, dit, ...c) { PAN.querySelector('h2').textContent = nb(titre); const p = PAN.querySelector('header p'), h = Z.scrollTop, meme = Z.dataset.k === k; p.textContent = nb(dit || ''); p.hidden = !dit; VAL.hidden = true; VAL.textContent = ''; Z.dataset.k = k; Z.textContent = ''; Z.append(...c.filter(Boolean)); Z.scrollTop = meme ? h : 0; }
  const valide = b => { VAL.textContent = ''; VAL.hidden = !b; if (b) VAL.append(b); };

  /* ---------- la bulle du patient ---------- */
  let bul = null, tete = null; const BUL = $('cBul');
  function bulle(o) { BUL.textContent = ''; bul = null; if (!o) return; const b = el('div', 'bu' + (o.cl ? ' ' + o.cl : '')); if (o.q) b.append(el('small', '', o.q)); b.append(el('p', '', o.t)); BUL.append(b); bul = { b, l: 0 }; placeBulle(); }
  function placeBulle() { // à côté de la tête, du côté où il y a le plus de place ; dessous s'il n'y en a pas
    if (!bul || !tete) return; const s = S.proj(tete()); if (!s) return; const g = esp.g, d = S.W - esp.d, ray = clamp(S.C ? S.H2 / S.C.d * 1.55 : 60, 30, 120), lD = d - s[0] - ray - 12, lG = s[0] - ray - g - 12, dr = lD >= lG, serre = Math.max(lD, lG) < 190, larg = Math.round(clamp(serre ? d - g - 20 : Math.max(lD, lG), 170, 340) / 6) * 6; if (bul.l !== larg) { bul.l = larg; bul.b.style.maxWidth = larg + 'px'; bul.w = bul.b.offsetWidth; bul.h = bul.b.offsetHeight; }
    const x = serre ? clamp(s[0] - bul.w / 2, g + 10, d - 10 - bul.w) : dr ? s[0] + ray : s[0] - ray - bul.w, maxi = S.H2 - esp.b - bul.h - 12, y = serre ? Math.min(s[1] + ray, maxi) : clamp(s[1] - bul.h * .45, esp.h + 6, Math.max(esp.h + 6, maxi - 58));
    bul.b.dataset.q = serre ? 'h' : dr ? 'g' : 'd'; const m = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (bul.m !== m) bul.b.style.transform = bul.m = m; if (serre) bul.b.style.setProperty('--qx', clamp(s[0] - x, 24, bul.w - 24) + 'px');
  }

  /* ---------- la légende : résultat du dernier geste ---------- */
  const LEG = $('cLeg'); let hLeg = 0; function legende(o) { LEG.textContent = ''; LEG.hidden = !o; if (!o) return; LEG.className = o.m == null ? '' : o.m ? 'mal' : 'ok'; if (o.p) LEG.append(pic(o.p)); const d = el('div'); d.append(el('b', '', o.n), el('span', '', o.t)); LEG.append(d); hLeg = LEG.offsetHeight; }

  /* ---------- boutons de vue, sous le patient ---------- */
  const vues = L => { const V = $('cVues'); V.textContent = ''; V.hidden = !L.length; for (const [t, fn] of L) { const b = el('button', '', t); b.onclick = () => { S.fixe(); fn(); }; V.append(b); } };

  /* ---------- la carte d'explication ----------
     ton : oui, non, stop, att, info, aide ; lignes : [{ n, pic, a, b, ok, fn }] ; boutons : [[texte, classe, action, pictogramme]] */
  const TONS = { oui: 'ok', non: 'non', stop: 'stop', att: 'alerte', info: 'loupe', aide: 'docteur' }, NOM = 'Dr Sorel, ta sénior';
  let apres = null; function carte(o) {
    fermeCarte(); legende(null); const h = el('header'), t = el('div'), x = el('button', 'fermer'), c = el('div', 'cc'), sur = o.sur !== undefined ? o.sur : o.ton === 'info' ? '' : NOM; AVI.className = o.ton + (o.large ? ' large' : '') + (o.cl ? ' ' + o.cl : ''); AVI.dataset.k = PAN.dataset.k || 'parler';
    h.append(pic(o.pic || TONS[o.ton])); if (sur) t.append(el('small', '', sur)); t.append(el('h3', '', o.titre)); x.setAttribute('aria-label', 'Fermer'); x.append(croix()); x.onclick = () => fermeCarte(true); h.append(t, x); if (o.texte) c.append(el('p', 'tx', o.texte));
    if (o.lignes && o.lignes.length) {
      const T = el('div', 'cmp2' + (o.lignes.some(q => q.n) ? '' : ' nu') + (o.tetes ? '' : ' sans')); if (o.tetes) { const l = el('div', 'l te'); l.append(el('span'), el('span', '', o.tetes[0]), el('span', '', o.tetes[1]), el('i')); T.append(l); }
      for (const q of o.lignes) { const l = el(q.fn ? 'button' : 'div', 'l' + (q.ok === 0 ? ' non' : q.ok === 1 ? ' oui' : q.fn ? ' vide' : '')), n = el('b', 'n'), i = el('i'); if (q.pic) n.append(pic(q.pic)); if (q.n) n.append(el('span', '', q.n)); if (q.ok != null) i.append(pic(q.ok ? 'ok' : 'non')); else if (q.fn) i.append(pic('fleche')); l.append(n, el('span', 'a', q.a), el('span', 'b', q.b), i); if (q.fn) l.onclick = q.fn; T.append(l); } c.append(T);
    }
    if (o.corps) c.append(...o.corps.filter(Boolean)); if (o.apres) c.append(el('p', 'apres', o.apres)); AVI.textContent = ''; AVI.append(h, c); if (o.boutons && o.boutons.length) { const f = el('footer'); for (const q of o.boutons) f.append(B(...q)); AVI.append(f); }
    AVI.hidden = false; if (o.ton === 'oui') eclat(); apres = o.ferme || null; CS.classList.add('avis'); c.scrollTop = 0; void AVI.offsetWidth; AVI.classList.add('vu'); place();
  }
  // bonne réponse : la coche saute, quelques points de couleur s'écartent
  function eclat() { if (U.calme) return; const h = AVI.firstChild, e = el('span', 'eclat'); ['#ffc72c', '#ff7d48', '#fff', '#a894ff', '#7fc0ff', '#ffc72c', '#fff', '#ff7d48', '#7fe0b8', '#a894ff'].forEach((c, i, L) => { const p = el('i'), a = i / L.length * 6.283 - 1.2; p.style.background = c; p.style.setProperty('--x', Math.cos(a) * (38 + i % 3 * 9) + 'px'); p.style.setProperty('--y', Math.sin(a) * (38 + i % 3 * 9) + 'px'); e.append(p); }); h.append(e); }
  function fermeCarte(geste) { if (AVI.hidden) return false; AVI.hidden = true; AVI.className = ''; CS.classList.remove('avis'); const f = apres; apres = null; place(); if (geste === true && f) f(); return true; }

  /* ---------- documents : résultats, photos, ordonnance relue, compte rendu ---------- */
  let sortie = null, auDepart = null; function doc(titre, st, corps, pied, o = {}) {
    fermeCarte(); DOC.className = o.cl || ''; DOC.dataset.k = o.k || 'explorer'; const h = DOC.querySelector('header'), v = h.querySelector('.pic'), c = DOC.querySelector('.cd'), z = el('div', 'cdi'), f = DOC.querySelector('footer'); if (v) v.remove(); h.prepend(pic(o.pic || 'ordre')); h.querySelector('b').textContent = nb(titre); h.querySelector('small').textContent = nb(st || ''); c.textContent = ''; z.append(...corps.filter(Boolean)); c.append(z); f.textContent = ''; if (pied) f.append(pied); f.hidden = !pied;
    sortie = o.fermer === null ? null : o.fermer || fermeDoc; h.querySelector('button').hidden = !sortie; DOC.hidden = false; CS.classList.add('lit'); c.scrollTop = 0; requestAnimationFrame(() => DOC.classList.add('on'));
  }
  function fermeDoc() { if (DOC.hidden) return; DOC.classList.remove('on'); DOC.hidden = true; CS.classList.remove('lit'); DOC.querySelector('.cd').textContent = ''; if (auDepart) auDepart(); }
  DOC.querySelector('header button').onclick = () => sortie && sortie();

  // l'appareil travaille, le temps d'un souffle
  async function machine(p, t) { if (U.calme) return; const M = $('cMac'); M.textContent = ''; M.append(pic(p), el('b', '', t), el('i')); M.hidden = false; await U.pause(1100); M.hidden = true; }

  /* ---------- un indice vole vers la loupe ---------- */
  function vole(a, k) { const b = $('cInd').getBoundingClientRect(); if (U.calme || !a || !b.width || (!a.width && !a.x)) return; const o = el('i', 'vole'), x0 = a.x + (a.width || 0) / 2, y0 = a.y + (a.height || 0) / 2, x1 = b.x + 26, y1 = b.y + b.height / 2; o.dataset.k = k; CS.append(o); o.animate([{ transform: `translate(${x0}px,${y0}px) scale(1.5)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 - 16}px) scale(1.5)`, opacity: 1, offset: .2 }, { transform: `translate(${x1}px,${y1}px) scale(.6)`, opacity: 1 }], { duration: 640, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => o.remove(); }

  /* ---------- repères autour du patient : un nom, un trait, un point sur le corps ----------
     r : { k, t nom, d détail, c colonne g ou d, a() point du corps, v { D, G } = [texte, anormal], fait, mal, fn } */
  let REP = [], fige = () => false, pose = false; const CR = $('cRep'), LI = $('cLig'), etroit = () => S.W - esp.g - esp.d < 500;
  function reperes(L, garde) {
    const y0 = garde ? REP.map(r => r.y) : []; CR.textContent = ''; LI.textContent = ''; REP = []; const et = etroit(); for (const c of ['g', 'd']) if (!et && L.some(r => r.c === c && r.fait)) { const t = el('div', 'rpt'); t.dataset.c = c; t.append(el('span', '', 'Droite'), el('span', '', 'Gauche')); CR.append(t); }
    L.forEach((r, q) => { const b = el('button', 'rp' + (r.fait ? r.mal ? ' mal' : ' ok' : '')), z = el('span', 'n'), l = document.createElementNS(NS, 'path'), o = document.createElementNS(NS, 'circle'); z.append(el('b', '', r.t)); if (r.d) z.append(el('small', '', r.d)); b.append(z); if (r.fait) for (const c of ['D', 'G']) b.append(el('i', r.v[c][1] ? 'mal' : 'ok', r.v[c][0])); b.onclick = r.fn; o.setAttribute('r', et ? 10 : 7); o.setAttribute('class', r.fait ? r.mal ? 'mal' : 'ok' : ''); LI.append(l, o); if (!et) CR.append(b); REP.push({ ...r, b, l, o, w: 0, h: 0, y: y0[q] ?? null }); }); if (!garde) pose = false; placeReperes(!garde);
  }
  function placeReperes(sec) { // cachés pendant un geste, et tant que la caméra n'est pas arrivée
    if (!REP.length) return; const g = fige(), f = g || !!S.cam.b, et = etroit(); if (!f && !pose) pose = sec = true; CR.dataset.e = g ? 'geste' : pose ? '' : 'cache'; LI.style.opacity = f ? 0 : 1; for (const r of REP) { if (!r.w) { r.w = r.b.offsetWidth; r.h = r.b.offsetHeight; } if (!f || !r.p) { const p = S.proj(r.a()); if (p) r.p = p; } } if (REP.some(r => !r.p)) return;
    for (const c of ['g', 'd']) {
      const L = REP.filter(r => r.c === c); if (!L.length || et) continue; const T = CR.querySelector('.rpt[data-c=' + c + ']'), haut = esp.h + (T ? 34 : 8), bas = S.H2 - esp.b - 74 - (LEG.hidden ? 0 : hLeg + 9), pas = Math.min(L[0].h + 7, (bas - haut) / L.length); if (!f || L[0].yc == null) { const dep = clamp(L.reduce((a, r, i) => a + r.p[1] - r.h / 2 - i * pas, 0) / L.length, haut, Math.max(haut, bas - pas * L.length)); L.forEach((r, i) => { r.yc = dep + i * pas; }); }
      const wm = Math.max(...L.map(r => r.w)); L.forEach(r => { r.y = r.y == null || sec ? r.yc : r.y + (r.yc - r.y) * .2; r.x = c === 'g' ? esp.g + 12 + wm - r.w : S.W - esp.d - 12 - wm; const m = `translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px)`; if (r.m !== m) r.b.style.transform = r.m = m; }); if (T) { const q = L.find(r => r.fait) || L[0]; T.style.transform = `translate(${(q.x + q.w - T.offsetWidth).toFixed(1)}px,${(L[0].y - 25).toFixed(1)}px)`; }
    }
    if (!f) for (const r of REP) { const x = r.c === 'g' ? r.x + r.w : r.x, y = r.y + r.h / 2, k = (r.p[0] - x) * .38, s = [r.p[0], r.p[1], x, y].map(n => Math.round(n * 2)).join(); if (r.s === s) continue; r.s = s; r.o.setAttribute('cx', r.p[0].toFixed(1)); r.o.setAttribute('cy', r.p[1].toFixed(1)); if (!et) r.l.setAttribute('d', `M${x.toFixed(1)} ${y.toFixed(1)}C${(x + k).toFixed(1)} ${y.toFixed(1)} ${(r.p[0] - k).toFixed(1)} ${r.p[1].toFixed(1)} ${r.p[0].toFixed(1)} ${r.p[1].toFixed(1)}`); }
  }
  const sansReperes = () => { CR.textContent = ''; LI.textContent = ''; REP = []; };

  /* ---------- la place de chaque chose ----------
     L : iPad couché et ordinateur, panneau sur le côté ; T : écran debout, panneau en bas ; C : téléphone couché */
  const esp = { g: 0, d: 0, h: 0, b: 0 }; let etat = { ecran: '', cote: '' }; const forme = () => S.H2 <= 460 ? 'C' : S.W >= 860 ? 'L' : 'T';
  function place(x) {
    if (x) etat = x; if (!etat.ecran) return; const f = forme(), W = S.W, H2 = S.H2, st = CS.style, c = etat.cote; CS.dataset.f = f; const q = $('cSafe').getBoundingClientRect(), s = { g: q.left, d: W - q.right, h: q.top, b: H2 - q.bottom }, ow = f === 'C' ? 66 : f === 'L' ? 96 : W >= 600 ? 88 : 68;
    const pl = f === 'L' ? clamp(Math.round(W * .305), 336, 430) : f === 'C' ? Math.round(W * .4) : W, ph = f === 'T' ? Math.round(Math.min(H2 * (W >= 600 ? .46 : .53), W >= 600 ? 560 : 480)) : 0; for (const [n, v] of [['--ow', ow], ['--pl', pl], ['--ph', ph], ['--sg', s.g], ['--sd', s.d], ['--sh', s.h], ['--sb', s.b]]) st.setProperty(n, v + 'px');
    esp.g = s.g + ow + (f !== 'T' && c === 'g' ? pl : 0); esp.d = s.d + ow + (f !== 'T' && c === 'd' ? pl : 0); esp.b = f === 'T' && c ? ph : s.b; esp.h = s.h + (f === 'C' ? 44 : 62); if (etat.ecran === 'file') { esp.g = f === 'L' ? s.g : 0; esp.d = f === 'L' ? Math.round(W * .68) : f === 'C' ? Math.round(W * .7) : 0; esp.b = f === 'T' ? Math.round(H2 * .76) : s.b; } else if (etat.ecran === 'lire') esp.g = esp.d = 0;
    for (const k of ['g', 'd', 'b', 'h']) st.setProperty('--' + k, esp[k] + 'px'); const bas = etat.ecran === 'file' ? 8 : f === 'T' && c ? 12 : f === 'C' ? 46 : 66, ca = !AVI.hidden && AVI.classList.contains('intro') && f !== 'C' ? Math.min(AVI.offsetHeight + 8, H2 * .42) : 0; S.zones(esp.h, esp.b + bas); S.marges({ haut: esp.h + 6, bas: esp.b + Math.max(bas, ca), gauche: esp.g, droite: esp.d }); st.setProperty('--bt', (ca && f === 'T' ? Math.max(esp.b, AVI.offsetHeight + 12) : esp.b) + 'px'); for (const r of REP) r.w = 0; if (bul) bul.l = 0;
  }
  return { B, H4, lot, mot, zone, valide, bulle, legende, vues, carte, fermeCarte, doc, fermeDoc, machine, vole, reperes, sansReperes, etroit, place, esp, forme, get REP() { return REP; }, set tete(f) { tete = f; }, set fige(f) { fige = f; }, set auDepart(f) { auDepart = f; }, get sortie() { return sortie; }, image() { placeBulle(); placeReperes(); } };
};
