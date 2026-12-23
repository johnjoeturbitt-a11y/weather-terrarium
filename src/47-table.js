// ───────────────────────────── the table around the jar ─────────────────────────────
// A gardener's still life. The jar turns like a cake stand when it is dragged, so this group stays with the viewer and
// only leans a little. The rack holds the player's own bottles. Loose bits on the wood follow the season outside.
const slab = (w, h, d, r = .03) => G(`slab${w}|${h}|${d}|${r}`, () => { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: h - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, steps: 1 }).rotateX(-Math.PI / 2).translate(0, r, 0); });
const lathe = (key, pts, n = 40) => G('lathe' + key, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n));
const deskPatch = (m, grain) => { m.onBeforeCompile = s => {
  s.uniforms.uTime = U.uTime; s.uniforms.tNz = U.tNz; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vL;uniform mat3 normalMatrix;uniform float uTime;${NOISE}\n${BUMP}`).replace(...grain);
}; return m; };
MAT.desk = deskPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide }), ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float dn=fbm3(vL*3.2),df=noise3(vL*46.);diffuseColor.rgb*=.78+.3*dn+.14*df;normal=tiltN(normal,normalMatrix*(slope3(vL*38.).yzw*.13+slope3(vL*9.).yzw*.08));`]);
MAT.glaze = deskPatch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, side: THREE.DoubleSide }), ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float sp=smoothstep(.74,.8,noise3(vL*30.));diffuseColor.rgb*=1.-.38*sp;diffuseColor.rgb*=.94+.1*noise3(vL*5.);`]);
MAT.brew = deskPatch(new THREE.MeshBasicMaterial({ toneMapped: false }), ['#include <color_fragment>', `#include <color_fragment>
  float bs=fbm3(vec3(vL.x*7.,vL.y*6.-uTime*.16,vL.z*7.+uTime*.07));diffuseColor.rgb*=.42+1.05*smoothstep(.22,.78,bs);diffuseColor.rgb+=.2*smoothstep(.62,.8,bs);`]);
MAT.vial = new THREE.MeshStandardMaterial({ color: '#dff4f6', roughness: .06, metalness: .15, transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide });

const desk = {
  g: new THREE.Group(), yaw: 0, lean: 0, sig: '', season: '', at: [], MAX: 12,
  // what throws a shadow on the wood: x, z, radius, height
  shade: [[-6.15, -1.7, 1.02, 1.9], [-5.15, 1.35, .6, .85], [6.15, -1.6, 1.0, 1.05], [5.15, -1.75, .75, 1.0], [7.15, -1.45, .75, 1.0], [5.35, 1.75, .66, .34], [-5.55, 3.75, .95, .05], [4.85, 3.85, .42, .05]],
  build() {
    const k = new Geo(), z = new Geo(), b = new Geo(), r = rng(77), box = (w, h, d, c, o = {}) => k.add(slab(w, h, d, o.b ?? .02), c, o);
    // three old books, spines this way
    const book = (y, w, h, d, c, edge, turn) => {
      k.push([0, y, 0], [0, turn, 0]); box(w, .045, d, c); box(w, .045, d, c, { p: [0, h - .045, 0] });
      for (let i = 0; i < 8; i++) box(w - .1 - r() * .02, (h - .09) / 8 * .82, d - .12, i % 2 ? '#efe2c4' : '#dccaa2', { p: [r() * .012, .045 + (h - .09) / 8 * i, -.045], b: .004 });
      k.add(CYL(1, 1, 18), c, { c2: edge, axis: 'x', s: [h * .5, w, .1], r: [0, 0, Math.PI / 2], p: [w / 2, h / 2, d / 2 - .02] });
      for (const x of [-.36, -.28, .28, .36]) k.add(CYL(1, 1, 18), '#d8ae59', { s: [h * .515, .016, .108], r: [0, 0, Math.PI / 2], p: [w * x, h / 2, d / 2 - .02] });
      box(w * .34, h * .52, .02, '#ecd9a6', { p: [0, h * .24, d / 2 + .078], b: .006 }); for (let i = 0; i < 3; i++) box(w * (.24 - i * .05), .014, .01, '#6c4a34', { p: [0, h * (.62 - i * .12), d / 2 + .094], b: .003 }); k.pop();
    };
    k.push([-6.15, 0, -1.7], [0, .2, 0]); book(0, 2.05, .4, 1.45, '#35586b', '#4f7a8b', 0); book(.4, 1.85, .32, 1.35, '#8a3f35', '#ab5a48', -.16); book(.72, 1.6, .26, 1.2, '#5b6b3d', '#7f9155', .13);
    k.add(blade(1, .05, .9, 8, .3, .02), '#b8433a', { p: [.42, .74, .56], r: [2.1, .1, 0] });     // a ribbon left in the page
    // a clay pot of trailing string-of-hearts and a rosette
    k.push([-.12, .98, -.05]); k.add(lathe('pot', [[0, 0], [.3, 0], [.33, .02], [.42, .46], [.47, .46], [.485, .49], [.485, .62], [.46, .645], [.42, .64], [.4, .56], [0, .56]]), '#a9583a', { c2: '#d38a62' }); k.add(CYL(1, 1, 24), '#3e2c22', { s: [.4, .02, .4], p: [0, .55, 0] });
    for (let i = 0; i < 30; i++) { const t = i / 30, a = i * 2.39996; k.add(blade(.34 - t * .16, .085 - t * .02, -.55, 5, .62, .35), '#4f8a6c', { c2: t > .6 ? '#d3e9b6' : '#e59a9c', ramp: [.55, 1], p: [Math.cos(a) * .03, .58 + t * .1, Math.sin(a) * .03], r: [1.32 - t * 1.05, -a, 0, 'YXZ'] }); }
    for (let i = 0; i < 9; i++) { const a = .1 + i * .72 + r() * .3, L = .5 + r() * .65, x = Math.cos(a), q = Math.sin(a), pts = [[x * .3, .6, q * .3], [x * .5, .66, q * .5], [x * .58, .4, q * .58], [x * (.56 + r() * .1), .6 - L, q * (.56 + r() * .1)]]; k.add(tube(pts, .011, .006, 5, 14), '#7d5a63'); const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); for (let j = 1; j < 9; j++) { const p = cv.getPointAt(j / 9); for (const s of [-1, 1]) k.add(blade(.085, .042, .2, 3, .6), '#3f7a55', { c2: '#9fcf93', p: [p.x, p.y, p.z], r: [1.5, a * -1 + s * 1.4 + r(), 0, 'YXZ'] }); } }
    k.pop(); k.pop();
    // seed packet leaning on the books
    k.push([-4.86, .02, -.62], [-.3, .42, .04]); box(.62, .86, .035, '#f3e6c6', { b: .008 }); box(.52, .4, .012, '#7fb6c9', { p: [0, .36, .022], b: .004 }); box(.52, .16, .012, '#c9523f', { p: [0, .12, .022], b: .004 }); for (let i = 0; i < 7; i++) k.add(blade(.12, .035, .1, 3, .65), '#ffffff', { p: [0, .57, .046], r: [0, 0, i / 7 * TAU] }); k.add(SPH(10, 8), '#ffc23b', { s: [.045, .045, .018], p: [0, .57, .055] }); box(.012, .16, .01, '#4d7d3a', { p: [0, .37, .036], b: .002 }); k.pop();
    // brass watering can
    b.push([-5.15, 0, 1.35], [0, .75, 0]); b.add(lathe('can', [[0, 0], [.46, 0], [.5, .03], [.5, .07], [.47, .1], [.45, .5], [.47, .53], [.45, .56], [.36, .66], [.24, .7], [.22, .68], [0, .6]]), '#ffffff'); b.add(tube([[.42, .16, 0], [.72, .3, 0], [.92, .66, 0], [1.06, .84, 0]], .07, .035, 12, 18), '#ffffff'); b.add(CYL(1, .35, 20), '#ffffff', { s: [.13, .13, .13], p: [1.03, .8, 0], r: [0, 0, -.85] }); b.add(tube([[-.4, .56, 0], [-.72, .72, 0], [-.78, .42, 0], [-.45, .16, 0]], .035, .035, 10, 22), '#ffffff'); b.add(tube([[-.2, .66, 0], [-.12, .98, 0], [.14, .98, 0], [.2, .66, 0]], .03, .03, 10, 18), '#ffffff'); b.pop();
    // the diary, open, with a pressed flower and a pencil
    k.push([-5.55, 0, 3.75], [0, .32, 0]); box(1.62, .035, 1.14, '#6b3f30'); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) box(.76 - i * .012, .014, 1.06, i % 2 ? '#efe3c8' : '#fbf3de', { p: [s * .39, .036 + i * .014, 0], r: [0, 0, s * .012 * i], b: .004 }); for (let i = 0; i < 8; i++) box((s < 0 ? .56 : .3) - (i % 3) * .07, .003, .012, '#9fb2b8', { p: [s < 0 ? -.4 - (i % 3) * .03 : .3, .1, -.4 + i * .1], b: .001 }); }
    k.add(tube([[.62, .105, .38], [.58, .108, .1], [.6, .108, -.14]], .008, .006, 5, 8), '#6f8f4a'); for (let i = 0; i < 8; i++) k.add(blade(.13, .034, .05, 3, .6), '#c58bd0', { c2: '#e9bde9', p: [.6, .112, -.2], r: [1.52, i / 8 * TAU, 0, 'YXZ'] }); k.add(SPH(8, 6), '#e2a93c', { s: [.035, .014, .035], p: [.6, .118, -.2] }); for (const e of [-.1, .14]) k.add(blade(.16, .03, .1, 3, .5), '#86a65a', { p: [.59, .11, .12 + e], r: [1.5, e > 0 ? 1 : -1, 0, 'YXZ'] });
    k.push([-.2, .145, .28], [0, .5, 0]); k.add(CYL(1, 1, 6), '#e0a83a', { s: [.032, .95, .032], r: [0, 0, Math.PI / 2], p: [.45, 0, 0] }); k.add(CYL(.12, 1, 6), '#e9c999', { s: [.032, .11, .032], r: [0, 0, Math.PI / 2], p: [-.5, 0, 0] }); k.add(CYL(.1, 1, 6), '#33302e', { s: [.012, .035, .012], r: [0, 0, Math.PI / 2], p: [-.6, 0, 0] }); k.add(CYL(1, 1, 12), '#b9bcc0', { s: [.034, .08, .034], r: [0, 0, Math.PI / 2], p: [.53, 0, 0] }); k.add(CYL(.9, 1, 12), '#dc8d86', { s: [.033, .07, .033], r: [0, 0, Math.PI / 2], p: [.6, 0, 0] }); k.pop(); k.pop();
    // stepped rack for the bottles
    k.push([6.15, 0, -1.6], [0, -.24, 0]); const wood = ['#8d6242', '#7d5538', '#976a48'];
    for (let j = 0; j < 2; j++) { const y = j ? 0 : .42, zz = j ? .42 : -.12; box(3.1, .07, .52, wood[j], { p: [0, y + (j ? .2 : .1), zz], b: .015 }); for (let i = 0; i < 6; i++) z.push([6.15, 0, -1.6], [0, -.24, 0]).add(lathe('sock', [[.155, .0], [.17, .012], [.19, .012], [.2, 0]], 24), '#5a3a26', { p: [-1.28 + i * .512, y + (j ? .27 : .17), zz] }).pop(); }
    for (const s of [-1, 1]) { box(.08, .56, .5, wood[2], { p: [s * 1.5, 0, -.12], b: .015 }); box(.08, .24, .5, wood[2], { p: [s * 1.5, 0, .42], b: .015 }); } box(3.0, .34, .05, wood[1], { p: [0, .08, .16], b: .01 }); k.pop();
    // tea
    z.push([5.35, 0, 1.75], [0, -.6, 0]); z.add(lathe('sauc', [[0, .02], [.3, .02], [.34, .0], [.62, .09], [.65, .115], [.62, .12], [.34, .055], [0, .05]], 48), '#e9e4d6', { c2: '#6fa3a8', axis: 'y', ramp: [.7, 1] }); z.add(lathe('cup', [[0, .06], [.2, .06], [.22, .1], [.34, .22], [.41, .4], [.43, .54], [.415, .55], [.4, .54], [.38, .4], [.3, .24], [0, .16]], 48), '#dfe6df', { c2: '#6fa3a8', ramp: [.55, 1] }); z.add(tube([[.4, .45, 0], [.62, .47, 0], [.62, .26, 0], [.34, .22, 0]], .036, .03, 10, 20), '#6fa3a8'); z.add(CYL(1, 1, 40), '#8a4a1f', { c2: '#b5692c', s: [.39, .012, .39], p: [0, .46, 0] }); z.pop();
    k.push([5.35, .1, 1.75], [0, .5, 0]); k.add(lathe('bis', [[0, 0], [.15, 0], [.165, .02], [.15, .045], [0, .05]], 22), '#c98f4e', { c2: '#e7bb7a', p: [-.42, .0, .16], r: [0, 0, .28] }); for (let i = 0; i < 9; i++) k.add(SPH(5, 4), '#7a4a26', { s: .011, p: [-.42 + Math.cos(i * 2.4) * .09, .05 - Math.cos(i * 2.4) * .026, .16 + Math.sin(i * 2.4) * .09] }); k.pop();
    // the burning glass
    b.push([4.85, .05, 3.85], [0, -.7, 0]); b.add(G('mgring', () => new THREE.TorusGeometry(.38, .04, 12, 48).rotateX(Math.PI / 2)), '#ffffff'); b.add(CYL(1, 1, 16), '#ffffff', { s: [.045, .12, .045], r: [0, 0, -Math.PI / 2], p: [.4, 0, 0] }); b.pop(); k.push([4.85, .05, 3.85], [0, -.7, 0]); k.add(tube([[.5, 0, 0], [.62, 0, 0], [.95, 0, 0], [1.16, 0, 0]], .05, .062, 14, 12), '#4a2c20', { c2: '#7a4a33' }); k.add(SPH(14, 10), '#6a3f2c', { s: [.05, .062, .062], p: [1.16, 0, 0] }); k.pop();
    // a ball of twine
    k.push([-3.95, .2, 4.35]); k.add(SPH(18, 14), '#a98755', { s: .2 }); for (let i = 0; i < 16; i++) k.add(G('twine', () => new THREE.TorusGeometry(.2, .012, 5, 40)), i % 2 ? '#c8a671' : '#b9945d', { r: [i * .7, i * 1.1, i * .4], s: 1.01 }); k.add(tube([[.18, -.1, .05], [.36, -.19, .16], [.56, -.19, .02], [.8, -.19, .14]], .012, .01, 5, 18), '#c8a671'); k.pop();
    const solid = mesh(k.build(), MAT.desk, false), glaze = mesh(z.build(), MAT.glaze, false), brass = mesh(b.build(), MAT.brass, false); for (const m of [solid, glaze, brass]) { m.receiveShadow = false; this.g.add(m); }
    const lensG = new THREE.Mesh(new THREE.CircleGeometry(.37, 40).rotateX(-Math.PI / 2), MAT.vial); lensG.position.set(4.85, .06, 3.85); this.g.add(lensG);
    // bottles: glass, what is inside, and the cork with its paper tag
    const N = this.MAX, ck = new Geo(); ck.add(CYL(1, .84, 12), '#b98a58', { c2: '#d6ab78', s: [.075, .13, .075], p: [0, .66, 0] }); ck.add(tube([[.085, .56, 0], [.0, .565, .09], [-.085, .56, 0], [0, .555, -.09], [.085, .56, 0]], .007, .007, 5, 20), '#c8a671'); ck.push([.05, .43, .172], [-.12, .12, .16]); ck.add(slab(.13, .16, .01, .004), '#f6ead0'); ck.add(slab(.08, .012, .006, .002), '#8b6a50', { p: [0, .1, .008] }); ck.add(slab(.06, .012, .006, .002), '#8b6a50', { p: [0, .06, .008] }); ck.pop();
    const im = (g, m) => { const x = new THREE.InstancedMesh(g, m, N); x.frustumCulled = false; x.count = 0; this.g.add(x); return x; };
    this.fill = im(lathe('fill', [[0, .025], [.13, .025], [.145, .05], [.147, .3], [.13, .37], [0, .375]], 24), MAT.brew); this.cork = im(ck.build(), MAT.desk);
    this.vial = im(lathe('vial', [[0, 0], [.15, 0], [.168, .02], [.17, .36], [.15, .44], [.085, .52], [.075, .56], [.075, .66], [.095, .67], [.095, .7], [.07, .7]], 28), MAT.vial); this.vial.renderOrder = 3;
    this.g.position.y = -2.32; scene.add(this.g); table.material.uniforms.uObj.value = this.shade.map(q => new THREE.Vector4(...q));
  },
  slot(i) { const j = i < 6 ? 1 : 0, c = Math.cos(-.24), s = Math.sin(-.24), x = -1.28 + (i % 6) * .512, z = j ? .42 : -.12; return [6.15 + x * c + z * s, j ? .275 : .595, -1.6 - x * s + z * c]; },
  stock() {
    const o = new THREE.Object3D(), n = Math.min(this.MAX, S.shelf.length); this.at = [];
    for (let i = 0; i < n; i++) { const p = this.slot(i); o.position.set(...p); o.rotation.y = -.24 + Math.sin(i * 5.1) * .3; o.updateMatrix(); for (const m of [this.fill, this.cork, this.vial]) m.setMatrixAt(i, o.matrix); this.fill.setColorAt(i, C(MOODS[S.shelf[i].m].col)); this.at.push(p); }
    for (const m of [this.fill, this.cork, this.vial]) { m.count = n; m.instanceMatrix.needsUpdate = true; } if (this.fill.instanceColor) this.fill.instanceColor.needsUpdate = true;
  },
  // what has blown onto the table depends on the month, and on which half of the world the sky belongs to
  strew() {
    const m = new Date().getMonth(), k = Math.floor(((m + 10 + (W?.lat < 0 ? 6 : 0)) % 12) / 3), name = ['spring', 'summer', 'autumn', 'winter'][k]; if (name === this.season) return; this.season = name;
    for (const x of this.bits || []) { this.g.remove(x); x.geometry.dispose(); x.dispose(); } const r = rng(41 + k), a = new Geo(), b = new Geo(), P = blade;
    if (name === 'autumn') { for (let i = 0; i < 5; i++) { const q = (i - 2) * .72; a.add(P(.2 - Math.abs(i - 2) * .035, .05, .3, 4, .5), '#ffffff', { r: [1.45, q, 0, 'YXZ'], p: [0, .02, 0] }); } a.add(tube([[0, .02, 0], [0, .03, -.08], [.02, .015, -.17]], .007, .005, 4, 5), '#d8b080'); b.add(SPH(12, 10), '#a8713a', { c2: '#c9924f', s: [.05, .065, .05], p: [0, .05, 0], r: [1.2, 0, 0] }); b.add(HEMI, '#6d4a2c', { s: [.058, .045, .058], p: [0, .05, -.02], r: [-1.9, 0, 0] }); }
    if (name === 'winter') { for (const q of [-.7, .7]) { for (let i = 0; i < 3; i++) a.add(P(.2 - i * .02, .06 - i * .012, .3, 5, .5, .5), '#28593a', { c2: '#4f8a55', r: [1.35, q + (i - 1) * .22, 0, 'YXZ'], p: [0, .02 + i * .006, 0] }); } for (let i = 0; i < 3; i++) a.add(SPH(10, 8), '#c22f2c', { c2: '#ec6a55', s: .03, p: [Math.cos(i * 2.1) * .035, .04, Math.sin(i * 2.1) * .035] }); for (let i = 0; i < 46; i++) { const t = i / 46, q = i * 2.39996, R1 = .085 * Math.sin(Math.PI * (.16 + t * .8)); b.add(P(.06, .026, .5, 2, .6), '#5a3b27', { c2: '#a67c56', p: [Math.cos(q) * R1 * .5, .02 + t * .2, Math.sin(q) * R1 * .5], r: [1.0 - t * .5, Math.PI / 2 - q, 0, 'YXZ'] }); } }
    if (name === 'spring') { a.add(P(.1, .045, .25, 3, .62), '#ffffff', { r: [1.45, 0, 0], p: [0, .012, 0] }); for (let i = 0; i < 5; i++) b.add(P(.1, .046, .35, 3, .62), '#ffc4d6', { c2: '#fff3f7', r: [1.25, i / 5 * TAU, 0, 'YXZ'], p: [0, .015, 0] }); for (let i = 0; i < 7; i++) b.add(SPH(5, 4), '#f1b83e', { s: .008, p: [Math.cos(i * .9) * .02, .045, Math.sin(i * .9) * .02] }); }
    if (name === 'summer') { a.add(P(.16, .035, .2, 4, .5), '#ffffff', { r: [1.45, 0, 0], p: [0, .014, 0] }); for (let i = 0; i < 12; i++) b.add(P(.1, .02, .15, 3, .6), '#ffffff', { r: [1.42, i / 12 * TAU, 0, 'YXZ'], p: [0, .025, 0] }); b.add(SPH(10, 8), '#ffc83c', { s: [.036, .022, .036], p: [0, .032, 0] }); }
    const cols = { autumn: ['#d9822b', '#c4472c', '#e7b23c', '#a85a2a', '#cf6a35'], winter: ['#ffffff'], spring: ['#ffd3e0', '#fff0f4', '#ffb9cf'], summer: ['#7fae52', '#a5c65f', '#8fb75a'] }[name], made = [];
    for (const [geo, n, big] of [[a, { autumn: 26, winter: 7, spring: 46, summer: 20 }[name], 1.35], [b, { autumn: 7, winter: 6, spring: 9, summer: 8 }[name], 1.5]]) { const x = new THREE.InstancedMesh(geo.build(), MAT.desk, n), o = new THREE.Object3D(); let c = 0; for (let t = 0; t < 900 && c < n; t++) { const q = r() * TAU, d = 4.05 + r() * 4.2, X = Math.cos(q) * d, Z = Math.sin(q) * d; if (Z < -4.5 || Z > 6 || this.shade.some(s => Math.hypot(s[0] - X, s[1] - Z) < s[2] + .42) || made.some(p => Math.hypot(p[0] - X, p[1] - Z) < .3)) continue; made.push([X, Z]); o.position.set(X, .004, Z); o.rotation.set(name === 'winter' && geo === b ? 1.45 : 0, r() * TAU, 0, 'YXZ'); if (name === 'winter' && geo === b) o.position.y = .1; o.scale.setScalar(big * (.8 + r() * .5)); o.updateMatrix(); x.setMatrixAt(c, o.matrix); x.setColorAt(c++, geo === a ? C(cols[Math.floor(r() * cols.length)]) : C('#ffffff')); } x.count = c; x.frustumCulled = false; made.push([99, 99]); this.g.add(x); (made.m ||= []).push(x); }
    this.bits = made.m;
  },
  update(t) {
    this.lean = Math.sin(cam.yaw) * .16; const y = this.g.rotation.y = cam.yaw - this.lean; table.material.uniforms.uTurn.value = y; const sig = S.shelf.map(b => b.m).join() + '/' + S.shelf.length; if (sig !== this.sig) { this.sig = sig; this.stock(); }
    const c = Math.cos(y), s = Math.sin(y), w = (x, z) => [x * c + z * s, -x * s + z * c], n = U.uNight.value;
    for (let i = 0; i < this.at.length; i++) { const p = this.at[i], [X, Z] = w(p[0], p[2]); glow(X, p[1] - 2.32 + .2, Z, .42, MOODS[S.shelf[i].m].col, (.1 + .26 * n) * (.85 + .15 * Math.sin(t * 1.3 + i * 1.9))); }
    if (!CALM.matches) for (let i = 0; i < 7; i++) { const q = (t * .11 + i / 7) % 1, [X, Z] = w(5.35 + Math.sin(q * 5 + i * 2 + t * .3) * .09 * (1 + q) + U.uWind.value * q * .7, 1.75); glow(X, -2.32 + .56 + q * 1.15, Z, .16 + q * .36, '#ffffff', Math.sin(q * Math.PI) * .13 * (1 - n * .45)); }
  },
  // which bottle is under the finger
  hit(x, y) { let b = -1, bd = 26; for (let i = 0; i < this.at.length; i++) { const p = this.at[i], v = V(p[0], p[1] + .3, p[2]).applyMatrix4(this.g.matrixWorld), [X, Y] = toScreen(v), d = Math.hypot(X - x, (Y - y) * .7); if (d < bd) { bd = d; b = i; } } return b; },
};
desk.build();
