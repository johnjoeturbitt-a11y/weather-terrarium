// ───────────────────────────── weather: sources, clock, mood ─────────────────────────────
// W is one normalised forecast whatever it came from. Times are epoch ms; `off` is the place's UTC offset in ms.
// source: 'open-meteo' (live), 'claude' (looked up on the web), 'window' (the player says what they see), 'daydream' (invented)
let W = null;
const HOUR = 36e5, DAY = 864e5;

// WMO weather interpretation codes, as documented by Open-Meteo
function moodOfCode(code, wind = 0, gust = 0) {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 51 && code <= 82) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (wind >= 30 || gust >= 52) return 'wind';
  if (code >= 2) return code === 2 ? 'fair' : 'cloud';   // 'fair' leans on the time of day
  return 'clear';
}
// how hard it is coming down, 0..1
const forceOfCode = c => ({ 51: .25, 53: .4, 55: .6, 56: .3, 57: .55, 61: .4, 63: .7, 65: 1, 66: .4, 67: .9, 71: .4, 73: .7, 75: 1, 77: .4, 80: .5, 81: .75, 82: 1, 85: .5, 86: 1, 95: .8, 96: .9, 97: 1, 99: 1 })[c] ?? .6;

async function getJSON(url, ms = 9000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw Error('HTTP ' + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}

const OM = {
  async find(q) {
    const j = await getJSON('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&format=json&name=' + encodeURIComponent(q));
    return (j.results || []).map(r => ({ name: r.name, area: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
  },
  async load(p) {
    const j = await getJSON('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({
      latitude: p.lat.toFixed(2), longitude: p.lon.toFixed(2), timezone: 'auto', timeformat: 'unixtime', forecast_days: 7, past_days: 1,
      current: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,relative_humidity_2m',
      hourly: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,wind_gusts_10m_max,precipitation_probability_max,sunrise,sunset',
    }));
    return normaliseOM(j, p);
  },
};
function normaliseOM(j, p) {
  const h = j.hourly, d = j.daily, c = j.current;
  return {
    source: 'open-meteo', place: p.name, lat: p.lat, lon: p.lon, off: j.utc_offset_seconds * 1000, at: Date.now(),
    now: { t: c.time * 1000, temp: c.temperature_2m, code: c.weather_code, cloud: c.cloud_cover, wind: c.wind_speed_10m, gust: c.wind_gusts_10m, hum: c.relative_humidity_2m },
    hours: h.time.map((t, i) => ({ t: t * 1000, temp: h.temperature_2m[i], code: h.weather_code[i], cloud: h.cloud_cover[i], wind: h.wind_speed_10m[i], gust: h.wind_gusts_10m[i] })),
    days: d.time.map((t, i) => ({ t: t * 1000, code: d.weather_code[i], hi: d.temperature_2m_max[i], lo: d.temperature_2m_min[i], wind: d.wind_speed_10m_max[i], gust: d.wind_gusts_10m_max[i], pop: d.precipitation_probability_max[i], rise: d.sunrise[i] * 1000, set: d.sunset[i] * 1000 })),
  };
}

// Inside a published claude.ai page other hosts are blocked, so there the forecast is looked up with Claude's web search.
const CODES = { clear: 0, 'mostly clear': 1, 'partly cloudy': 2, overcast: 3, fog: 45, drizzle: 51, 'light rain': 61, rain: 63, 'heavy rain': 65, showers: 81, sleet: 67, 'light snow': 71, snow: 73, 'heavy snow': 75, thunderstorm: 95 };
const ASK = {
  sample: null, sources: [],
  async ready() {
    if (!window.claude?.use) return false;
    const s = await window.claude.use('sample').catch(() => null);
    if (!s) return false;
    const lim = await s.limits().catch(() => null);
    if (!lim?.webSearch) return false;
    this.sample = s; return true;
  },
  async load(name) {
    const today = new Date();
    const prompt = `Search the web for the current weather and the 7 day forecast for this place: ${JSON.stringify(name)}.
The time now is ${today.toISOString()} (UTC).
Reply with only one JSON object, no prose and no code fence:
{"found":true,"place":"short town or city name","utcOffsetMinutes":0,"now":{"tempC":0,"condition":"","windKmh":0,"cloudPct":0,"humidityPct":0},"sunrise":"HH:MM","sunset":"HH:MM","days":[{"date":"YYYY-MM-DD","condition":"","hiC":0,"loC":0,"windKmh":0,"rainPct":0}],"sources":["https://..."]}
Rules: temperatures in Celsius, wind in km/h, local clock times. "days" starts with today in that place and has up to 7 entries. "condition" is exactly one of: ${Object.keys(CODES).join(', ')}. Use only figures you found; leave out days you found no forecast for. If you cannot find the place or its weather, reply {"found":false}.`;
    const j = await this.sample.json(prompt, { webSearch: true });
    if (!j || j.found === false || !j.now) throw Error('not found');
    return normaliseAsk(j, name);
  },
};
function normaliseAsk(j, name) {
  const num = (x, d, a, b) => { x = Number(x); return Number.isFinite(x) ? clamp(x, a, b) : d; };
  const code = c => CODES[String(c).toLowerCase().trim()] ?? 3;
  const off = num(j.utcOffsetMinutes, -new Date().getTimezoneOffset(), -720, 840) * 6e4;
  const day0 = Math.floor((Date.now() + off) / DAY) * DAY - off;
  const hm = (s, d) => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? (m[1] * 60 + +m[2]) * 6e4 : d; };
  const rise = hm(j.sunrise, 7 * HOUR), set = hm(j.sunset, 18 * HOUR);
  const n = j.now, temp = num(n.tempC, 12, -60, 55);
  const now = { t: Date.now(), temp, code: code(n.condition), cloud: num(n.cloudPct, 50, 0, 100), wind: num(n.windKmh, 8, 0, 250), gust: 0, hum: num(n.humidityPct, 60, 0, 100) };
  const dayNo = (d, i) => { const t = Date.parse(String(d.date).slice(0, 10) + 'T00:00:00Z'); return Number.isFinite(t) ? Math.round((t - off - day0) / DAY) : i; };
  const days = (Array.isArray(j.days) ? j.days : []).map((d, i) => [d, dayNo(d, i)]).filter(([, i]) => i >= 0 && i < 7).sort((x, y) => x[1] - y[1]).map(([d, i]) => ({
    t: day0 + i * DAY, code: code(d.condition), hi: num(d.hiC, temp + 2, -60, 58), lo: num(d.loC, temp - 4, -70, 50), wind: num(d.windKmh, 10, 0, 250), gust: 0, pop: num(d.rainPct, null, 0, 100), rise: day0 + i * DAY + rise, set: day0 + i * DAY + set,
  }));
  if (!days.length) days.push({ t: day0, code: now.code, hi: temp, lo: temp, wind: now.wind, gust: 0, pop: null, rise: day0 + rise, set: day0 + set });
  return { source: 'claude', place: String(j.place || name).slice(0, 40), off, at: Date.now(), now, hours: [], days, links: (Array.isArray(j.sources) ? j.sources : []).filter(u => /^https:\/\//.test(u)).slice(0, 3) };
}

// "Look out of the window": the player reports the sky, the clock is their own
function windowWeather(mood, temp, place = 'Your window') {
  const off = -new Date().getTimezoneOffset() * 6e4, day0 = Math.floor((Date.now() + off) / DAY) * DAY - off;
  const code = { sun: 0, stars: 0, cloud: 3, wind: 1, fog: 45, rain: 63, snow: 73, storm: 95 }[mood];
  return { source: 'window', place, off, at: Date.now(), now: { t: Date.now(), temp, code, cloud: mood === 'cloud' ? 95 : 30, wind: mood === 'wind' ? 45 : 9, gust: 0, hum: 60 }, hours: [], days: [{ t: day0, code, hi: temp, lo: temp, wind: 9, gust: 0, pop: null, rise: day0 + 6.8 * HOUR, set: day0 + 18.2 * HOUR }] };
}

// Daydream: invented weather on a fast clock, one day every nine minutes
const DREAM = { len: 9 * 6e4, t0: 0, mood: 'sun', temp: 14, next: 0 };
function daydream() {
  const off = -new Date().getTimezoneOffset() * 6e4;
  DREAM.t0 = performance.now() - DREAM.len * .4; DREAM.next = 0;
  return { source: 'daydream', place: 'Daydream', off, at: Date.now(), now: { temp: 14, code: 1, cloud: 30, wind: 10, gust: 0 }, hours: [], days: [] };
}

// Sky clock → { frac: 0..1 through the day or the night, day: bool, elev: -1..1 }
function skyClock() {
  if (!W || W.source === 'daydream') {
    const f = ((performance.now() - DREAM.t0) / DREAM.len) % 1, day = f > .22 && f < .78;
    const p = day ? (f - .22) / .56 : ((f + (f < .5 ? 1 : 0)) - .78) / .44;
    return { day, frac: p, elev: day ? Math.sin(Math.PI * p) : -Math.sin(Math.PI * p), hour: f * 24 };
  }
  const t = Date.now(), ds = W.days;
  let i = ds.findIndex(d => t >= d.t && t < d.t + DAY);
  const tpl = ds[i < 0 ? ds.length - 1 : i], shift = i < 0 ? Math.floor((t - tpl.t) / DAY) * DAY : 0;
  const rise = tpl.rise + shift, set = tpl.set + shift, hour = ((t + W.off) % DAY) / HOUR;
  if (!(set > rise)) { const day = hour > 7 && hour < 18; const p = day ? (hour - 7) / 11 : ((hour + 24 - 18) % 24) / 13; return { day, frac: p, elev: day ? Math.sin(Math.PI * p) : -Math.sin(Math.PI * p), hour }; }
  if (t >= rise && t <= set) { const p = (t - rise) / (set - rise); return { day: true, frac: p, elev: Math.sin(Math.PI * p), hour }; }
  const nl = DAY - (set - rise), p = t > set ? (t - set) / nl : 1 - (rise - t) / nl;
  return { day: false, frac: p, elev: -Math.sin(Math.PI * p), hour };
}

// what the real sky is doing at this minute
function conditions() {
  if (!W || W.source === 'daydream') {
    if (performance.now() > DREAM.next) {
      DREAM.next = performance.now() + rr(100, 170) * 1000;
      const opts = ['clear', 'clear', 'cloud', 'rain', 'rain', 'fog', 'wind', 'snow', 'storm'].filter(m => m !== DREAM.mood);
      DREAM.mood = pick(opts); DREAM.temp = DREAM.mood === 'snow' ? rr(-7, 1) : rr(5, 27);
    }
    return { temp: DREAM.temp, mood: DREAM.mood, wind: DREAM.mood === 'wind' ? 42 : 10, cloud: { clear: 12, cloud: 95, rain: 90, storm: 100, snow: 85 }[DREAM.mood] ?? 45, force: .75 };
  }
  let c = W.now;
  if (Date.now() - c.t > 40 * 6e4) {     // a while since the last reading: move along the forecast
    const h = W.hours.findLast?.(h => h.t <= Date.now());
    const d = W.days.find(d => Date.now() >= d.t && Date.now() < d.t + DAY);
    if (h && Date.now() - h.t < 2 * HOUR) c = h;
    else if (d && Date.now() - c.t > 4 * HOUR) { const k = skyClock(); c = { temp: lerp(d.lo, d.hi, clamp(k.elev * .5 + .5)), code: d.code, cloud: d.code < 2 ? 15 : 75, wind: d.wind * .7, gust: d.gust * .6 }; }
  }
  return { temp: c.temp, mood: moodOfCode(c.code, c.wind, c.gust || 0), wind: c.wind, cloud: c.cloud, force: forceOfCode(c.code), code: c.code };
}
const dayMood = d => { const m = moodOfCode(d.code, d.wind, d.gust || 0); return m === 'clear' || m === 'fair' ? 'sun' : m; };

function moonPhase(t = Date.now()) { return (((t - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853) % 1 + 1) % 1; }
const moonName = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];

// ── the pocket sky: real mood + anything uncorked = one set of targets ──
const FX = {
  sun:   { cloud: .3, dark: 0, rain: 0, snow: 0, mist: 0, wind: .22, cond: 0, lum: 1, storm: 0 },
  stars: { cloud: .08, dark: 0, rain: 0, snow: 0, mist: .06, wind: .14, cond: 0, lum: 1, storm: 0 },
  cloud: { cloud: .95, dark: .12, rain: 0, snow: 0, mist: .04, wind: .26, cond: 0, lum: .74, storm: 0 },
  wind:  { cloud: .42, dark: 0, rain: 0, snow: 0, mist: 0, wind: 1, cond: 0, lum: .95, storm: 0 },
  fog:   { cloud: .3, dark: 0, rain: 0, snow: 0, mist: 1, wind: .08, cond: .5, lum: .78, storm: 0 },
  rain:  { cloud: .9, dark: .42, rain: .75, snow: 0, mist: .12, wind: .34, cond: .22, lum: .6, storm: 0 },
  snow:  { cloud: .72, dark: .05, rain: 0, snow: .8, mist: .14, wind: .2, cond: .05, lum: .86, storm: 0 },
  storm: { cloud: 1, dark: .9, rain: .95, snow: 0, mist: .1, wind: .72, cond: .15, lum: .4, storm: 1 },
};
const SKY = { base: 'sun', extra: null, blend: null, temp: 14, night: 0, clock: { day: true, frac: .4, elev: .9, hour: 11 } };
const env = { ...FX.sun, frost: 0, ice: 0, haze: 0, special: null, flash: 0 };
const envT = { ...env };

function resolveSky() {
  const k = SKY.clock = skyClock(), c = conditions();
  let base = c.mood;
  if (base === 'clear') base = k.day ? 'sun' : 'stars';
  if (base === 'fair') base = k.day ? 'sun' : 'stars';
  const u = S.uncorked && S.uncorked.until > Date.now() ? S.uncorked : null;
  SKY.base = base; SKY.extra = u?.m || null; SKY.force = c.force;
  SKY.blend = u && u.m !== base ? blendKey(base, u.m) : null;
  SKY.doubled = !!u && u.m === base;
  SKY.temp = u ? u.t : c.temp; SKY.realTemp = c.temp;
  const a = { ...FX[base] };
  // let the real numbers through: drizzle is not a downpour, a breeze is not a gale
  if (base === 'rain' || base === 'storm') a.rain *= .45 + .75 * c.force;
  if (base === 'snow') a.snow *= .5 + .7 * c.force;
  a.wind = clamp(Math.max(a.wind * .6, c.wind / 46), .06, 1.1);
  if (base === 'sun' || base === 'stars') a.cloud = clamp((c.cloud ?? 20) / 100 * .5 + (base === 'sun' ? .2 : .04), .05, .6);
  let e = a;
  if (u) {
    const b = FX[u.m]; e = {};
    for (const p in a) e[p] = Math.max(a[p], b[p]);
    e.lum = Math.min(a.lum, b.lum);
    if (SKY.doubled) { e.rain *= 1.3; e.snow *= 1.3; e.lum *= .92; }
    const has = m => base === m || u.m === m;
    if (has('sun')) { e.cloud = Math.min(e.cloud, .5); e.lum = Math.max(e.lum, .92); e.dark *= .55; }
    if (has('stars')) { e.cloud = Math.min(e.cloud, .42); e.dark *= .6; }
  }
  Object.assign(envT, e);
  const has = m => base === m || SKY.extra === m;
  // an uncorked clear night brings the dark with it; uncorked sunshine brings the day
  let night = smooth(.1, -.16, k.elev);
  if (u?.m === 'stars') night = Math.max(night, base === 'sun' ? .8 : .95);
  if (u?.m === 'sun' && base !== 'stars') night = Math.min(night, .1);
  if (u?.m === 'sun' && base === 'stars') night = .8;
  SKY.nightT = night;
  envT.frost = smooth(3, -6, SKY.temp) * .8;
  envT.ice = has('snow') || SKY.temp < 0 ? smooth(2, -3, SKY.temp) : 0;
  envT.haze = envT.mist * .6 + envT.rain * .18 + envT.snow * .22;
  envT.special = SKY.blend;
}
// is the pocket sky showing this mood right now?
const showing = m => SKY.base === m || SKY.extra === m;

// ── sky palettes: [zenith, middle, horizon, key light, ambient above, ambient below] ──
const PAL = {
  day: ['#4ea3cf', '#a6d7e4', '#fbeed2', '#fff1d2', '#c6e6f7', '#8c9a62'],
  gold: ['#7c8fcb', '#f2b193', '#ffdca0', '#ffb066', '#f0c4b0', '#a8784f'],
  dusk: ['#2c3673', '#8f5f98', '#f09a80', '#e59aa0', '#9a8cc8', '#6d5670'],
  night: ['#0c1636', '#1f3163', '#4a5b94', '#a9c0ff', '#5d78bf', '#2c3657'],
  cloud: ['#8ba3b0', '#bccbcf', '#e6e6dc', '#f2f1ea', '#d2dee2', '#8f957f'],
  wind: ['#3f9dbf', '#9fd9d0', '#f6f2cc', '#fff3cf', '#c4ece6', '#8b9c66'],
  fog: ['#b9c8c9', '#d3dbd6', '#efece0', '#f6f0df', '#dfe6e2', '#a5a893'],
  rain: ['#557a8c', '#8fadb4', '#cddad4', '#dfeaea', '#a9c4cc', '#707f70'],
  snow: ['#93adc6', '#c9d8e6', '#f1f3f5', '#fbf7f2', '#dbe8f5', '#a9b4c4'],
  storm: ['#2f3750', '#5c6484', '#b0a3a0', '#c3c6dd', '#7c86a6', '#4c5058'],
};
const pal = PAL.day.map(h => C(h).clone());
const palT = pal.map(c => c.clone()), tmpC = new THREE.Color();
function resolvePalette() {
  const e = SKY.clock.elev, n = SKY.nightT ?? 0;
  const gold = smooth(-.05, .1, e) * smooth(.5, .2, e), dusk = smooth(-.3, -.04, e) * smooth(.12, -.02, e);
  const wash = m => ({ cloud: .85, wind: .75, fog: .9, rain: .88, snow: .88, storm: .95 })[m] || 0;
  for (let i = 0; i < 6; i++) {
    const c = palT[i].copy(C(PAL.day[i]));
    c.lerp(C(PAL.gold[i]), gold);
    let k = wash(SKY.base); if (SKY.extra === 'sun') k *= .35;
    if (k) c.lerp(C(PAL[SKY.base][i]), k * (1 - gold * .45));
    if (SKY.extra && wash(SKY.extra)) c.lerp(C(PAL[SKY.extra][i]), wash(SKY.extra) * (showing('sun') ? .35 : .65));
    c.lerp(C(PAL.dusk[i]), dusk * (1 - .4 * envT.dark));
    if (n > 0) {
      tmpC.copy(C(PAL.night[i]));
      const m = SKY.extra && wash(SKY.extra) ? SKY.extra : SKY.base;
      if (wash(m)) tmpC.lerp(C(PAL[m][i]), m === 'storm' ? .16 : m === 'fog' || m === 'snow' ? .3 : .2);
      c.lerp(tmpC, n * (1 - dusk * .5));
    }
    if (SKY.blend === 'stars+sun') c.lerp(C(['#141332', '#4a3560', '#f0a060', '#ffc27a', '#6a5a9a', '#3a3050'][i]), .75);
    if (SKY.blend === 'fog+sun') c.lerp(C(['#d9b98a', '#f3d3a0', '#ffecc4', '#ffd48a', '#f6dcae', '#b0925e'][i]), .7);
    if (SKY.blend === 'stars+storm') c.lerp(C(['#081a33', '#12405a', '#2f7f7a', '#a5ffe0', '#4aa39a', '#1f3a4a'][i]), .55);
  }
}
