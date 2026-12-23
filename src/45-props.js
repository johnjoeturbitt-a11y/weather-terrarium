// ───────────────────────────── things that belong to each landscape ─────────────────────────────
// Every soil gets its own small objects, placed once from the soil's seed. land.props lists what they stand on, so
// plants and creatures keep clear: { x, z, r }.
const PROP = {
  log(k, r) {      // a fallen, mossy trunk with bracket fungi
    k.push([0, .1, 0], [0, 0, Math.PI / 2]); k.add(CYL(1, 1, 18), '#5b4433', { c2: '#6b5140', s: [.115, .82, .115], p: [0, -.41, 0] });
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; k.add(CAPS, '#4c3829', { c2: '#77604b', p: [Math.cos(a) * .112, (r() - .5) * .3, Math.sin(a) * .112], s: [.012, .15 + r() * .08, .012] }); }
    for (const e of [-.412, .412]) { k.add(CYL(1, 1, 18), '#cda878', { s: [.1, .006, .1], p: [0, e, 0] }); for (const q of [.075, .05, .024]) k.add(CYL(1, 1, 18), q === .05 ? '#cda878' : '#a97f55', { s: [q, .008, q], p: [0, e + Math.sign(e) * .001 * (.1 - q) * 40, 0] }); }
    k.pop(); k.add(tube([[-.1, .16, .02], [-.13, .28, .06], [-.2, .36, .1]], .03, .012, 7, 6), '#5b4433', { c2: '#7a614c' });
    for (let i = 0; i < 26; i++) { const x = (r() - .5) * .74, a = (r() - .5) * 1.5, s = .03 + r() * .04; k.add(SPH(9, 7), '#4f7f32', { c2: '#9cc455', p: [x, .1 + Math.cos(a) * .108, Math.sin(a) * .108], s: [s * 1.5, s * .55, s] }); }
    for (let i = 0; i < 6; i++) { const x = -.28 + i * .1 + r() * .05, s = .038 + r() * .03; k.add(HEMI, '#e8a85a', { c2: '#8f4f2a', p: [x, .1 + r() * .06, .105], s: [s, s * .35, s] }); k.add(CYL(1, 1, 12), '#fff0d2', { p: [x, .097 + r() * .001, .105], s: [s * .97, .004, s * .97] }); }
  },
  stump(k, r) {
    k.add(CYL(.84, 1.1, 16), '#5a4334', { c2: '#7b614b', s: [.15, .17, .15] }); k.add(CYL(1, 1, 16), '#d3b082', { s: [.122, .006, .122], p: [0, .168, 0] }); for (const q of [.094, .064, .034]) k.add(CYL(1, 1, 16), q === .064 ? '#d3b082' : '#a77d55', { s: [q, .003 + (.1 - q) * .02, q], p: [0, .172, 0] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r() * .4; k.add(tube([[Math.cos(a) * .1, .08, Math.sin(a) * .1], [Math.cos(a) * .17, .02, Math.sin(a) * .17], [Math.cos(a) * .25, -.04, Math.sin(a) * .25]], .036, .012, 6, 5), '#5a4334'); }
    for (let i = 0; i < 12; i++) { const a = r() * TAU, y = .02 + r() * .12, s = .03 + r() * .03; k.add(SPH(8, 6), '#55853a', { c2: '#a3c95c', p: [Math.cos(a) * .148, y, Math.sin(a) * .148], s: [s, s * .7, s] }); }
    k.push([.03, .175, -.02]); for (let i = 0; i < 3; i++) { const h = .05 + i * .02, x = i * .034 - .03; k.add(CYL(.7, 1, 7), '#f0e6cf', { s: [.007, h, .007], p: [x, 0, i * .02] }); k.add(HEMI, '#c9563c', { c2: '#ef8f62', s: [.026, .024, .026], p: [x, h - .004, i * .02] }); } k.pop();
  },
  step(k, r) { k.add(CYL(.9, 1, 9), '#8b8f86', { c2: '#a9ada2', s: [.13, .035, .105] }); for (let i = 0; i < 5; i++) { const a = r() * TAU; k.add(SPH(7, 5), '#5c8a3c', { p: [Math.cos(a) * .115, .024, Math.sin(a) * .09], s: [.03, .012, .022] }); } },
  lantern(k) {     // the small stone lantern that lights itself at dusk
    const a = '#8a8f8d', b = '#b7bcb6'; k.add(CYL(.86, 1, 6), a, { c2: b, s: [.105, .035, .105] }); k.add(CYL(.8, 1, 6), a, { c2: b, s: [.04, .17, .04], p: [0, .03, 0] }); k.add(CYL(1, .62, 6), a, { c2: b, s: [.1, .04, .1], p: [0, .19, 0] });
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; k.add(CYL(1, 1, 4), b, { s: [.012, .09, .012], p: [Math.cos(q) * .072, .225, Math.sin(q) * .072] }); } k.add(CYL(1, 1, 12), '#fff0b8', { s: [.048, .08, .048], p: [0, .23, 0] });
    k.add(CYL(.24, 1, 6), a, { c2: b, s: [.15, .07, .15], p: [0, .312, 0] }); k.add(CYL(.9, 1, 6), a, { s: [.155, .014, .155], p: [0, .305, 0] }); k.add(SPH(10, 8), b, { s: [.026, .036, .026], p: [0, .402, 0] });
  },
  post(k) {        // the moor and the dunes hang theirs from a crooked branch
    k.add(tube([[0, -.03, 0], [.02, .22, 0], [-.01, .42, .01], [.06, .55, .01], [.16, .55, 0]], .022, .011, 7, 14), '#5e4838', { c2: '#8b7059' }); k.add(CYL(1, 1, 5), '#3d3533', { s: [.003, .06, .003], p: [.155, .49, 0] });
    k.push([.155, .375, 0]); k.add(CYL(1, 1, 8), '#4a4240', { s: [.042, .01, .042] }); k.add(CYL(1, 1, 10), '#fff0b8', { s: [.028, .08, .028], p: [0, .01, 0] }); for (let i = 0; i < 4; i++) { const q = i / 4 * TAU; k.add(CYL(1, 1, 4), '#4a4240', { s: [.0045, .09, .0045], p: [Math.cos(q) * .037, .005, Math.sin(q) * .037] }); } k.add(CONE(8), '#4a4240', { c2: '#7a6c66', s: [.052, .045, .052], p: [0, .092, 0] }); k.pop();
  },
  cactus(k, r) {
    const arm = (pts, q) => { k.add(tube(pts, q, q * .8, 12, 14), '#4f8258', { c2: '#8fbf78' }); const e = pts[pts.length - 1]; k.add(SPH(12, 9), '#8fbf78', { p: e, s: q * .82 }); };
    arm([[0, -.02, 0], [0, .25, 0], [0, .56, 0]], .085); arm([[.05, .2, 0], [.17, .21, 0], [.2, .27, 0], [.2, .4, 0]], .046); arm([[-.05, .29, .01], [-.15, .3, .01], [-.18, .35, .01], [-.18, .44, .01]], .04);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + j * .1, y = .05 + j * .06; k.add(CONE(3), '#fff6dc', { s: [.0035, .035, .0035], p: [Math.cos(a) * .08, y, Math.sin(a) * .08], r: [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4] }); }
    for (const [x, y, z] of [[.02, .625, .02], [.2, .425, 0], [-.18, .465, .02]]) for (let i = 0; i < 6; i++) k.add(blade(.05, .02, .6, 3), '#ec5f8d', { c2: '#ffc4d6', p: [x, y, z], r: [.7, i / 6 * TAU, 0, 'YXZ'] });
  },
  arch(k, r) {     // wind-worn sandstone
    const P = [[-.36, -.06, 0], [-.35, .2, .02], [-.22, .45, .02], [.02, .52, 0], [.25, .42, -.02], [.34, .18, 0], [.36, -.06, .02]], g = tube(P, .13, .12, 14, 30), Q = g.attributes.position, n = makeNoise(77); for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), q = .05 * n(x * 5, y * 7) + .02 * Math.sin(y * 60 + n(x * 3, z * 3) * 3); Q.setXYZ(i, x * (1 + q * .5), y + q * .4, z * (1 + q * 6) * (y < .15 ? 1.3 : 1)); } g.computeVertexNormals();
    k.add(g, '#a8643f', { c2: '#eab47c' }); for (const [x, z, s] of [[-.47, .1, .07], [.46, .12, .09], [.2, .2, .05]]) k.add(SPH(9, 7), '#b57148', { c2: '#e3ab74', p: [x, .01, z], s: [s, s * .7, s] });
  },
  branch(k) { const w = '#b9a68c', e = '#efe3cd'; k.add(tube([[-.42, .02, 0], [-.15, .1, .03], [.12, .06, -.02], [.4, .16, .03]], .045, .014, 9, 18), w, { c2: e }); k.add(tube([[-.05, .09, .02], [.06, .2, .09], [.14, .32, .1]], .024, .006, 7, 9), w, { c2: e }); k.add(tube([[.15, .07, -.01], [.24, .12, -.11], [.3, .23, -.16]], .02, .005, 7, 8), w, { c2: e }); k.add(tube([[-.25, .07, .01], [-.27, .18, -.05], [-.34, .25, -.06]], .018, .005, 7, 8), w, { c2: e }); },
  boat(k) {        // pulled up on the sand, oars in
    const g = G('hull', () => { const p = [], ix = [], N = 18, M = 8; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, w = Math.pow(1 - Math.pow(Math.abs(t), 2.3), .75) * .15 + .004, d = .115 * (1 - Math.pow(Math.abs(t), 3) * .5), up = .05 * t * t; for (let j = 0; j <= M; j++) { const a = j / M * Math.PI; p.push(Math.cos(a) * w, .12 + up - Math.pow(Math.sin(a), .7) * d, t * .38); if (i < N && j < M) { const q = i * (M + 1) + j; ix.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
    k.add(g, '#2f6f86', { c2: '#e9f0ea', ramp: [.62, .7] }); k.add(g, '#8d6a4b', { c2: '#c7a27a', s: [.9, .93, .93], p: [0, .014, 0] });
    for (const s of [-1, 1]) k.add(tube([[0, .175, -.378], [s * .125, .137, -.2], [s * .154, .127, 0], [s * .125, .137, .2], [0, .175, .378]], .009, .009, 6, 20), '#b88555'); for (const z of [-.15, .1]) k.add(new THREE.BoxGeometry(1, 1, 1), '#c79a6c', { s: [.25, .012, .05], p: [0, .095, z] });
    k.push([.02, .13, 0], [.06, .16, 0]); k.add(CYL(1, 1, 6), '#d9b98e', { s: [.007, .5, .007], p: [0, 0, -.25], r: [Math.PI / 2, 0, 0] }); k.add(SPH(8, 6), '#e2744f', { s: [.028, .006, .055], p: [0, 0, .26] }); k.pop();
  },
  shells(k, r) {
    const fan = G('fan', () => { const p = [0, 0, 0], ix = [], n = 24; for (let i = 0; i <= n; i++) { const a = (i / n - .5) * 2.3, q = 1 + (i % 3 === 1 ? .05 : -.02); p.push(Math.sin(a) * q, .18 + (i % 3 === 1 ? .09 : 0), Math.cos(a) * q); if (i < n) ix.push(0, i + 1, i + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
    for (const [x, z, s, c, d] of [[0, 0, .07, '#e98f7c', '#ffe4d2'], [.15, .06, .05, '#b58fc4', '#f6e6f6'], [-.12, .11, .042, '#e6b96a', '#fff1cf']]) k.add(fan, c, { c2: d, axis: 'z', p: [x, .01, z], s, r: [0, r() * TAU, 0] });
    k.push([-.09, .012, -.1], [0, r() * TAU, 0]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.add(tube([[0, .008, 0], [Math.sin(a) * .05, .01, Math.cos(a) * .05], [Math.sin(a) * .1, .0, Math.cos(a) * .1]], .024, .007, 8, 6), '#d9603f'); for (let j = 1; j < 5; j++) k.add(SPH(6, 5), '#ffd9b0', { p: [Math.sin(a) * j * .02, .032 - j * .005, Math.cos(a) * j * .02], s: .005 }); } k.pop();
    for (let i = 0; i < 7; i++) k.add(SPH(8, 6), pick2(r, ['#9aa7ab', '#c9c2b4', '#77868c']), { p: [(r() - .5) * .42, .006, (r() - .5) * .36], s: [.018 + r() * .016, .01, .016 + r() * .012] });
  },
  stones(k, r) {   // a small ring of standing stones
    const g = G('mono', () => { const g = new THREE.BoxGeometry(1, 1, 1, 6, 12, 5), P = g.attributes.position, n = makeNoise(31); for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const t = y + .5, w = 1 - .38 * t * t, q = Math.pow(Math.pow(Math.abs(x * 2), 4) + Math.pow(Math.abs(z * 2), 4), .25) || 1, e = Math.hypot(x * 2, z * 2) || 1; x *= lerp(1, q / e, .75); z *= lerp(1, q / e, .75); P.setXYZ(i, x * w + n(y * 3, z * 4) * .1, y + (t > .8 ? x * .22 : 0) + n(x * 4 + 9, z * 4) * .03, z * w + n(x * 4, y * 3 + 5) * .1); } g.computeVertexNormals(); return g.translate(0, .5, 0); });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .5, h = .28 + r() * .24, q = .29; k.add(g, '#5d646b', { c2: '#9aa3a6', p: [Math.cos(a) * q, -.04, Math.sin(a) * q], r: [(r() - .5) * .16, -a + Math.PI / 2, (r() - .5) * .2], s: [.13 + r() * .04, h, .075] }); }
    k.add(g, '#5d646b', { c2: '#8f989c', p: [.04, .05, .03], r: [Math.PI / 2 - .1, .6, 0], s: [.13, .3, .07] });
  },
  wall(k, r) { for (let row = 0; row < 4; row++) { let x = -.46 + row * .05; while (x < .44 - row * .07) { const w = .06 + r() * .06; k.add(SPH(9, 7), pick2(r, ['#6f777b', '#858c8c', '#5f6769']), { c2: '#a4aaa6', p: [x + w * .5, .03 + row * .05, (r() - .5) * .03 + Math.sin(x * 2.4) * .05], s: [w * .62, .031, .052 - row * .004], r: [0, (r() - .5) * .3, (r() - .5) * .12] }); x += w; } } },
};
const PROP_SET = {     // [name, footprint, wants: 'back' | 'shore' | 'any', surface]
  glen: [['log', .5, 'any'], ['stump', .3, 'back'], ['lantern', .2, 'shore'], ['step', .13, 'path', 'rock'], ['step', .13, 'path', 'rock'], ['step', .13, 'path', 'rock'], ['step', .13, 'path', 'rock']],
  dune: [['arch', .6, 'back', 'rock'], ['cactus', .28, 'any'], ['branch', .42, 'any'], ['post', .18, 'shore'], ['cactus', .24, 'any']],
  shore: [['boat', .46, 'shore'], ['shells', .26, 'shore'], ['branch', .42, 'any'], ['lantern', .2, 'any', 'rock'], ['shells', .22, 'any']],
  moor: [['stones', .56, 'back', 'rock'], ['wall', .52, 'any', 'rock'], ['post', .18, 'shore'], ['log', .5, 'any']],
};
const props = {
  lamp: null,
  build(r, seed) {
    land.props = []; this.lamp = null; let step = 0; const taken = world().plants;
    // big things first; anything a player already planted keeps its place
    for (const [name, R1, want, surf] of PROP_SET[land.biome]) {
      let best = null, bs = -1e9; const pa = Math.atan2(land.pz, land.px), pr = land.pr * 1.12;
      for (let i = 0; i < 160; i++) {
        let a = r() * TAU, q = Math.sqrt(r()) * 2.45, x = Math.cos(a) * q, z = Math.sin(a) * q; if (want === 'path') { const t = .5 + step * .3, b = pa + Math.PI - .5; x = land.px + Math.cos(b + t * .35) * (pr + t * .75) + (r() - .5) * .12; z = land.pz + Math.sin(b + t * .35) * (pr + t * .75) + (r() - .5) * .12; }
        const h = height(x, z), e = R1 * .7; if (h < .06 || Math.hypot(x, z) + R1 > 2.88) continue;
        const sl = Math.max(Math.abs(height(x + e, z) - h), Math.abs(height(x - e, z) - h), Math.abs(height(x, z + e) - h), Math.abs(height(x, z - e) - h)); let s = -sl * 5 - (sl > .16 ? 3 : 0);
        if (land.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + R1 + (want === 'path' ? -.02 : .06)) || land.stones.some(p => Math.hypot(p.x - x, p.z - z) < p.s + R1 * .7)) continue;
        for (const p of taken) { const d = Math.hypot(p.x - x, p.z - z); if (d < R1 + .13) s -= 6; }
        const dw = Math.abs(Math.hypot(x - land.px, z - land.pz) - land.pr); s += want === 'back' ? -z * .5 : want === 'shore' ? -dw * 1.6 + .5 : -Math.abs(z) * .15; if (want === 'path') s += 1; if (s > bs) { bs = s; best = { x, z, h }; } if (want === 'path' && s > 0) break;
      }
      if (!best || bs < -3.5) continue; const v = land.props.length, geo = new Geo(); PROP[name](geo, rng(seed + v * 31)); const m = mesh(geo.build(), surf === 'rock' ? MAT.rock : MAT.solid), e = R1 * .55;
      const low = Math.min(best.h, height(best.x + e, best.z), height(best.x - e, best.z), height(best.x, best.z + e), height(best.x, best.z - e)), yaw = want === 'back' ? Math.atan2(best.x, best.z) + Math.PI + (r() - .5) * .5 : r() * TAU;
      m.position.set(best.x, lerp(best.h, low, .6) - .012, best.z); const nx = height(best.x - e, best.z) - height(best.x + e, best.z), nz = height(best.x, best.z - e) - height(best.x, best.z + e), tilt = name === 'lantern' || name === 'post' ? 0 : .8; m.quaternion.setFromUnitVectors(V(0, 1, 0), V(nx * tilt, 2 * e, nz * tilt).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw)); m.scale.setScalar(name === 'step' ? .9 + r() * .3 : name === 'shells' ? 1.15 : 1.3); land.group.add(m);
      if (name === 'lantern' || name === 'post') { m.updateMatrix(); this.lamp = V(...(name === 'post' ? [.155, .42, 0] : [0, .27, 0])).applyMatrix4(m.matrix); }
      land.props.push({ x: best.x, z: best.z, r: R1, flat: name === 'step' || name === 'shells' }); if (want === 'path') step++;
    }
  },
  clear(x, z, m = 0) { return !land.props.some(p => Math.hypot(p.x - x, p.z - z) < p.r + m); },
  update(t) {
    const l = this.lamp; if (!l) return; const k = smooth(.25, .8, Math.max(U.uNight.value, U.uHaze.value * .8, env.dark * .7)); if (k < .01) return; const f = .9 + .07 * Math.sin(t * 7.3) + .05 * Math.sin(t * 13.1);
    glow(l.x, l.y, l.z, .1, '#fff3c4', k * f, 0, 1, 0, 1.6); glow(l.x, l.y, l.z, .62, '#ffb557', k * f * .34); glow(l.x, groundY(l.x, l.z) + .05, l.z, 1.05, '#ff9d3f', k * f * .13);
    for (let i = 0; i < 2; i++) { const a = t * (1.1 + i * .5) + i * 3, q = .13 + .05 * Math.sin(t * 2.3 + i); if (U.uRain.value < .2 && U.uSnow.value < .3) glow(l.x + Math.cos(a) * q, l.y + .03 + Math.sin(t * 1.9 + i * 2) * .05, l.z + Math.sin(a) * q, .016, '#fff1cf', k * .9, 3); }
  },
};

// small things underfoot: clover, tiny flowers, heather, sea thrift, dry seed heads
const COVER = {
  glen: { n: 430, c: ['#ffffff', '#f6e6ff', '#fff3c2'], f(k) { for (let j = 0; j < 5; j++) { const a = j * 2.4, q = .025 + j * .012, x = Math.cos(a) * q, z = Math.sin(a) * q; for (let i = 0; i < 3; i++) k.add(sliver(.026, .013, .3, 2, .7), '#2f6a30', { c2: '#6fae48', p: [x, .02 + j * .003, z], r: [1.2, i / 3 * TAU + j, 0, 'YXZ'] }); } }, g(k) { k.add(CYL(1, 1, 3), '#7fae52', { s: [.0025, .055, .0025] }); for (let i = 0; i < 6; i++) k.add(sliver(.02, .008, .3, 2, .7), '#ffffff', { p: [0, .055, 0], r: [1.15, i / 6 * TAU, 0, 'YXZ'] }); k.add(SPH(6, 4), '#ffc93c', { s: .0065, p: [0, .057, 0] }); } },
  dune: { n: 150, c: ['#fff0c9', '#ffd9b0', '#f7b9a0'], f(k) { for (let i = 0; i < 7; i++) k.add(sliver(.05, .007, .5, 2), '#8c8b52', { c2: '#c9c485', r: [.5, i * 2.4, 0, 'YXZ'] }); }, g(k) { k.add(CYL(1, 1, 3), '#b3a86a', { s: [.003, .075, .003] }); k.add(SPH(7, 5), '#ffffff', { s: [.011, .014, .011], p: [0, .078, 0] }); } },
  shore: { n: 210, c: ['#f7a3c4', '#ffc3d8', '#fff2f6'], f(k) { for (let i = 0; i < 9; i++) k.add(sliver(.045, .005, .3, 2), '#4f7c5a', { c2: '#9dbd8c', r: [.6, i * 2.4, 0, 'YXZ'] }); }, g(k) { k.add(CYL(1, 1, 3), '#86a36e', { s: [.0025, .075, .0025] }); for (let i = 0; i < 6; i++) { const a = i * 2.4; k.add(SPH(6, 4), '#ffffff', { s: .008, p: [Math.cos(a) * .009, .077 + (i % 2) * .005, Math.sin(a) * .009] }); } } },
  moor: { n: 460, c: ['#c77fd6', '#a765c4', '#e6a9e0'], f(k) { for (let i = 0; i < 8; i++) k.add(sliver(.055, .006, .3, 2), '#4d6340', { c2: '#7f9660', r: [.5, i * 2.4, 0, 'YXZ'] }); }, g(k) { for (let j = 0; j < 4; j++) { const a = j * 1.7, x = Math.cos(a) * .022, z = Math.sin(a) * .022; for (let i = 0; i < 5; i++) k.add(SPH(5, 4), '#ffffff', { s: .0078, p: [x * (1 + i * .16) + (i % 2) * .005, .035 + i * .0125, z * (1 + i * .16)] }); } } },
};
const flatLit = k => { for (let i = 0; i < k.N.length; i += 3) { k.N[i] *= .3; k.N[i + 1] = 1; k.N[i + 2] *= .3; } };
function groundCover(r) {
  const b = COVER[land.biome], leaf = G('cl' + land.biome, () => { const k = new Geo(); b.f(k); flatLit(k); return k.build(); }).clone(), flo = G('cf' + land.biome, () => { const k = new Geo(); b.g(k); return k.build(); }).clone(), a = new THREE.InstancedMesh(leaf, MAT.plant, b.n), f = new THREE.InstancedMesh(flo, MAT.plant, b.n), o = new THREE.Object3D(), kc = new THREE.Color(); let n = 0, m = 0;
  for (let t = 0; t < b.n * 9 && n < b.n; t++) { const an = r() * TAU, q = Math.sqrt(r()) * 2.9, x = Math.cos(an) * q, z = Math.sin(an) * q, h = height(x, z), d = land.noise(x * 1.6 + 31, z * 1.6 + 7) * .5 + .5; if (h < .08 || d < .42 || r() > (d - .3) * 2 || !props.clear(x, z, -.05)) continue; const s = .9 + r() * .9; o.position.set(x, h - .003, z); o.rotation.set(0, r() * TAU, 0); o.scale.setScalar(s); o.updateMatrix(); const l = .75 + r() * .45; a.setMatrixAt(n, o.matrix); a.setColorAt(n++, kc.setRGB(l, l, l)); if (r() < .62) { f.setMatrixAt(m, o.matrix); f.setColorAt(m++, C(pick2(r, b.c))); } }
  a.count = n; f.count = m; a.receiveShadow = f.receiveShadow = true; land.group.add(a, f);
}
