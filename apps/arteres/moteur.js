'use strict';
/* Moteur 3D (WebGL2) : tissus, artères avec flux sanguin, transparences, points lumineux, sélection au doigt.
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
  E.decode = json => {
    const s = atob(json.b64), n = s.length, B = new Uint8Array(n); for (let i = 0; i < n; i++) B[i] = s.charCodeAt(i);
    const out = {};
    for (const m of json.meshes) {
      const sl = k => m[k] ? B.slice(m[k][0], m[k][0] + m[k][1]) : null, o = { name: m.n, v: m.v, f: m.f, lo: m.lo, ex: m.ex };
      o.p = new Uint16Array(sl('p').buffer); o.q = new Int8Array(sl('q').buffer); o.a = sl('a'); o.r = sl('r'); o.b = sl('b'); o.y = sl('y'); o.d = m.d ? new Uint16Array(sl('d').buffer) : null;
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
  // tube lisse le long de points (Catmull-Rom), avec distance en mm pour le flux
  E.tube = (name, pts, r, o = {}) => {
    const k = o.k || 12, seg = o.seg || 14, X = E.courbe(pts, seg), n = X.length, P = [], N = [], I = [], D = []; let T = norm(sub(X[1], X[0])), a = Math.abs(T[1]) < .9 ? [0, 1, 0] : [1, 0, 0], u = norm(cross(T, a)), L = o.d0 || 0;
    for (let i = 0; i < n; i++) {
      if (i) L += len(sub(X[i], X[i - 1])) * 100; T = norm(sub(X[Math.min(n - 1, i + 1)], X[Math.max(0, i - 1)])); u = norm(sub(u, mul(T, dot(u, T)))); const w = cross(T, u), t = i / (n - 1), R = typeof r === 'function' ? r(t) : r;
      for (let j = 0; j < k; j++) { const b = j / k * 6.28318, d = add(mul(u, Math.cos(b)), mul(w, Math.sin(b))); P.push(...add(X[i], mul(d, R))); N.push(...d); D.push(L); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < k; j++) { const p = i * k + j, q = i * k + (j + 1) % k; I.push(p, q, q + k, p, q + k, p + k); }
    const m = E.fromFloat(name, P, N, I); m.d = new Uint16Array(D.map(x => Math.min(65535, Math.round(x * 64)))); m.L = L; return m;
  };
  E.courbe = (p, seg) => { const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let s = 0; s < seg; s++) { const t = s / seg, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } out.push(p[p.length - 1].slice()); return out; };
  E.fromFloat = (name, P, N, I) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < lo[k]) lo[k] = P[i]; if (P[i] > hi[k]) hi[k] = P[i]; }
    const ex = hi.map((h, k) => Math.max(h - lo[k], 1e-6)), v = P.length / 3, p = new Uint16Array(v * 3), q = new Int8Array(v * 2);
    for (let i = 0; i < P.length; i++) p[i] = Math.round((P[i] - lo[i % 3]) / ex[i % 3] * 65535);
    for (let i = 0; i < v; i++) { let [x, y, z] = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; z /= s; let u = x, w = y; if (z < 0) { u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); w = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); } q[i * 2] = Math.round(u * 127); q[i * 2 + 1] = Math.round(w * 127); }
    return { name, v, f: I.length / 3, lo, ex, p, q, a: null, r: null, b: null, d: null, i: new Uint16Array(I), center: lo.map((l, k) => l + ex[k] / 2) };
  };

  /* ---------- objets ---------- */
  E.Obj = class {
    constructor(name, mesh, o = {}) {
      this.name = name; this.mesh = mesh; this.kind = o.kind || 'tissu'; this.col = E.hex(o.col || '#cccccc'); this.col2 = E.hex(o.col2 || o.col || '#cccccc');
      this.spec = o.spec ?? .3; this.rim = o.rim ?? 1; this.order = o.order || 0; this.rate = o.rate || 3.4; this.mott = o.mott || 0; this.grp = o.grp || 'A';
      const z = () => ({ op: 0, glass: 0, emis: [0, 0, 0], off: [0, 0, 0], scl: 1, bord: 0, rot: [0, 0], peint: 0 }); this.cur = z(); this.tgt = z();
      this.T = new Float32Array(64); this.Tt = new Float32Array(64); this.F = new Float32Array(32); this.Ft = new Float32Array(32);
      this.G = new Float32Array(128); this.Gt = new Float32Array(128); this.flow = new Float32Array(32).fill(1); this.flowT = new Float32Array(32).fill(1); this.rev = 1e4; this.revT = 1e4; this.revV = 0; this.min = 0; this.bo = new Float32Array(64).map((x, i) => i & 1 ? 1e4 : 0); this.vis = new Float32Array(32).fill(1); this.visT = new Float32Array(32).fill(1); this.fade = [-99, -98]; this.piv = o.piv || [0, 0, 0]; this.doux = o.doux || 0; this.bordW = 1.6; this.bordC = [1, 1, 1]; this.I3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    }
    mat() { const [a, b] = this.cur.rot; if (!a && !b) { this.I3.set([1, 0, 0, 0, 1, 0, 0, 0, 1]); return this.I3; } const c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), e = Math.sin(b); this.I3.set([c, 0, -s, s * e, d, c * e, s * d, -e, c * d]); return this.I3; }
    put(p) {
      for (const k in p) {
        const x = p[k];
        if (k === 'ter') { this.Tt.fill(0); this.terAdd(x); } else if (k === 'terAdd') this.terAdd(x);
        else if (k === 'fon') { this.Ft.fill(0); this.fonAdd(x); } else if (k === 'fonAdd') this.fonAdd(x);
        else if (k === 'g') { this.Gt.fill(0); this.gAdd(x); } else if (k === 'gAdd') this.gAdd(x);
        else if (k === 'flux') { this.flowT.fill(1); for (const g in x) this.flowT[+g] = x[g]; }
        else if (k === 'vis') { this.visT.fill(1); for (const g in x) if (g !== 'reste') this.visT[+g] = x[g]; if (x.reste != null) for (let i = 0; i < 32; i++) if (x[i] == null) this.visT[i] = x.reste; }
        else if (k === 'bornes') { for (let i = 0; i < 32; i++) { const b = x[i] || [0, 1e4]; this.bo[i * 2] = b[0]; this.bo[i * 2 + 1] = b[1]; } }
        else if (k === 'min') this.min = x; else if (k === 'fade') this.fade = x; else if (k === 'bordW') this.bordW = x; else if (k === 'bordC') this.bordC = E.hex(x); else if (k === 'piv') this.piv = x;
        else if (k === 'emis') this.tgt.emis = typeof x === 'string' ? E.hex(x).map(c => c * (p.emisK ?? .3)) : x;
        else if (k === 'emisK') continue;
        else if (k === 'rev') { this.revT = x; if (p.revV) this.revV = p.revV; else this.rev = x; } else if (k === 'rev0') this.rev = x; else if (k === 'revV') this.revV = x;
        else if (k === 'col') this.col = E.hex(x);
        else this.tgt[k] = x;
      }
    }
    // territoires : {1:['#hex',alpha]} ; clé '3G' / '3D' pour un seul côté ; alpha négatif = ischémie
    terAdd(t) { for (const r in t) { const c = [...E.hex(t[r][0]), t[r][1]], n = parseInt(r), s = String(r).slice(-1); if (s !== 'D') this.Tt.set(c, n * 4); if (s !== 'G') this.Tt.set(c, (n + 8) * 4); } }
    fonAdd(t) { for (const r in t) this.Ft.set([...E.hex(t[r][0]), t[r][1]], (+r) * 4); }
    gAdd(t) { for (const r in t) this.Gt.set([...E.hex(t[r][0]), t[r][1]], (+r) * 4); }
    snap() { const c = this.cur, t = this.tgt; c.op = t.op; c.glass = t.glass; c.bord = t.bord; c.emis = t.emis.slice(); c.off = t.off.slice(); c.scl = t.scl; c.rot = t.rot.slice(); c.peint = t.peint; this.T.set(this.Tt); this.F.set(this.Ft); this.G.set(this.Gt); this.flow.set(this.flowT); this.vis.set(this.visT); this.rev = this.revT; }
    step(dt) {
      const k = 1 - Math.exp(-dt * this.rate), c = this.cur, t = this.tgt; c.op += (t.op - c.op) * k; c.glass += (t.glass - c.glass) * k; c.bord += (t.bord - c.bord) * k; c.scl += (t.scl - c.scl) * k; c.rot[0] += (t.rot[0] - c.rot[0]) * k; c.rot[1] += (t.rot[1] - c.rot[1]) * k; c.peint += (t.peint - c.peint) * k;
      if (t.op === 0 && c.op < .004) c.op = 0; if (t.op === 1 && c.op > .996) c.op = 1; if (t.glass === 0 && c.glass < .004) c.glass = 0;
      for (let i = 0; i < 3; i++) { c.emis[i] += (t.emis[i] - c.emis[i]) * k; c.off[i] += (t.off[i] - c.off[i]) * k; }
      const kk = 1 - Math.exp(-dt * 1.5);
      for (let i = 0; i < 64; i += 4) { // la couleur suit d'emblée, l'intensité progresse
        const at = this.Tt[i + 3], a = this.T[i + 3]; if (at !== 0) { for (let j = 0; j < 3; j++) this.T[i + j] = Math.abs(a) < .02 ? this.Tt[i + j] : this.T[i + j] + (this.Tt[i + j] - this.T[i + j]) * k; }
        if (at < 0) { const from = a > 0 ? 0 : a; this.T[i + 3] = Math.max(at, from - dt * .42); } else this.T[i + 3] = a + (at - a) * kk * 1.6;
      }
      for (let i = 0; i < 32; i += 4) { if (this.Ft[i + 3] > 0) for (let j = 0; j < 3; j++) this.F[i + j] = this.F[i + 3] < .02 ? this.Ft[i + j] : this.F[i + j] + (this.Ft[i + j] - this.F[i + j]) * k; this.F[i + 3] += (this.Ft[i + 3] - this.F[i + 3]) * k; }
      for (let i = 0; i < 128; i += 4) { if (this.Gt[i + 3] > 0) for (let j = 0; j < 3; j++) this.G[i + j] = this.G[i + 3] < .02 ? this.Gt[i + j] : this.G[i + j] + (this.Gt[i + j] - this.G[i + j]) * k; this.G[i + 3] += (this.Gt[i + 3] - this.G[i + 3]) * k; }
      for (let i = 0; i < 32; i++) { this.flow[i] += (this.flowT[i] - this.flow[i]) * kk; const d = this.visT[i] - this.vis[i]; this.vis[i] = Math.abs(d) < .02 ? this.visT[i] : this.vis[i] + d * Math.min(1, k * 2.2); }
      if (this.rev !== this.revT) { const v = (this.revV || 400) * dt; this.rev = Math.abs(this.revT - this.rev) <= v ? this.revT : this.rev + Math.sign(this.revT - this.rev) * v; }
    }
  };

  /* ---------- shaders ---------- */
  const HEAD = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec2 aQ; layout(location=2) in float aA; layout(location=3) in float aR; layout(location=4) in float aB; layout(location=5) in float aD;
uniform mat4 uVP; uniform vec3 uLo,uEx,uOff,uPiv; uniform float uScl; uniform mat3 uRot;
vec3 pos(vec3 m){ return uRot*((m-uPiv)*uScl)+uPiv+uOff; }
vec3 oct(vec2 e){ vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
`;
  const VS = HEAD + `layout(location=6) in vec4 aC; out vec4 vC;
uniform vec4 uT[16]; uniform vec4 uF[8]; uniform float uSide;
out vec3 vW,vN,vM; out float vA,vB; out vec4 vT0,vF;
void main(){ vC=aC; vec3 m=uLo+aP*uEx; vM=m; vW=pos(m); vN=uRot*oct(aQ); vA=aA; vB=aB*31.875; int r=int(aR+.5); int t=r&7; if(uSide>.5?(r>7):(m.x<0.)) t+=8; vT0=uT[t]; vF=uSide>.5?vec4(0.):uF[r>>3]; gl_Position=uVP*vec4(vW,1.); }`;
  const NOISE = `float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
  const LIGHT = `uniform vec3 uCam,uKey,uFill,uRim;
vec3 shade(vec3 base,vec3 N,vec3 V,float occ,float spec,float rimK){
  float nl=dot(N,uKey),wrap=clamp((nl+.45)/1.45,0.,1.),fil=.5+.5*dot(N,uFill); vec3 H=normalize(uKey+V); float nh=max(dot(N,H),0.);
  float sp=(pow(nh,48.)*.9+pow(nh,12.)*.22)*spec*occ; float fr=pow(1.-clamp(dot(N,V),0.,1.),3.);
  vec3 c=base*(vec3(.17,.16,.2)+vec3(1.02,.96,.9)*wrap*wrap*1.05+vec3(.2,.23,.3)*fil); c+=base*vec3(.32,.05,.03)*pow(wrap*(1.-wrap)*4.,1.5)*.5; c*=mix(.42,1.,occ);
  return c+vec3(1.,.95,.9)*sp+uRim*fr*.42*rimK*occ; }
vec3 tone(vec3 c){ c=1.-exp(-c*1.5); float l=dot(c,vec3(.3,.59,.11)); return max(mix(vec3(l),c,1.16),0.); }
`;
  const FS = `#version 300 es
precision highp float;
in vec3 vW,vN,vM; in float vA,vB; in vec4 vT0,vF,vC; uniform float uPe; out vec4 o;
uniform vec3 uCol,uCol2,uEmis; uniform float uOp,uGlass,uSpec,uRimK,uMott,uBord,uTime,uHasA,uDoux,uBordW; uniform vec2 uFade; uniform vec3 uBordC;
#ifdef COUPE
uniform vec3 uCap; uniform vec4 uCut; uniform mat4 uVP; // plan (normale, position), couleur de la tranche
#endif
` + NOISE + LIGHT + `
void main(){
#ifdef COUPE
  if(dot(vW,uCut.xyz)>uCut.w) discard; gl_FragDepth=gl_FragCoord.z;
  if(!gl_FrontFacing){ vec3 d=vW-uCam; vec4 q=uVP*vec4(uCam+d*((uCut.w-dot(uCam,uCut.xyz))/dot(d,uCut.xyz)),1.); gl_FragDepth=q.z/q.w*.5+.5; float k=vC.a*uPe; o=vec4(mix(uCap,vC.rgb/max(vC.a,.01),k)*uOp,uOp); return; }
#endif
  vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=normalize(N-2.*dot(N,V)*V);
  float occ=uHasA>.5?pow(vA,.8):1.; vec3 base=mix(uCol2,uCol,smoothstep(.05,.85,occ));
  if(uMott>0.){ float n=vn(vM*38.)*.6+vn(vM*90.)*.4; base*=1.+uMott*(n-.5); }
  vec3 glow=vec3(0.); vec4 vT=vT0; if(uDoux>0.) vT.a*=smoothstep(0.,uDoux,vB);
  if(vF.a>.001){ base=mix(base,vF.rgb*(.6+.4*occ),vF.a*.92); glow+=vF.rgb*vF.a*.10; }
  float kc=vC.a*uPe; if(kc>.004){ vec3 cc=vC.rgb/max(vC.a,.01); base=mix(base,cc*(.62+.38*occ),kc*.94); glow+=cc*kc*.10; }
  if(vT.a>.001){ base=mix(base,vT.rgb*(.58+.42*occ),vT.a); glow+=vT.rgb*vT.a*.08; }
  else if(vT.a<-.001){ float n=vn(vM*7.+3.)*.62+vn(vM*19.+9.)*.38; float k=-vT.a*1.3-.12; float m=smoothstep(n-.10,n+.10,k),e=smoothstep(n-.34,n-.05,k)*(1.-m);
    base=mix(base,vec3(.93,.52,.30)*(.55+.45*occ),e*.62); base=mix(base,vT.rgb*(.5+.5*occ),m*.94); glow+=vec3(1.,.36,.12)*e*.07; }
  if(uBord>0.){ float n=uBordW>3.?(vn(vM*11.)-.5)*uBordW*.7:0.; float e=1.-smoothstep(uBordW*.72,uBordW,vB+n),pn=uBordW>3.?(1.-smoothstep(uBordW*.9,uBordW*1.5,vB+n))*(1.-e):0.; base=mix(base,vec3(.93,.52,.30)*(.55+.45*occ),pn*.7*uBord); base=mix(base,uBordC*(.55+.45*occ),e*uBord); }
  vec3 c=shade(base,N,V,occ,uSpec,uRimK)+uEmis+glow; float a=uOp;
  if(uGlass>0.){ float fr=pow(1.-abs(dot(N,V)),2.4),gl=uGlass*(1.-.72*min(1.,abs(vT.a))); vec3 g=uRim*(.10+1.35*fr)*mix(vec3(1.),uCol*1.3,.55)+uEmis; c=mix(c,g,gl); a=mix(a,uOp*(.045+.85*fr),gl); }
  a*=smoothstep(uFade.x,uFade.y,vW.y); c=tone(c); o=vec4(c*a,a); }`;
  const AVS = HEAD + `uniform vec4 uG[32]; uniform float uFl[32],uVi[32]; uniform vec2 uBo[32]; uniform float uGros;
out vec3 vW,vN; out float vD,vFl,vV; out vec4 vG; flat out vec2 vBo;
void main(){ vec3 n=oct(aQ); vec3 m=uLo+aP*uEx+n*uGros; vW=pos(m); vN=uRot*n; vD=aD*1023.98; int r=int(aR+.5); vG=uG[r]; vFl=uFl[r]; vV=uVi[r]; vBo=uBo[r]; gl_Position=uVP*vec4(vW,1.); }`;
  const AFS = `#version 300 es
precision highp float;
in vec3 vW,vN; in float vD,vFl,vV; in vec4 vG; flat in vec2 vBo; out vec4 o;
uniform vec3 uCol,uEmis; uniform float uOp,uSpec,uRimK,uTime,uRev,uFlux,uMin;
float ha(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
` + LIGHT + `
void main(){ if(vD>uRev||vD<uMin||vD<vBo.x||vD>vBo.y||vV<.999&&ha(gl_FragCoord.xy)>=vV) discard;
  vec3 N=normalize(vN),V=normalize(uCam-vW); if(dot(N,V)<0.) N=normalize(N-2.*dot(N,V)*V);
  vec3 dead=vec3(.20,.10,.17); vec3 base=mix(dead,uCol,vFl); base=mix(base,vG.rgb,vG.a); if(!gl_FrontFacing) base*=.22;
  float ph=fract(vD/62.-uTime*1.05), w=exp(-ph*ph*42.)+exp(-(ph-1.)*(ph-1.)*160.);
  vec3 c=shade(base,N,V,1.,uSpec*(.35+.65*vFl),uRimK); c+=(mix(vec3(1.,.36,.26),vG.rgb+.25,vG.a))*w*vFl*uFlux*.62; c+=uEmis+vG.rgb*vG.a*.16;
  if(uRev<9000.){ float e=1.-smoothstep(0.,9.,uRev-vD); c+=vec3(1.,.62,.45)*e*1.4; }
  c=tone(c); o=vec4(c*uOp,uOp); }`;
  const IVS = HEAD + `uniform float uInf,uKind,uMin; uniform float uVi[32]; uniform vec2 uBo[32]; flat out float vI; out float vD; flat out vec2 vBo;
void main(){ int r=int(aR+.5); vD=uKind>.5?aD*1023.98:1.; vBo=uKind>.5?(uVi[r]<.5?vec2(9e3,0.):vec2(max(uMin,uBo[r].x),uBo[r].y)):vec2(0.,2.); vec3 m=uLo+aP*uEx; vec3 w=pos(m); vec4 p=uVP*vec4(w,1.); if(uKind>.5){ w+=uRot*oct(aQ)*uInf*p.w; p=uVP*vec4(w,1.);} vI=aR; gl_Position=p; }`;
  const IFS = `#version 300 es
precision highp float; flat in float vI; in float vD; flat in vec2 vBo; uniform float uKind,uId; out vec4 o; void main(){ if(vD<vBo.x||vD>vBo.y) discard; o=uKind>.5?vec4((vI+uId)/255.,0.,0.,1.):vec4(0.,0.,0.,1.); }`;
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
      const gl = cv.getContext('webgl2', { antialias: true, alpha: false, stencil: true, preserveDrawingBuffer: !!keep, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2');
      this.gl = gl; this.cv = cv; const mk = (v, f, n) => this.prog(v, f, n), L = ['uCam', 'uKey', 'uFill', 'uRim'], G = ['uVP', 'uLo', 'uEx', 'uOff', 'uScl', 'uPiv', 'uRot'];
      const PU = [...G, ...L, 'uT', 'uF', 'uSide', 'uCol', 'uCol2', 'uEmis', 'uOp', 'uGlass', 'uSpec', 'uRimK', 'uMott', 'uBord', 'uTime', 'uHasA', 'uFade', 'uDoux', 'uBordW', 'uBordC', 'uPe']; this.P = mk(VS, FS, PU); this.mkCoupe = () => mk(VS, FS.replace('#version 300 es', '#version 300 es\n#define COUPE'), [...PU, 'uCut', 'uCap']);
      this.A = mk(AVS, AFS, [...G, ...L, 'uG', 'uFl', 'uGros', 'uCol', 'uEmis', 'uOp', 'uSpec', 'uRimK', 'uTime', 'uRev', 'uFlux', 'uMin', 'uVi', 'uBo']);
      this.I = mk(IVS, IFS, [...G, 'uInf', 'uKind', 'uId', 'uMin', 'uVi', 'uBo']); this.PP = mk(PVS, PFS, ['uVP', 'uScale', 'uEye']); this.BP = mk(BVS, BFS, ['uAsp', 'uC', 'uA', 'uB', 'uD']);
      this.vao0 = gl.createVertexArray(); this.cap = 6000; this.pP = new Float32Array(this.cap * 3); this.pC = new Float32Array(this.cap * 4); this.pS = new Float32Array(this.cap); this.pn = 0;
      this.pV = gl.createVertexArray(); gl.bindVertexArray(this.pV); this.pb = [3, 4, 1].map((s, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, this.cap * s * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0); return b; }); gl.bindVertexArray(null);
      this.bg = [E.hex('#16243c'), E.hex('#0a111e'), E.hex('#04070c')]; this.rim = E.hex('#a9cdf7'); this.flux = 1; this.gros = 0; this.coupe = null;
    }
    prog(vs, fs, names) {
      const gl = this.gl, c = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; }, p = gl.createProgram();
      gl.attachShader(p, c(gl.VERTEX_SHADER, vs)); gl.attachShader(p, c(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; names.forEach(n => u[n] = gl.getUniformLocation(p, n)); return { p, u };
    }
    upload(m) {
      if (m.gpu) return; const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      const at = (i, d, n, t, nz, def) => { if (!d) { gl.disableVertexAttribArray(i); gl.vertexAttrib1f(i, def); return; } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, nz, 0, 0); };
      at(0, m.p, 3, gl.UNSIGNED_SHORT, true); at(1, m.q, 2, gl.BYTE, true); at(2, m.a, 1, gl.UNSIGNED_BYTE, true, 1); at(3, m.r, 1, gl.UNSIGNED_BYTE, false, 0); at(4, m.b, 1, gl.UNSIGNED_BYTE, true, 1); at(5, m.d, 1, gl.UNSIGNED_SHORT, true, 0);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null);
      m.gpu = { vao, n: m.i.length, t: m.i instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    }
    // couleur propre à chaque sommet (zones du cerveau), prémultipliée
    peindre(m, d) { const gl = this.gl; gl.bindVertexArray(m.gpu.vao); if (!m.c) { m.c = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.c); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.UNSIGNED_BYTE, true, 0, 0); } gl.bindBuffer(gl.ARRAY_BUFFER, m.c); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); }
    point(p, c, a, s) { if (this.pn >= this.cap) return; const i = this.pn++; this.pP.set(p, i * 3); this.pC[i * 4] = c[0]; this.pC[i * 4 + 1] = c[1]; this.pC[i * 4 + 2] = c[2]; this.pC[i * 4 + 3] = a; this.pS[i] = s; }
    geo(u, o, cam) { const gl = this.gl, m = o.mesh; gl.uniform3fv(u.uLo, m.lo); gl.uniform3fv(u.uEx, m.ex); gl.uniform3fv(u.uOff, o.cur.off); gl.uniform1f(u.uScl, o.cur.scl); gl.uniform3fv(u.uPiv, o.piv); gl.uniformMatrix3fv(u.uRot, false, o.mat()); gl.bindVertexArray(m.gpu.vao); if (!m.a) gl.vertexAttrib1f(2, 1); if (!m.r) gl.vertexAttrib1f(3, 0); if (!m.b) gl.vertexAttrib1f(4, 1); if (!m.d) gl.vertexAttrib1f(5, 0); }
    draw(o, cam, t) {
      const gl = this.gl, c = o.cur, art = o.kind === 'artere', tr = this.coupe && !this.inc && o.cap; if (tr && !this.PC) this.PC = this.mkCoupe(); const P = art ? this.A : tr ? this.PC : this.P, u = P.u;
      if (this.cp !== P) { this.cp = P; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, cam.VP); gl.uniform3fv(u.uCam, cam.eye); gl.uniform3fv(u.uKey, cam.key); gl.uniform3fv(u.uFill, cam.fill); gl.uniform3fv(u.uRim, this.rim); gl.uniform1f(u.uTime, t); }
      this.geo(u, o); gl.uniform3fv(u.uCol, o.col); gl.uniform3fv(u.uEmis, c.emis); gl.uniform1f(u.uOp, Math.min(1, c.op)); gl.uniform1f(u.uSpec, o.spec); gl.uniform1f(u.uRimK, o.rim);
      if (art) { gl.uniform4fv(u.uG, o.G); gl.uniform1fv(u.uFl, o.flow); gl.uniform1f(u.uRev, o.rev); gl.uniform1f(u.uMin, o.min); gl.uniform1fv(u.uVi, o.vis); gl.uniform2fv(u.uBo, o.bo); gl.uniform1f(u.uFlux, this.flux * (o.mesh.d ? 1 : 0)); gl.uniform1f(u.uGros, this.gros); }
      else { gl.uniform4fv(u.uT, o.T); gl.uniform4fv(u.uF, o.F); gl.uniform1f(u.uSide, o.sided ? 1 : 0); gl.uniform3fv(u.uCol2, o.col2); gl.uniform1f(u.uGlass, c.glass); gl.uniform1f(u.uMott, o.mott); gl.uniform1f(u.uBord, c.bord); gl.uniform1f(u.uHasA, o.mesh.a ? 1 : 0); gl.uniform2f(u.uFade, o.fade[0], o.fade[1]); gl.uniform1f(u.uDoux, o.doux); gl.uniform1f(u.uPe, o.mesh.c ? c.peint : 0); if (!o.mesh.c) gl.vertexAttrib4f(6, 0, 0, 0, 0); gl.uniform1f(u.uBordW, o.bordW); gl.uniform3fv(u.uBordC, o.bordC); if (tr) { gl.uniform4fv(u.uCut, this.coupe); gl.uniform3fv(u.uCap, o.cap); } }
      gl.drawElements(gl.TRIANGLES, o.mesh.gpu.n, o.mesh.gpu.t, 0);
    }
    render(objs, cam, t, inc) {
      const gl = this.gl, W = this.cv.width, H = this.cv.height; if (inc) { gl.viewport(inc[0], H - inc[1] - inc[3], inc[2], inc[3]); gl.enable(gl.SCISSOR_TEST); gl.scissor(inc[0], H - inc[1] - inc[3], inc[2], inc[3]); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(this.BP.p); gl.bindVertexArray(this.vao0); const a = W / H; gl.uniform2f(this.BP.u.uAsp, a > 1 ? a : 1, a > 1 ? 1 : 1 / a); gl.uniform2f(this.BP.u.uC, .5, cam.bgY); gl.uniform3fv(this.BP.u.uA, this.bg[0]); gl.uniform3fv(this.BP.u.uB, this.bg[1]); gl.uniform3fv(this.BP.u.uD, this.bg[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.cp = null; this.inc = !!inc;
      let vis = objs.filter(o => o.cur.op > .003); if (this.coupe && !inc) { this.tranche(vis.filter(o => o.cap), cam, t); vis = vis.filter(o => !o.cap); this.cp = null; }
      const full = o => o.cur.op >= .995 && o.cur.glass < .005, opq = vis.filter(full), tr = vis.filter(o => !full(o));
      tr.forEach(o => o._d = len(sub(cam.eye, add(o.mesh.center, o.cur.off))) - o.order * .05); tr.sort((x, y) => y._d - x._d);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); opq.forEach(o => { if (o.two) gl.disable(gl.CULL_FACE); else gl.enable(gl.CULL_FACE); this.draw(o, cam, t); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE);
      tr.forEach(o => {
        if (o.cur.glass > .5) { gl.depthMask(false); gl.cullFace(gl.FRONT); this.draw(o, cam, t); gl.cullFace(gl.BACK); this.draw(o, cam, t); gl.depthMask(true); }
        else { gl.depthMask(true); gl.colorMask(false, false, false, false); this.draw(o, cam, t); gl.colorMask(true, true, true, true); this.draw(o, cam, t); } // pré-passe de profondeur : une seule couche visible
      });
      if (this.pn) { gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.PP.p); gl.uniformMatrix4fv(this.PP.u.uVP, false, cam.VP); gl.uniform3fv(this.PP.u.uEye, cam.eye); gl.uniform1f(this.PP.u.uScale, (inc ? inc[3] : H) * cam.pscale); gl.bindVertexArray(this.pV); [this.pP, this.pC, this.pS].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.pb[i]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, this.pn * [3, 4, 1][i])); }); gl.drawArrays(gl.POINTS, 0, this.pn); gl.depthMask(true); }
      gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST); this.pn = 0;
    }
    // cerveau coupé par un plan : d'abord les surfaces visibles dans les creux, puis chaque tranche, remplie grâce au pochoir
    tranche(L, cam, t) {
      const gl = this.gl; L = L.slice().sort((a, b) => a.pri - b.pri); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); L.forEach(o => this.draw(o, cam, t));
      gl.enable(gl.STENCIL_TEST); for (const o of L) {
        gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.stencilFunc(gl.ALWAYS, 0, 255); gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.KEEP, gl.DECR_WRAP); gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.KEEP, gl.INCR_WRAP); this.draw(o, cam, t);
        gl.colorMask(true, true, true, true); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.stencilFunc(gl.NOTEQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); this.draw(o, cam, t);
      }
      gl.disable(gl.STENCIL_TEST); gl.depthFunc(gl.LEQUAL); gl.cullFace(gl.BACK);
    }
    // renvoie {g, side} de l'artère la plus proche du doigt
    pick(objs, cam, px, py, W, H, ok) {
      const gl = this.gl, w = Math.round(W / 2), h = Math.round(H / 2);
      if (!this.fb || this.fw !== w || this.fh !== h) { this.fb = this.fb || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); const mk = f => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); return r; }; gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, mk(gl.RGBA8)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mk(gl.DEPTH_COMPONENT16)); this.fw = w; this.fh = h; }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = this.I.u; gl.useProgram(this.I.p); gl.uniformMatrix4fv(u.uVP, false, cam.VP);
      objs.forEach(o => { const art = o.kind === 'artere' && o.pick !== undefined; if (o.cur.op < .3 || (!art && (o.cur.op < .75 || o.cur.glass > .2))) return; this.geo(u, o); gl.uniform1f(u.uKind, art ? 1 : 0); gl.uniform1f(u.uId, art ? o.pick * 32 : 0); gl.uniform1f(u.uMin, o.min); gl.uniform1fv(u.uVi, o.visT); gl.uniform2fv(u.uBo, o.bo); gl.uniform1f(u.uInf, 7 / H / cam.pscale); gl.drawElements(gl.TRIANGLES, o.mesh.gpu.n, o.mesh.gpu.t, 0); });
      const R = 14, x0 = Math.round(px / 2) - R, y0 = h - Math.round(py / 2) - R, n = 2 * R + 1, B = new Uint8Array(n * n * 4); gl.readPixels(x0, y0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, B); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
      let best = null, bd = 1e9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const id = B[(j * n + i) * 4]; if (!id) continue; const g = id & 31, s = id >> 5; if (ok && !ok(g, s)) continue; const d = (i - R) ** 2 + (j - R) ** 2; if (d < bd && d <= R * R) { bd = d; best = { g, side: s }; } } return best;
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
