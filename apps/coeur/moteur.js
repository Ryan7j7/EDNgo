'use strict';
/* Moteur 3D (WebGL2) : peau articulée, os, nerfs, cartes de couleurs nettes, transparences, points lumineux, sélection au doigt.
   Repère : x > 0 = côté GAUCHE du patient, y vers le haut, z vers l'avant. 1 unité = 10 cm. */
window.E = (() => {
  const E = {};
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  E.v = { add, sub, mul, dot, cross, len, norm, lerp };
  E.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  E.sstep = (a, b, x) => { const t = E.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  E.ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  E.hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  const M = E.M = {};
  M.mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  M.persp = (fy, asp, n, f, sx, sy) => { const t = 1 / Math.tan(fy / 2), m = new Float32Array(16); m[0] = t / asp; m[5] = t; m[8] = sx || 0; m[9] = sy || 0; m[10] = (f + n) / (n - f); m[11] = -1; m[14] = 2 * f * n / (n - f); return m; };
  M.view = (e, x, y, z) => { const m = new Float32Array(16); m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[2] = z[0]; m[6] = z[1]; m[10] = z[2]; m[12] = -dot(x, e); m[13] = -dot(y, e); m[14] = -dot(z, e); m[15] = 1; return m; };
  M.xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];

  /* ---------- décodage du modèle ---------- */
  E.octets = b64 => { const s = atob(b64), n = s.length, B = new Uint8Array(n); for (let i = 0; i < n; i++) B[i] = s.charCodeAt(i); return B; };
  E.decode = (json, B) => {
    const out = {};
    for (const m of json.meshes) {
      const sl = k => m[k] ? B.slice(m[k][0], m[k][0] + m[k][1]) : null, o = { name: m.n, v: m.v, f: m.f, lo: m.lo, ex: m.ex, jt: m.jt };
      o.p = new Uint16Array(sl('p').buffer); o.q = new Int8Array(sl('q').buffer); for (const k of ['a', 'r', 'y', 'l', 'j', 'w']) o[k] = sl(k);
      const c = B.subarray(m.i[0], m.i[0] + m.i[1]), I = m.v > 65535 ? new Uint32Array(m.f * 3) : new Uint16Array(m.f * 3); let hw = 0, j = 0;
      for (let i = 0; i < I.length; i++) { let x = 0, sh = 0, b; do { b = c[j++]; x |= (b & 127) << sh; sh += 7; } while (b & 128); const id = hw - x; if (x === 0) hw++; I[i] = id; }
      o.i = I; o.center = [0, 1, 2].map(k => m.lo[k] + m.ex[k] / 2); out[m.n] = o;
    }
    return out;
  };
  // petite sphère bosselée (caillot) et tubes simples
  E.sphere = (n, bump) => {
    const P = [], N = [], I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= 2 * n; i++) { const a = j / n * Math.PI, b = i / n * Math.PI, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)], r = 1 + (bump || 0) * (Math.sin(d[0] * 7 + 1) * Math.sin(d[1] * 6 + 2) * Math.sin(d[2] * 8)); P.push(d[0] * r, d[1] * r, d[2] * r); N.push(...d); }
    for (let j = 0; j < n; j++) for (let i = 0; i < 2 * n; i++) { const k = j * (2 * n + 1) + i; I.push(k, k + 1, k + 2 * n + 1, k + 1, k + 2 * n + 2, k + 2 * n + 1); }
    return E.fromFloat('sphere', P, N, I);
  };
  // tube le long de points déjà lissés. o.J, o.W : 4 articulations et 4 poids par point ; o.rz : aplatissement ; bouts arrondis
  E.tube = (name, X, r, o = {}) => {
    const k = o.k || 8, n = X.length, P = [], N = [], I = [], J = [], W = []; let T = norm(sub(X[1], X[0])), a = o.u || (Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0]), u = norm(sub(a, mul(T, dot(a, T))));
    for (let i = 0; i < n; i++) {
      T = norm(sub(X[Math.min(n - 1, i + 1)], X[Math.max(0, i - 1)])); u = o.u ? norm(sub(o.u, mul(T, dot(o.u, T)))) : norm(sub(u, mul(T, dot(u, T)))); const w = cross(T, u), t = i / (n - 1), R = typeof r === 'function' ? r(t, i) : r;
      for (let j = 0; j < k; j++) { const b = j / k * 6.28318, c = Math.cos(b), s = Math.sin(b), rz = o.rz || 1; P.push(...add(X[i], add(mul(u, c * R), mul(w, s * R * rz)))); N.push(...norm(add(mul(u, c), mul(w, s / rz)))); if (o.J) { for (let q = 0; q < 4; q++) { J.push(o.J[i * 4 + q]); W.push(o.W[i * 4 + q]); } } }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const p = i * k + j, q = i * k + (j + 1) % k; I.push(p, q, q + k, p, q + k, p + k); }
    if (o.bouts) for (const [i, d] of [[0, -1], [n - 1, 1]]) { const c = P.length / 3; P.push(...X[i]); N.push(...mul(norm(sub(X[Math.min(n - 1, i + 1)], X[Math.max(0, i - 1)])), d)); if (o.J) for (let q = 0; q < 4; q++) { J.push(o.J[i * 4 + q]); W.push(o.W[i * 4 + q]); } for (let j = 0; j < k; j++) { const p = i * k + j, q = i * k + (j + 1) % k; d < 0 ? I.push(c, q, p) : I.push(c, p, q); } }
    if (o.brut) return { P, N, I, J, W }; const m = E.fromFloat(name, P, N, I); if (o.J) { m.j = new Uint8Array(J); m.w = new Uint8Array(W); } return m;
  };
  E.courbe = (p, seg) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let s = 0; s < seg; s++) { const t = s / seg, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } out.push(p[p.length - 1].slice()); return out; };
  E.fromFloat = (name, P, N, I) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
    const ex = hi.map((h, k) => Math.max(h - lo[k], 1e-6)), v = P.length / 3, p = new Uint16Array(v * 3), q = new Int8Array(v * 2);
    for (let i = 0; i < P.length; i++) p[i] = Math.round((P[i] - lo[i % 3]) / ex[i % 3] * 65535);
    for (let i = 0; i < v; i++) { let [x, y, z] = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; z /= s; let u = x, w = y; if (z < 0) { u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); w = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); } q[i * 2] = Math.round(u * 127); q[i * 2 + 1] = Math.round(w * 127); }
    return { name, v, f: I.length / 3, lo, ex, p, q, a: null, r: null, y: null, l: null, i: v > 65535 ? new Uint32Array(I) : new Uint16Array(I), center: lo.map((l, k) => l + ex[k] / 2) };
  };

  /* ---------- formes simples ---------- */
  // boîte aux arêtes arrondies
  E.boite = (name, c, d, r, n = 5) => {
    const P = [], N = [], I = [], q = [d[0] / 2 - r, d[1] / 2 - r, d[2] / 2 - r], m = 2 * n; // sphère étirée, une grille par huitième
    const pt = (i, j) => { const a = i / m * Math.PI, b = j / (2 * m) * 2 * Math.PI, v = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; return v; };
    const L = []; for (let i = 0; i <= m; i++) { L.push([i, i < n ? 1 : i > n ? -1 : 1]); if (i === n) L.push([i, -1]); } const K = []; for (let j = 0; j < 2 * m; j++) { const e = j % n; if (e === 0) { K.push([j, -1]); } K.push([j, 1]); }
    const sg = (j, o) => { const w = (j + (o < 0 ? -.5 : .5)) / (2 * m) * 2 * Math.PI; return [Math.sign(Math.cos(w)), Math.sign(Math.sin(w))]; };
    for (const [i, sy] of L) for (const [j, o] of K) { const v = pt(i, j), [sx, sz] = sg(j, o); P.push(c[0] + v[0] * r + sx * q[0], c[1] + v[1] * r + sy * q[1], c[2] + v[2] * r + sz * q[2]); N.push(...v); }
    const w = K.length; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < w; j++) { const a = i * w + j, b = i * w + (j + 1) % w; I.push(a, b, b + w, a, b + w, a + w); }
    const cap = (row, sy) => { const c0 = P.length / 3; P.push(c[0], c[1] + sy * (q[1] + r), c[2]); N.push(0, sy, 0); for (let j = 0; j < w; j++) { const a = row * w + j, b = row * w + (j + 1) % w; sy > 0 ? I.push(c0, b, a) : I.push(c0, a, b); } }; cap(0, 1); cap(L.length - 1, -1); return E.fromFloat(name, P, N, I);
  };
  // solide de révolution autour de y : profil [[rayon, hauteur], …]
  E.tour = (name, pr, k = 24) => { const P = [], N = [], I = []; for (let i = 0; i < pr.length; i++) { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(pr.length - 1, i + 1)], n2 = norm([-(b[1] - a[1]), b[0] - a[0], 0]); for (let j = 0; j <= k; j++) { const t = j / k * 6.28318; P.push(pr[i][0] * Math.cos(t), pr[i][1], pr[i][0] * Math.sin(t)); N.push(-n2[0] * -1 * -1 * Math.cos(t), -n2[1], -n2[0] * Math.sin(t)); } } const w = k + 1; for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < k; j++) { const a = i * w + j; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } return E.fromFloat(name, P, N, I); };
  // plusieurs morceaux en un seul maillage
  E.joint = (name, L) => { const P = [], N = [], I = []; for (const m of L) { const o = P.length / 3; P.push(...m.P); N.push(...m.N); for (const i of m.I) I.push(i + o); } return E.fromFloat(name, P, N, I); };

  // plaques : contours fermés [[x, z], …] étoilés autour de leur centre, épaisseur de y0 à y1, bord adouci b
  E.lisse = (L, n = 2) => { for (let t = 0; t < n; t++) { const R = []; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; R.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } L = R; } return L; };
  E.plaque = (name, C, y0, y1, b = .02) => {
    const P = [], N = [], I = []; for (let L of C) {
      let A = 0; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; A += p[0] * q[1] - q[0] * p[1]; } if (A < 0) L = L.slice().reverse(); const n = L.length, c = L.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]), nr = L.map((p, i) => { const a = L[(i + n - 1) % n], q = L[(i + 1) % n], d = [q[0] - a[0], q[1] - a[1]], l = Math.hypot(...d) || 1; return [d[1] / l, -d[0] / l]; });
      const anneau = (k, y, ny) => { const o = P.length / 3; for (let i = 0; i < n; i++) { P.push(L[i][0] - nr[i][0] * k, y, L[i][1] - nr[i][1] * k); const m = Math.sqrt(1 - ny * ny); N.push(nr[i][0] * m, ny, nr[i][1] * m); } return o; }, joint = (a, d) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(a + i, d + i, a + j, a + j, d + i, d + j); } };
      const r0 = anneau(0, y0, 0), r1 = anneau(0, y1 - b, .05), r2 = anneau(b * .35, y1 - b * .35, .7), r3 = anneau(b, y1, .98); joint(r0, r1); joint(r1, r2); joint(r2, r3); const h = P.length / 3; P.push(c[0], y1, c[1]); N.push(0, 1, 0); for (let i = 0; i < n; i++) I.push(h, r3 + (i + 1) % n, r3 + i); const f = P.length / 3; P.push(c[0], y0, c[1]); N.push(0, -1, 0); const g = anneau(0, y0, -.99); for (let i = 0; i < n; i++) I.push(f, g + i, g + (i + 1) % n);
    } return E.fromFloat(name, P, N, I);
  };

  /* ---------- objets ---------- */
  E.ID = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  // op opacité, glass verre, emis lueur, peint force des couleurs, ferme découpe progressive (0 à 1)
  E.Obj = class {
    constructor(name, mesh, o = {}) {
      this.name = name; this.mesh = mesh; this.col = E.hex(o.col || '#cccccc'); this.col2 = E.hex(o.col2 || o.col || '#cccccc'); this.colT = this.col.slice(); this.spec = o.spec ?? .3; this.rim = o.rim ?? 1; this.order = o.order || 0; this.rate = o.rate || 3.4; this.mott = o.mott || 0; this.fil = !!o.fil; this.two = !!o.two; this.libre = !!o.libre; this.peau = o.peau || 0; this.M = E.ID(); this.pal = new Float32Array(24); this.gros = 0; this.masque = 0; this.fade = [-99, -98]; this.lisere = o.lisere ?? 1;
      const z = () => ({ op: 0, glass: 0, emis: [0, 0, 0], peint: 0 }); this.cur = z(); this.tgt = z();
    }
    put(p) { for (const k in p) { const x = p[k]; if (k === 'emis') this.tgt.emis = typeof x === 'string' ? E.hex(x).map(c => c * (p.emisK ?? .3)) : x; else if (k === 'emisK') continue; else if (k === 'col') this.colT = E.hex(x); else if (k === 'fade' || k === 'gros' || k === 'masque') this[k] = x; else this.tgt[k] = x; } }
    snap() { const c = this.cur, t = this.tgt; c.op = t.op; c.glass = t.glass; c.emis = t.emis.slice(); c.peint = t.peint; this.col = this.colT.slice(); }
    step(dt) { const k = 1 - Math.exp(-dt * this.rate), c = this.cur, t = this.tgt; for (const q of ['op', 'glass', 'peint']) { c[q] += (t[q] - c[q]) * k; if (Math.abs(t[q] - c[q]) < .004) c[q] = t[q]; } for (let i = 0; i < 3; i++) { c.emis[i] += (t.emis[i] - c.emis[i]) * k; this.col[i] += (this.colT[i] - this.col[i]) * k; } }
  };

  /* ---------- shaders ---------- */
  const NJ = 45, HEAD = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aQ; layout(location=2) in float aA; layout(location=3) in vec4 aC; layout(location=4) in vec4 aD; layout(location=5) in float aK; layout(location=6) in float aI; layout(location=7) in uvec4 aJ; layout(location=8) in vec4 aW;
uniform mat4 uVP; uniform vec3 uLo,uEx; uniform vec4 uM[3]; uniform vec4 uJ[${NJ * 3}]; uniform int uSk,uKi; uniform float uGros; uniform vec4 uBo[2]; uniform vec3 uBd[2]; uniform vec4 uBa[4];
vec3 oct(vec2 e){ vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
// battement : ventricules (1), oreillettes (2), vaisseaux (3). uBa : base + longueur, axe + systole globale, (systole, oreillette, torsion, descente), centre de l'oreillette
vec3 bat(vec3 m,inout vec3 n,float c){ vec3 u=uBa[1].xyz,r=m-uBa[0].xyz; float L=uBa[0].w,t=dot(r,u),x=t/L,sg=uBa[1].w,de=uBa[2].w*L*sg;
  if(uKi==1){ vec3 q=r-u*t; float y=clamp(x,0.,1.15),s=uBa[2].x*c,k=1.-s*(.035+.145*smoothstep(0.,.45,y)),a=uBa[2].z*s*y,ca=cos(a),sa=sin(a); vec3 q2=(q*ca+cross(u,q)*sa)*k; n=normalize(n*ca+cross(u,n)*sa); return uBa[0].xyz+u*(t+de*(1.-clamp(y,0.,1.)))+q2; }
  if(uKi==2){ float g=smoothstep(-.75,.05,x); vec3 q=uBa[3].xyz+(m-uBa[3].xyz)*(1.-.085*uBa[2].y*(1.-.6*g)); vec3 e=q-uBa[0].xyz; e-=u*dot(e,u); return q+u*de*g-e*.035*uBa[2].x*g; }
  return m+u*de*smoothstep(-.7,.0,x); }
void place(out vec3 w,out vec3 nn,out vec3 m){ vec3 n=oct(aQ); m=uLo+aP*uEx+n*uGros; vec3 q=m; for(int i=0;i<2;i++){ vec3 d=m-uBo[i].xyz; q+=uBd[i]*exp(-dot(d,d)*uBo[i].w); } if(uKi>0) q=bat(q,n,aK*2.-1.);
  vec4 A,B,C; if(uSk==1){ A=B=C=vec4(0.); for(int i=0;i<4;i++){ int k=int(aJ[i])*3; float g=aW[i]; A+=uJ[k]*g; B+=uJ[k+1]*g; C+=uJ[k+2]*g; } float s=1./max(.01,aW.x+aW.y+aW.z+aW.w); A*=s; B*=s; C*=s; } else { A=uM[0]; B=uM[1]; C=uM[2]; }
  vec4 h=vec4(q,1.); w=vec3(dot(A,h),dot(B,h),dot(C,h)); nn=vec3(dot(A.xyz,n),dot(B.xyz,n),dot(C.xyz,n)); }
`;
  const VS = HEAD + `out vec3 vW,vN,vM; out float vA,vK; out vec4 vC,vD; void main(){ place(vW,vN,vM); vA=aA; vK=aK; vC=aC; vD=aD; gl_Position=uVP*vec4(vW,1.); }`;
  const NOISE = `float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
  const LIGHT = `uniform vec3 uCam,uKey,uFill,uRim;
vec3 shade(vec3 base,vec3 N,vec3 V,float occ,float spec,float rimK,float sss){
  float nl=dot(N,uKey),wrap=clamp((nl+.45)/1.45,0.,1.),fil=.5+.5*dot(N,uFill); vec3 H=normalize(uKey+V); float nh=max(dot(N,H),0.);
  float sp=(pow(nh,48.)*.9+pow(nh,12.)*.22)*spec*occ; float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 c=base*(vec3(.17,.16,.2)+vec3(1.02,.96,.9)*wrap*wrap*1.05+vec3(.2,.23,.3)*fil); c+=base*vec3(.32,.05,.03)*pow(wrap*(1.-wrap)*4.,1.5)*(.35+.10*sss); c*=mix(.42,1.,occ);
  return c+vec3(1.,.95,.9)*sp+uRim*fr*.42*rimK*occ*mix(1.,smoothstep(.35,.95,occ),sss); }
vec3 tone(vec3 c){ c=1.-exp(-c*1.5); float l=dot(c,vec3(.3,.59,.11)); return max(mix(vec3(l),c,1.16),0.); }
`;
  const FS = `#version 300 es
precision highp float; precision highp int;
in vec3 vW,vN,vM; in float vA,vK; in vec4 vC,vD; out vec4 o;
uniform vec3 uCol,uCol2,uEmis,uPal[8]; uniform float uOp,uGlass,uSpec,uRimK,uMott,uPe,uMasque,uPeau,uLis,uGras; uniform vec2 uFade; uniform int uFil;
` + NOISE + LIGHT + `
void main(){
  vec3 N=normalize(vN),V=normalize(uCam-vW); float occ=pow(vA,.85);
  if(uPeau>.5&&uGlass<.01){ vec3 g=cross(dFdx(vW),dFdy(vW)); g/=max(length(g),1e-9); float gv=dot(g,V); if(gv<0.){ g=-g; gv=-gv; } float k=smoothstep(.12,.45,gv-dot(N,V)); N=normalize(mix(N,g,k)); occ=mix(occ,min(occ,.8),k); } // peau étirée sous le bras : la vraie surface donne la lumière
  if(dot(N,V)<0.) N=-N;
  if(uFil==1){ if(vC.a<.02) discard; vec3 b=vC.rgb/vC.a; vec3 c=shade(b,N,V,1.,uSpec,uRimK,0.)+b*.10+uEmis; float a=uOp*vC.a; c=tone(c); o=vec4(c*a,a); return; }
  vec3 base=mix(uCol2,uCol,smoothstep(.05,.85,occ)); if(uMott>0.){ float n=vn(vM*3.1)*.5+vn(vM*9.)*.5; base*=1.+uMott*(n-.5); }
  if(uGras>.5){ float g=clamp(vD.w*(.75+.7*vn(vM*26.)),0.,1.); base=mix(base,vec3(.90,.70,.42)*(.55+.45*occ),g*.8); } // graisse autour des artères
  vec3 glow=vec3(0.); float kp=0.;
  if(uPe>.003){ float b1=0.,b2=0.,s=0.; vec3 c1=vec3(0.),c2=vec3(0.); for(int i=0;i<8;i++){ float v=i<4?vC[i]:vD[i-4]; if(uGras>.5&&i==7) v=0.; s+=v; if(v>b1){ b2=b1; c2=c1; b1=v; c1=uPal[i]; } else if(v>b2){ b2=v; c2=uPal[i]; } }
    float rien=max(0.,1.-s),e=max(fwidth(b1)*1.2,.02); vec3 c=mix(c2,c1,.5+.5*smoothstep(0.,e,b1-b2)); if(b2<.02) c=c1; kp=smoothstep(-e,e,b1-rien)*uPe; if(uMasque>.5) kp*=smoothstep(.42,.58,vK);
    float li=(1.-smoothstep(e*.8,e*2.2,b1-max(b2,rien)))*uLis; base=mix(base,c*(.62+.38*occ)*(1.-.34*li),kp*.93); glow=c*kp*.09; }
  bool envers=uPeau>.5&&uGlass<.01&&!gl_FrontFacing; if(envers) base=mix(base,uCol2,.55); // l'envers de la peau, au creux de l'aisselle : pas de reflet
  vec3 c=shade(base,N,V,envers?.55:occ,envers?0.:uSpec,envers?0.:uRimK,uPeau)+uEmis+glow; float a=uOp;
  if(uGlass>0.){ float fr=pow(1.-abs(dot(N,V)),2.4),gl=uGlass*(1.-.62*kp); vec3 g=uRim*(.10+1.35*fr)*mix(vec3(1.),uCol*1.3,.55)+uEmis; c=mix(c,g,gl); a=mix(a,uOp*(.045+.85*fr),gl); }
  a*=smoothstep(uFade.x,uFade.y,vW.y); c=tone(c); o=vec4(c*a,a); }`;
  const IVS = HEAD + `uniform float uInf; uniform int uKind; flat out float vI; flat out float vV; void main(){ vec3 w,n,m; place(w,n,m); vec4 p=uVP*vec4(w,1.); if(uKind>0){ w+=n*uInf*p.w; p=uVP*vec4(w,1.); } vI=aI; vV=aC.a; gl_Position=p; }`;
  const IFS = `#version 300 es
precision highp float; precision highp int; flat in float vI,vV; uniform int uKind; uniform float uId; out vec4 o; void main(){ if(uKind==1&&vV<.05) discard; o=uKind>0?vec4(vI/255.,uId/255.,0.,1.):vec4(0.,0.,0.,1.); }`;
  const PVS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol; layout(location=2) in float aSize; uniform mat4 uVP; uniform float uScale; uniform vec3 uEye; out vec4 vCol;
void main(){ vec3 e=uEye-aPos; vec4 p=uVP*vec4(aPos+normalize(e)*min(aSize*.75,.3*length(e)),1.); gl_Position=p; gl_PointSize=clamp(aSize*uScale/max(p.w,.05),1.,300.); vCol=aCol; }`;
  const PFS = `#version 300 es
precision mediump float; in vec4 vCol; out vec4 o; void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d)*4.; if(r>1.) discard; float a=(exp(-r*5.)*.85+exp(-r*1.6)*.25-.05)*vCol.a; o=vec4(vCol.rgb*max(a,0.),0.); }`;
  const BVS = `#version 300 es
out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.-1.,.9999,1.); }`;
  const BFS = `#version 300 es
precision highp float; in vec2 vUv; uniform vec2 uAsp,uC; uniform vec3 uA,uB,uD; out vec4 o;
void main(){ vec2 q=(vUv-uC)*uAsp; float r=length(q); vec3 c=mix(uA,uB,smoothstep(0.,.78,r)); c=mix(c,uD,smoothstep(.5,1.2,r)); float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)/255.; o=vec4(c+d,1.); }`;

  E.Renderer = class {
    constructor(cv, keep) {
      const gl = cv.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: !!keep, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
      this.gl = gl; this.cv = cv; const G = ['uVP', 'uLo', 'uEx', 'uM', 'uJ', 'uSk', 'uGros', 'uBo', 'uBd', 'uKi', 'uBa'];
      this.P = this.prog(VS, FS, [...G, 'uCam', 'uKey', 'uFill', 'uRim', 'uCol', 'uCol2', 'uEmis', 'uPal', 'uOp', 'uGlass', 'uSpec', 'uRimK', 'uMott', 'uPe', 'uMasque', 'uPeau', 'uFade', 'uFil', 'uLis', 'uGras']); this.I = this.prog(IVS, IFS, [...G, 'uInf', 'uKind', 'uId']); this.PP = this.prog(PVS, PFS, ['uVP', 'uScale', 'uEye']); this.BP = this.prog(BVS, BFS, ['uAsp', 'uC', 'uA', 'uB', 'uD']);
      this.vao0 = gl.createVertexArray(); this.cap = 6000; this.pP = new Float32Array(this.cap * 3); this.pC = new Float32Array(this.cap * 4); this.pS = new Float32Array(this.cap); this.pn = 0;
      this.pV = gl.createVertexArray(); gl.bindVertexArray(this.pV); this.pb = [3, 4, 1].map((s, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, this.cap * s * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); return b; }); gl.bindVertexArray(null);
      this.bg = [E.hex('#1a2a45'), E.hex('#0b1322'), E.hex('#04070c')]; this.rim = E.hex('#a9cdf7'); this.J = new Float32Array(NJ * 12); this.ba = new Float32Array(16); this.bo = new Float32Array(8); this.bd = new Float32Array(6);
    }
    prog(vs, fs, names) {
      const gl = this.gl, c = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; }, p = gl.createProgram();
      gl.attachShader(p, c(gl.VERTEX_SHADER, vs)); gl.attachShader(p, c(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; names.forEach(n => u[n] = gl.getUniformLocation(p, n)); return { p, u };
    }
    upload(m) {
      if (m.gpu) return; const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao); m.b = {};
      const at = (i, d, n, t, nz, dyn) => { if (!d) { gl.disableVertexAttribArray(i); return; } const b = m.b[i] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(i); if (nz === 'int') gl.vertexAttribIPointer(i, n, t, 0, 0); else gl.vertexAttribPointer(i, n, t, nz, 0, 0); };
      at(0, m.p, 3, gl.UNSIGNED_SHORT, true); at(1, m.q, 2, gl.BYTE, true); at(2, m.a, 1, gl.UNSIGNED_BYTE, true); at(3, m.c, 4, gl.UNSIGNED_BYTE, true, 1); at(4, m.d, 4, gl.UNSIGNED_BYTE, true, 1); at(5, m.k, 1, gl.UNSIGNED_BYTE, true, 1); at(6, m.r, 1, gl.UNSIGNED_BYTE, false); at(7, m.j, 4, gl.UNSIGNED_BYTE, 'int'); at(8, m.w, 4, gl.UNSIGNED_BYTE, true);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null); m.gpu = { vao, n: m.i.length, t: m.i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    }
    // met à jour une donnée par sommet : 'c' et 'd' couleurs (4 octets), 'k' masque (1 octet)
    maj(m, q) { const gl = this.gl, i = { c: 3, d: 4, k: 5 }[q], n = q === 'k' ? 1 : 4; gl.bindVertexArray(m.gpu.vao); if (!m.b[i]) { m.b[i] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.b[i]); gl.bufferData(gl.ARRAY_BUFFER, m[q], gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.UNSIGNED_BYTE, true, 0, 0); } else { gl.bindBuffer(gl.ARRAY_BUFFER, m.b[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m[q]); } gl.bindVertexArray(null); }
    // nouvelle forme d'un petit maillage : positions et normales données en nombres réels, dans la boîte lo/ex du maillage
    forme(m, P, N) { const gl = this.gl, p = m.p, q = m.q, lo = m.lo, ex = m.ex; for (let i = 0; i < P.length; i++) { const k = i % 3, x = (P[i] - lo[k]) / ex[k]; p[i] = x < 0 ? 0 : x > 1 ? 65535 : x * 65535; } for (let i = 0; i < m.v; i++) { let x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; z /= s; let u = x, w = y; if (z < 0) { u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); w = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); } q[i * 2] = Math.round(u * 127); q[i * 2 + 1] = Math.round(w * 127); } gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, m.b[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p); gl.bindBuffer(gl.ARRAY_BUFFER, m.b[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q); }
    point(p, c, a, s) { if (this.pn >= this.cap) return; const i = this.pn++; this.pP.set(p, i * 3); this.pC[i * 4] = c[0]; this.pC[i * 4 + 1] = c[1]; this.pC[i * 4 + 2] = c[2]; this.pC[i * 4 + 3] = a; this.pS[i] = s; }
    geo(u, o) {
      const gl = this.gl, m = o.mesh, sk = m.j ? 1 : 0; gl.uniform3fv(u.uLo, m.lo); gl.uniform3fv(u.uEx, m.ex); gl.uniform1i(u.uSk, sk); if (!sk) { if (m.jt != null) { gl.uniform4fv(u.uM, this.J.subarray(m.jt * 12, m.jt * 12 + 12)); } else gl.uniform4fv(u.uM, o.M); } gl.uniform1f(u.uGros, o.gros); gl.uniform1i(u.uKi, o.ki || 0); if (o.ki) { this.ba.set(o.ctr || [0, 0, 0], 12); gl.uniform4fv(u.uBa, this.ba); }
      if (o.visage) { gl.uniform4fv(u.uBo, this.bo); gl.uniform3fv(u.uBd, this.bd); this.vi = 1; } else if (this.vi !== 0) { gl.uniform3fv(u.uBd, [0, 0, 0, 0, 0, 0]); gl.uniform4fv(u.uBo, [0, 0, 0, 1, 0, 0, 0, 1]); this.vi = 0; }
      gl.bindVertexArray(m.gpu.vao); if (!m.a) gl.vertexAttrib1f(2, 1); if (!m.b[3]) gl.vertexAttrib4f(3, 0, 0, 0, 0); if (!m.b[4]) gl.vertexAttrib4f(4, 0, 0, 0, 0); if (!m.b[5]) gl.vertexAttrib1f(5, o.ki ? 1 : 0); if (!m.r) gl.vertexAttrib1f(6, 0); if (!m.j) { gl.vertexAttribI4ui(7, 0, 0, 0, 0); gl.vertexAttrib4f(8, 1, 0, 0, 0); }
    }
    draw(o, cam) {
      const gl = this.gl, c = o.cur, u = this.P.u; if (this.cp !== this.P) { this.cp = this.P; this.vi = null; gl.useProgram(this.P.p); gl.uniformMatrix4fv(u.uVP, false, cam.VP); gl.uniform3fv(u.uCam, cam.eye); gl.uniform3fv(u.uKey, cam.key); gl.uniform3fv(u.uFill, cam.fill); gl.uniform3fv(u.uRim, this.rim); gl.uniform4fv(u.uJ, this.J); }
      this.geo(u, o); gl.uniform3fv(u.uCol, o.col); gl.uniform3fv(u.uCol2, o.col2); gl.uniform3fv(u.uEmis, c.emis); gl.uniform1f(u.uOp, Math.min(1, c.op)); gl.uniform1f(u.uGlass, c.glass); gl.uniform1f(u.uSpec, o.spec); gl.uniform1f(u.uRimK, o.rim); gl.uniform1f(u.uMott, o.mott); gl.uniform1f(u.uPeau, o.peau); gl.uniform1f(u.uGras, o.gras ? 1 : 0); gl.uniform1i(u.uFil, o.fil ? 1 : 0); gl.uniform2f(u.uFade, o.fade[0], o.fade[1]);
      const pe = o.fil ? 0 : c.peint; gl.uniform1f(u.uPe, pe); if (pe > .003) { gl.uniform3fv(u.uPal, o.pal); gl.uniform1f(u.uMasque, o.masque); gl.uniform1f(u.uLis, o.lisere); }
      gl.drawElements(gl.TRIANGLES, o.mesh.gpu.n, o.mesh.gpu.t, 0);
    }
    render(objs, cam, inc) {
      const gl = this.gl, W = this.cv.width, H = this.cv.height;
      if (inc) { gl.viewport(inc[0], H - inc[1] - inc[3], inc[2], inc[3]); gl.enable(gl.SCISSOR_TEST); gl.scissor(inc[0], H - inc[1] - inc[3], inc[2], inc[3]); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.BP.p); gl.bindVertexArray(this.vao0); const a = W / H; gl.uniform2f(this.BP.u.uAsp, a > 1 ? a : 1, a > 1 ? 1 : 1 / a); gl.uniform2f(this.BP.u.uC, .5, cam.bgY); gl.uniform3fv(this.BP.u.uA, this.bg[0]); gl.uniform3fv(this.BP.u.uB, this.bg[1]); gl.uniform3fv(this.BP.u.uD, this.bg[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.cp = null;
      const vis = objs.filter(o => o.cur.op > .003), full = o => o.cur.op >= .995 && o.cur.glass < .005 && !o.voile, opq = vis.filter(full), tr = vis.filter(o => !full(o)); tr.sort((x, y) => (x.order || 0) - (y.order || 0));
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); opq.forEach(o => { if (o.two) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); this.draw(o, cam); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      tr.forEach(o => {
        if (o.two) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
        if (o.voile) { gl.depthMask(false); this.draw(o, cam); gl.depthMask(true); }
        else if (o.cur.glass > .5) { gl.depthMask(false); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); this.draw(o, cam); gl.cullFace(gl.BACK); this.draw(o, cam); gl.depthMask(true); }
        else { gl.depthMask(true); gl.colorMask(false, false, false, false); this.draw(o, cam); gl.colorMask(true, true, true, true); this.draw(o, cam); } // une seule couche visible
      });
      if (this.pn) { gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.PP.p); gl.uniformMatrix4fv(this.PP.u.uVP, false, cam.VP); gl.uniform3fv(this.PP.u.uEye, cam.eye); gl.uniform1f(this.PP.u.uScale, (inc ? inc[3] : H) * cam.pscale); gl.bindVertexArray(this.pV); [this.pP, this.pC, this.pS].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.pb[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, this.pn * [3, 4, 1][i])); }); gl.drawArrays(gl.POINTS, 0, this.pn); gl.depthMask(true); }
      gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST); this.pn = 0;
    }
    // que touche le doigt ? L : [objet, type] ; type 1 = fil épaissi, 2 = pièce numérotée. ok(objet, numéro) filtre
    pick(L, cam, x, y, W, H, ok, R = 17) {
      const gl = this.gl, n = 2 * R + 1; if (!this.fb) { this.fb = gl.createFramebuffer(); this.ft = gl.createTexture(); this.fd = gl.createRenderbuffer(); }
      if (this.fw !== W || this.fh !== H) { this.fw = W; this.fh = H; gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.bindRenderbuffer(gl.RENDERBUFFER, this.fd); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ft, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.fd); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.max(0, x - R), Math.max(0, H - y - R), n, n); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); this.vi = null;
      const u = this.I.u; gl.useProgram(this.I.p); gl.uniformMatrix4fv(u.uVP, false, cam.VP); gl.uniform4fv(u.uJ, this.J);
      L.forEach(([o, k], i) => { if (o.cur.op < .05 && k !== 0) return; this.geo(u, o); gl.uniform1i(u.uKind, k); gl.uniform1f(u.uInf, k === 1 ? .0032 : 0); gl.uniform1f(u.uId, i + 1); gl.drawElements(gl.TRIANGLES, o.mesh.gpu.n, o.mesh.gpu.t, 0); });
      const B = new Uint8Array(n * n * 4); gl.readPixels(x - R, H - y - R, n, n, gl.RGBA, gl.UNSIGNED_BYTE, B); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
      let best = null, bd = 1e9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = (j * n + i) * 4, id = B[q], ob = B[q + 1]; if (!ob) continue; const o = L[ob - 1][0]; if (ok && !ok(o, id)) continue; const d = (i - R) ** 2 + (j - R) ** 2; if (d < bd && d <= R * R) { bd = d; best = { o, id }; } } return best;
    }
  };
  // caméra orbitale : cible, distance, lacet, tangage (jusqu'à la vue de dessous)
  E.camera = (t, d, yaw, pit, W, H, o = {}) => {
    const cp = Math.cos(pit), sp = Math.sin(pit), cy = Math.cos(yaw), sy = Math.sin(yaw), z = [cp * sy, sp, cp * cy], y = [-sp * sy, cp, -sp * cy], x = cross(y, z), eye = add(t, mul(z, d)), fov = o.fov || .72;
    const top = o.top || 0, bot = o.bot || 0, lft = o.left || 0, rgt = o.right || 0, cyp = top + (H - top - bot) / 2, cxp = lft + (W - lft - rgt) / 2;
    const VP = M.mul(M.persp(fov, W / H, Math.max(.03, d * .012), Math.max(60, d * 3), 1 - 2 * cxp / W, -(1 - 2 * cyp / H)), M.view(eye, x, y, z));
    return { VP, eye, x, y, z, dec: [1 - 2 * cxp / W, -(1 - 2 * cyp / H)], key: norm(add(add(mul(x, -.5), mul(y, .74)), mul(z, .62))), fill: norm(add(add(mul(x, .75), mul(y, -.05)), mul(z, .45))), pscale: .5 / Math.tan(fov / 2), bgY: 1 - cyp / H };
  };
  return E;
})();
