// ───────────────────────────── legs that meet the ground ─────────────────────────────
// Two bones and a foot per leg. A foot is put down on one spot of the land and stays there until the body has moved
// far enough to need a new one, then it is lifted over. The body rides on springs above wherever the feet are.
// Each set of legs is three instanced meshes, whatever the number of legs.
const LEG = { a: V(), b: V(), c: V(), d: V(), e: V(), one: V(1, 1, 1), down: V(0, -1, 0), q: new THREE.Quaternion(), eu: new THREE.Euler(0, 0, 0, 'YXZ'), m: new THREE.Matrix4(), s: V() };
const wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const footing = (x, z) => Math.max(groundY(x, z), U.uLevel.value - .02);
class Legs {
  // o.legs: [{ hip:[x,y,z], foot:[x,z], l:[upper, lower], w: thickness, pole:[x,y,z], grp, late }] in the body's own units
  constructor(g, torso, mat, o) {
    const n2 = o.legs.length === 2;
    Object.assign(this, { ankle: .04, lift: .1, stride: 1, pitchK: .88, rollK: n2 ? .2 : .72, belly: null, under: null, span: .06, waddle: 0, hipAt: null, tuck: null, pivot: o.legs[0].hip[1] }, o);
    const n = o.legs.length, make = k => { if (!k) return null; const m = new THREE.InstancedMesh(k.build(), mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
    this.torso = torso; this.up = make(o.upper); this.lo = make(o.lower); this.ft = make(o.sole); this.L0 = o.L0; this.home = torso.position.y;
    this.f = o.legs.map(l => ({ ...l, x: l.foot[0], y: 0, z: l.foot[1], px: 0, py: 0, pz: 0, wx: 0, wy: 0, wz: 0, k: 2, T: .2, yaw: 0, py0: 0, tip: 0, lean: 0, toe: 0 }));
    this.reach = o.legs.reduce((a, l) => a + l.l[0] + l.l[1], 0) / n; const xs = o.legs.map(l => l.foot[0]), zs = o.legs.map(l => l.foot[1]); this.zMid = (Math.max(...zs) + Math.min(...zs)) / 2; this.long = Math.max(...zs) - Math.min(...zs); this.wide = Math.max(...xs) - Math.min(...xs);
    this.y = 0; this.vy = 0; this.pitch = 0; this.vp = 0; this.roll = 0; this.vr = 0; this.set = false; this.dip = 0; this.nod = 0; this.bob = 0; this.thud = 0;
  }
  spot(c, x, z) { const k = c.sp.size, s = Math.sin(c.rot), q = Math.cos(c.rot); return [c.x + (x * q + z * s) * k, c.z + (-x * s + z * q) * k]; }
  plant(c, f, x, z) { f.wx = x; f.wz = z; f.wy = footing(x, z); f.k = 2; f.yaw = c.rot; f.toe = 0; const l = this.lie(c, f, x, z); f.wy = l.y; f.tip = l.tip; f.lean = l.lean; }
  // how a foot lies at a spot: heel to toe, side to side, and high enough for both ends
  lie(c, f, x, z) { const e = this.span * f.w * c.sp.size + .004, s = Math.sin(c.rot), q = Math.cos(c.rot), a = footing(x + s * e, z + q * e), b = footing(x - s * e, z - q * e), w = e * .7, l = footing(x + q * w, z - s * w), r = footing(x - q * w, z + s * w); return { y: Math.max(footing(x, z), (a + b) / 2, (l + r) / 2), tip: clamp(-Math.atan2(a - b, e * 2), -.9, .9), lean: clamp(Math.atan2(l - r, w * 2), -.8, .8) }; }
  // the lowest points of the body, read from its real shape: a grid of the underside
  feel() {
    const cells = new Map(), v = V(), inv = new THREE.Matrix4(); this.torso.updateWorldMatrix(true, true); inv.copy(this.torso.matrixWorld).invert(); const read = o => { if (!o.isMesh || !o.visible) return; const P = o.geometry.attributes.position, m = o.matrixWorld.clone().premultiply(inv); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); const key = Math.round(v.x / .13) + '|' + Math.round(v.z / .15), c = cells.get(key); if (!c || v.y < c[1]) cells.set(key, [v.x, v.y, v.z]); } };
    if (this.under) this.under.forEach(read); else this.torso.traverse(read); let lo = 9; for (const p of cells.values()) lo = Math.min(lo, p[1]); this.belly = [...cells.values()].filter(p => p[1] < lo + .14 + Math.abs(p[2]) * .75 + Math.abs(p[0]) * .6).sort((a, b) => a[1] - Math.abs(a[2]) * .75 - b[1] + Math.abs(b[2]) * .75).slice(0, 26); for (const f of this.f) if (!f.seg) this.belly.push([f.hip[0] * 1.15, f.hip[1] - (this.hipR || .02), f.hip[2]]);
  }
  // c: the creature (x, z, rot, mx, mz = velocity over the land). fly: null on the ground, or 0..1 through a leap
  update(dt, c, fly) {
    const k = c.sp.size, s = Math.sin(c.rot), q = Math.cos(c.rot), by = c.g.position.y, F = this.f, v = Math.hypot(c.mx, c.mz), ux = v > .004 ? c.mx / v : 0, uz = v > .004 ? c.mz / v : 0;
    const A = this.reach * k * this.stride * (.55 + .45 * clamp(v / (c.pace || .2))), T = v > .01 ? clamp(.52 * A / v, .07, .42) : .2, n2 = F.length === 2, fresh = !this.set; if (!this.belly) this.feel(); this.set = true; this.thud = 0; let lift_ = 0;
    if (fresh) this.y = by;
    if (fly == null) {
      let best = -1, need = 0;
      for (let i = 0; i < F.length; i++) {
        const f = F[i], [rx, rz] = this.spot(c, f.foot[0] * Math.cos(this.roll), f.foot[1] * Math.cos(this.pitch) - (n2 ? 0 : Math.sin(this.pitch) * this.pivot * .3)), ex = f.wx - rx, ez = f.wz - rz, e = Math.hypot(ex, ez); f.rx = rx; f.rz = rz;
        if (fresh || e > this.reach * k * 3) { this.plant(c, f, rx, rz); continue; } if (f.k < 1) continue;
        const back = -(ex * ux + ez * uz), turned = Math.abs(wrap(c.rot - f.yaw)); f.want = Math.max(v > .01 ? back / (A * .5) : e / (A * .42), e / (A * .72), turned / .55); if (f.want > 1 && f.want > need) { need = f.want; best = f.grp; }
      }
      const busy = F.some(f => f.grp !== best && f.k < .82);
      if (best >= 0 && !busy) for (const f of F) if (f.grp === best && f.k >= 1 && f.want > .35) { f.k = -(f.late || 0); f.px = f.wx; f.py = f.wy; f.pz = f.wz; f.T = T; f.py0 = f.yaw; f.tip0 = f.tip; f.lean0 = f.lean; }
      for (const f of F) if (f.k < 1) {
        f.T = Math.min(f.T, Math.max(T, .07)); f.k += dt / f.T; if (f.k <= 0) continue;
        const left = Math.max(0, 1 - f.k) * f.T, tx = f.rx + c.mx * left + ux * A * .5, tz = f.rz + c.mz * left + uz * A * .5;
        if (f.k >= 1) { this.plant(c, f, tx, tz); this.thud++; c.step?.(tx, tz, f); continue; }
        const e = f.k * f.k * (3 - 2 * f.k), h = Math.sin(f.k * Math.PI); f.wx = lerp(f.px, tx, e); f.wz = lerp(f.pz, tz, e); const l = this.lie(c, f, f.wx, f.wz), up = h * this.lift * k; f.wy = Math.max(lerp(f.py, footing(tx, tz), e), l.y) + up; f.yaw = f.py0 + wrap(c.rot - f.py0) * e; f.tip = lerp(f.tip, l.tip, .4); f.lean = lerp(f.lean, l.lean, .4); f.toe = Math.sin(f.k * TAU) * .5 * (1 - f.k * .5) * clamp((f.wy - l.y) / (this.span * k * .6)); lift_ = Math.max(lift_, h);
      }
    } else {
      const out = smooth(0, .22, fly), down = smooth(.55, 1, fly), ahead = Math.max(0, 1 - fly) * (c.leapT || .3);
      for (const f of F) {
        if (fly <= .001 || f.k !== -9) { f.k = -9; f.px = f.wx; f.py = f.wy; f.pz = f.wz; } const p = this.tuck(f, fly), [ax, az] = this.spot(c, p[0], p[2]), [rx, rz] = this.spot(c, f.foot[0], f.foot[1]), tx = rx + c.mx * ahead, tz = rz + c.mz * ahead, ay = this.y + p[1] * k;
        f.wx = lerp(lerp(f.px, ax, out), tx, down); f.wz = lerp(lerp(f.pz, az, out), tz, down); f.wy = Math.max(lerp(lerp(f.py, ay, out), footing(tx, tz), down), 0); const l = this.lie(c, f, f.wx, f.wz), near = 1 - clamp((f.wy - l.y) / (this.span * k * 1.6)); f.wy = Math.max(f.wy, l.y); f.yaw = c.rot; f.tip = l.tip * near; f.lean = l.lean * near; f.toe = (p[3] || 0) * out * (1 - down) * (1 - near);
        if (fly >= 1) { this.plant(c, f, rx, rz); this.thud++; c.step?.(rx, rz, f); }
      }
    }
    // where the feet say the body should be
    let yf = 0, yb = 0, nf = 0, nb = 0, yl = 0, yr = 0, nl = 0, nr = 0, my = 0; for (const f of F) { const y = f.k >= 1 ? f.wy : f.k === -9 ? this.y : f.k <= 0 ? f.py : lerp(f.py, f.wy - Math.sin(f.k * Math.PI) * this.lift * k, f.k); my += y; if (f.foot[1] > this.zMid + .01) { yf += y; nf++; } else if (f.foot[1] < this.zMid - .01) { yb += y; nb++; } if (f.foot[0] > 0) { yr += y; nr++; } else { yl += y; nl++; } } my /= F.length;
    let pt = nf && nb ? -Math.atan2(yf / nf - yb / nb, this.long * k * .8) * this.pitchK : 0, rt = nl && nr ? Math.atan2(yr / nr - yl / nl, this.wide * k) * this.rollK : 0;
    const ac = clamp((v - (this.v0 ?? v)) / Math.max(dt, .004), -1.5, 1.5); this.v0 = v; pt = clamp(pt, -.85, .85) + ac * .05 + this.nod; rt = clamp(rt, -.62, .62) - clamp((c.w || 0) * v * .35, -.16, .16); if (this.waddle) for (const f of F) if (f.k > 0 && f.k < 1) rt += this.waddle * Math.sign(f.foot[0]) * Math.sin(f.k * Math.PI);
    let yt = my + this.dip * k + lift_ * this.lift * k * (F.length === 2 ? .4 : .28);
    if (fly == null) {
      // never higher than the legs can reach
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), sr = Math.sin(this.roll);
      for (const f of F) { if (f.k < 1) continue; const dx = f.wx - c.x, dz = f.wz - c.z, lx = (dx * q - dz * s) / k, lz = (dx * s + dz * q) / k, hx = f.hip[0], hy = f.hip[1], hz = f.hip[2], H = this.pivot, hh = this.home + H + (hy - H) * cp - hz * sp + hx * sr, r = (f.l[0] + f.l[1]) * .995, o = Math.hypot(lx - hx, lz - hz * cp - (hy - H) * sp); yt = Math.min(yt, f.wy + (this.ankle + Math.sqrt(Math.max(.02, r * r - o * o)) - hh) * k); }
    } else { const [ax, az] = this.spot(c, 0, this.long * .6 + .1), [bx, bz] = this.spot(c, 0, -this.long * .6 - .1); yt = by; pt = this.leap(fly) - Math.atan2(footing(ax, az) - footing(bx, bz), (this.long * 1.2 + .2) * k) * .9; rt = this.roll * .8; }
    if (fresh) { this.y = yt; this.pitch = pt; this.roll = rt; }
    const h = Math.min(dt, .034); if (fly == null) { this.vy += ((yt - this.y) * 190 - this.vy * 19) * h; this.y += this.vy * h; this.hang = this.y - by; } else { this.hang *= Math.exp(-dt * 16); this.y = by + this.hang; this.vy = 0; } this.vp += ((pt - this.pitch) * 120 - this.vp * 17) * h; this.pitch += this.vp * h; this.vr += ((rt - this.roll) * 120 - this.vr * 17) * h; this.roll += this.vr * h;
    // and no part of the body may dip into a rise
    let up = 0; this.off = (this.y - by) / k; this.body(); this.torso.updateMatrix(); for (const p of this.belly) { const b = LEG.b.set(p[0], p[1], p[2]).applyMatrix4(this.torso.matrix), [wx, wz] = this.spot(c, b.x, b.z); up = Math.max(up, footing(wx, wz) + .003 - (by + b.y * k)); }
    if (up > 0) { this.y += up; this.vy = Math.max(this.vy, 0); }
    for (const f of F) { const dx = f.wx - c.x, dz = f.wz - c.z; f.x = (dx * q - dz * s) / k; f.z = (dx * s + dz * q) / k; f.y = (f.wy - by) / k; f.turn = wrap(f.yaw - c.rot); }
    this.off = (this.y - by) / k;
  }
  leap(k) { return lerp(-.42, .34, smooth(.1, .95, k)) * (this.f.length === 2 ? .5 : 1); }
  // settle the body and bend every knee
  body(nod = 0) { const t = this.torso, H = this.pivot, p = this.pitch + nod, r = this.roll; t.rotation.set(p, 0, r); t.position.set(H * Math.sin(r), this.home + (this.off || 0) + H - H * Math.cos(r) * Math.cos(p), -H * Math.cos(r) * Math.sin(p)); }
  // how far a beak can swing down before it meets the land
  bend(c, ty, tz) { const k = c.sp.size, y = ty - this.pivot; for (let a = .08; a < 1.3; a += .08) { const cs = Math.cos(a), sn = Math.sin(a), [x, z] = this.spot(c, 0, tz * cs + y * sn); if (this.y + (this.home + this.pivot + y * cs - tz * sn) * k < footing(x, z) + .012) return a - .08; } return 1.25; }
  // tucked up under a flying body
  fold(k) { for (const f of this.f) { f.x = f.foot[0]; f.y = lerp(0, f.hip[1] - this.reach * .35, k); f.z = lerp(f.foot[1], f.foot[1] - this.reach * .75, k); f.toe = k * 1.2; f.tip = f.lean = 0; } }
  pose() {
    const { a, b, c, d, e, down, q, eu, m, s } = LEG, t = this.torso; t.updateMatrix();
    this.f.forEach((f, i) => {
      if (this.hipAt) this.hipAt(f, a); else a.set(...f.hip).applyMatrix4(t.matrix); eu.set(f.tip + f.toe, f.turn || 0, f.lean); q.setFromEuler(eu);
      if (this.ft) { m.compose(b.set(f.x, f.y, f.z), q, s.setScalar(f.w)); this.ft.setMatrixAt(i, m); } b.set(f.x, f.y, f.z).add(c.set(0, this.ankle * f.w, 0).applyQuaternion(q));
      const [l1, l2] = f.l; d.subVectors(b, a); let D = d.length() || 1e-4; d.divideScalar(D); const st = Math.max(1, D / ((l1 + l2) * .9995)), u1 = l1 * st, u2 = l2 * st; D = Math.max(D, Math.abs(u1 - u2) + 1e-3); const x = (u1 * u1 - u2 * u2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, u1 * u1 - x * x)); e.set(...f.pole); e.addScaledVector(d, -e.dot(d)).normalize(); c.copy(a).addScaledVector(d, x).addScaledVector(e, h); c.y = Math.max(c.y, f.y - Math.tan(f.tip) * (c.z - f.z) + Math.tan(f.lean) * (c.x - f.x) + this.ankle * f.w * 1.15);
      this.bone(this.up, i, a, c, this.L0[0], f.w * (f.w1 || 1)); this.bone(this.lo, i, c, b, this.L0[1], f.w);
    });
    for (const o of [this.up, this.lo, this.ft]) if (o) o.instanceMatrix.needsUpdate = true;
  }
  bone(im, i, a, b, L, w) { const { d, q, m, s, down } = LEG; d.subVectors(b, a); const l = d.length() || 1e-4; q.setFromUnitVectors(down, d.divideScalar(l)); m.compose(a, q, s.set(w, l / L, w)); im.setMatrixAt(i, m); }
  show(on) { for (const o of [this.up, this.lo, this.ft]) if (o) o.visible = on; }
}
// one bone hanging down from its joint, thick end first
const bone = (L, r0, r1, c1, c2 = c1, n = 9) => { const k = new Geo(); k.add(tube([[0, 0, 0], [0, -L * .5, 0], [0, -L, 0]], r0, r1, n, 5), c1, { c2, ramp: [.05, .8] }); k.add(SPH(n, 7), c2, { s: r0 }); k.add(SPH(n, 6), c1, { s: r1, p: [0, -L, 0] }); return k; };
