'use strict';
/* Petits outils d'affichage partagés par les jeux, et les sons fabriqués par le téléphone. */
window.makeOutils = (S, U) => {
  const $ = id => document.getElementById(id), pan = $('pan').firstElementChild, nb = x => String(x).replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  const el = (n, cl, tx) => { const e = document.createElement(n); if (cl) e.className = cl; if (tx != null) e.textContent = nb(tx); return e; };
  const ico = (d, cl = 'ic') => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cl); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
  const COCHE = 'M5 12.5l4.5 4.5L19 7.5', CROIX = 'M6.5 6.5l11 11M17.5 6.5l-11 11', OUBLI = 'M12 6.5v7M12 17.2v.3';
  const bt = (tx, cl, fn) => { const b = el('button', 'bt' + (cl ? ' ' + cl : ''), tx); b.onclick = fn; return b; };
  const rang = (...b) => { const r = el('div', 'rang'); r.append(...b.filter(Boolean)); return r; }, colle = r => { r.classList.add('colle'); return r; };
  const seg = (nom, l, actif, fn) => { const P = el('div', 'seg'); P.setAttribute('role', 'group'); P.setAttribute('aria-label', nom); l.forEach(([k, tx]) => { const b = el('button', '', tx); b.setAttribute('aria-pressed', actif === k); b.onclick = () => fn(k); P.append(b); }); return P; };
  const puce = (tx, actif, cl, fn) => { const b = el('button', 'pc' + (cl ? ' ' + cl : ''), tx); b.setAttribute('aria-pressed', !!actif); b.onclick = fn; return b; };
  const melange = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const petit = x => /^[A-ZÉÈ][A-Z0-9]/.test(x) ? x : x[0].toLowerCase() + x.slice(1), grand = x => x[0].toUpperCase() + x.slice(1), liste2 = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1];
  const truc = (x, t = 'Pour retenir') => { const b = el('div', 'truc'); b.append(el('b', '', t)); if (Array.isArray(x)) for (const y of x) b.append(el('p', '', y)); else b.append(document.createTextNode(nb(x))); return b; };
  // lignes de correction : [classe ok|rate|faux, titre, détail]
  const res = L => { const d = el('div', 'res'); for (const [cl, t, s] of L) { const l = el('div', cl), z = el('div'); z.append(el('b', '', t)); if (s) z.append(el('small', '', s)); l.append(ico(cl === 'faux' ? CROIX : cl === 'ok' ? COCHE : OUBLI), z); d.append(l); } return d; };
  // liste de réponses : une seule (sec) ou plusieurs
  const choix = (L, pris, fn, nom) => { const d = el('div', 'choix'); d.setAttribute('role', 'group'); if (nom) d.setAttribute('aria-label', nom); L.forEach(([k, tx, cl]) => { const b = el('button', cl || ''), i = el('i'); i.append(ico(COCHE)); b.append(i, el('span', '', tx)); b.setAttribute('aria-pressed', pris instanceof Set ? pris.has(k) : pris === k); b.onclick = () => fn(k, b); d.append(b); }); return d; };
  let cle = ''; const panneau = (id, ...k) => { const haut = $('pan').scrollTop, meme = cle === id; cle = id; pan.textContent = ''; pan.append(...k.filter(Boolean)); $('pan').scrollTop = meme ? haut : 0; W.place(); requestAnimationFrame(() => W.place()); };
  const boutons = l => { const V = $('vues'); V.textContent = ''; for (const [tx, actif, fn] of l || []) { const b = el('button', '', tx); b.setAttribute('aria-pressed', !!actif); b.onclick = fn; V.append(b); } W.place(); };
  const hm = t => { t = Math.round(t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); }, duree = t => { t = Math.round(t); return t < 60 ? t + ' min' : Math.floor(t / 60) + ' h' + (t % 60 ? ' ' + String(t % 60).padStart(2, '0') : ''); };
  // disposition du papier ECG : celle qui donne le tracé le plus grand
  const dispo = (w, h, n) => { let b = null; for (const [cols, dur] of n > 5 ? [[2, 1.65], [4, 1.0], [4, 1.6], [4, 2.2]] : [[2, 1.65], [3, 1.4], [5, 1.0]]) { const lig = Math.ceil(n / cols), mm = Math.min(w / (cols * (dur * 25 + 1.5) + 2.4), h / (lig * 16.5 + 3)), s = Math.min(mm, 7) * Math.min(1, .82 + dur * .11); if (!b || s > b.s) b = { s, cols, dur }; } return b; };
  // place la scène entre l'en-tête et le panneau
  function place() {
    if ($('jeu').hidden) return; const cote = S.W >= 860 || S.H2 <= 460, p = $('pan').offsetHeight, h = $('hud').hidden ? 0 : $('hud').offsetHeight + 6, v = $('vues').childElementCount ? 48 : 0; $('vues').style.bottom = (cote ? 14 : p + 8) + 'px';
    const haut = $('jHaut').offsetHeight + h; S.zones(haut, cote ? v : p + v); S.marges(cote ? { haut, bas: v, gauche: 0, droite: S.W >= 860 ? 430 : S.W * .46 } : { haut, bas: p + v - 12, gauche: 0, droite: 0 }); if (W.surPlace) W.surPlace({ haut, bas: cote ? 0 : p, cote });
  }
  const W = { $, pan, nb, el, ico, COCHE, CROIX, OUBLI, bt, rang, colle, seg, puce, melange, petit, grand, liste2, truc, res, choix, panneau, boutons, hm, duree, dispo, place, surPlace: null };
  return W;
};

/* Sons : rien à télécharger, tout est calculé. */
window.Son = (() => {
  let A = null, G = null, actif = true, bruit = null; const go = () => { try { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); G = A.createGain(); G.gain.value = .5; G.connect(A.destination); const n = A.sampleRate * 2; bruit = A.createBuffer(1, n, A.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } if (A.state === 'suspended') A.resume(); } catch (e) {} return A && actif && A.state !== 'closed'; };
  const ton = (f, d, v, t = 0, ty = 'sine', f2) => { const o = A.createOscillator(), g = A.createGain(), q = A.currentTime + t; o.type = ty; o.frequency.setValueAtTime(f, q); if (f2) o.frequency.exponentialRampToValueAtTime(f2, q + d); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(v, q + .006); g.gain.setValueAtTime(v, q + Math.max(.007, d - .03)); g.gain.linearRampToValueAtTime(0, q + d); o.connect(g); g.connect(G); o.start(q); o.stop(q + d + .02); };
  const souffle = (f, Q, d, v, t = 0, ty = 'bandpass', at = .25) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), q = A.currentTime + t; s.buffer = bruit; b.type = ty; b.frequency.value = f; b.Q.value = Q; g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(v, q + d * at); g.gain.linearRampToValueAtTime(0, q + d); s.connect(b); b.connect(g); g.connect(G); s.start(q, Math.random()); s.stop(q + d + .02); };
  const boum = (f, d, v, t) => { ton(f, d, v, t, 'sine', f * .7); ton(f * 2.1, d * .6, v * .45, t, 'triangle', f * 1.3); };
  // un battement écouté au stéthoscope ; ty : normal, souffleS, souffleD, frottement, galop
  const battement = (ty, rr = .8) => { if (!go()) return; const s = Math.min(.32, rr * .38); boum(92, .1, .5, 0); boum(118, .075, .42, s); if (ty === 'souffleS') souffle(330, 1.4, s - .04, .5, .05, 'bandpass', .5); if (ty === 'souffleD') souffle(520, 1.2, Math.min(.42, rr - s - .06), .3, s + .05, 'bandpass', .08); if (ty === 'galop') boum(78, .09, .36, s + .15); if (ty === 'frottement') { souffle(900, 1.1, .13, .34, .03); souffle(1000, 1.1, .12, .28, s + .05); souffle(850, 1.1, .1, .22, Math.max(s + .2, rr - .13)); } };
  const inspire = ty => { if (!go()) return; souffle(480, .7, 1.1, .2, 0, 'bandpass', .55); souffle(380, .7, .9, .1, 1.25, 'bandpass', .3); if (ty === 'crepitants') for (let i = 0; i < 34; i++) souffle(1500 + Math.random() * 900, 3, .012, .5, .42 + Math.random() * .72, 'bandpass', .3); };
  return {
    reveil: go, set actif(x) { actif = x; if (!x && A) G.gain.value = 0; else if (G) G.gain.value = .5; }, get actif() { return actif; },
    bip: sat => { if (go()) ton(Math.max(420, 880 - (98 - (sat || 98)) * 26), .075, .1); }, alarme: () => { if (go()) for (const [i, f] of [[0, 960], [.16, 770], [.32, 960]]) ton(f, .13, .16, i, 'triangle'); }, plat: d => { if (go()) ton(880, d, .1); },
    charge: () => { if (go()) ton(320, 1.25, .1, 0, 'sawtooth', 1500); }, choc: () => { if (go()) { souffle(160, .8, .22, 1, 0, 'lowpass', .04); boum(58, .24, .9, 0); } }, clic: () => { if (go()) ton(1400, .02, .05, 0, 'triangle'); }, bien: () => { if (go()) { ton(660, .1, .12); ton(990, .18, .12, .1); } }, mal: () => { if (go()) ton(220, .2, .14, 0, 'triangle', 150); }, ballon: () => { if (go()) souffle(700, .8, .7, .16, 0, 'bandpass', .8); }, papier: () => { if (go()) for (let i = 0; i < 12; i++) souffle(2600, 2, .03, .1, i * .055); }, battement, inspire
  };
})();
