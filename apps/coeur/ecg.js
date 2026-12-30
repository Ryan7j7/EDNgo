'use strict';
/* L'électrocardiogramme : la forme d'un battement dans chaque dérivation, les rythmes, le papier millimétré et le moniteur.
   Unités : secondes et millimètres (1 mm = 0,1 mV, 25 mm/s). */
window.ECG = (() => {
  const { clamp, sstep } = E, g = (x, s) => Math.exp(-(x * x) / (2 * s * s));
  const STD = ['D1', 'D2', 'D3', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'], SUP = ['V3R', 'V4R', 'V7', 'V8', 'V9'];
  // tracé normal
  const NORMAL = {
    D1: { p: .8, q: -.4, r: 6, s: -1, t: 1.9 }, D2: { p: 1.4, q: -.5, r: 8.5, s: -1.2, t: 2.7 }, D3: { p: .7, q: -.4, r: 3.8, s: -1.1, t: 1 }, aVR: { p: -1.1, r: .8, s: 0, qs: -7, t: -2.2 }, aVL: { p: .4, q: -.3, r: 2.8, s: -1.2, t: .8 }, aVF: { p: 1.1, q: -.4, r: 6, s: -1.1, t: 1.8 },
    V1: { p: .5, pn: -.5, r: 1.9, s: -7.5, t: .4 }, V2: { p: .6, r: 3.8, s: -9.8, t: 4.1 }, V3: { p: .7, r: 7, s: -7.2, t: 4.3 }, V4: { p: .8, q: -.3, r: 11.2, s: -3.8, t: 4 }, V5: { p: .8, q: -.6, r: 11, s: -1.6, t: 3.1 }, V6: { p: .8, q: -.7, r: 8.6, s: -.6, t: 2.4 },
    V3R: { p: .4, r: 1.5, s: -5, t: .3 }, V4R: { p: .4, r: 1.3, s: -3.6, t: .3 }, V7: { p: .7, q: -.7, r: 6.6, s: -.4, t: 1.9 }, V8: { p: .6, q: -.6, r: 5.4, s: -.3, t: 1.6 }, V9: { p: .6, q: -.5, r: 4.6, s: -.3, t: 1.4 }
  };
  // un sus-décalage : ST, T ; f : forme ; d'autres clés remplacent la valeur normale
  const up = (st, t, o) => ({ st, t: t ?? 1.6 + st * .55, ...o }), dn = (st, t = .5, o) => ({ st, t, ...o }), cx = (st, t) => ({ st, t, f: 'creux', pq: st > 0 ? -.6 : .6 });
  const PAT = {
    normal: { fc: 78 },
    ivap: { fc: 96, V1: up(2, 2, { r: .6, s: -6 }), V2: up(4.4, 3.4, { r: 1.6, s: -6.5 }), V3: up(5, 4, { r: 3.2, s: -3.6 }), V4: up(4.4, 3.6, { r: 6, s: -1 }), V5: up(3, 2.6, { r: 8 }), V6: up(1.5, 2.2), D1: up(1.3, 1.8), aVL: up(1.9, 1.5), D3: dn(-1.9, -.6), aVF: dn(-1.4, .2), D2: dn(-.6, 1.4) },
    ivam: { fc: 88, V1: up(1.2, 1.3, { r: 1 }), V2: up(3, 3.6, { r: 2.2, s: -7.5 }), V3: up(4.3, 4, { r: 3.8, s: -4 }), V4: up(3.6, 3.6, { r: 7, s: -1.4 }) },
    diag: { fc: 84, D1: up(1.3, 1.9), aVL: up(2, 1.7), D3: dn(-1.7, -.5), aVF: dn(-1.1, .5), V2: up(.5, 4) },
    cx: { fc: 82, V5: up(1.7, 2.6), V6: up(2.1, 2.5), D1: up(1.2, 1.9), aVL: up(1.1, 1.3), V1: dn(-1, 1.4, { r: 3 }), V2: dn(-1.9, 3.8, { r: 5.4 }), V3: dn(-1.4, 3.8), D3: dn(-.7, .4), V7: up(1.6, 2.1), V8: up(1.5, 1.9), V9: up(1.3, 1.6) },
    marg: { fc: 80, V5: up(1.5, 2.6), V6: up(1.9, 2.4), V4: up(.4, 3.8), D3: dn(-.7, .5), aVF: dn(-.4, 1.2), V7: up(.9, 1.9), V8: up(.5, 1.6), V2: dn(-.6, 3.8) },
    post: { fc: 80, V1: dn(-1.5, 1.8, { r: 5, s: -4.5 }), V2: dn(-2.8, 4.8, { r: 7.6, s: -5 }), V3: dn(-2.2, 4.6, { r: 8.8, s: -4.6 }), V4: dn(-.7, 3.6), V7: up(1.3, 2), V8: up(1.5, 1.9), V9: up(1.2, 1.6) },
    cdp: { fc: 62, D2: up(2.5, 2.6), D3: up(4, 2.6, { r: 4.4, q: -1 }), aVF: up(3.3, 2.6, { q: -.8 }), D1: dn(-1.5, .3), aVL: dn(-2.6, -1), V1: up(1.4, 1.2), V2: dn(-.4, 3.2), V3R: up(1.9, 1.3), V4R: up(2.1, 1.3), V5: dn(-.5, 2.2), V6: dn(-.6, 1.6) },
    cdd: { fc: 66, D2: up(2.3, 2.6), D3: up(3.1, 2.3, { q: -.9 }), aVF: up(2.7, 2.4, { q: -.7 }), D1: dn(-1.1, .7), aVL: dn(-2, -.6), V1: dn(-.5, .8), V2: dn(-1.2, 3), V3: dn(-.8, 3.2) },
    stm: { fc: 92, D1: dn(-1.1, .6), D2: dn(-1.2, .8), aVL: dn(-.8, .2), aVF: dn(-.7, .7), V3: dn(-1.5, 1.4), V4: dn(-2.4, .4), V5: dn(-2.6, -.2), V6: dn(-2, -.2), aVR: up(.9, -.9) },
    stmd: { fc: 104, D1: dn(-2, -.3), D2: dn(-2.3, -.2), D3: dn(-1.2, .2), aVL: dn(-1.3, -.2), aVF: dn(-1.8, 0), V2: dn(-1.4, 1.6), V3: dn(-3, .2), V4: dn(-3.8, -.9), V5: dn(-3.9, -1.2), V6: dn(-3, -1), aVR: up(2.2, -.2), V1: up(1.2, .6) },
    tneg: { fc: 76, V2: { t: -3.2 }, V3: { t: -4.8 }, V4: { t: -4.6 }, V5: { t: -3 }, V6: { t: -1.6 }, D1: { t: -.8 }, aVL: { t: -1 } },
    peri: { fc: 94, D1: cx(1.3, 2.1), D2: cx(2, 2.9), D3: cx(.9, 1.2), aVF: cx(1.5, 2), aVL: cx(.8, 1), V2: cx(1.6, 3.8), V3: cx(2.1, 4.1), V4: cx(2.2, 4), V5: cx(1.9, 3.2), V6: cx(1.5, 2.6), aVR: cx(-1.3, -1.8), V1: cx(.2, .5) },
    ep: { fc: 118, D1: { s: -4.6, t: 1.5 }, D3: { q: -2.7, t: -1.8 }, aVF: { q: -.9, t: .2 }, V1: { rp: 3.2, t: -2.2, s: -4.5 }, V2: { t: -3, s: -8 }, V3: { t: -2.4 }, V4: { t: -.6, s: -5 }, V3R: { rp: 3, t: -1.8 }, V4R: { rp: 2.6, t: -1.6 }, V6: { s: -3 } },
    bbg: { fc: 88, bloc: 'G', D1: { r: 7, t: -2.2, st: -.8 }, aVL: { r: 6, t: -2, st: -.8 }, V5: { r: 9.5, t: -2.8, st: -1 }, V6: { r: 9.5, t: -3, st: -1.2 }, D2: { r: 5, t: -.6, st: -.2 }, D3: { r: 0, s: -7, t: 2.4, st: .9 }, aVF: { r: 1.6, s: -4.6, t: 1.6, st: .5 }, aVR: { r: 0, s: -6, t: 1.6, st: .5 }, V1: { r: .8, s: -10, t: 3.6, st: 1.9 }, V2: { r: 1, s: -13, t: 4.8, st: 2.7 }, V3: { r: 1.2, s: -12, t: 4.6, st: 2.5 }, V4: { r: 4, s: -7, t: 2, st: 1 }, V3R: { r: .5, s: -7, t: 2.4, st: 1.2 }, V4R: { r: .5, s: -6, t: 2, st: 1 }, V7: { r: 8, t: -2.4, st: -.9 }, V8: { r: 7, t: -2, st: -.7 }, V9: { r: 6, t: -1.7, st: -.6 } },
    // ry : rythme (fa, flutter) ; volt : amplitude des QRS ; haut : hauteur d'une dérivation sur le papier, en mm
    fa: { fc: 132, ry: 'fa' }, far: { fc: 178, ry: 'fa', D1: dn(-.5, 1.1), D2: dn(-.8, 1.4), V4: dn(-1, 2), V5: dn(-1.2, 1.4), V6: dn(-1, 1.1) }, flut: { fc: 150, ry: 'flutter' },
    hvg: { fc: 78, haut: 24, D1: { r: 12, s: -.4, t: -1.9, st: -.9 }, aVL: { r: 10.5, s: -.3, t: -1.7, st: -.8 }, D2: { r: 9, t: .6, st: -.3 }, D3: { r: 1.6, s: -5.5, t: 1.4 }, aVF: { r: 4.5, s: -2.4, t: 1 }, aVR: { qs: -10, t: 1.2, st: .4 }, V1: { r: .9, s: -15, t: 3.6, st: 1.1 }, V2: { r: 1.8, s: -17, t: 5, st: 1.5 }, V3: { r: 5, s: -12, t: 4.4, st: .8 }, V4: { r: 16, s: -6, t: 1, st: -.4 }, V5: { r: 21.5, s: -1.6, q: 0, t: -2.8, st: -1.3 }, V6: { r: 18.5, s: -.4, q: 0, t: -3, st: -1.4 }, V7: { r: 14, q: 0, t: -2.4, st: -1 } },
    hvgd: { fc: 78, haut: 24, D1: { r: 11, t: 3 }, aVL: { r: 8.5, t: 2 }, D2: { r: 10, t: 3.4 }, V1: { r: 1, s: -14, t: 1 }, V2: { r: 2.4, s: -16, t: 5.4 }, V3: { r: 6.5, s: -10, t: 6 }, V4: { r: 18, s: -5, t: 7 }, V5: { r: 22, s: -1.8, q: -1.6, t: 7 }, V6: { r: 18, s: -.5, q: -1.7, t: 5.4 } },
    seq: { fc: 96, V1: { r: 0, s: 0, qs: -8, t: 1, st: .4 }, V2: { r: 0, s: 0, qs: -11, t: -1.4, st: .7 }, V3: { r: 0, s: 0, qs: -9, t: -2.4, st: .7 }, V4: { q: -4.5, r: 2.6, s: -1.6, t: -2.6, st: .5 }, V5: { q: -2.4, r: 6, t: -1.4 }, V6: { q: -1.2, r: 6.5, t: -.5 }, D1: { q: -1.2, r: 4.6, t: .4 }, aVL: { q: -1.6, r: 3.4, t: -.6 } },
    myo: { fc: 126, volt: .5, D1: { t: -.6, st: -.4 }, D2: { t: -.8, st: -.5 }, D3: { t: -.4 }, aVF: { t: -.6, st: -.4 }, aVR: { t: .7, st: .5 }, aVL: { t: -.3 }, V2: { t: 1.2 }, V3: { t: -.6, st: -.4 }, V4: { t: -1.2, st: -.7 }, V5: { t: -1.2, st: -.7 }, V6: { t: -1, st: -.5 } }
  };
  // activité des oreillettes : trémulations de la FA, dents de scie du flutter (amplitude en mm selon la dérivation)
  const TREM = { V1: 1.15, V2: .75, D2: .85, D3: .9, aVF: .85, V3R: .9, V4R: .7 }, SCIE = { D2: 1.9, D3: 2.1, aVF: 2, aVR: -.9, aVL: -.8, D1: .3, V1: -1.2, V2: -.6, V3: .25, V4: .35, V5: .45, V6: .5, V3R: -.9 };
  const trem = t => .55 * Math.sin(t * 39.6 + 1.7 * Math.sin(t * 2.3)) + .42 * Math.sin(t * 47.3 + 1.3 * Math.sin(t * 3.7) + 1) + .3 * Math.sin(t * 31.1 + Math.sin(t * 1.9) + 2), scie = t => { const u = ((t / .2) % 1 + 1) % 1; return u < .62 ? .55 - 1.05 * u / .62 : u < .78 ? -.5 - .5 * (u - .62) / .16 : -1 + 1.55 * (u - .78) / .22; };
  const IRR = [.84, 1.3, .92, 1.12, .73, 1.38, .97, .8, 1.22, 1.05, .78, 1.26, .9, 1.16];
  // valeurs complètes d'une dérivation pour un tracé ; k : part de l'anomalie (0 normal, 1 complet)
  const par = (id, d, k = 1) => { const n = NORMAL[d], T = PAT[id], m = T[d], b = T.bloc; if (!m && !b && !T.ry && !T.volt) return n; const o = { ...n, ...(m || {}) }; if (T.ry) { o.p = o.pn = 0; if (T.ry === 'fa') { o.fa = TREM[d] || .38; if (!m || m.t == null) o.t *= .62; } else { o.fl = SCIE[d] ?? .3; o.t *= .35; } } if (T.volt) for (const q of ['r', 's', 'q', 'qs', 'rp']) if (o[q]) o[q] *= T.volt; if (!m && !b) return o; if (b) { o.bloc = b; if (!m) return o; } if (k >= 1) return o; const z = { ...o }; for (const q in o) if (typeof o[q] === 'number') z[q] = (n[q] || 0) + (o[q] - (n[q] || 0)) * k; return z; };

  // un battement ; t : temps depuis le pic de R, rr : durée du cycle
  function onde(d, t, rr) {
    if (t < -.14 || t > .62) return 0; const k = clamp(Math.sqrt(rr / .82), .74, 1.16), L = d.bloc ? .045 : 0, tc = .055 + L + .228 * k, te = tc + .1 * k; let y = 0;
    if (d.bloc === 'G') { const r = d.r || 0, s = d.s || 0; y += r > 2 ? r * (.86 * g(t - .006, .021) + .9 * g(t - .062, .024)) : r * g(t + .02, .012); if (s < -2 && r <= 4) y += s * (.62 * g(t - .012, .02) + .93 * g(t - .055, .026)); else if (s < -2) y += s * g(t - .07, .02); }
    else { y += (d.q || 0) * g(t + .027, .0082) + (d.r || 0) * g(t, .0108) + (d.s || 0) * g(t - .027, .0108) + (d.rp || 0) * g(t - .058, .0125) + (d.qs || 0) * g(t - .002, .0165); }
    if (d.st) { const j = .034 + L, x = clamp((t - j - .02) / (tc - j - .02), 0, 1), a = sstep(j - .012, j + .016, t) * (1 - sstep(tc - .012 * k, te + .012, t)); y += d.st * a * (d.f === 'creux' ? 1 - .42 * Math.sin(Math.PI * Math.min(1, x * 1.05)) : d.st > 0 ? 1 + .13 * Math.sin(Math.PI * x) : .92 + .1 * x); }
    y += (d.t || 0) * (t < tc ? g(t - tc, .05 * k) : g(t - tc, .033 * k)); if (d.pq) y += d.pq * sstep(-.125, -.105, t) * (1 - sstep(-.05, -.034, t)); return y;
  }
  const ondeP = (d, t) => (d.p || 0) * (d.pn ? g(t + .012, .016) : g(t, .0215)) + (d.pn || 0) * g(t - .024, .017);
  const large = (d, t) => { const s = (d.r || 0) + (d.s || 0) + (d.qs || 0) >= 0 ? 1 : -1; return s * (11 * g(t, .043) - 6.5 * g(t - .135, .052)); }; // battement né dans un ventricule
  const chaos = (t, a) => a * (Math.sin(t * 31.7 + 1.3 * Math.sin(t * 3.1)) * .55 + Math.sin(t * 24.3 + 2 * Math.sin(t * 1.7) + 1) * .5 + Math.sin(t * 41.9 + Math.sin(t * 5.3)) * .28) * (.72 + .28 * Math.sin(t * 2.3));

  /* ---------- rythme en direct ---------- */
  // mode : sinus, fa, flutter, pauses, bav3, bav3l (échappement large), tv, fv, asys
  function rythme(o = {}) {
    const r = { t: 0, B: [], P: [], fc: o.fc || 78, mode: 'sinus', dep: 0, n: 0, esv: 0, surR: null, der: -9 }; let sR = .5, sP = .34;
    const suite = () => {
      const lim = r.t + 1.6; if (r.mode === 'fv' || r.mode === 'asys') return;
      if (r.mode === 'sinus') while (sR < lim) { const rr = 60 / r.fc * (1 + .022 * Math.sin(r.n * 1.9) + .012 * Math.sin(r.n * .7)); r.P.push(sR - .165); r.B.push({ t: sR, rr }); r.n++; if (r.esv && r.n % r.esv === 0) { r.B.push({ t: sR + rr * .58, rr: rr * 1.4, l: 1 }); sR += rr * 2; } else sR += rr; }
      else if (r.mode === 'fa') while (sR < lim) { const x = (Math.random() + Math.random() + Math.random()) / 1.5 - 1, rr = 60 / r.fc * clamp(1 + .52 * x, .64, 1.6); r.B.push({ t: sR, rr, av: r.dRR || rr }); r.dRR = rr; sR += rr; r.n++; }
      else if (r.mode === 'flutter') while (sR < lim) { r.B.push({ t: sR, rr: 60 / r.fc }); sR += 60 / r.fc; r.n++; }
      else if (r.mode === 'pauses') while (sR < lim) { const rr = r.n % 4 === 3 ? 5.2 : 60 / r.fc; r.P.push(sR - .165); r.B.push({ t: sR, rr: Math.min(1.1, rr) }); sR += rr; r.n++; }
      else if (r.mode === 'tv') while (sR < lim) { r.B.push({ t: sR, rr: 60 / r.fc, l: 1 }); sR += 60 / r.fc; r.n++; }
      else { while (sP < lim) { r.P.push(sP); sP += 60 / (r.fp || 88); } while (sR < lim) { r.B.push({ t: sR, rr: Math.min(1.1, 60 / r.fc), l: r.mode === 'bav3l' }); sR += 60 / r.fc; r.n++; } }
    };
    r.regle = (m, q = {}) => { if (m === r.mode && (q.fc || r.fc) === r.fc && (q.esv || 0) === r.esv) return; const doux = m === r.mode && (m === 'sinus' || m === 'fa'); r.fc = q.fc || r.fc; r.fp = q.fp || r.fp; r.esv = q.esv || 0; if (doux) return; r.mode = m; r.dep = r.t; r.n = 0; const T = r.t + .06; r.B = r.B.filter(b => b.t < T); r.P = r.P.filter(p => p < T); const d = r.B.length ? r.B[r.B.length - 1].t : r.t - .4; sR = Math.max(T + .12, d + (m === 'tv' ? 60 / r.fc : q.pause || 60 / r.fc)); sP = T + .2; suite(); };
    r.pas = dt => { const a = r.t; r.t += dt; suite(); for (const b of r.B) if (b.t > a && b.t <= r.t) { r.der = b.t; if (r.surR) r.surR(b); } if (r.B.length > 24) r.B.splice(0, r.B.length - 16); if (r.P.length > 30) r.P.splice(0, r.P.length - 20); };
    r.y = (d, t = r.t) => { let y = 0; for (const b of r.B) { const q = t - b.t; if (q > -.2 && q < .7) y += b.l ? large(d, q) : onde(d, q, b.rr); } for (const p of r.P) { const q = t - p; if (q > -.1 && q < .1) y += ondeP(d, q); } if (r.mode === 'fv') y += chaos(t, 4.6) * sstep(0, .35, t - r.dep); if (r.mode === 'asys') y += .12 * Math.sin(t * 2.1); if (r.mode === 'fa') y += trem(t) * (d.fa ?? .5); if (r.mode === 'flutter') y += scie(t) * (d.fl ?? 1.9); return y + .06 * Math.sin(t * 1.35); };
    // contraction : s ventricules, a oreillettes (0 à 1)
    r.cycle = () => { const t = r.t; if (r.mode === 'fv') return { s: .16 + .09 * Math.sin(t * 27) * Math.sin(t * 6.1), a: .1 + .1 * Math.sin(t * 33) }; let s = 0, a = r.mode === 'fa' ? .3 + .22 * Math.sin(t * 39) + .16 * Math.sin(t * 53 + 1.3) * Math.sin(t * 7) : r.mode === 'flutter' ? .5 + .5 * Math.sin(t * 31.416) : 0; for (const b of r.B) { const q = t - b.t, k = clamp(Math.sqrt(b.rr / .82), .6, 1.1); if (q > 0 && q < .7) s = Math.max(s, sstep(.03, .03 + .13 * k, q) * (1 - sstep(.24 * k, .45 * k, q)) * (b.l ? .7 : 1)); } for (const p of r.P) { const q = t - p; if (q > 0 && q < .3) a = Math.max(a, sstep(0, .08, q) * (1 - sstep(.1, .22, q))); } return { s, a }; };
    // courbe de la saturation : une bosse par battement, un peu en retard
    r.pleth = () => { if (r.mode === 'fv' || r.mode === 'asys') return 0; let y = 0; for (const b of r.B) { const q = r.t - b.t - .2; if (q > -.05 && q < .95) y = Math.max(y, (b.l ? .5 : b.av ? clamp(b.av / (60 / r.fc) - .1, .3, 1.15) : 1) * (sstep(0, .13, q) * (1 - sstep(.12, .62, q)) + .2 * g(q - .38, .05))); } return y; };
    suite(); return r;
  }

  /* ---------- papier millimétré ---------- */
  const ENCRE = '#14161c', FOND = '#fff5f1';
  // o : { id tracé, L dérivations, cols, dur, k, montre (aires colorées), marques {dérivation: classe}, larg, haut, dpr }
  function papier(cv, o) {
    const cols = o.cols || 2, L = o.L || STD, lig = Math.ceil(L.length / cols), dur = o.dur || 1.65, lmm = dur * 25 + 1.5, T0 = PAT[o.id], hmm = Math.max(o.hmm || 16.5, T0.haut || 0), bord = 1.2, W = o.larg, mm = Math.min(W / (cols * lmm + bord * 2), o.haut / (lig * hmm + 3)), H0 = mm * (lig * hmm + 3), Ht = Math.round(o.plein ? Math.max(o.plein, H0) : H0), dy = o.plein ? Math.max(0, (Ht - H0) / 2) : 0, dpr = o.dpr || 2, larg = mm * cols * lmm, x0 = (W - larg) / 2;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Ht * dpr); cv.style.width = W + 'px'; cv.style.height = Ht + 'px'; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = FOND; c.fillRect(0, 0, W, Ht);
    const ox = x0 % (mm * 5), n = Math.ceil(W / mm) + 6, nh = Math.ceil(Ht / mm); if (mm > 2.2) { c.strokeStyle = 'rgba(233,120,108,.26)'; c.lineWidth = .5; c.beginPath(); for (let i = 0; i < n; i++) { const x = ox - mm * 5 + i * mm; c.moveTo(x, 0); c.lineTo(x, Ht); } for (let i = 0; i <= nh; i++) { c.moveTo(0, i * mm); c.lineTo(W, i * mm); } c.stroke(); } c.strokeStyle = 'rgba(222,84,74,.42)'; c.lineWidth = .8; c.beginPath(); for (let i = 0; i < n / 5 + 1; i++) { const x = ox - mm * 5 + i * mm * 5; c.moveTo(x, 0); c.lineTo(x, Ht); } for (let i = 0; i <= nh / 5; i++) { c.moveTo(0, i * mm * 5); c.lineTo(W, i * mm * 5); } c.stroke();
    const fc = o.fc || T0.fc, rr = 60 / fc, R = [], RR = [], irr = T0.ry === 'fa'; for (let t = irr ? .2 - 2 * rr : .43 - 2 * rr, i = 0; t < dur + 1; i++) { const z = irr ? rr * IRR[i % IRR.length] : rr; R.push(t); RR.push(z); t += z; } const Z = [], y = (d, t) => { let s = 0; R.forEach((b, i) => { const q = t - b; if (q > -.36 && q < .62) s += onde(d, q, irr ? Math.min(RR[i], RR[i - 1] || RR[i]) : rr) + ondeP(d, q + .165); }); if (d.fa) s += trem(t + 3.1) * d.fa; if (d.fl != null) s += scie(t + .06) * d.fl; return s; };
    L.forEach((nom, i) => {
      const col = Math.floor(i / lig), li = i % lig, d = par(o.id, nom, o.k ?? 1), X = x0 + col * lmm * mm + mm * .8, Yh = (li * hmm + 1.5) * mm + dy, Y = Yh + hmm * mm * .6, t0 = 0, m = o.marques && o.marques[nom]; Z.push({ nom, x: X - mm * .8, y: Yh, l: lmm * mm, h: hmm * mm });
      if (m) { const T = { sel: ['rgba(37,99,235,.13)', '#2563eb'], ok: ['rgba(16,150,104,.15)', '#0f8a60'], mal: ['rgba(220,38,38,.13)', '#dc2626'], oubli: ['rgba(217,140,10,.17)', '#c77700'] }[m]; c.fillStyle = T[0]; c.strokeStyle = T[1]; c.lineWidth = 2; c.beginPath(); c.roundRect(X - mm * .5, Yh + 1.5, lmm * mm - mm * .6, hmm * mm - 3, 7); c.fill(); c.stroke(); }
      if (o.montre && !['hvg', 'hvgd', 'seq'].includes(o.id) && d.st && Math.abs(d.st) >= .45) { c.fillStyle = d.st > 0 ? 'rgba(220,30,38,.42)' : 'rgba(37,99,235,.36)'; for (const b of R) { const a = b + .046 + (d.bloc ? .045 : 0) - t0, z = a + .235 * clamp(Math.sqrt(rr / .82), .74, 1.16); if (a < 0 || z > dur) continue; c.beginPath(); c.moveTo(X + a * 25 * mm, Y); for (let t = a; t <= z; t += .006) c.lineTo(X + t * 25 * mm, Y - y(d, t + t0) * mm); c.lineTo(X + z * 25 * mm, Y); c.fill(); } c.strokeStyle = 'rgba(20,22,28,.35)'; c.lineWidth = .8; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + dur * 25 * mm, Y); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = ENCRE; c.lineWidth = Math.max(1.15, mm * .3); c.lineJoin = 'round'; c.beginPath(); for (let q = 0; q <= dur * 25 * mm; q += .7) { const t = q / (25 * mm), v = Y - y(d, t + t0) * mm + (o.bruit ? 0 : .1 * Math.sin(q * 1.7 + i)); q ? c.lineTo(X + q, v) : c.moveTo(X + q, v); } c.stroke();
      const fs = Math.max(12, Math.min(16, mm * 3.4)); c.font = `700 ${fs}px "IBM Plex Sans Condensed","IBM Plex Sans",sans-serif`; const w = c.measureText(nom).width; c.fillStyle = m ? 'rgba(255,255,255,.0)' : 'rgba(255,245,241,.82)'; c.fillRect(X + 1, Yh + 2, w + 5, fs + 2); c.fillStyle = m === 'ok' ? '#0b6a4a' : m === 'mal' ? '#b31f1f' : m === 'oubli' ? '#8f5600' : m === 'sel' ? '#1d4ed8' : ENCRE; c.textBaseline = 'top'; c.fillText(nom, X + 3, Yh + 3);
    });
    return { Z, mm, H: Ht, ou: (x, y) => { const z = Z.find(z => x >= z.x && x < z.x + z.l && y >= z.y && y < z.y + z.h); return z ? z.nom : null; } };
  }

  /* ---------- moniteur ---------- */
  function moniteur(cv) {
    const c = cv.getContext('2d'); let W = 0, Hh = 0, dpr = 1, x = 0, py = null, pp = null; const v = 46; // pixels par seconde
    return {
      taille(w, h, d) { if (w === W && h === Hh && d === dpr) return; W = w; Hh = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); x = 0; py = pp = null; },
      vide() { c.clearRect(0, 0, W, Hh); x = 0; py = pp = null; },
      // r : rythme ; d : dérivation affichée ; pl : montre la saturation
      trace(r, d, dt, o = {}) {
        if (!W) return; const nv = x + v * dt, h1 = o.sat ? Hh * .64 : Hh, Y = h1 * .66, k = o.k || h1 / 15, gp = 16; const aire = (a, b) => { c.clearRect(a - .5, 0, b - a + gp, Hh); }; if (nv > W) { aire(x, W); x = 0; py = pp = null; c.clearRect(0, 0, gp, Hh); return; } aire(x, nv);
        const n = Math.max(1, Math.ceil((nv - x) / .8)); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = o.c || '#5df08a'; c.lineWidth = 1.7; c.beginPath(); for (let i = 1; i <= n; i++) { const t = r.t - dt + dt * i / n, y = clamp(Y - r.y(d, t) * k, 1.5, h1 - 1.5), X = x + (nv - x) * i / n; if (py != null && i === 1) c.moveTo(x, py); else if (i === 1) c.moveTo(X, y); c.lineTo(X, y); py = y; } c.stroke();
        if (o.sync) for (const b of r.B) if (b.t > r.t - dt && b.t <= r.t) { c.fillStyle = '#ffd45e'; c.beginPath(); c.moveTo(nv - 5, 2); c.lineTo(nv + 5, 2); c.lineTo(nv, 10); c.fill(); }
        if (o.sat) { const y = Hh - 4 - r.pleth() * (Hh - h1 - 8) * (o.amp ?? 1); c.strokeStyle = '#62d9ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, pp ?? y); c.lineTo(nv, y); c.stroke(); pp = y; } x = nv;
      }
    };
  }
  return { STD, SUP, NORMAL, PAT, par, onde, ondeP, rythme, papier, moniteur, sus: (id, d) => { const p = PAT[id][d]; return p && p.st ? p.st : 0; } };
})();
