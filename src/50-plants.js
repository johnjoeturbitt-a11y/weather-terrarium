// ───────────────────────────── plants ─────────────────────────────
const PLANT_BUILD = {
  daisy(k, r) {
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + r(), q = .03 + r() * .15, h = .2 + r() * .16, x = Math.cos(a) * q, z = Math.sin(a) * q, tx = x * 1.8, tz = z * 1.8;
      k.add(tube([[x * .5, 0, z * .5], [x, h * .5, z], [tx, h, tz]], .008, .006, 5, 6), '#4f8a3a', { sw: .8 });
      const tilt = [.25 + r() * .3, r() * TAU, 0, 'YXZ']; k.push([tx, h, tz], [tilt[0] * Math.cos(a), 0, -tilt[0] * Math.sin(a)]);
      for (let j = 0; j < 11; j++) k.add(blade(.075, .017, .25, 3, .6), '#fffaf2', { r: [1.35, j / 11 * TAU, 0, 'YXZ'], c2: '#ffffff', sw: .8 });
      k.add(SPH(10, 8), '#f0a91e', { c2: '#ffd64a', s: [.026, .018, .026], p: [0, .006, 0], sw: .8 }); k.pop();
    }
    for (let i = 0; i < 9; i++) k.add(blade(.12 + r() * .05, .02, .9, 4), '#4c8a37', { c2: '#83b94e', r: [.7, r() * TAU, 0, 'YXZ'], sw: .5 });
  },
  fern(k, r) {
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * TAU + r() * .5, L = .36 + r() * .16, lift = .75 + r() * .35; k.push([0, 0, 0], [0, a, 0]);
      const pt = t => [0, L * lift * Math.sin(t * 1.9) * .95, L * t * 1.05]; k.add(tube([pt(0), pt(.33), pt(.66), pt(1)], .008, .003, 5, 8), '#5b8f3c', { sw: .7 });
      for (let j = 1; j < 11; j++) { const t = j / 11, p = pt(t), w = .125 * Math.sin(Math.PI * Math.pow(t, .7)) + .012; for (const s of [-1, 1]) k.add(blade(w, w * .2, .5, 3), '#3f7d35', { c2: '#8cc455', p, r: [.35 + t * .5, s * 1.25, s * -1.2], sw: .7 }); } k.pop();
    }
    k.add(tube([[0, 0, 0], [.02, .16, .02], [.0, .25, .05], [-.03, .22, .08]], .014, .008, 6, 8), '#7fae4c', { sw: .4 });
  },
  mushroom(k, r) {
    const cap = G('mcap', () => new THREE.LatheGeometry([[.0, 1], [.35, .95], [.7, .72], [.95, .36], [1, .12], [.9, .02], [.5, .1], [.15, .14]].map(p => new THREE.Vector2(...p)).reverse(), 22));
    const hue = pick2(r, [['#a83a2c', '#e8694a'], ['#b5762f', '#eeb35c'], ['#7a5a9a', '#b795d6']]);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + r(), q = i ? .1 + r() * .13 : 0, h = i ? .1 + r() * .14 : .3, s = h * .55 + .02, x = Math.cos(a) * q, z = Math.sin(a) * q, l = i ? (r() - .5) * .3 : .05;
      k.push([x, 0, z], [l, 0, l]); k.add(CYL(.62, 1, 10), '#e3d6bd', { c2: '#fff7e6', s: [s * .3, h, s * .3] }); k.add(cap, hue[0], { c2: hue[1], s: [s, s * .82, s], p: [0, h * .9, 0], sw: .06 });
      for (let j = 0; j < 7; j++) { const b = j * 2.4, e = .35 + r() * .75; k.add(SPH(8, 6), '#fff4e2', { p: [Math.sin(e) * Math.cos(b) * s * .84, h * .9 + Math.cos(e) * s * .8, Math.sin(e) * Math.sin(b) * s * .84], s: s * (.07 + r() * .07) }); } k.pop();
    }
  },
  pine(k, r) {
    k.add(tube([[0, -.05, 0], [.01, .5, .01], [0, 1.45, 0]], .062, .014, 8, 8), '#5a3d2b', { c2: '#7a5539' });
    for (let j = 0; j < 12; j++) { const t = j / 11, y = .24 + t * 1.16, R1 = lerp(.5, .14, Math.pow(t, .85)) * (j % 2 ? .93 : 1), n = Math.round(lerp(23, 11, t)); for (let i = 0; i < n; i++) { const a = i / n * TAU + j * .7 + r() * .25; k.push([0, y + r() * .05, 0], [0, a, 0]); const L = R1 * (.85 + r() * .3); k.add(blade(L, L * .2 + .01, .5, 4, .42, -.32), '#173f30', { c2: '#4c8648', ramp: [.2, 1], r: [1.72 - t * .5, 0, 0], sw: .035 }); k.add(blade(L * .72, L * .15 + .008, .6, 3, .42, -.3), '#1f5039', { c2: '#639c55', r: [1.42 - t * .5, .35, 0], p: [0, .05, 0], sw: .035 }); k.pop(); } }
    for (let i = 0; i < 9; i++) k.add(blade(.15, .026, .3, 3, .42, -.3), '#1f5039', { c2: '#6fa65c', r: [.5 + (i % 3) * .22, i * 2.4, 0, 'YXZ'], p: [0, 1.4, 0], sw: .04 }); k.add(CONE(6), '#3f7a48', { c2: '#8cc271', s: [.022, .17, .022], p: [0, 1.42, 0], sw: .04 });
  },
  lily(k, r) {
    const pad = G('pad', () => { const g = new THREE.CircleGeometry(1, 30, .22, TAU - .44).rotateX(-Math.PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = Math.hypot(P.getX(i), P.getZ(i)); P.setY(i, q > .9 ? .07 : 0); } g.computeVertexNormals(); return g; });
    [[0, 0, .23], [.36, .1, .17], [-.2, .33, .18], [.08, -.33, .14]].forEach(([x, z, s], i) => { k.add(pad, i % 2 ? '#4f9a4a' : '#3f8a47', { p: [x, .012 + i * .003, z], r: [0, r() * TAU, 0], s: [s, s * .6, s] }); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU; k.add(CYL(.3, 1, 4), '#8cc96e', { p: [x, .016 + i * .003, z], r: [0, a, Math.PI / 2], s: [.004, s * .8, .004] }); } });
    k.push([-.01, .03, .02], [.12, 0, .1]); for (let l = 0; l < 3; l++) for (let j = 0; j < 9 - l; j++) k.add(blade(.13 - l * .018, .032, .5 - l * .25, 4, .5, .4), '#f07fae', { c2: '#fff0f6', r: [1.12 - l * .38, j / (9 - l) * TAU + l * .3, 0, 'YXZ'] }); k.add(SPH(10, 8), '#ffd24a', { s: .024, p: [0, .02, 0] }); k.pop();
  },
  reed(k, r) {
    for (let i = 0; i < 15; i++) { const a = r() * TAU, q = r() * .13; k.add(blade(.5 + r() * .42, .013, .25 + r() * .5, 6, .35, .15), '#4c7f3f', { c2: '#a3bd5c', p: [Math.cos(a) * q, -.05, Math.sin(a) * q], r: [.06 + r() * .14, r() * TAU, 0, 'YXZ'], sw: .32 }); }
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), q = .03 + r() * .08, h = .72 + r() * .28, x = Math.cos(a) * q, z = Math.sin(a) * q; k.add(tube([[x, -.05, z], [x * 1.3, h * .6, z * 1.3], [x * 1.7, h, z * 1.7]], .009, .006, 5, 6), '#6f9148', { sw: .3 }); k.add(CAPS, '#5f3a22', { c2: '#8a5a35', p: [x * 1.65, h - .03, z * 1.65], s: [.024, .055, .024], sw: .3 }); k.add(CONE(5), '#c9b27a', { p: [x * 1.7, h + .04, z * 1.7], s: [.006, .06, .006], sw: .3 }); }
  },
  lavender(k, r) {
    for (let i = 0; i < 17; i++) { const a = r() * TAU, l = .1 + r() * .35, h = .3 + r() * .14, x = Math.cos(a) * l * .3, z = Math.sin(a) * l * .3, X = Math.cos(a) * l * .62, Z = Math.sin(a) * l * .62; k.add(tube([[x * .5, 0, z * .5], [x, h * .5, z], [X, h, Z]], .007, .005, 5, 5), '#7c9a68', { sw: .8 }); for (let j = 0; j < 7; j++) { const t = j / 6, s = .019 * (1 - t * .55); k.add(SPH(7, 5), '#6a4fb3', { c2: '#b59aee', p: [lerp(X, X + x * .4, t) + (r() - .5) * .01, h - .01 + t * .125, lerp(Z, Z + z * .4, t)], s: [s, s * .85, s], sw: .8 }); } }
    for (let i = 0; i < 16; i++) k.add(blade(.13 + r() * .06, .009, .5, 3), '#7f9f77', { c2: '#b3c7a0', r: [.5 + r() * .4, r() * TAU, 0, 'YXZ'], sw: .5 });
  },
  birch(k, r) {
    const lean = (r() - .5) * .3, T = t => [lean * t * t, 1.5 * t - .05, .06 * Math.sin(t * 3)]; k.add(tube([T(0), T(.3), T(.65), T(1)], .06, .018, 9, 12), '#f3efe6');
    for (let i = 0; i < 15; i++) { const t = .03 + r() * .8, p = T(t), R1 = lerp(.061, .024, t); k.add(SPH(8, 5), '#4a4542', { p: [p[0], p[1], p[2]], s: [R1 * 1.02, .006 + r() * .012, R1 * 1.02] }); }
    const leaf = fluff(330, .092, r);
    [[0, 1.5, .0, .3], [.24, 1.22, .06, .23], [-.23, 1.3, .08, .24], [.05, 1.2, -.24, .23], [-.08, 1.08, .24, .19], [.02, 1.72, 0, .2]].forEach(([x, y, z, s]) => { k.add(tube([T(clamp(y / 1.5 - .25)), [lean * .7 + x * .7, y - .05, z * .7]], .016, .007, 5, 3), '#d8d2c6'); k.add(leaf, '#7f9f35', { c2: '#e0dc6a', p: [lean * .8 + x, y, z], s, sw: .07 }); });
  },
  berry(k, r) {
    const leaf = fluff(270, .105, r); [[0, .22, 0, .21], [.17, .17, .06, .16], [-.16, .18, .07, .17], [.02, .16, -.17, .16], [.04, .32, .04, .15]].forEach(([x, y, z, s]) => k.add(leaf, '#24583a', { c2: '#6fa651', p: [x, y, z], s, sw: .12 }));
    for (let i = 0; i < 26; i++) { const a = i * 2.4, e = r() * 1.35 + .1, R1 = .25 + r() * .05; k.add(SPH(8, 7), '#c7232f', { c2: '#ff6a55', p: [Math.cos(a) * Math.sin(e) * R1, .2 + Math.cos(e) * R1 * .95, Math.sin(a) * Math.sin(e) * R1], s: .02 + r() * .008, sw: .12 }); }
  },
  dandelion(k, r) {
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + r(), q = .1 + r() * .1, h = .26 + r() * .18, X = Math.cos(a) * q, Z = Math.sin(a) * q; k.add(tube([[X * .2, 0, Z * .2], [X * .6, h * .55, Z * .6], [X, h, Z]], .008, .006, 5, 6), '#9ab86a', { sw: .8 }); if (i < 4) { k.add(SPH(7, 6), '#9a8a6a', { p: [X, h, Z], s: .016, sw: .8 }); for (let j = 0; j < 56; j++) { const y = 1 - 2 * (j + .5) / 56, b = j * 2.4, s = Math.sqrt(1 - y * y), d = V(Math.cos(b) * s, y, Math.sin(b) * s), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); k.push([X, h, Z], [e.x, e.y, e.z]); k.add(CONE(3), '#ffffff', { s: [.0022, .06, .0022], sw: .8 }); k.add(CONE(5), '#ffffff', { s: [.013, .012, .013], r: [Math.PI, 0, 0], p: [0, .072, 0], sw: .8 }); k.pop(); } } else for (let j = 0; j < 22; j++) k.add(blade(.05, .008, .3, 2), '#ffb81f', { c2: '#ffe05a', p: [X, h, Z], r: [.4 + r(), j * 2.4, 0, 'YXZ'], sw: .8 }); }
    for (let i = 0; i < 10; i++) k.add(blade(.2 + r() * .05, .025, .8, 5, .65), '#4c8a37', { c2: '#83b94e', r: [1.1 + r() * .2, i / 10 * TAU + r() * .3, 0, 'YXZ'], sw: .3 });
  },
  poppy(k, r) {
    for (let i = 0; i < 6; i++) { const a = i * 2.4 + r(), q = .05 + r() * .15, h = .3 + r() * .2, X = Math.cos(a) * q, Z = Math.sin(a) * q; k.add(tube([[X * .4, 0, Z * .4], [X * .9, h * .6, Z * .9], [X, h, Z]], .007, .006, 5, 6), '#648f4c', { sw: .9 }); k.push([X, h, Z], [(r() - .2) * .5, r() * 3, (r() - .5) * .5]); for (let j = 0; j < 5; j++) k.add(blade(.1, .06, .5, 4, .62, .35), '#c92a1c', { c2: '#ff6a3a', r: [.72, j / 5 * TAU, 0, 'YXZ'], sw: .9 }); k.add(SPH(9, 7), '#2a2028', { p: [0, .018, 0], s: [.022, .02, .022], sw: .9 }); k.pop(); }
    for (let i = 0; i < 12; i++) k.add(blade(.17 + r() * .08, .016, .7, 4), '#527f42', { c2: '#8fb465', r: [.6 + r() * .4, r() * TAU, 0, 'YXZ'], sw: .5 });
  },
  stonecrop(k, r) {
    [[0, 0, .2], [.22, .06, .13], [-.17, .15, .15], [-.08, -.2, .12]].forEach(([x, z, s], q) => { k.push([x, .02, z], [(r() - .5) * .3, r() * TAU, (r() - .5) * .3], s); for (let l = 0; l < 5; l++) { const n = 9 - l; for (let j = 0; j < n; j++) { k.push([0, l * .1, 0], [1.25 - l * .28, j / n * TAU + l * .4, 0, 'YXZ']); k.add(SPH(9, 7), q % 2 ? '#6f9f7a' : '#7fa98c', { c2: q % 2 ? '#f0907c' : '#e8b4c8', s: [.2 - l * .024, (.95 - l * .15) * .5, .09], p: [0, (.95 - l * .15) * .5, 0], ramp: [.5, 1] }); k.pop(); } } k.pop(); });
  },
  oak(k, r) {
    k.add(tube([[0, -.06, 0], [.03, .3, .02], [-.02, .7, 0], [.02, 1.1, 0]], .14, .05, 10, 10), '#5b4231', { c2: '#80604a' });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; k.add(tube([[0, .05, 0], [Math.cos(a) * .13, .03, Math.sin(a) * .13], [Math.cos(a) * .24, -.04, Math.sin(a) * .24]], .06, .015, 6, 5), '#5b4231'); }
    const leaf = fluff(430, .082, r);
    [[0, 1.42, 0, .42], [.4, 1.18, .1, .31], [-.4, 1.22, .06, .33], [.08, 1.14, .4, .3], [-.05, 1.16, -.4, .32], [.26, 1.5, -.16, .28], [-.24, 1.55, .16, .28]].forEach(([x, y, z, s]) => { k.add(tube([[0, .72, 0], [x * .5, (y + .7) * .5, z * .5], [x * .85, y - .08, z * .85]], .04, .014, 6, 5), '#6b4e3b'); k.add(leaf, '#35682f', { c2: '#a5c256', p: [x, y, z], s, sw: .05 }); });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .36 + r() * .22; k.add(SPH(7, 6), '#b8863f', { p: [Math.cos(a) * q, .98 + r() * .1, Math.sin(a) * q], s: [.02, .028, .02], sw: .05 }); }
  },
  moonflower(k, r) {
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * .5, q = .1 + r() * .12, h = .32 + r() * .26, X = Math.cos(a) * q, Z = Math.sin(a) * q; k.add(tube([[0, 0, 0], [X * .5, h * .6, Z * .5], [X, h, Z]], .008, .006, 5, 7), '#5f8f7a', { sw: .7 }); k.push([X, h, Z], [.55 * Math.sin(a), 0, -.55 * Math.cos(a)]); k.push([0, 0, 0], [0, 0, 0]); for (let j = 0; j < 6; j++) k.add(blade(.14, .035, .85, 5, .75, .2), '#8f9ff0', { c2: '#f6f3ff', r: [.42, j / 6 * TAU, 0, 'YXZ'], sw: .7 }); k.add(SPH(8, 6), '#fff2b0', { p: [0, .05, 0], s: [.012, .03, .012], sw: .7 }); k.pop(); k.pop(); }
    for (let i = 0; i < 13; i++) k.add(blade(.14 + r() * .07, .042, .5, 4, .55), '#3f7a68', { c2: '#8fc4a8', r: [.8 + r() * .4, r() * TAU, 0, 'YXZ'], p: [0, r() * .1, 0], sw: .5 });
  },
};
const pick2 = (r, a) => a[Math.floor(r() * a.length)];
const plantGeo = (k, v) => G('plant' + k + v, () => { const g = new Geo(); g.leafy = 1; PLANT_BUILD[k](g, rng(v * 97 + k.length * 13 + 5)); return g.build(); });
const PSIZE = { pine: 1.55, birch: 1.38, oak: 1.36, reed: 1.25, fern: 1.4, mushroom: 1.45, daisy: 1.4, berry: 1.45, lily: 1.35, lavender: 1.35, stonecrop: 1.35, poppy: 1.3, dandelion: 1.35, moonflower: 1.35 };
const TREES = { pine: .34, birch: .3, oak: .46 };

const flora = {
  group: new THREE.Group(), list: [],
  clear() { for (const p of this.list) this.group.remove(p.m); this.list = []; },
  load() { this.clear(); for (const d of world().plants) this.show(d, false); },
  show(d, pop = true) { const m = mesh(plantGeo(d.k, d.v), MAT.plant); m.rotation.y = d.r; const p = { d, m, pop: pop ? 0 : 1, wob: 0, x: d.x, z: d.z }; this.group.add(m); this.list.push(p); this.pose(p); return p; },
  pose(p) { const { d, m } = p, w = PLANTS[d.k].water, s = d.s * (PSIZE[d.k] || 1) * lerp(.2, 1, Math.pow(d.g, .8)) * (p.pop < 1 ? 1 - Math.pow(2, -9 * p.pop) * Math.cos(p.pop * 13) : 1); m.scale.set(s, s * (1 + p.wob * .16), s); m.position.set(d.x, w ? U.uLevel.value + .005 : height(d.x, d.z) - .01, d.z); },
  grown(k) { let n = 0; for (const p of this.list) if (p.d.k === k && p.d.g >= .6) n++; return n; },
  room() { return stepAt(ROOM, found()); },
  // why a spot will not do, or null if it will
  refuse(k, x, z) {
    const P = PLANTS[k], r = Math.hypot(x, z); if (r > 2.72) return 'Too close to the glass.';
    const wet = height(x, z) < U.uLevel.value - .06, near = Math.abs(Math.hypot(x - land.px, z - land.pz) - land.pr * .95) < .42;
    if (!P.water && !props.clear(x, z, TREES[k] ? .06 : -.03)) return 'Something else stands there.';
    if (land.stones.some(p => Math.hypot(p.x - x, p.z - z) < p.s * 1.15 + .04)) return 'That is solid rock.';
    if (P.water && !wet) return 'Lily pads need open water.'; if (!P.water && wet) return 'That is under water.'; if (P.shore && !near) return 'Reeds want to be by the water.';
    const own = TREES[k] || .17; for (const p of this.list) if (Math.hypot(p.x - x, p.z - z) < own + (TREES[p.d.k] || .15) * .8) return 'Something is already growing there.';
    if (world().plants.length >= this.room()) return `All ${this.room()} planting spots are taken. Lift something, or discover more to earn room.`; return null;
  },
  plant(k, x, z) { const d = { k, x: +x.toFixed(3), z: +z.toFixed(3), r: rr(0, TAU), v: Math.floor(rr(0, 4)), s: rr(.88, 1.14), g: .04 }; world().plants.push(d); return this.show(d); },
  lift(p) { const w = world(); w.plants.splice(w.plants.indexOf(p.d), 1); this.list.splice(this.list.indexOf(p), 1); this.group.remove(p.m); burst(V(p.x, groundY(p.x, p.z) + .15, p.z), 14, { col: ['#8fb465', '#c9a878'], type: 5, add: 0, v: .5, up: 1, g: 1.6, size: .035 }); },
  rate(k) { const L = PLANTS[k].likes; return (showing(L[0]) || showing(L[1]) ? 1 : .3) * (U.uSnow.value > .5 && !L.includes('snow') ? .6 : 1); },
  update(dt, t) {
    const night = U.uNight.value;
    for (const p of this.list) {
      const { d } = p, was = d.g; if (d.g < 1) d.g = Math.min(1, d.g + dt * this.rate(d.k) / 100);
      if (was < .6 && d.g >= .6) { burst(V(d.x, groundY(d.x, d.z) + .25, d.z), 8, { col: '#fff1b8', type: 2, size: .06, v: .3, g: .1 }); sound.note(4, .12); emit('grown', d.k); }
      if (p.pop < 1) p.pop = Math.min(1, p.pop + dt * 1.1); p.wob = damp(p.wob, 0, 3, dt); this.pose(p);
      if (night > .3 && d.g > .5 && (d.k === 'mushroom' || d.k === 'moonflower')) { const y = p.m.position.y + (d.k === 'mushroom' ? .2 : .48) * p.m.scale.y, a = (night - .3) * (.34 + .1 * Math.sin(t * .9 + d.x * 5)); glow(d.x, y, d.z, d.k === 'mushroom' ? .36 : .5, d.k === 'mushroom' ? '#7fe0c8' : '#a9b4ff', a); }
    }
  },
  near(x, z, max = .3) { let b = null, bd = max; for (const p of this.list) { const d = Math.hypot(p.x - x, p.z - z) - (TREES[p.d.k] || 0) * .4; if (d < bd) { bd = d; b = p; } } return b; },
};
scene.add(flora.group);
