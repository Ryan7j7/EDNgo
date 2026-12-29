'use strict';
/* IRM de diffusion simulée : coupes axiales du même modèle 3D, la zone privée de sang apparaît en blanc.
   Convention radiologique : avant en haut, droite du patient à gauche de l'image. */
window.makeIRM = json => {
  const W = json.w, H = json.h, N = W * H, coupes = {};
  for (const c of json.coupes) { // plages : code (tissu + 8 × territoire), longueur
    const b = atob(c.d), T = new Uint8Array(N), Z = new Uint8Array(N); let p = 0, i = 0; while (i < b.length) { const f = b.charCodeAt(i++); let n = 0, s = 0, x; do { x = b.charCodeAt(i++); n |= (x & 127) << s; s += 7; } while (x & 128); T.fill(f & 7, p, p + n); Z.fill(f >> 3, p, p + n); p += n; }
    let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let k = 0; k < N; k++) if (T[k]) { const x = k % W, y = (k / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const m = 8, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max((x1 - x0) / 2 + m, ((y1 - y0) / 2 + m) * .8); coupes[c.n] = { T, Z, t: c.t, box: [cx - r, cy - r * 1.25, 2 * r, 2.5 * r] };
  }
  // coupe la plus parlante et territoires touchés (1 ACA, 2 et 3 ACM, 4 ACP, 5 lenticulo-striées, 6 choroïdienne, 7 thalamus, 8 et 9 pont, 11 bulbe latéral, 13 à 15 cervelet)
  const DEF = { ICA: ['noyaux', [2, 3, 5, 6]], ACA: ['haut', [1]], M1: ['noyaux', [2, 3, 5]], ACMs: ['noyaux', [2, 3]], MSUP: ['haut', [2]], MINF: ['noyaux', [3]], LSA: ['noyaux', [5]], ACHA: ['noyaux', [6]], PCA: ['occip', [4]], THAL: ['noyaux', [7]], BA: ['pont', [8, 9], 1], PONT: ['pont', [8]], SCA: ['pont', [13]], AICA: ['moyen', [14, 9]], PICA: ['bulbe', [11, 15]], TCAR: ['noyaux', [1, 2, 3, 5, 6]], JONC: ['haut', 'jonction'], normale: ['noyaux', []] };
  const flou = (a, s) => { const r = Math.ceil(s * 2.6), k = []; let t = 0; for (let i = -r; i <= r; i++) { const g = Math.exp(-i * i / (2 * s * s)); k.push(g); t += g; } const b = new Float32Array(N), c = new Float32Array(N); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) { const q = x + i; if (q >= 0 && q < W) v += a[y * W + q] * k[i + r]; } b[y * W + x] = v / t; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = -r; i <= r; i++) { const q = y + i; if (q >= 0 && q < H) v += b[q * W + x] * k[i + r]; } c[y * W + x] = v / t; } return c; };
  let g = 7; const hasard = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, gauss = () => Math.sqrt(-2 * Math.log(hasard() + 1e-9)) * Math.cos(6.2832 * hasard());
  // infarctus jonctionnel : taches alignées le long de la frontière entre cérébrale antérieure et cérébrale moyenne
  function jonction(C, s, I) { const k = s === 'D' ? 16 : 0, r = 5, L = []; for (let y = r; y < H - r; y++) for (let x = r; x < W - r; x++) { const i = y * W + x; if (C.T[i] < 2 || C.Z[i] !== 1 + k) continue; let v = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const z = C.Z[i + a + b * W] - k; if (z === 2 || z === 3) v = 1; } if (v) L.push([x, y]); } L.sort((a, b) => a[1] - b[1]); let der = -99, n = 0; for (const [x, y] of L) { if (y - der < 13) continue; der = y; const q = 4.4 + 2.2 * ((n++ * 7) % 3) / 2; for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) if (u * u + v * v * .6 < q * q) { const j = (y + v) * W + x + u; if (C.T[j] > 1) I[j] = 1; } } }
  const GRIS = [0, .09, .50, .34, .42], cache = {};
  function toile(id, s) { // toile prête à afficher
    const k = id + s; if (cache[k]) return cache[k]; const [n, Z0, deux] = DEF[id], C = coupes[n], J = Z0 === 'jonction', R = new Set(J ? [] : Z0.flatMap(z => deux || s === '2' ? [z, z + 16] : [z + (s === 'D' ? 16 : 0)])); g = 7 + k.length * 31 + k.charCodeAt(0);
    let v = new Float32Array(N), I = new Float32Array(N), b = new Float32Array(N); for (let i = 0; i < N; i++) { v[i] = GRIS[C.T[i]]; I[i] = C.T[i] > 1 && R.has(C.Z[i]) ? 1 : 0; b[i] = gauss(); } if (J) jonction(C, s, I); I = flou(I, 1.4); b = flou(b, 3); const onde = [hasard() * 6, hasard() * 6];
    for (let i = 0; i < N; i++) { const m = C.T[i] > 1 ? Math.min(1, Math.max(0, (I[i] - .38 + .5 * b[i]) * 4)) : 0; v[i] = v[i] * (1 - m) + m * (.95 + .25 * b[i]); } v = flou(v, .95);
    const im = new ImageData(W, H); for (let i = 0; i < N; i++) { const x = i % W, y = (i / W) | 0, l = 1 + .06 * Math.sin(x * .035 + onde[0]) * Math.cos(y * .028 + onde[1]), q = Math.max(0, Math.min(1, v[i] * l + gauss() * .02 * (C.T[i] ? 1 : .4))) * 255; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = q; im.data[i * 4 + 3] = 255; }
    const t = document.createElement('canvas'); t.width = W; t.height = H; t.getContext('2d').putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = 320; o.height = 400; const c = o.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 320, 400); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(t, ...C.box, 0, 0, 320, 400); return cache[k] = o;
  }
  function image(id, s) { // <figure> avec les côtés, comme en radiologie
    const f = document.createElement('div'); f.className = 'irm'; const src = toile(id, s), c = document.createElement('canvas'); c.width = 320; c.height = 400; c.getContext('2d').drawImage(src, 0, 0); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'IRM de diffusion simulée, coupe : ' + coupes[DEF[id][0]].t); f.append(c); for (const [t, k] of [['D', 'd'], ['G', 'g']]) { const e = document.createElement('span'); e.className = k; e.textContent = t; f.append(e); } return f;
  }
  return { image, existe: id => !!DEF[id], coupe: id => coupes[DEF[id][0]].t };
};
