// ───────────────────────────── picking things under the pointer ─────────────────────────────
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const aim = (sx, sy) => { ndc.set(sx / view.w * 2 - 1, -(sy / view.h * 2 - 1)); ray.setFromCamera(ndc, camera); return ray.ray; };
function pickGround(sx, sy) {
  const r = aim(sx, sy), p = V(); let last = null; for (let t = uDistNow() - 5; t < uDistNow() + 6; t += .06) { r.at(t, p); if (Math.hypot(p.x, p.z) < 2.95 && p.y <= Math.max(groundY(p.x, p.z), U.uLevel.value)) { last = p; break; } } return last ? V(last.x, Math.max(groundY(last.x, last.z), U.uLevel.value), last.z) : null;
}
const uDistNow = () => camera.position.distanceTo(cam.at);
const pickMesh = new THREE.Mesh(new THREE.LatheGeometry(vesselPts, 48));
const pickGlass = (sx, sy) => { aim(sx, sy); const h = ray.intersectObject(pickMesh); return h.length ? h[0].point : null; };
const pickPlane = (sx, sy, o) => { const r = aim(sx, sy), n = V(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)), p = V(); return r.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, o), p); };
const toScreen = p => { const v = V(p.x, p.y, p.z).project(camera); return [(v.x * .5 + .5) * view.w, (-v.y * .5 + .5) * view.h]; };
const nearScreen = (p, sx, sy) => { const [x, y] = toScreen(p); return Math.hypot(x - sx, y - sy); };
const facing = (a, r) => { const q = cam.yaw + a; return [Math.sin(q) * r, Math.cos(q) * r]; };

// brushes for the two masks
function brushSnow(x, z, r) { const g = snowMask.g, px = (x / 6.4 + .5) * 256, py = (z / 6.4 + .5) * 256, R1 = r / 6.4 * 256, gr = g.createRadialGradient(px, py, R1 * .3, px, py, R1); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px - R1, py - R1, R1 * 2, R1 * 2); snowMask.worn = 255; snowMask.t.needsUpdate = true; }
const glassUV = p => [((Math.atan2(p.x, p.z) / TAU + .5) % 1) * 1024, clamp((p.y - GY0) / (GY2 - GY0)) * 320];
const drips = [];
function brushFog(a, b, r = 24) {
  const g = fogMask.g, [x1, y1] = glassUV(a), [x2, y2] = glassUV(b); if (Math.abs(x1 - x2) > 512) return; g.strokeStyle = '#000'; g.lineCap = 'round'; for (const [w, al] of [[r * 2.3, .22], [r * 2, .5], [r * 1.6, 1]]) { g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2 + .01, y2); g.stroke(); } g.globalAlpha = 1; fogMask.worn = 255; fogMask.t.needsUpdate = true;
  if (Math.random() < .12 && drips.length < 14) drips.push({ x: x2 + rr(-r, r) * .7, y: y2 - r * .8, v: rr(14, 40), l: rr(1.2, 3.4), w: rr(1.5, 3.2) });
}
const prints = []; let printT = 0;   // paw prints waiting to be pressed into the snow
let maskT = 0;
function updateMasks(dt) {
  for (let i = drips.length; i--;) { const d = drips[i]; d.l -= dt; if (d.l < 0) { drips.splice(i, 1); continue; } const g = fogMask.g, y = d.y - d.v * dt * (.4 + .6 * Math.abs(Math.sin(d.l * 4))); g.strokeStyle = '#000'; g.globalAlpha = .8; g.lineWidth = d.w; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + Math.sin(d.l * 6) * .4, y); g.stroke(); g.globalAlpha = 1; d.y = y; fogMask.worn = 255; fogMask.t.needsUpdate = true; }
  printT -= dt; if (prints.length && printT < 0) { printT = .12; for (const [x, z, r] of prints.splice(0)) brushSnow(x, z, r); }
  // breath and snow creep back only where a finger or a paw has been, and only until the mark is gone
  maskT -= dt; if (maskT < 0) { maskT = .6; const mend = (m, k) => { m.worn -= k; m.g.globalCompositeOperation = 'lighter'; m.g.fillStyle = `rgb(${k},${k},${k})`; m.g.fillRect(0, 0, m.c.width, m.c.height); m.g.globalCompositeOperation = 'source-over'; m.t.needsUpdate = true; };
    if (fogMask.worn > 0 && glassU.uCond.value > .04 && !drips.length) mend(fogMask, rit.on === 'fog' ? 2 : 7); if (snowMask.worn > 0 && U.uSnow.value > .1 && rit.on !== 'snow') mend(snowMask, env.snow > .1 ? 6 : 1); }
}

// ───────────────────────────── eight ways to bottle the weather ─────────────────────────────
// Nothing here can be failed. Each one also fills very slowly by itself, for anyone who would rather watch.
const rit = { on: null, prog: 0, d: null, group: new THREE.Group(), ending: 0, view: null };
scene.add(rit.group);
const dry = (r0 = .3, r1 = 2.2) => { for (let i = 0; i < 60; i++) { const a = rr(0, TAU), r = rr(r0, r1), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!inPond(x, z, .06)) return V(x, groundY(x, z), z); } return V(land.hx * .4, 0, land.hz * .4); };
const spread = (n, gap, r1 = 2.2) => { const o = []; for (let i = 0; i < 300 && o.length < n; i++) { const p = dry(.3, r1); if (o.every(q => Math.hypot(q.x - p.x, q.z - p.z) > gap)) o.push(p); } return o; };
const unseen = (table, seen) => { const k = Object.keys(table), u = k.filter(x => !seen[x]); return pick(u.length ? u : k); };

const RIT = {
  rain: {
    cam: { pitch: .3, dist: .86, y: .75 },
    start(d) {
      const g = G('cup', () => { const k = new Geo(); k.add(G('cupl', () => new THREE.LatheGeometry([[0, 0], [.09, .012], [.18, .07], [.235, .17], [.262, .27], [.25, .275], [.215, .17], [.16, .09], [.07, .035], [0, .028]].map(p => new THREE.Vector2(...p)), 26)), '#3f8a4e', { c2: '#e6f7b4' }); for (let i = 0; i < 6; i++) k.add(blade(.34, .11, .35, 5, .5, .3), '#3f8a4e', { c2: '#cdeb9a', r: [.52, i / 6 * TAU, 0, 'YXZ'], p: [0, 0, 0] }); return k.build(); });
      d.cups = [-.92, -.46, 0, .46, .92].map((a, i) => { const [x, z] = facing(a, 2.05), y = Math.max(groundY(x, z), U.uLevel.value) + .2 + [.1, .02, 0, .02, .1][i], m = mesh(g, MAT.plant); m.position.set(x, y, z); m.scale.setScalar(.01); const st = mesh(G('cst', () => new Geo().add(CYL(.7, 1, 7), '#4f8a4a', { s: [.022, .9, .022], p: [0, -.88, 0] }).build()), MAT.plant); m.add(st); rit.group.add(m); return { x, y: y + .2, z, m, hit: 0 }; });
      d.notes = []; d.next = 1.2; d.tune = shuffle(TUNES)[0]; d.i = 0; d.caught = 0;
    },
    update(d, dt, t) {
      d.next -= dt; if (d.next < 0 && rit.prog < 1) { const c = d.tune[d.i]; if (c >= 0) d.notes.push({ c, t: 0, done: 0 }); d.i++; d.next = rr(0, 1) < .16 ? .52 : .98; if (d.i >= d.tune.length) { d.i = 0; d.tune = pick(TUNES); d.next = 1.8; } }
      for (const c of d.cups) { c.hit = Math.max(0, c.hit - dt * 2); const s = Math.min(1, (c.k = (c.k || 0) + dt * 1.6)); c.m.scale.set(1.2 * s * (1 + c.hit * .16), 1.2 * s * (1 - c.hit * .22), 1.2 * s * (1 + c.hit * .16)); if (c.hit) ring(c.x, c.y + .08, c.z, .28 + (1 - c.hit) * .3, '#d8f4ff', c.hit * .7, .016, 18); }
      for (let i = d.notes.length; i--;) { const n = d.notes[i], c = d.cups[n.c]; n.t += dt; const L = 1.65, k = n.t / L; if (n.t < L && !n.done) { const y = lerp(2.75, c.y, Math.pow(k, 1.5)); glow(c.x, y, c.z, .12, '#eafaff', 1, 3, 0); glow(c.x, y, c.z, .34, '#8fdcff', .8); beam(V(c.x, y + .35 * k + .08, c.z), V(c.x, y, c.z), .03, '#c8efff', .7); ring(c.x, c.y + .1, c.z, .31 + (1 - k) * .45, '#ffffff', .25 + k * .6, .022, 22); } if (n.t >= L && !n.done) { n.done = 1; c.hit = .4; sound.note(n.c, .1); rit.add(.018); } if (n.t > L + .3) d.notes.splice(i, 1); }
    },
    down(d, sx, sy) { let b = null, bd = 85; for (const c of d.cups) { const q = Math.min(nearScreen(c, sx, sy), nearScreen({ x: c.x, y: c.y + .5, z: c.z }, sx, sy) + 15); if (q < bd) { bd = q; b = c; } } if (!b) return; const i = d.cups.indexOf(b), n = d.notes.find(n => n.c === i && n.t > .85); if (n && n.done !== 2) { rit.add(n.done ? .045 : .066); n.done = 2; b.hit = 1; sound.note(i, .34); burst(V(b.x, b.y + .1, b.z), 12, { col: ['#dff6ff', '#8fdcff'], v: .7, up: 1.3, g: 2.4, size: .05 }); } else { b.hit = .5; sound.note(i, .12); } },
  },
  sun: {
    cam: { pitch: .42, dist: .84, y: .5 },
    start(d) {
      d.buds = spread(7, .62).map((p, i) => { const g = new THREE.Group(), c = Math.floor(rr(0, 6)); g.position.copy(p); g.scale.setScalar(.01); const st = mesh(G('budst', () => { const k = new Geo(); k.add(tube([[0, 0, 0], [.015, .1, 0], [0, .2, 0]], .013, .011, 6, 6), '#5f9a45'); k.add(SPH(12, 8), '#4f8a3a', { c2: '#8fc05a', p: [0, .21, 0], s: [.045, .05, .045] }); for (const s of [-1, 1]) k.add(blade(.15, .035, .7, 4), '#5f9a45', { r: [.9, s * 1.5, 0, 'YXZ'], p: [0, .02, 0] }); return k.build(); }), MAT.plant); g.add(st); const petals = Array.from({ length: 9 }, (_, j) => { const h = new THREE.Group(); h.position.y = .22; h.rotation.order = 'YXZ'; h.rotation.y = j / 9 * TAU; const m = mesh(G('petal' + c, () => new Geo().add(blade(.17, .046, .22, 5, .62, .25), WILD[c], { c2: mixHex(WILD[c], '#ffffff', .45) }).build()), MAT.plant); h.add(m); g.add(h); return h; }); rit.group.add(g); return { p, g, petals, c, w: 0, open: 0, k: -i * .12 }; });
      d.at = dry(.4, 1.2); d.to = d.at.clone();
    },
    update(d, dt, t) {
      d.at.lerp(d.to, 1 - Math.exp(-dt * 9)); const p = V(d.at.x, Math.max(groundY(d.at.x, d.at.z), U.uLevel.value), d.at.z); lens.position.set(p.x, p.y + .55, p.z); lens.color.set('#ffcf78'); lens.intensity = 7; const src = sunOrb.visible ? skyPos.sun : V(p.x - .6, 3.6, p.z - .6);
      beam(src, p, .19, '#ffe7ac', .3); beam(src, p, .06, '#fff6da', .34); glow(p.x, p.y + .06, p.z, .62, '#ffe09a', .6); ring(p.x, p.y + .03, p.z, .3 + Math.sin(t * 3) * .012, '#fff3cc', .8, .016, 22);
      for (const b of d.buds) { b.k = Math.min(1, b.k + dt * 1.6); const near = Math.hypot(b.p.x - d.at.x, b.p.z - d.at.z) < .36; if (!b.done) { b.w = clamp(b.w + (near ? dt / 1.15 : -dt * .12)); if (b.w >= 1) { b.done = 1; rit.add(1 / 6.9); sound.note(Math.floor(rr(0, 5)), .3); burst(V(b.p.x, b.p.y + .35, b.p.z), 18, { col: [WILD[b.c], '#fff3c4'], type: 5, add: 0, v: .6, up: 1.1, g: .5, size: .045 }); if (world().wild.length < 70) world().wild.push([+b.p.x.toFixed(2), +b.p.z.toFixed(2), b.c, 1.2]); if (d.buds.every(x => x.done) && rit.prog < 1) rit.add(1); } } b.open = damp(b.open, b.done ? 1 : b.w * .3, b.done ? 4 : 6, dt); const s = Math.max(.01, 1 - Math.pow(2, -8 * Math.max(0, b.k)) * Math.cos(Math.max(0, b.k) * 10)) * (1.15 + (b.done ? .25 : 0)); b.g.scale.setScalar(b.k > 0 ? s : .01); b.petals.forEach((h, j) => { h.rotation.x = lerp(.12, 1.28, b.open) + Math.sin(t * 2 + j) * .03; }); if (!b.done && b.w > .02) ring(b.p.x, b.p.y + .36, b.p.z, .16, '#ffd76a', .9, .014, Math.max(3, Math.round(22 * b.w))); }
    },
    down(d, x, y) { this.move(d, x, y); }, move(d, x, y) { const p = pickGround(x, y); if (p) d.to.copy(p); },
    end() { lens.intensity = 0; wild.rebuild(); },
  },
  stars: {
    cam: { pitch: -.02, dist: .82, y: 2.35 },
    start(d) { d.id = unseen(STARS, S.stars); const [, pts, ed] = STARS[d.id]; d.r = [Math.cos(cam.yawT), 0, -Math.sin(cam.yawT)]; const f = [Math.sin(cam.yawT), Math.cos(cam.yawT)]; d.p = pts.map(([x, y]) => V(d.r[0] * x * 1.42 - f[0] * .75, 2.78 + y * .84, d.r[2] * x * 1.42 - f[1] * .75)); d.e = ed.map(([a, b]) => ({ a, b, k: 0, on: 0 })); d.from = -1; d.cur = null; d.show = 0; },
    update(d, dt, t) {
      const left = d.e.filter(e => !e.on), live = new Set(left.flatMap(e => [e.a, e.b])); d.p.forEach((p, i) => { const l = live.has(i); glow(p.x, p.y, p.z, l ? .27 + Math.sin(t * 2.2 + i) * .03 : .22, l ? '#fff0c8' : '#cfdcff', 1, 2, 1, t * .1, 1.5); glow(p.x, p.y, p.z, .3, '#9fb2ff', .5); if (d.from === i) ring2(p, .16, '#fff', .9); });
      for (const e of d.e) { e.k = damp(e.k, e.on, 5, dt); if (e.k > .01) { beam(d.p[e.a], V().lerpVectors(d.p[e.a], d.p[e.b], e.k), .026 + d.show * .02, '#dfe6ff', .95, 1, 1.4); } }
      if (d.from >= 0) for (const e of left) if (e.a === d.from || e.b === d.from) beam(d.p[e.a], d.p[e.b], .012, '#8f9cff', .22 + .1 * Math.sin(t * 5)); if (d.from >= 0 && d.cur) beam(d.p[d.from], d.cur, .018, '#fff0c8', .6);
      if (!left.length) { d.show = Math.min(1, d.show + dt * .8); if (!d.named) { d.named = 1; const isNew = !S.stars[d.id]; S.stars[d.id] = S.stars[d.id] || { on: dateKey() }; sound.chord(); say(`${STARS[d.id][0]}.` + (isNew ? ' A new one for the almanac.' : ''), 4200); emit('stars'); if (isNew) discovered(); for (const p of d.p) burst(p, 5, { col: '#dfe6ff', type: 2, size: .07, v: .3, up: .3, g: 0 }); } if (d.show >= 1) rit.add(1); }
    },
    near(d, x, y) { let b = -1, bd = 46; d.p.forEach((p, i) => { const q = nearScreen(p, x, y); if (q < bd) { bd = q; b = i; } }); return b; },
    down(d, x, y) { const n = this.near(d, x, y); if (n >= 0) { if (d.from >= 0 && n !== d.from) this.join(d, n); d.from = n; sound.note(n % 5, .12); } else d.from = -1; d.cur = null; },
    move(d, x, y) { if (d.from < 0) return; d.cur = pickPlane(x, y, d.p[d.from]); const n = this.near(d, x, y); if (n >= 0 && n !== d.from && this.join(d, n)) d.from = n; },
    join(d, n) { const e = d.e.find(e => !e.on && ((e.a === d.from && e.b === n) || (e.b === d.from && e.a === n))); if (!e) return false; if (e.b === d.from) [e.a, e.b] = [e.b, e.a]; e.on = 1; rit.prog = Math.max(rit.prog, .96 * (d.e.filter(e => e.on).length / d.e.length)); rit.paint(); sound.note(d.e.filter(e => e.on).length % 7, .3); burst(d.p[n], 6, { col: '#fff0c8', type: 2, size: .06, v: .3, up: .3, g: 0 }); return true; },
    up(d) { d.cur = null; },
  },
  cloud: {
    cam: { pitch: .1, dist: .8, y: 1.75 },
    start(d) { d.id = unseen(SHAPES, S.shapes); d.o = V(...(([x, z]) => [x, 1.95, z])(facing(0, .55))); d.l = shuffle([0, 1, 2, 3, 4, 5]).map((q, i) => { const a = q / 6 * TAU + .3; return { x: Math.cos(a) * 1.35, y: Math.sin(a) * .62, r: rr(.17, .25), vx: 0, vy: 0, sq: 0, p: rr(0, 9), k: -i * .1, b: [[rr(-.8, -.5), rr(-.2, .15), .62], [rr(.5, .8), rr(-.2, .2), .58], [rr(-.2, .2), rr(.3, .5), .55]] }; }); d.held = null; d.show = 0; },
    pos(d, x, y, z = 0) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); return [d.o.x + c * x + s * z, d.o.y + y, d.o.z - s * x + c * z]; },
    update(d, dt, t) {
      extraPuffs.length = 0; if (d.l.length > 1 || d.show === 0 && d.l[0].sq > .5) { for (const c of d.l) { c.k = Math.min(1, c.k + dt); if (c !== d.held) { c.vx += Math.sin(t * .4 + c.p) * dt * .05; c.vy += Math.cos(t * .5 + c.p * 2) * dt * .04; c.vx -= c.x * dt * .06; c.vy -= c.y * dt * .08; c.vx *= Math.exp(-dt * .9); c.vy *= Math.exp(-dt * .9); c.x += c.vx * dt; c.y += c.vy * dt; } c.sq = damp(c.sq, 0, 4, dt); const w = 1 + Math.sin(t * 16) * c.sq * .16, k = smooth(0, 1, Math.max(0, c.k)) * c.r; extraPuffs.push([...this.pos(d, c.x, c.y), k * w]); for (const [bx, by, br] of c.b) extraPuffs.push([...this.pos(d, c.x + bx * c.r * w, c.y + by * c.r, .05), k * br]); } }
      if (d.held) for (const o of d.l) if (o !== d.held && Math.hypot(o.x - d.held.x, o.y - d.held.y) < (o.r + d.held.r) * .92) { const h = d.held; o.r = Math.cbrt(o.r ** 3 + h.r ** 3); o.sq = 1; o.x = lerp(o.x, h.x, .5); o.y = lerp(o.y, h.y, .5); d.l.splice(d.l.indexOf(h), 1); d.held = d.touch ? o : null; sound.pop(d.l.length); burst(V(...this.pos(d, o.x, o.y, .2)), 9, { col: '#ffffff', add: .2, v: .6, up: .5, g: .1, size: .07 }); rit.prog = Math.max(rit.prog, .8 * (6 - d.l.length) / 5); rit.paint(); break; }
      if (d.l.length === 1) { d.show += dt; const c = d.l[0]; c.x = damp(c.x, 0, 3, dt); c.y = damp(c.y, .02, 3, dt); const sh = SHAPES[d.id][1], k = clamp((d.show - .5) / 1.1), s = k <= 0 ? 0 : 1 - Math.pow(2, -8 * k) * Math.cos(k * 9); if (d.show > .45) { extraPuffs.length = 0; const yaw = Math.sin(t * .8) * .16; for (const [x, y, z, r] of sh) extraPuffs.push([...this.pos(d, c.x + (x * Math.cos(yaw) + z * Math.sin(yaw)) * .84 * s, c.y + y * .84 * s, (z * Math.cos(yaw) - x * Math.sin(yaw)) * .84 * s), lerp(c.r * .7, r * .84, Math.min(1, s))]); } if (d.show > .6 && !d.named) { d.named = 1; const isNew = !S.shapes[d.id]; S.shapes[d.id] = S.shapes[d.id] || { on: dateKey() }; sound.chord(); say(`${SHAPES[d.id][0]}.` + (isNew ? ' A new one for the almanac.' : ''), 4200); emit('shape'); if (isNew) discovered(); } if (d.show > 4) rit.add(1); }
    },
    down(d, x, y) { d.touch = 1; let b = null, bd = 90; for (const c of d.l) { const [px, py, pz] = this.pos(d, c.x, c.y), q = nearScreen({ x: px, y: py, z: pz }, x, y); if (q < bd) { bd = q; b = c; } } d.held = b; if (b) { b.sq = .5; sound.pop(6); } },
    move(d, x, y) { if (!d.held) return; const p = pickPlane(x, y, d.o); if (!p) return; const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); d.held.x = clamp((p.x - d.o.x) * c - (p.z - d.o.z) * s, -1.7, 1.7); d.held.y = clamp(p.y - d.o.y, -1.1, 1); d.held.vx = d.held.vy = 0; },
    up(d) { d.touch = 0; d.held = null; }, end() { extraPuffs.length = 0; },
  },
  wind: {
    cam: { pitch: .34, dist: .92, y: .85 },
    start(d) { d.g = spread(3, 1.1, 1.9).map(p => ({ p, k: 0 })); d.s = []; d.v = V(); d.due = 0; const g = G('pappus', () => { const k = new Geo(); k.add(CONE(6), '#8a6a45', { s: [.018, .075, .018], r: [Math.PI, 0, 0], p: [0, 0, 0] }); k.add(CYL(1, 1, 4), '#e9dfc8', { s: [.004, .15, .004] }); for (let j = 0; j < 22; j++) { const a = j * 2.4, e = .5 + (j % 4) * .28; k.add(CYL(1, 1, 3), '#ffffff', { s: [.0035, .13, .0035], p: [0, .15, 0], r: [e, a, 0, 'YXZ'] }); k.add(SPH(5, 4), '#ffffff', { s: .011, p: [Math.sin(a) * Math.sin(e) * .13, .15 + Math.cos(e) * .13, Math.cos(a) * Math.sin(e) * .13] }); } return k.build(); }); d.mk = () => { const m = mesh(g, MAT.creature), [x, z] = facing(rr(-1.2, 1.2), rr(.6, 1.7)); m.scale.setScalar(.01); rit.group.add(m); d.s.push({ m, x, y: rr(1.5, 2.1), z, vx: 0, vz: 0, k: 0, p: rr(0, 9) }); }; for (let i = 0; i < 4; i++) d.mk(); },
    update(d, dt, t) {
      for (const g of d.g) { g.k = Math.min(1, g.k + dt); const y = groundY(g.p.x, g.p.z) + .03, r = .4 * smooth(0, 1, g.k); ring(g.p.x, y, g.p.z, r, '#fff6d8', .95, .022, 26, .4); ring(g.p.x, y + .02 + (t * .22 % .5), g.p.z, r * .96, '#ffe7a8', .5 * (1 - (t * .22 % .5) * 2), .012, 22); }
      for (let i = d.s.length; i--;) { const s = d.s[i]; s.k = Math.min(1, s.k + dt * 1.5); s.vx += Math.sin(t * .6 + s.p) * dt * .1; s.vz += Math.cos(t * .5 + s.p * 2) * dt * .1; const f = Math.exp(-dt * .75); s.vx *= f; s.vz *= f; s.x += s.vx * dt; s.z += s.vz * dt; const r = Math.hypot(s.x, s.z); if (r > 2.2) { s.x *= 2.2 / r; s.z *= 2.2 / r; s.vx *= -.4; s.vz *= -.4; } const over = d.g.find(g => g.k > .6 && Math.hypot(g.p.x - s.x, g.p.z - s.z) < .4), gy = groundY(s.x, s.z); if (over) { s.y -= dt * .85; s.vx *= Math.exp(-dt * 2); s.vz *= Math.exp(-dt * 2); s.vx += (over.p.x - s.x) * dt * 1.6; s.vz += (over.p.z - s.z) * dt * 1.6; } else s.y = damp(s.y, gy + 1.15 + Math.sin(t * .9 + s.p) * .2, 1, dt); s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(s.vz * .35 + Math.sin(t + s.p) * .1, t * .3 + s.p, -s.vx * .35); s.m.scale.setScalar(1.45 * s.k); glow(s.x, s.y + .2, s.z, .34, '#ffffff', .35); beam(V(s.x, gy + .02, s.z), V(s.x, gy + .1, s.z), .07, '#2a3a2a', .16, 0);
        if (s.y < gy + .1) { rit.group.remove(s.m); d.s.splice(i, 1); rit.add(.204); const c = Math.floor(rr(0, 6)); for (let q = 0; q < 3; q++) if (world().wild.length < 70) world().wild.push([+(s.x + rr(-.2, .2)).toFixed(2), +(s.z + rr(-.2, .2)).toFixed(2), c, +rr(.9, 1.35).toFixed(2)]); wild.rebuild(); emit('sow'); burst(V(s.x, gy + .15, s.z), 16, { col: [WILD[c], '#fff3c4'], type: 5, add: 0, v: .6, up: 1, g: .7, size: .045 }); sound.note(Math.floor(rr(0, 5)), .32); const p = spread(1, .1, 1.9)[0]; over && (over.p = p, over.k = 0); if (rit.prog < 1) d.mk(); } }
    },
    down(d, x, y) { d.lx = x; d.ly = y; }, move(d, x, y) { const dx = (x - d.lx) / view.h, dy = (y - d.ly) / view.h; d.lx = x; d.ly = y; const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), wx = c * dx + s * dy, wz = -s * dx + c * dy, sp = Math.hypot(wx, wz); if (sp < 1e-4) return; const hit = pickPlane(x, y, V(0, 1.2, 0)); for (const q of d.s) { const near = clamp(1.25 - nearScreen({ x: q.x, y: q.y + .1, z: q.z }, x, y) / (view.h * .34)); q.vx += wx * 5.2 * near; q.vz += wz * 6.4 * near; } sound.gust(sp * 9); if (hit) for (let i = 0; i < 2; i++) burst(V(hit.x + rr(-.3, .3), hit.y + rr(-.3, .3), hit.z), 1, { col: '#ffffff', add: .3, v: .1, up: 0, g: 0, size: .035, life: .8 }); },
  },
  fog: {
    cam: { pitch: .14, dist: .84, y: 1.15 },
    start(d) { fogMask.g.fillStyle = '#fff'; fogMask.g.fillRect(0, 0, 1024, 320); fogMask.t.needsUpdate = true; const as = shuffle([-.78, -.42, 0, .4, .78]).slice(0, 4); d.e = as.map((a, i) => { const y = [.55, 1.15, 1.75, 2.2][i] + rr(-.12, .12), [x, z] = facing(a * (y > 1.6 ? .8 : 1), domeR(y) - .22); return { x, y, z, w: 0, on: 0, c: pick(['#ffd9e6', '#d9f2c8', '#cfe4ff', '#ffe7b8']), bl: rr(0, 6) }; }); d.last = null; d.fill = 0; },
    update(d, dt, t) {
      for (const e of d.e) { e.on = e.done ? Math.min(1, e.on + dt * 1.6) : e.on; const bob = Math.sin(t * 1.6 + e.bl) * .03, y = e.y + bob + (e.done ? smooth(0, 1, e.on) * .12 : 0), vis = e.done ? 1 : .22 + e.w * .75, f = [Math.sin(cam.yaw), Math.cos(cam.yaw)], r = [f[1], -f[0]], s = .3 * (e.done ? 1 + Math.sin(e.on * 9) * .1 * (1 - e.on) : .9); glow(e.x, y, e.z, s * 1.9, e.c, vis * .45); glow(e.x, y, e.z, s, e.c, vis * .96, 3, 0); const bl = Math.sin(t * .9 + e.bl) > .97 ? .1 : 1; for (const q of [-1, 1]) { glow(e.x + r[0] * q * .1 + f[0] * .08, y + .02, e.z + r[1] * q * .1 + f[1] * .08, .04 * (bl < 1 ? .5 : 1), '#2a2436', vis, 3, 0); glow(e.x + r[0] * q * .17 + f[0] * .07, y - .06, e.z + r[1] * q * .17 + f[1] * .07, .034, '#ff9fae', vis * .7, 3, 0); } }
    },
    down(d, x, y) { d.last = pickGlass(x, y); if (d.last) this.move(d, x, y); },
    move(d, x, y) { const p = pickGlass(x, y); if (!p) { d.last = null; return; } if (d.last) { brushFog(d.last, p, Math.max(20, 1500 / view.h * 13)); sound.squeak(p.distanceTo(d.last)); rit.add(Math.min(.004, p.distanceTo(d.last) * .006)); } d.last = p; for (const e of d.e) if (!e.done && Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) < .52) { e.w += .11; if (e.w >= 1) { e.done = 1; rit.add(.23); sound.giggle(); burst(V(e.x, e.y + .15, e.z), 9, { type: 4, add: 0, col: ['#ff8fa5', '#ffc2cc'], size: .075, v: .5, up: .8, g: .1 }); if (d.e.every(q => q.done)) rit.add(1); } } },
    up(d) { d.last = null; },
  },
  snow: {
    cam: { pitch: .74, dist: .86, y: .1 },
    start(d) {
      snowMask.g.fillStyle = '#fff'; snowMask.g.fillRect(0, 0, 256, 256); snowMask.t.needsUpdate = true; U.uSnow.value = Math.max(U.uSnow.value, .8);
      for (let tr = 0; tr < 80; tr++) { let a = rr(0, TAU), p = dry(1.4, 2.2), q = [p], h = Math.atan2(-p.z, -p.x) + rr(-.5, .5), ok = 1; const turn = rr(-.34, .34); for (let i = 1; i < 8; i++) { h += turn + rr(-.15, .15); p = V(p.x + Math.cos(h) * .46, 0, p.z + Math.sin(h) * .46); if (Math.hypot(p.x, p.z) > 2.45 || inPond(p.x, p.z, .06)) { ok = 0; break; } p.y = groundY(p.x, p.z); q.push(p); } d.p = q; if (ok) break; }
      d.p = d.p.map((p, i) => ({ p, w: i ? 0 : 1, h: Math.atan2((d.p[i + 1] || p).x - (d.p[i - 1] || p).x, (d.p[i + 1] || p).z - (d.p[i - 1] || p).z) })); d.i = 1; d.find = unseen(FINDS, S.finds); brushSnow(d.p[0].p.x, d.p[0].p.z, .42); brushSnow(d.p[0].p.x, d.p[0].p.z, .42); d.last = null;
    },
    update(d, dt, t) {
      d.p.forEach((q, i) => { if (q.w < .3 || i === d.p.length - 1) return; const y = height(q.p.x, q.p.z) + .03; for (const s of [-1, 1]) for (const f of [-.09, .1]) { const o = s * .055, x = q.p.x + Math.cos(q.h) * o + Math.sin(q.h) * (f + s * .03), z = q.p.z - Math.sin(q.h) * o + Math.cos(q.h) * (f + s * .03); beam(V(x - Math.sin(q.h) * .028, y, z - Math.cos(q.h) * .028), V(x + Math.sin(q.h) * .028, y, z + Math.cos(q.h) * .028), .042, '#4b6a94', .85, 0); } });
      const n = d.p[d.i]; if (n && !d.got) { const a = .35 + .35 * Math.sin(t * 2.6); glow(n.p.x, n.p.y + .1, n.p.z, .3, '#bfe0ff', a * .8); glow(n.p.x, n.p.y + .12, n.p.z, .15, '#ffffff', a, 2, 1, t * .3); }
      if (d.got) { d.show = (d.show || 0) + dt; const e = d.p[d.p.length - 1].p, k = smooth(0, .8, d.show); d.m.position.set(e.x, e.y + .15 + k * .55 + Math.sin(t * 2) * .02, e.z); d.m.rotation.y = t * 1.3; d.m.scale.setScalar(Math.max(.01, k * 1.7)); glow(e.x, d.m.position.y, e.z, .6, '#ffe7b0', .5 * k); if (d.show > 2.6) rit.add(1); }
    },
    down(d, x, y) { d.last = null; this.move(d, x, y); },
    move(d, x, y) {
      const p = pickGround(x, y); if (!p) return; const l = d.last || p, dist = Math.hypot(p.x - l.x, p.z - l.z), n = Math.min(12, Math.ceil(dist / .08) || 1); for (let i = 1; i <= n; i++) brushSnow(lerp(l.x, p.x, i / n), lerp(l.z, p.z, i / n), .3); if (dist > .02) { sound.brush(dist); if (Math.random() < .5) burst(V(p.x, p.y + .05, p.z), 2, { col: '#ffffff', add: .3, v: .5, up: .8, g: 1.6, size: .035, life: .7 }); } d.last = p;
      const q = d.p[d.i]; if (q && !d.got && Math.hypot(q.p.x - p.x, q.p.z - p.z) < .32) { q.w += .2; if (q.w >= 1) { d.i++; rit.prog = Math.max(rit.prog, .92 * d.i / d.p.length); rit.paint(); sound.note(d.i % 6, .26); if (d.i >= d.p.length) { d.got = 1; const isNew = !S.finds[d.find]; S.finds[d.find] = S.finds[d.find] || { on: dateKey() }; d.m = mesh(findGeo(d.find), MAT.metal); d.m.scale.setScalar(.01); rit.group.add(d.m); burst(V(q.p.x, q.p.y + .1, q.p.z), 20, { col: ['#ffffff', '#ffe7b0'], type: 2, size: .08, v: .8, up: 1.4, g: 1 }); sound.chord(); say(`${FINDS[d.find][0]}. ${FINDS[d.find][1]}`, 5200); emit('find'); if (isNew) discovered(); } } }
    },
    up(d) { d.last = null; },
  },
  storm: {
    cam: { pitch: .4, dist: .92, y: .85 },
    start(d) { d.s = []; d.due = .5; d.marks = []; },
    update(d, dt, t) {
      d.due -= dt; if (d.due < 0 && d.s.length < 2 && rit.prog < 1) { const p = spread(1, 0, 2.1)[0]; if (d.s.every(q => Math.hypot(q.p.x - p.x, q.p.z - p.z) > .9)) { d.s.push({ p, t: 0 }); d.due = rr(.9, 1.6); } }
      for (let i = d.s.length; i--;) { const s = d.s[i]; s.t += dt; const L = 2.1, k = s.t / L, r = lerp(1.0, .16, Math.min(1, k)), a = smooth(0, .15, k) * smooth(1.35, 1.1, k), y = groundY(s.p.x, s.p.z) + .04, hot = Math.abs(k - 1) < .16; ring(s.p.x, y, s.p.z, r, hot ? '#ffffff' : '#cdbbff', a, hot ? .035 : .02, 26); ring(s.p.x, y, s.p.z, .16, '#efe8ff', a * .9, .018, 16); glow(s.p.x, y + .08, s.p.z, .3 + .22 * Math.min(1, k), '#b59bf5', a * .9); for (let q = 0; q < 3; q++) { const w = t * 5 + q * 2.1; glow(s.p.x + Math.cos(w) * .14, y + .1 + Math.abs(Math.sin(w * 1.7)) * .22, s.p.z + Math.sin(w) * .14, .05, '#ffffff', a, 2, 1, w); } if (k > 1.35) d.s.splice(i, 1); }
      for (const m of d.marks) { m.t += dt; const a = Math.exp(-m.t * .35); m.pts.forEach(([x, z, h]) => beam(V(m.x, m.y, m.z), V(m.x + x, m.y + h, m.z + z), .035, '#d9ccff', a * .9, .7, 1.2)); glow(m.x, m.y + .1, m.z, .34, '#a98cff', a * .7); }
    },
    down(d, x, y) { let b = null, bd = 80; for (const s of d.s) { const q = nearScreen(s.p, x, y); if (q < bd) { bd = q; b = s; } } if (!b) { const p = pickGround(x, y); if (p) burst(p, 4, { col: '#cdbbff', type: 2, size: .06, v: .3, g: .2 }); return; } const k = b.t / 2.1, good = Math.abs(k - 1) < .19; d.s.splice(d.s.indexOf(b), 1); strike(b.p.x, b.p.z, good ? 1.15 : .6); rit.add(good ? .185 : .1); if (good) sound.note(4, .2); d.marks.push({ x: b.p.x, y: groundY(b.p.x, b.p.z), z: b.p.z, t: 0, pts: Array.from({ length: good ? 7 : 4 }, () => { const a = rr(0, TAU), q = rr(.06, .17); return [Math.cos(a) * q, Math.sin(a) * q, rr(.12, good ? .4 : .22)]; }) }); if (d.marks.length > 9) d.marks.shift(); d.due = Math.min(d.due, .5); },
  },
};
const ring2 = (p, r, col, a) => { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); let o = null; for (let i = 0; i <= 18; i++) { const q = i / 18 * TAU, n = V(p.x + Math.cos(q) * r * c, p.y + Math.sin(q) * r, p.z - Math.cos(q) * r * s); if (o) beam(o, n, .012, col, a); o = n; } };
const findGeo = id => G('find' + id, () => { const k = new Geo(); ({
  acorn() { k.add(SPH(16, 12), '#b8863f', { c2: '#d9ad62', s: [.1, .13, .1] }); k.add(HEMI, '#6b4a2f', { s: [.115, .09, .115], p: [0, .03, 0] }); k.add(CYL(.7, 1, 6), '#6b4a2f', { s: [.014, .06, .014], p: [0, .11, 0] }); },
  marble() { k.add(SPH(24, 18), '#2f7fb8', { c2: '#bfe8d9', s: .12 }); k.add(G('mt', () => new THREE.TorusGeometry(.1, .028, 8, 26, 4)), '#ffb04a', { r: [.6, .4, 0], s: 1.08 }); },
  key() { k.add(G('kt', () => new THREE.TorusGeometry(.065, .02, 10, 24)), '#d9b061', { p: [0, .12, 0] }); k.add(CYL(1, 1, 8), '#d9b061', { s: [.017, .22, .017], p: [0, -.16, 0] }); for (const y of [-.15, -.1]) k.add(CYL(1, 1, 6), '#d9b061', { s: [.014, .06, .014], r: [0, 0, -Math.PI / 2], p: [0, y, 0] }); },
  bell() { k.add(SPH(20, 14), '#c9973f', { c2: '#f3d58a', s: .11 }); k.add(CYL(1, 1, 16), '#7a5524', { s: [.113, .012, .113], p: [0, -.02, 0] }); k.add(G('bt', () => new THREE.TorusGeometry(.03, .01, 8, 14)), '#d9b061', { p: [0, .13, 0] }); },
  button() { k.push([0, 0, 0], [1.2, 0, 0]); k.add(CYL(1, 1, 28), '#b8472f', { s: [.13, .03, .13] }); k.add(G('bnt', () => new THREE.TorusGeometry(.115, .018, 8, 28).rotateX(Math.PI / 2)), '#d9674c', { p: [0, .03, 0] }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(CYL(1, 1, 8), '#3a1a14', { s: [.018, .034, .018], p: [x * .035, 0, z * .035] }); k.pop(); },
  shell() { for (let i = 0; i < 9; i++) k.add(blade(.26, .034, -.3, 5, .8, .6), '#f0a99a', { c2: '#fff1e2', r: [0, 0, (i - 4) * .22], p: [0, -.1, 0] }); },
  ring() { k.add(G('rt', () => new THREE.TorusGeometry(.1, .02, 12, 36)), '#e0b65c'); k.add(G('gem', () => new THREE.OctahedronGeometry(.045)), '#8fe0d0', { p: [0, .13, 0] }); },
  star() { for (let i = 0; i < 5; i++) k.add(CONE(4), '#ffcf5a', { c2: '#fff3c0', s: [.055, .16, .04], r: [0, 0, i / 5 * TAU] }); k.add(SPH(12, 8), '#ffcf5a', { s: [.06, .06, .04] }); },
  bulb() { k.add(SPH(18, 14), '#8a5a36', { c2: '#d9a878', s: [.1, .11, .1] }); k.add(CONE(8), '#d9a878', { c2: '#8fc05a', s: [.05, .16, .05], p: [0, .06, 0] }); for (let i = 0; i < 7; i++) k.add(CYL(.2, 1, 4), '#e9dcc0', { s: [.005, .07, .005], p: [Math.cos(i) * .03, -.1, Math.sin(i) * .03], r: [Math.PI, 0, (i - 3) * .15] }); },
  thimble() { k.add(CYL(.74, 1, 24), '#aeb6bf', { c2: '#e9eef2', s: [.09, .17, .09], p: [0, -.08, 0] }); k.add(HEMI, '#e9eef2', { s: [.067, .04, .067], p: [0, .088, 0] }); k.add(G('tt', () => new THREE.TorusGeometry(.09, .011, 8, 26).rotateX(Math.PI / 2)), '#c9ced4', { p: [0, -.075, 0] }); },
})[id](); return k.build(); });

rit.add = n => { if (rit.ending) return; rit.prog = Math.min(1, rit.prog + n); rit.paint(); };
rit.begin = m => { if (rit.on) return; rit.on = m; rit.prog = 0; rit.d = {}; rit.ending = 0; rit.t = 0; rit.view = RIT[m].cam; cam.yawT = cam.yaw; RIT[m].start(rit.d); seedMode(null); closePanel(); showRitual(m); sound.note(2, .2); };
rit.stop = done => { const m = rit.on; if (!m) return; RIT[m].end?.(rit.d); rit.group.traverse(o => { if (o.isMesh && 0) o.geometry.dispose(); }); rit.group.clear(); lens.intensity = 0; rit.on = null; rit.d = null; rit.view = null; hideRitual(); if (done) ritualDone(m); save(); };
rit.update = (dt, t) => { if (!rit.on) return; rit.t += dt; RIT[rit.on].update(rit.d, dt, t); if (!rit.on) return; if (!rit.ending) { rit.prog = Math.min(1, rit.prog + dt / 260); rit.paint(); if (rit.prog >= 1) rit.ending = 1.5; } else { rit.ending -= dt; const m = MOODS[rit.on]; for (let i = 0; i < 3; i++) { const a = rr(0, TAU), k = rit.ending / 1.5, r = 2.2 * k; glow(Math.cos(a) * r, lerp(3.4, .6, k), Math.sin(a) * r, .1, m.col, .9, 2, 1, a); } if (rit.ending <= 0) rit.stop(true); } };
