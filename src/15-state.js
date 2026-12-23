// ───────────────────────────── what is remembered ─────────────────────────────
const SAVE = 'weather-terrarium-1';
const fresh = () => ({ v: 1, at: 0, seen: {}, blends: {}, stars: {}, shapes: {}, finds: {}, shelf: [], uncorked: null, biome: 'glen', worlds: {}, diary: {}, wishes: [], wished: 0, plinth: 'walnut', gift: '', place: null, wx: null, begun: false, last: 0, set: { sound: true, unit: /^en-US/.test(navigator.language) ? 'F' : 'C', soft: true, q: 'auto' }, counts: {} });
let S = fresh();
try { const j = JSON.parse(localStorage.getItem(SAVE)); if (j?.v === 1) S = { ...fresh(), ...j, set: { ...fresh().set, ...j.set } }; } catch {}
const cloudSave = { doc: null, dirty: false, busy: false };
let saveT = 0;
function save(soon = false) {
  clearTimeout(saveT); saveT = setTimeout(() => {
    S.at = S.last = Date.now(); try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch {}
    if (cloudSave.doc && !cloudSave.busy) { cloudSave.busy = true; cloudSave.doc.set({ json: JSON.stringify(S), at: S.at }).catch(() => {}).finally(() => { cloudSave.busy = false; }); }
  }, soon ? 60 : 1500);
}
// in a signed-in claude.ai page the terrarium also follows the player to their other devices
async function linkCloudSave() {
  if (!window.claude?.use) return null;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return null; const id = await user.id(); if (!id) return null;
    const doc = db.collection('data/users/' + id).doc('terrarium'), fetchIt = () => doc.get(); let snap = await fetchIt(); for (let i = 0; i < 5 && snap.metadata?.fromCache; i++) { await new Promise(r => setTimeout(r, 2000)); snap = await fetchIt(); } if (snap.metadata?.fromCache) return null; // an old copy could overwrite newer play from another device
   
    let newer = null; if (snap.exists) { const d = snap.data(); if (d.at > S.at) { const j = JSON.parse(d.json); if (j?.v === 1) newer = j; } } cloudSave.doc = doc; return newer;
  } catch { return null; }
}
const world = () => S.worlds[S.biome] || (S.worlds[S.biome] = { seed: Math.floor(Math.random() * 1e9), plants: [], wild: [] });
const found = () => Object.keys(S.seen).length + Object.keys(S.blends).length + Object.keys(S.stars).length + Object.keys(S.shapes).length + Object.keys(S.finds).length;
const open = (table, id) => found() >= table[id].at;
const slots = () => stepAt(SLOTS, found());
const dateKey = (t = Date.now()) => { const d = new Date(t + (W?.off ?? -new Date().getTimezoneOffset() * 6e4)); return d.toISOString().slice(0, 10); };
const deg = (c, unit = true) => (S.set.unit === 'F' ? Math.round(c * 1.8 + 32) : Math.round(c)) + (unit ? '°' : '');
const dayName = (t, long) => new Date(t + (W?.off || 0)).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: long ? 'long' : 'short' });
const dateName = key => new Date(key + 'T12:00:00Z').toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
