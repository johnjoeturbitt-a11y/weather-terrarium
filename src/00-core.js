// ───────────────────────────── core helpers ─────────────────────────────
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rr = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = s => document.querySelector(s);
const CALM = matchMedia('(prefers-reduced-motion: reduce)');

// seeded value noise, about -1..1
function makeNoise(seed) {
  const r = rng(seed), P = new Float32Array(4096).map(() => r() * 2 - 1);
  const at = (x, y) => P[((x * 73 + y * 151) & 4095)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
  };
}

// colours are cached as linear working-space THREE.Color
const COL = {};
const C = h => COL[h] || (COL[h] = new THREE.Color(h));
const mixHex = (a, b, t) => '#' + C(a).clone().lerp(C(b), t).getHexString();

// vessel dimensions, shared by geometry and shaders
const RAD = 3, GY0 = -1.35, GY1 = 1.45, GY2 = 4.3, GR = 3.13;
const domeR = y => y < GY1 ? GR : GR * Math.pow(Math.max(0, 1 - Math.pow((y - GY1) / (GY2 - GY1), 2.25)), 1 / 2.25);
