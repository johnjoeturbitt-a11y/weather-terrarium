// ───────────────────────────── geometry kit ─────────────────────────────
// Geo gathers many small shapes into one vertex-coloured mesh. Colours can run from c1 (bottom) to c2 (top).
class Geo {
  constructor() { this.P = []; this.N = []; this.K = []; this.S = []; this.I = []; this.M = new THREE.Matrix4(); this.stack = []; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { this.stack.push(this.M.clone()); this.M.multiply(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s))); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  add(g, c1, o = {}) {
    this.push(o.p, o.r, o.s ?? 1);
    const pa = g.attributes.position.array, na = g.attributes.normal.array, cnt = g.attributes.position.count, base = this.P.length / 3, nm = new THREE.Matrix3().getNormalMatrix(this.M).elements, e = this.M.elements, a = C(c1), b = o.c2 ? C(o.c2) : a, ax = o.axis === 'z' ? 2 : o.axis === 'x' ? 0 : 1, { P, N, K, S, I } = this;
    let y0 = Infinity, y1 = -Infinity; if (o.c2) for (let i = ax; i < pa.length; i += 3) { const y = pa[i]; if (y < y0) y0 = y; if (y > y1) y1 = y; } const span = y1 - y0 || 1, [r0, r1] = o.ramp || [0, 0];
    let flip = 1; if (this.leafy && g.userData.leaf) { let q = 0; for (let i = 0; i < na.length; i += 3) q += nm[1] * na[i] + nm[4] * na[i + 1] + nm[7] * na[i + 2]; if (q < 0) flip = -1; }
    for (let i = 0; i < cnt; i++) {
      const j = i * 3, x = pa[j], y = pa[j + 1], z = pa[j + 2], u = na[j], v = na[j + 1], w = na[j + 2], Y = e[1] * x + e[5] * y + e[9] * z + e[13]; let t = 0; if (o.c2) { t = (pa[j + ax] - y0) / span; if (o.ramp) t = smooth(r0, r1, t); }
      P.push(e[0] * x + e[4] * y + e[8] * z + e[12], Y, e[2] * x + e[6] * y + e[10] * z + e[14]); S.push(o.sw != null ? o.sw * Math.max(0, Y) : 0); K.push(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
      const nx = nm[0] * u + nm[3] * v + nm[6] * w, ny = nm[1] * u + nm[4] * v + nm[7] * w, nz = nm[2] * u + nm[5] * v + nm[8] * w, l = flip / (Math.hypot(nx, ny, nz) || 1); N.push(nx * l, ny * l, nz * l);
    }
    if (g.index) { const q = g.index.array; for (let i = 0; i < q.length; i++) I.push(base + q[i]); } else for (let i = 0; i < cnt; i++) I.push(base + i);
    return this.pop();
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('color', f(this.K, 3)); g.setAttribute('sway', f(this.S, 1)); g.setIndex(this.I); return g;
  }
}
const memo = {}, G = (k, f) => memo[k] || (memo[k] = f());
const SPH = (a = 16, b = 12) => G('s' + a + b, () => new THREE.SphereGeometry(1, a, b));
const CYL = (t = 1, b = 1, n = 10) => G('c' + t + b + n, () => new THREE.CylinderGeometry(t, b, 1, n, 1).translate(0, .5, 0));
const CONE = (n = 12) => G('k' + n, () => new THREE.ConeGeometry(1, 1, n, 1).translate(0, .5, 0));
const CAPS = G('cap', () => new THREE.CapsuleGeometry(1, 1, 6, 12));
const HEMI = G('hemi', () => new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2));
// a leaf: grows along +y, curls toward +z
const blade = (len, w, bend = .3, segs = 5, belly = .45, cup = .25) => G(`b${len}|${w}|${bend}|${segs}|${belly}|${cup}`, () => {
  const p = [], ix = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, a = bend * t * t * 1.6, W2 = w * Math.pow(Math.sin(Math.PI * Math.pow(t * .96 + .04, Math.log(.5) / Math.log(belly))), .8), y = len * (t - bend * t * t * .22), z = len * a * .5;
    p.push(-W2, y, z + W2 * cup, 0, y, z, W2, y, z + W2 * cup);
    if (i < segs) { const k = i * 3; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.userData.leaf = 1; return g;
});
// the same leaf without the fold, for things too small to show one: a third of the triangles
const sliver = (len, w, bend = .3, segs = 2, belly = .45) => G(`v${len}|${w}|${bend}|${segs}|${belly}`, () => {
  const p = [], ix = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs, a = bend * t * t * 1.6, W2 = w * Math.pow(Math.sin(Math.PI * Math.pow(t * .96 + .04, Math.log(.5) / Math.log(belly))), .8), y = len * (t - bend * t * t * .22), z = len * a * .5; if (i < segs) p.push(-W2, y, z, W2, y, z); else p.push(0, y, z); if (i < segs) { const k = i * 2; if (i < segs - 1) ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else ix.push(k, k + 1, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.userData.leaf = 1; return g;
});
// a tube through points, radius tapering r0 → r1
const tube = (pts, r0, r1 = r0, n = 7, seg = 14) => {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(cv, seg, 1, n, false), P = g.attributes.position, c = V();
  for (let i = 0; i <= seg; i++) { cv.getPointAt(i / seg, c); const r = lerp(r0, r1, i / seg); for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; P.setXYZ(k, c.x + (P.getX(k) - c.x) * r, c.y + (P.getY(k) - c.y) * r, c.z + (P.getZ(k) - c.z) * r); } }
  return g;
};
// fluffy foliage: loose leaves over a ball, all lit as if the ball were smooth
const fluff = (n, leaf, r) => {
  const p = [], N = [], ix = [], q = new THREE.Quaternion(), d = V(), up = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y), R1 = .82 + r() * .24; d.set(Math.cos(a) * s, y, Math.sin(a) * s);
    q.setFromUnitVectors(up, d); const e = new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * 2.6, r() * TAU, (r() - .5) * 2.6)); q.multiply(e);
    const L = leaf * (.7 + r() * .6), b = p.length / 3;
    for (const [x, yy] of [[0, -L], [L * .55, 0], [0, L], [-L * .55, 0]]) { const v = V(x, yy, 0).applyQuaternion(q).addScaledVector(d, R1); p.push(v.x, v.y, v.z); N.push(d.x, d.y, d.z); }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(ix); return g;
};
const mesh = (geo, mat = MAT.creature, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = true; return m; };

// ───────────────────────────── pools: every glow, spark, ring and beam in two draw calls ─────────────────────────────
class Pool {
  constructor(cap, attrs, vs, fs, order) {
    this.cap = cap; this.n = 0; this.a = {};
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, n] of attrs) { const b = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); this.a[k] = b; }
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.m.frustumCulled = false; this.m.renderOrder = order; scene.add(this.m);
  }
  flush() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const k in this.a) { const a = this.a[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } this.n = 0; }
}
// types: 0 soft light, 1 ring, 2 sparkle, 3 dot, 4 heart, 5 petal, 6 question mark dot
const glows = new Pool(900, [['iP', 4], ['iC', 4], ['iT', 4]], `attribute vec4 iP,iC,iT;varying vec2 q;varying vec4 c;varying vec4 t;void main(){q=position.xy;c=iC;t=iT;vec4 m=viewMatrix*vec4(iP.xyz,1.);float s=sin(iT.z),k=cos(iT.z);m.xy+=mat2(k,s,-s,k)*position.xy*iP.w;m.z+=.02;gl_Position=projectionMatrix*m;}`,
  `varying vec2 q;varying vec4 c;varying vec4 t;void main(){float d=length(q),a=0.;
  if(t.x<.5){a=exp(-d*d*5.)-.007;a=max(a,0.);a+=smoothstep(.2,.0,d)*.6;}else if(t.x<1.5){a=smoothstep(.13,.02,abs(d-.84));}
  else if(t.x<2.5){vec2 p=abs(q);a=smoothstep(.09,0.,p.x*p.y*3.+max(p.x,p.y)*.03-.004)*smoothstep(1.,.1,d)+exp(-d*d*26.);}
  else if(t.x<3.5){a=smoothstep(1.,.82,d);}
  else if(t.x<4.5){vec2 p=q*1.25;p.y-=.12;p.x=abs(p.x);float h=length(p-vec2(.38,.3))-.47;float e=max(p.x*.79+(-p.y)*.62-.62,0.);float body=max(p.x+(-p.y)*.86-.78,p.y-.35);a=smoothstep(.05,-.03,min(h,body));}
  else if(t.x<5.5){vec2 p=q;p.x*=1.9+p.y*.7;a=smoothstep(.9,.75,length(p));}
  a=clamp(a,0.,1.)*c.a;if(a<.003)discard;gl_FragColor=vec4(c.rgb*a,a*(1.-t.y));}`, 20);
function glow(x, y, z, size, col, alpha = 1, type = 0, add = 1, rot = 0, gain = 1) {
  if (glows.n >= glows.cap || alpha <= 0) return; const i = glows.n++, { iP, iC, iT } = glows.a, c = C(col);
  iP.setXYZW(i, x, y, z, size); iC.setXYZW(i, c.r * gain, c.g * gain, c.b * gain, alpha); iT.setXYZW(i, type, add, rot, 0);
}
const beams = new Pool(1400, [['iA', 4], ['iB', 4], ['iC', 4]], `attribute vec4 iA,iB,iC;varying vec2 q;varying vec4 c;varying float ad;void main(){q=position.xy;c=iC;ad=iB.w;vec4 a=viewMatrix*vec4(iA.xyz,1.),b=viewMatrix*vec4(iB.xyz,1.);vec4 m=mix(a,b,position.y*.5+.5);vec2 d=normalize(b.xy-a.xy+1e-5);m.xy+=vec2(-d.y,d.x)*position.x*iA.w;m.z+=.03;gl_Position=projectionMatrix*m;}`,
  `varying vec2 q;varying vec4 c;varying float ad;void main(){float a=exp(-q.x*q.x*6.)*c.a+smoothstep(.22,.05,abs(q.x))*c.a*.7;gl_FragColor=vec4(c.rgb*a,a*(1.-ad)*.8);}`, 19);
function beam(a, b, w, col, alpha = 1, add = 1, gain = 1) {
  if (beams.n >= beams.cap) return; const i = beams.n++, { iA, iB, iC } = beams.a, c = C(col);
  iA.setXYZW(i, a.x, a.y, a.z, w); iB.setXYZW(i, b.x, b.y, b.z, add); iC.setXYZW(i, c.r * gain, c.g * gain, c.b * gain, alpha);
}
const motes = [];
function burst(p, n, o = {}) { for (let i = 0; i < n && motes.length < 420; i++) motes.push({ x: p.x + rr(-1, 1) * (o.spread ?? .05), y: p.y + rr(0, 1) * (o.spread ?? .05), z: p.z + rr(-1, 1) * (o.spread ?? .05), vx: rr(-1, 1) * (o.v ?? .5), vy: rr(.2, 1) * (o.up ?? .8), vz: rr(-1, 1) * (o.v ?? .5), g: o.g ?? .6, life: 0, max: rr(.7, 1.3) * (o.life ?? 1.2), size: (o.size ?? .06) * rr(.6, 1.3), col: Array.isArray(o.col) ? pick(o.col) : o.col || '#fff', type: o.type ?? 0, add: o.add ?? 1, rot: rr(0, TAU), vr: rr(-2, 2), gain: o.gain ?? 1.4 }); }
function updateMotes(dt) {
  for (let i = motes.length; i--;) { const m = motes[i]; m.life += dt; if (m.life > m.max) { motes.splice(i, 1); continue; } m.vy -= m.g * dt; const k = Math.exp(-dt * 1.2); m.vx = m.vx * k + env.wind * .15 * dt; m.vz *= k; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt; m.rot += m.vr * dt; const t = m.life / m.max; glow(m.x, m.y, m.z, m.size * (1 - t * .4), m.col, smooth(0, .12, t) * smooth(1, .55, t), m.type, m.add, m.rot, m.gain); }
}

// ───────────────────────────── land ─────────────────────────────
const land = { group: new THREE.Group(), h: null, pond: null, biome: 'glen', noise: null };
scene.add(land.group);
function height(x, z) {
  const b = BIOMES[land.biome], n = land.noise, r = Math.hypot(x, z), L = land;
  let h = .2 + b.hill * (.42 * n(x * .55 + 9, z * .55 + 4) + .17 * n(x * 1.25, z * 1.25 + 30));
  h += b.hill * 1.25 * Math.exp(-((x - L.hx) ** 2 + (z - L.hz) ** 2) / 1.5) + b.hill * .6 * Math.exp(-((x - L.hx2) ** 2 + (z - L.hz2) ** 2) / .8);
  if (L.biome === 'dune') h += .1 * Math.sin((x * .8 + z * .6 + n(x * .7, z * .7) * .9) * 4.2) * smooth(.1, .5, h);
  h = Math.max(h, .07 + .05 * n(x * 2, z * 2));
  h = lerp(h, .1 + h * .35, smooth(2.2, 2.98, r));
  const pr = L.pr * (1 + .24 * n(x * 1.2 + 50, z * 1.2)), d = Math.hypot(x - L.px, z - L.pz);
  return lerp(-.52, h, smooth(pr * .35, pr * 1.18, d));
}
const groundY = (x, z) => height(x, z) + U.uSnow.value * .09;
const inPond = (x, z, m = .04) => height(x, z) < U.uLevel.value + m;
let grass, rocks, waterMesh, wildMesh = null;
const waterMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uDeep: { value: new THREE.Color('#1f6f7a') }, uShal: { value: new THREE.Color('#7cc7b8') } }, transparent: true,
  vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
  fragmentShader: `varying vec3 vW;uniform sampler2D uHeightTex;uniform vec3 uDeep,uShal;${WORLD_U}${NOISE}
  float rings(vec2 p,float t){vec2 i=floor(p),f=fract(p)-.5;float h=hash21(i+floor(t+hash21(i)*7.)*.37);float k=fract(t+hash21(i)*7.);vec2 o=(vec2(hash21(i+h),hash21(i+h+4.))-.5)*.45;float d=length(f-o);return sin((d-k*.42)*46.)*smoothstep(.07,.0,abs(d-k*.42))*(1.-k)*step(h,uRain*1.1);}
  void main(){float h=texture2D(uHeightTex,vW.xz/6.4+.5).r;float dep=uLevel-h;if(dep<-.02)discard;
    float t=uTime;vec2 p=vW.xz;
    float w=sin(p.x*7.+t*1.3+sin(p.y*5.+t))*.5+sin(p.y*9.-t*1.1)*.5;
    float rg=uRain>.02?rings(p*3.2,t*1.1)+rings(p*4.7+9.,t*1.3):0.;
    vec3 n=normalize(vec3(cos(p.x*7.+t*1.3)*.05*(.4+uWind)+rg*.16,1.,cos(p.y*9.-t*1.1)*.05*(.4+uWind)+rg*.12));
    vec3 v=normalize(cameraPosition-vW);float fr=.06+.94*pow(1.-max(dot(n,v),0.),4.);vec3 rf=reflect(-v,n);
    vec3 sky=mix(uHor,uTop,smoothstep(0.,.8,rf.y));vec3 amb=mix(uAmb,uKey,.35)*(1.-uNight*.5);
    vec3 c=mix(uShal,uDeep,smoothstep(.02,.4,dep))*amb;
    float ca=pow(1.-abs(noise3(vec3(p*3.6,t*.35))-.5)*2.,7.);c+=uKey*ca*.22*(1.-uNight*.7)*smoothstep(.45,.03,dep);
    c=mix(c,sky,fr*.8);
    vec3 hv=normalize(uSunDir+v);c+=uKey*pow(max(dot(n,hv),0.),190.)*3.;
    c+=rg*.14*amb;
    float foam=smoothstep(.05,.0,dep+w*.008);c=mix(c,vec3(1.)*amb,foam*.4);
    float cr=smoothstep(.06,.0,abs(noise3(vec3(p*2.4,1.))-.5))*.35+smoothstep(.04,.0,abs(noise3(vec3(p*5.,4.))-.5))*.2;
    vec3 ice=mix(vec3(.66,.82,.92),vec3(.93,.97,1.),fbm(p*2.6)+cr)*amb;ice+=uKey*pow(max(dot(vec3(0,1,0),hv),0.),60.)*.7;
    float ic=smoothstep(1.-uIce*1.15,1.25-uIce*1.15,fbm(p*1.8)*.6+.55-dep*.4);c=mix(c,ice,ic);
    c+=uFlash*.4*fr;
    gl_FragColor=vec4(c,mix(smoothstep(-.02,.05,dep)*.93,.97,ic));}`,
});
function buildLand(biome, seed) {
  land.group.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); land.group.clear();
  const b = BIOMES[biome], r = rng(seed); land.biome = biome; land.noise = makeNoise(seed); land.r = r;
  // hills toward the back, water toward the front, never the same twice
  const ha = -Math.PI / 2 + (r() - .5) * 1.7, pa = Math.PI / 2 + (r() - .5) * 1.5;
  land.hx = Math.cos(ha) * 1.65; land.hz = Math.sin(ha) * 1.65; const h2 = ha + (r() < .5 ? -1 : 1) * (.9 + r() * .5); land.hx2 = Math.cos(h2) * 1.8; land.hz2 = Math.sin(h2) * 1.8;
  land.pr = (.92 + r() * .3) * b.pond; const pd = 1.25 + r() * .3; land.px = Math.cos(pa) * pd; land.pz = Math.sin(pa) * pd;
  for (const [k, v] of [['uTA', b.a], ['uTB', b.b], ['uTC', b.c], ['uTS', b.sand], ['uS0', b.soil[0]], ['uS1', b.soil[1]], ['uS2', b.soil[2]], ['uS3', b.soil[3]]]) U[k].value.set(v);
  U.uMoss.value = b.moss;
  // height texture for shaders
  const N = 128, d = new Uint16Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + .5) / N - .5) * 6.4, z = ((j + .5) / N - .5) * 6.4; d[j * N + i] = THREE.DataUtils.toHalfFloat(height(x, z)); }
  U.uHeightTex.value?.dispose(); const ht = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true; U.uHeightTex.value = ht;
  // surface: rings of vertices, denser toward the rim
  const nr = 84, na = 192, p = [0, height(0, 0), 0], ix = [], ru = RAD + .02;
  for (let i = 1; i <= nr; i++) for (let j = 0; j < na; j++) { const q = ru * Math.pow(i / nr, .85), a = j / na * TAU, x = Math.sin(a) * q, z = Math.cos(a) * q; p.push(x, height(x, z), z); }
  for (let j = 0; j < na; j++) { ix.push(0, 1 + j, 1 + (j + 1) % na); for (let i = 0; i < nr - 1; i++) { const a = 1 + i * na + j, c = 1 + i * na + (j + 1) % na; ix.push(a, a + na, c, c, a + na, c + na); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); tg.setIndex(ix); tg.computeVertexNormals();
  const tm = new THREE.Mesh(tg, MAT.terrain); tm.receiveShadow = tm.castShadow = true; land.group.add(tm);
  // cutaway soil against the glass
  const sp = [], su = [], sn = [], st = [], si = []; for (let j = 0; j <= na; j++) { const a = j / na * TAU, x = Math.sin(a), z = Math.cos(a), h = height(x * ru, z * ru); sp.push(x * ru, h, z * ru, x * ru, GY0, z * ru); su.push(j / na, 1, j / na, 0); sn.push(x, 0, z, x, 0, z); st.push(h, h); if (j < na) { const k = j * 2; si.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); sg.setAttribute('topY', new THREE.Float32BufferAttribute(st, 1)); sg.setIndex(si);
  const sm = new THREE.Mesh(sg, MAT.soil); sm.receiveShadow = true; land.group.add(sm);
  waterMesh = new THREE.Mesh(G('wd', () => new THREE.CircleGeometry(RAD, 64).rotateX(-Math.PI / 2)).clone(), waterMat); waterMesh.renderOrder = 2; land.group.add(waterMesh);
  // grass
  const tuft = new Geo(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r(), l = .1 + r() * .11; tuft.add(sliver(l, .0095, .5 + r() * .7, 2, .3), b.g1, { c2: b.g2, r: [0, a, 0], p: [Math.sin(a) * .018, -.01, Math.cos(a) * .018], sw: 1.1 }); }
  for (let i = 0; i < tuft.N.length; i += 3) { tuft.N[i] *= .25; tuft.N[i + 1] = 1; tuft.N[i + 2] *= .25; } const gg = tuft.build(); grass = new THREE.InstancedMesh(gg, MAT.plant, b.grass); grass.receiveShadow = true; const o = new THREE.Object3D(), kc = new THREE.Color(); let n = 0;
  for (let t = 0; t < b.grass * 6 && n < b.grass; t++) {
    const a = r() * TAU, q = Math.sqrt(r()) * 2.93, x = Math.cos(a) * q, z = Math.sin(a) * q, h = height(x, z), dens = land.noise(x * 1.1 + 7, z * 1.1) * .5 + .5;
    if (h < .07 || r() > dens * 1.25) continue; const s = (.5 + r() * .8) * (.5 + dens * .75); o.position.set(x, h, z); o.rotation.set((r() - .5) * .3, r() * TAU, (r() - .5) * .3); o.scale.set(s, s * (.8 + r() * .5), s); o.updateMatrix(); grass.setMatrixAt(n, o.matrix);
    const l = .68 + r() * .5, dry = r() < .12 ? .25 : 0; grass.setColorAt(n++, kc.setRGB(l * (1 + dry), l, l * (.8 + r() * .35 - dry)));
  }
  grass.count = n; land.group.add(grass);
  // stones
  const stone = (a, b) => { const rg = new THREE.SphereGeometry(1, a, b), rp = rg.attributes.position, nz = makeNoise(seed + 5); for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .22 * nz(x * 1.7 + 5, y * 1.7 + z * 2.1) + .08 * nz(x * 4, z * 4 + y * 3); rp.setXYZ(i, x * k, y * k * .72, z * k); } rg.computeVertexNormals(); rg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(rp.count * 3).fill(1), 3)); return rg; };
  rocks = new THREE.InstancedMesh(stone(30, 22), MAT.rock, 5); const bits = new THREE.InstancedMesh(stone(11, 8), MAT.rock, 85); for (const m of [rocks, bits]) m.castShadow = m.receiveShadow = true; land.stones = [];
  for (let i = 0; i < 90; i++) { const big = i < 5; let x, z, h, k = 0; do { const a = r() * TAU, q = big ? 1 + r() * 1.5 : Math.sqrt(r()) * 2.85; x = Math.cos(a) * q; z = Math.sin(a) * q; h = height(x, z); } while (big && h < .1 && k++ < 20); const s = big ? .17 + r() * .2 : .012 + Math.pow(r(), 2) * .06; o.position.set(x, h - s * .12, z); o.rotation.set(0, r() * TAU, (r() - .5) * .3); o.scale.set(s * (1 + r() * .5), s, s); o.updateMatrix(); (big ? rocks : bits).setMatrixAt(big ? i : i - 5, o.matrix); kc.copy(C(b.rock)).multiplyScalar(.8 + r() * .35); (big ? rocks : bits).setColorAt(big ? i : i - 5, kc); if (big) land.stones.push({ x, z, s }); }
  land.group.add(rocks, bits);
  props.build(rng(seed + 11), seed); for (const q of land.stones) land.props.push({ x: q.x, z: q.z, r: q.s * 1.1 }); groundCover(rng(seed + 23)); drops.place(r); wild.rebuild();
}

// wildflowers sown by the wind ritual; they stay
const WILD = ['#ff8f7a', '#ffd257', '#c79bff', '#ffffff', '#7fb8ff', '#ff9fc8'];
const wild = {
  m: null,
  rebuild() {
    if (this.m) { land.group.remove(this.m); this.m.dispose(); } const list = world().wild; if (!list.length) { this.m = null; return; }
    const g = G('wild', () => { const k = new Geo(); k.add(tube([[0, 0, 0], [.01, .08, .01], [0, .16, .02]], .006, .004, 5, 5), '#5f9a45', { sw: 1 }); for (let i = 0; i < 5; i++) k.add(blade(.05, .02, .5, 3), '#ffffff', { p: [0, .16, .02], r: [1.1, i / 5 * TAU, 0, 'YXZ'], sw: 1 }); k.add(SPH(8, 6), '#ffe9a0', { p: [0, .168, .02], s: .013, sw: 1 }); k.add(blade(.07, .012, .8, 3), '#6fae4c', { r: [.5, 2, 0], sw: 1 }); return k.build(); });
    const m = this.m = new THREE.InstancedMesh(g, MAT.plant, list.length), o = new THREE.Object3D(); m.castShadow = true;
    list.forEach(([x, z, c, s], i) => { o.position.set(x, height(x, z), z); o.rotation.y = x * 9; o.scale.setScalar(s || 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, C(WILD[c % 6])); }); land.group.add(m);
  },
};

// ───────────────────────────── falling weather (all motion on the GPU) ─────────────────────────────
const drops = {
  N: 900, amount: { value: 0 }, snow: { value: 0 },
  init() {
    const quad = [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], ix = [0, 1, 2, 0, 2, 3];
    const mk = (n) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quad, 3)); g.setIndex(ix); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = n; return g; };
    const u = { ...U, uAmt: this.amount, uSn: this.snow }, base = { uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    const cyc = 'float sp=1.05+iB.y*.5;float k=fract(uTime*sp+iB.x);float top=2.95-dot(iA.xz,iA.xz)*.06;';
    this.rg = mk(this.N);
    this.rain = new THREE.Mesh(this.rg, new THREE.ShaderMaterial({ ...base, vertexShader: `attribute vec4 iA;attribute vec2 iB;varying vec2 q;varying float a;${WORLD_U}uniform float uAmt;void main(){q=position.xy;${cyc}float f=min(k/.82,1.);float on=step(iA.w,uAmt)*step(k,.82);vec3 p=vec3(iA.x,mix(top,iA.y,f),iA.z);p.x-=(1.-f)*uWind*.75;vec4 m=viewMatrix*vec4(p,1.);vec4 m2=viewMatrix*vec4(p+vec3(-uWind*.06,.2,0.),1.);vec4 r=mix(m,m2,position.y);r.x+=position.x*.0062;a=on*smoothstep(0.,.1,f);gl_Position=on>.5?projectionMatrix*r:vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec2 q;varying float a;${WORLD_U}void main(){float k=(1.-abs(q.x))*q.y*(1.-q.y)*4.;vec3 c=mix(uAmb,vec3(1.),.45)*(1.-uNight*.35)+uFlash;float al=k*a*.5;gl_FragColor=vec4(c*al,al*.6);}` }));
    this.splash = new THREE.Mesh(this.rg, new THREE.ShaderMaterial({ ...base, vertexShader: `attribute vec4 iA;attribute vec2 iB;varying vec2 q;varying float a;${WORLD_U}uniform float uAmt;void main(){${cyc}float s=(k-.82)/.18;float on=step(iA.w,uAmt)*step(.82,k);q=vec2(position.x,position.y*2.-1.);a=on*(1.-s);vec3 p=vec3(iA.x,iA.y+.012,iA.z)+vec3(q.x,0.,q.y)*(.02+.085*s);gl_Position=on>.5?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec2 q;varying float a;${WORLD_U}void main(){float d=length(q);float k=smoothstep(.22,0.,abs(d-.75))*a*.55;vec3 c=mix(uAmb,vec3(1.),.5)*(1.-uNight*.4);gl_FragColor=vec4(c*k,k*.6);}` }));
    this.sg = mk(1000);
    this.flakes = new THREE.Mesh(this.sg, new THREE.ShaderMaterial({ ...base, vertexShader: `attribute vec4 iA;attribute vec2 iB;varying vec2 q;varying float a;${WORLD_U}uniform float uSn;void main(){q=vec2(position.x,position.y*2.-1.);float k=fract(uTime*(.075+iB.y*.05)*(1.+uWind*.6)+iB.x);float top=3.-dot(iA.xz,iA.xz)*.07;float on=step(iA.w,uSn);vec3 p=vec3(iA.x,mix(top,iA.y,k),iA.z);float an=(k*3.+iB.x*9.)+uTime*.1;p.x+=sin(an*2.)*.16+(k-.6)*uWind*1.1;p.z+=cos(an*1.7)*.16;float rr=length(p.xz);p.xz*=min(1.,2.85/max(rr,.01));vec4 m=viewMatrix*vec4(p,1.);m.xy+=q*(.016+.02*iB.y);a=on*smoothstep(0.,.06,k)*smoothstep(1.,.96,k);gl_Position=on>.5?projectionMatrix*m:vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec2 q;varying float a;${WORLD_U}void main(){float d=length(q);float k=smoothstep(1.,.25,d)*a*.95;vec3 c=mix(mix(uAmb,uKey,.4),vec3(1.),.62)*(1.-uNight*.3)+uFlash*.5;gl_FragColor=vec4(c*k,k);}` }));
    for (const m of [this.rain, this.splash, this.flakes]) { m.frustumCulled = false; m.renderOrder = 12; scene.add(m); }
  },
  place(r) {
    const set = (g, n, rad) => { const A = g.attributes.iA, B = g.attributes.iB; for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()) * rad, x = Math.cos(a) * q, z = Math.sin(a) * q; A.setXYZW(i, x, Math.max(height(x, z), -.04), z, r()); B.setXY(i, r(), r()); } A.needsUpdate = B.needsUpdate = true; };
    set(this.rg, this.N, 2.75); set(this.sg, 1000, 2.8);
  },
};
drops.init();
// leaves on the wind
const leaves = new THREE.InstancedMesh(new Geo().add(blade(.09, .026, .5, 3), '#ffffff').build(), new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), 46); leaves.frustumCulled = false; leaves.castShadow = true; leaves.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); scene.add(leaves);
const leafD = Array.from({ length: 46 }, (_, i) => ({ a: rr(0, TAU), r: rr(.7, 2.5), y: rr(.3, 2.7), s: rr(.7, 1.3), v: rr(.7, 1.4), p: rr(0, 9) })); leafD.forEach((_, i) => leaves.setColorAt(i, C(pick(['#d98b3a', '#c75c36', '#e8bf55', '#8fae4c', '#f2c9d6', '#e9e2c4']))));
let leafK = 0; const lo = new THREE.Object3D();
function updateLeaves(dt, t) {
  leafK = damp(leafK, smooth(.4, .8, env.wind), 1, dt); leaves.visible = leafK > .02; if (!leaves.visible) return;
  leafD.forEach((l, i) => { l.a -= dt * l.v * (.4 + env.wind * .9); const y = l.y + Math.sin(t * 1.1 + l.p) * .35, r = Math.min(l.r + Math.sin(t * .7 + l.p * 2) * .3, domeR(y) - .35), x = Math.cos(l.a) * r, z = Math.sin(l.a) * r; lo.position.set(x, Math.max(y, groundY(x, z) + .06), z); lo.rotation.set(t * 2 * l.v + l.p, l.a * 2, t * 1.4 + l.p); lo.scale.setScalar(l.s * leafK); lo.updateMatrix(); leaves.setMatrixAt(i, lo.matrix); }); leaves.instanceMatrix.needsUpdate = true;
}

// ───────────────────────────── clouds ─────────────────────────────
const cloudMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uDark: { value: 0 }, uMix: { value: 0 } },
  vertexShader: `varying vec3 vN,vW,vV;${NOISE}uniform float uTime;void main(){vec4 c=instanceMatrix*vec4(position,1.);vec3 n=normalize(mat3(instanceMatrix)*normal);float s=length(instanceMatrix[0].xyz);float d=(noise3(c.xyz*3.4+uTime*.09)-.5)*.42+(noise3(c.xyz*8.+uTime*.05)-.5)*.2+(noise3(c.xyz*17.+uTime*.04)-.5)*.09;c.xyz+=n*d*s;vW=c.xyz;vN=n;vec4 m=viewMatrix*c;vV=m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 vN,vW,vV;${WORLD_U}uniform float uDark;${NOISE}void main(){vec3 n=normalize(normalize(vN)+(vec3(noise3(vW*6.),noise3(vW*6.+9.),noise3(vW*6.+19.))-.5)*.6+(vec3(noise3(vW*17.),noise3(vW*17.+9.),noise3(vW*17.+19.))-.5)*.42);vec3 v=normalize((vec4(-vV,0.)*viewMatrix).xyz);
    float l=dot(n,uSunDir)*.5+.5;float k=smoothstep(.12,.92,l*.62+(n.y*.5+.5)*.42);vec3 hi=mix(uKey,vec3(1.),.72)*(1.-uNight*.42),lo=mix(uAmb,uTop,.42)*(1.-uNight*.28);
    hi=mix(hi,mix(uAmb,uMid,.5)*.78,uDark*.85);lo=mix(lo,uTop*.55,uDark*.8);
    vec3 c=mix(lo,hi,k);float fr=pow(1.-abs(dot(n,v)),2.);float back=pow(max(dot(-v,uSunDir),0.),4.);c+=uKey*fr*(.14+back*.6)*(1.-uDark*.7)*(1.-uNight*.4);
    c+=uFlash*vec3(.8,.75,1.)*(.5+.5*noise3(vW*2.));c=mix(c,mix(uHor,uMid,.4)*(1.-uNight*.25),uHaze*.42);gl_FragColor=vec4(c,1.);}`,
});
const NC = 9, PUFF = 9, EXTRA = 44, clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), cloudMat, NC * PUFF + EXTRA), cloudShade = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), NC * PUFF + EXTRA); cloudShade.instanceMatrix = clouds.instanceMatrix; cloudShade.castShadow = true; cloudShade.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); cloudShade.frustumCulled = false; scene.add(cloudShade); clouds.frustumCulled = false; scene.add(clouds);
const cloudD = Array.from({ length: NC }, (_, i) => ({ a: i / NC * TAU + rr(-.2, .2), r: i ? rr(.6, 1.55) : .1, y: rr(2.72, 3.12), s: rr(.8, 1.2), k: 0, th: i / NC, puffs: Array.from({ length: PUFF }, (_, j) => { const a = j / PUFF * TAU + rr(-.3, .3), q = j ? rr(.2, .52) : 0; return [Math.cos(a) * q * 1.25, j ? rr(-.06, .1) : .1, Math.sin(a) * q * .85, j ? rr(.15, .28) : .34]; }) }));
const extraPuffs = [];      // filled by the cloud ritual each frame: [x,y,z,r]
function updateClouds(dt, t) {
  let n = 0; const hide = rit.on === 'snow' || rit.on === 'stars' ? 0 : extraPuffs.length ? .35 : 1;
  for (const c of cloudD) {
    c.k = damp(c.k, smooth(c.th * .95, c.th * .95 + .14, env.cloud * hide), .7, dt); c.a -= dt * (.012 + env.wind * .1) * (1.4 - c.r * .4);
    const cx = Math.cos(c.a) * c.r, cz = Math.sin(c.a) * c.r, y = c.y + Math.sin(t * .2 + c.th * 9) * .04, sag = SKY.blend === 'cloud+storm' ? .18 : 0;
    for (const [px, py, pz, r] of c.puffs) { const s = r * c.s * c.k * (1 + env.dark * .22); lo.position.set(cx + px * c.s, y + py * c.s - (sag && r > .2 ? sag * (1 + Math.sin(px * 20 + t * .4) * .3) : 0), cz + pz * c.s); const q = Math.hypot(lo.position.x, lo.position.z), mx = domeR(lo.position.y) - s * .9 - .06; if (q > mx) { lo.position.x *= mx / q; lo.position.z *= mx / q; } lo.rotation.set(0, 0, 0); lo.scale.set(s, s * .84, s); if (s < .05) continue; lo.updateMatrix(); clouds.setMatrixAt(n++, lo.matrix); }
  }
  for (let i = 0; i < EXTRA; i++) { const e = extraPuffs[i]; if (!e || e[3] < .01) continue; lo.position.set(e[0], e[1], e[2]); lo.scale.setScalar(e[3]); lo.updateMatrix(); clouds.setMatrixAt(n++, lo.matrix); }
  clouds.count = cloudShade.count = n; clouds.instanceMatrix.needsUpdate = true; cloudMat.uniforms.uDark.value = env.dark;
}

// ───────────────────────────── mist ─────────────────────────────
const mistMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uMist: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
  fragmentShader: `varying vec3 vW;uniform float uMist;uniform sampler2D uHeightTex;${WORLD_U}${NOISE}void main(){float h=texture2D(uHeightTex,vW.xz/6.4+.5).r;h=max(h,uLevel);float d=vW.y-h;float r=length(vW.xz);vec2 w=vec2(uTime*(.05+uWind*.28),uTime*.03);float n=fbm(vW.xz*.9+vW.y*2.+w)*.65+fbm(vW.xz*2.4-w*1.4+vW.y*3.)*.4;float a=smoothstep(.34,.78,n)*smoothstep(.0,.22,d)*smoothstep(1.35,.1,d)*smoothstep(3.02,2.5,r)*uMist*.4;vec3 c=mix(uAmb,uHor,.55)*(1.03-uNight*.45)+uFlash*.35;gl_FragColor=vec4(c,a);}`,
});
for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(G('md', () => new THREE.CircleGeometry(3.02, 48).rotateX(-Math.PI / 2)), mistMat); m.position.y = .02 + i * .13; m.renderOrder = 8 + i * .1; scene.add(m); }

// ───────────────────────────── sun, moon, stars, rainbow, meteors ─────────────────────────────
const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 20), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 1 }, uEc: { value: 0 } }, transparent: true, vertexShader: 'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 n;${WORLD_U}uniform float uK,uEc;void main(){float f=normalize(n).z;vec3 c=mix(uKey*vec3(1.25,1.05,.8),vec3(1.6,1.5,1.3),f)*1.5;c=mix(c,vec3(.012,.01,.03),uEc*smoothstep(.1,.24,f));gl_FragColor=vec4(c,uK);}` }));
const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(.21, 40, 28), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 1 }, uPh: { value: 0 } }, transparent: true, vertexShader: 'varying vec3 n,o;void main(){n=normalMatrix*normal;o=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 n,o;${WORLD_U}${NOISE}uniform float uK,uPh;void main(){vec3 m=normalize(n);float a=uPh*6.2831853;vec3 l=vec3(sin(a),0.,-cos(a));float d=smoothstep(-.12,.2,dot(m,l));float cr=fbm3(o*13.)*.55+fbm3(o*31.)*.25;vec3 c=vec3(1.02,1.04,1.16)*(.72+cr*.62);c=mix(vec3(.05,.065,.13),c*1.18,d);gl_FragColor=vec4(c,uK);}` }));
sunOrb.renderOrder = moonOrb.renderOrder = 3; scene.add(sunOrb, moonOrb);
const starD = Array.from({ length: 130 }, () => { const y = rr(1.1, 4.05), a = rr(0, TAU); return { a, y, s: rr(.012, .036), p: rr(0, TAU), v: rr(.6, 2.4), c: pick(['#ffffff', '#cfdcff', '#ffe9c9']) }; });
const bow = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.12, 80, 1, 0, Math.PI), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 0 }, uMoon: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;${WORLD_U}uniform float uK,uMoon;vec3 hsv(float h){return clamp(abs(fract(h+vec3(0.,.666,.333))*6.-3.)-1.,0.,1.);}void main(){float r=(length(p)-1.5)/.62;vec3 c=hsv(.78-r*.78);c=mix(c,vec3(.75,.85,1.),uMoon*.65);float a=smoothstep(0.,.18,r)*smoothstep(1.,.82,r)*smoothstep(.05,.5,p.y);gl_FragColor=vec4(c*a*uK*.5,1.);}` }));
bow.position.set(0, .15, -1.1); bow.renderOrder = 9; scene.add(bow);
const meteors = []; let meteorAt = 0;
const skyPos = { sun: V(), moon: V() };
function updateSkyBodies(dt, t) {
  const k = SKY.clock, night = U.uNight.value, day = 1 - night, a = lerp(Math.PI * .93, Math.PI * .07, k.frac), y = 2.35 + Math.sin(a) * 1.22, r = Math.min(domeR(y) - .42, 2.15);
  skyPos.sun.set(Math.cos(a) * r, y, -Math.sqrt(Math.max(.05, 1 - Math.cos(a) ** 2)) * r * .62 - .25); skyPos.moon.copy(skyPos.sun);
  if (SKY.blend === 'stars+sun') { skyPos.sun.set(-.55, 3.45, -.75); skyPos.moon.set(9, -9, 0); }
  else { if (k.day && night > .5) skyPos.moon.set(.7, 3.45, -.7); if (!k.day && night < .5) skyPos.sun.set(-.8, 3.4, -.7); }
  sunOrb.position.copy(skyPos.sun); moonOrb.position.copy(skyPos.moon);
  const ec = SKY.blend === 'stars+sun' ? 1 : 0, su = sunOrb.material.uniforms; su.uEc.value = damp(su.uEc.value, ec, .8, dt); su.uK.value = damp(su.uK.value, ec ? 1 : smooth(.55, .1, night) * smooth(.5, .93, env.lum) * (1 - env.mist * .5), 1.2, dt); sunOrb.visible = su.uK.value > .02;
  moonOrb.material.uniforms.uPh.value = moonPhase(); const mu = moonOrb.material.uniforms; mu.uK.value = damp(mu.uK.value, ec ? 0 : smooth(.45, .9, night) * (1 - env.dark * .85), 1.2, dt); moonOrb.visible = mu.uK.value > .02;
  sunOrb.scale.setScalar(1 + su.uEc.value * .35);
  if (sunOrb.visible) { glow(skyPos.sun.x, skyPos.sun.y, skyPos.sun.z, .95 + Math.sin(t * .8) * .04, ec ? '#ffb45e' : '#ffe0a0', (.42 - env.cloud * .2) * su.uK.value + su.uEc.value * .35); if (su.uEc.value > .1) for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + t * .05, l = .62 + .2 * Math.sin(t * .6 + i * 2.2); beam(skyPos.sun, V(skyPos.sun.x + Math.cos(q) * l, skyPos.sun.y + Math.sin(q) * l, skyPos.sun.z), .05, '#ffdca0', .3 * su.uEc.value); } }
  if (moonOrb.visible) { glow(skyPos.moon.x, skyPos.moon.y, skyPos.moon.z, .8, '#b9ccff', .3 * mu.uK.value); if (SKY.blend === 'cloud+stars') { glow(skyPos.moon.x, skyPos.moon.y, skyPos.moon.z + .1, 1.02, '#dfe8ff', .4, 1); glow(skyPos.moon.x, skyPos.moon.y, skyPos.moon.z + .1, .78, '#ffd9b8', .16, 1); } }
  const sk = night * (1 - env.cloud * .8) * (1 - env.mist * .55); if (sk > .03) for (const s of starD) { const q = domeR(s.y) - .14; glow(Math.cos(s.a) * q, s.y, Math.sin(s.a) * q, s.s, s.c, sk * (.55 + .45 * Math.sin(t * s.v + s.p)), 0, 1, 0, 1.5); }
  bow.material.uniforms.uK.value = damp(bow.material.uniforms.uK.value, SKY.blend === 'rain+sun' ? 1 : SKY.blend === 'rain+stars' ? .6 : SKY.blend === 'storm+sun' ? .7 : 0, .5, dt); bow.material.uniforms.uMoon.value = SKY.blend === 'rain+stars' ? 1 : 0; bow.visible = bow.material.uniforms.uK.value > .01; bow.rotation.y = cam.yaw;
  backU.uAurora.value = damp(backU.uAurora.value, SKY.blend === 'stars+storm' ? 1 : 0, .5, dt);
  if (backU.uAurora.value > .02) for (let i = 0; i < 26; i++) { const q = i / 26 * 2.6 - 1.3, x = q * 1.5, z = -1.1 + Math.sin(q * 3 + t * .25) * .35, h = .55 + .3 * Math.sin(q * 5 + t * .6); beam(V(x, 2.25 + .12 * Math.sin(q * 4 + t * .4), z), V(x + .05, 2.4 + h, z), .12, i % 5 === 0 ? '#b18cff' : '#5effb0', .2 * backU.uAurora.value * (.6 + .4 * Math.sin(t * .9 + i))); }
  if (SKY.blend === 'stars+wind' && t > meteorAt) { meteorAt = t + rr(.35, 1.5); const q = rr(-1.3, 1.6); meteors.push({ p: V(q, rr(2.9, 3.7), rr(-1.3, .5)), v: V(-rr(1.6, 2.6), -rr(.7, 1.2), 0), l: 0 }); }
  for (let i = meteors.length; i--;) { const m = meteors[i]; m.l += dt; m.p.addScaledVector(m.v, dt); if (m.l > .8) { meteors.splice(i, 1); continue; } const f = Math.sin(m.l / .8 * Math.PI); beam(m.p.clone().addScaledVector(m.v, -.28), m.p, .03, '#fff1d6', .8 * f, 1, 1.6); glow(m.p.x, m.p.y, m.p.z, .12, '#ffffff', f, 2, 1, 0, 1.6); }
  if (SKY.blend === 'snow+stars' || SKY.blend === 'snow+sun') for (let i = 0; i < 26; i++) { const q = (t * .23 + i * .317) % 1, h = Math.floor(t * .23 + i * .317), r1 = Math.abs(Math.sin(h * 91.7 + i * 47.3)), r2 = Math.abs(Math.sin(h * 33.1 + i * 71.9)); const rad = Math.sqrt(r1) * 2.3, an = r2 * TAU; glow(Math.cos(an) * rad, .5 + r2 * 2.2 - q * .3, Math.sin(an) * rad, .1, i % 3 ? '#ffffff' : '#ffe2b0', Math.sin(q * Math.PI) ** 3 * .95, 2, 1, i, 1.5); }
  if (SKY.blend === 'fog+storm') for (let i = 0; i < 6; i++) { const q = t * .16 + i * 1.7, x = Math.cos(q * 1.3 + i) * (1 + i * .22), z = Math.sin(q) * (1.2 + i * .15), h = groundY(x, z) + .3 + Math.sin(t + i) * .1; glow(x, h, z, .24, '#9fe8ff', .7, 0); glow(x, h, z, .07, '#ffffff', .9, 0); }
}

// ───────────────────────────── lightning ─────────────────────────────
const bolts = []; let nextBolt = 4;
function strike(x, z, big = 1) {
  const g = groundY(x, z), top = V(x + rr(-.4, .4), 2.85, z + rr(-.3, .3)), pts = [top], n = 9; for (let i = 1; i <= n; i++) { const k = i / n, w = (1 - k) * .24 + .03; pts.push(V(lerp(top.x, x, k) + rr(-w, w), lerp(top.y, g, k), lerp(top.z, z, k) + rr(-w, w))); }
  const br = []; for (let i = 2; i < n - 1; i++) if (Math.random() < .5) { let p = pts[i]; for (let j = 0; j < 3; j++) { const q = V(p.x + rr(-.2, .2) * 1.3, p.y - rr(.1, .22), p.z + rr(-.2, .2)); br.push([p, q]); p = q; } }
  bolts.push({ pts, br, l: 0, big }); env.flash = Math.max(env.flash, (CALM.matches || S.set.soft ? .25 : .75) * big); burst(V(x, g + .05, z), 14 * big, { col: ['#cdbbff', '#ffffff', '#9fc6ff'], v: 1.2, up: 1.6, g: 3, size: .05 }); sound.thunder(big);
}
function updateBolts(dt) {
  if (env.storm > .5 && !rit.on) { nextBolt -= dt; if (nextBolt < 0) { nextBolt = rr(6, 15); const a = rr(0, TAU), r = rr(0, 2.2); strike(Math.cos(a) * r, Math.sin(a) * r, rr(.5, .9)); } }
  for (let i = bolts.length; i--;) { const b = bolts[i]; b.l += dt; if (b.l > .5) { bolts.splice(i, 1); continue; } const a = Math.pow(1 - b.l / .5, 1.4) * (b.l > .07 && b.l < .12 ? .35 : 1); for (let j = 1; j < b.pts.length; j++) beam(b.pts[j - 1], b.pts[j], .06 * b.big, '#dcd0ff', a, 1, 2.6); for (const [p, q] of b.br) beam(p, q, .028, '#bda9ff', a * .7, 1, 1.8); }
  env.flash = damp(env.flash, 0, 5, dt); U.uFlash.value = env.flash;
}
