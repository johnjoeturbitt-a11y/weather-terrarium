// ───────────────────────────── the world's contents ─────────────────────────────
const MOODS = {
  sun:   { n: 'Sunshine', col: '#ffc648', ink: '#4a3000', rit: 'Bottle some sunshine', name: 'Burning glass', tip: 'Drag the light onto each bud and hold it there until it opens.' },
  stars: { n: 'Clear night', col: '#8f9cff', ink: '#12143d', rit: 'Bottle some starlight', name: 'Join the stars', tip: 'Drag from one bright star to the next to draw what is hiding up there.' },
  cloud: { n: 'Cloud', col: '#b8c8d2', ink: '#22303a', rit: 'Bottle a cloud', name: 'Knead the cloud', tip: 'Drag the loose puffs into each other. Together they turn into something.' },
  wind:  { n: 'Wind', col: '#8edbc4', ink: '#0d3b30', rit: 'Bottle the wind', name: 'Send seeds', tip: 'Swipe to blow the drifting seeds over a ring of bare soil.' },
  fog:   { n: 'Fog', col: '#d5dbd4', ink: '#2c3630', rit: 'Bottle the fog', name: 'Wipe the glass', tip: 'Rub the misted glass. Something shy is watching from behind it.' },
  rain:  { n: 'Rain', col: '#6db9dc', ink: '#08303f', rit: 'Bottle the rain', name: 'Rain chimes', tip: 'Tap each leaf cup as a bright drop lands in it.' },
  snow:  { n: 'Snow', col: '#e3f2fb', ink: '#24405a', rit: 'Bottle some snow', name: 'Follow the tracks', tip: 'Brush the snow away and follow the prints to whatever was hidden.' },
  storm: { n: 'Storm', col: '#b59bf5', ink: '#23104d', rit: 'Bottle the storm', name: 'Call the lightning', tip: 'Tap a spark as its ring closes to bring the bolt down there.' },
};
const MOOD_IDS = Object.keys(MOODS);

const PLANTS = {
  daisy:      { n: 'Daisy', at: 0, likes: ['sun', 'cloud'], d: 'Opens wide in sun.' },
  fern:       { n: 'Fern', at: 0, likes: ['rain', 'fog'], d: 'Shade and hiding places.' },
  mushroom:   { n: 'Mushroom', at: 0, likes: ['fog', 'rain'], d: 'Loves damp. Glows after dark.' },
  pine:       { n: 'Pine', at: 0, likes: ['snow', 'wind'], d: 'Winter shelter.' },
  lily:       { n: 'Lily pad', at: 0, water: 1, likes: ['rain', 'sun'], d: 'Floats on the pond.' },
  reed:       { n: 'Reed', at: 0, shore: 1, likes: ['rain', 'wind'], d: 'Grows at the water\u2019s edge.' },
  lavender:   { n: 'Lavender', at: 3, likes: ['sun', 'wind'], d: 'Bees plan their week around it.' },
  birch:      { n: 'Birch', at: 5, likes: ['cloud', 'snow'], d: 'Pale bark, good in fog.' },
  berry:      { n: 'Berry bush', at: 8, likes: ['cloud', 'sun'], d: 'Supper for robins and foxes.' },
  dandelion:  { n: 'Dandelion', at: 11, likes: ['wind', 'sun'], d: 'Ready to leave at any moment.' },
  poppy:      { n: 'Poppy', at: 14, likes: ['sun', 'cloud'], d: 'Paper petals, bright in any light.' },
  stonecrop:  { n: 'Stonecrop', at: 18, likes: ['sun', 'stars'], d: 'Stores sunshine in fat leaves.' },
  oak:        { n: 'Oak', at: 22, likes: ['rain', 'storm'], d: 'Room for everyone.' },
  moonflower: { n: 'Moonflower', at: 27, likes: ['stars', 'fog'], d: 'Closed by day, lit by night.' },
};

// Every soil has its own landscape generator settings and one animal found nowhere else.
const BIOMES = {
  glen:  { n: 'Moss glen', at: 0, a: '#6a9a3f', b: '#92b850', c: '#467a3c', sand: '#cdb98a', soil: ['#4a3426', '#7a5638', '#c4a672', '#8f897b'], g1: '#6da33c', g2: '#c0d868', rock: '#8f9488', hill: .62, pond: 1, moss: 1, grass: 2500 },
  dune:  { n: 'Dune garden', at: 10, a: '#d9a563', b: '#e7bf80', c: '#c48a50', sand: '#ecd2a0', soil: ['#c98f58', '#e3b67a', '#b87449', '#8d5f45'], g1: '#a8a55a', g2: '#dcd28c', rock: '#b77d5a', hill: .85, pond: .72, moss: 0, grass: 420 },
  shore: { n: 'Quiet shore', at: 16, a: '#cdbb90', b: '#dccda6', c: '#93a870', sand: '#e6d7b2', soil: ['#d8c596', '#b9a67e', '#8fa0a0', '#6d7f86'], g1: '#86ab7c', g2: '#cfd9a0', rock: '#8c9aa0', hill: .42, pond: 1.5, moss: .35, grass: 900 },
  moor:  { n: 'Heather moor', at: 24, a: '#8a7296', b: '#b18fb5', c: '#5f7650', sand: '#a79a86', soil: ['#37291f', '#4d3a2b', '#6b5a48', '#7d7f80'], g1: '#5f6f4a', g2: '#cf9fd8', rock: '#767d83', hill: 1.0, pond: .9, moss: .9, grass: 2500 },
};

// `plan` names the body builder; `p` tunes it. `need` is what must be growing.
const SPECIES = [
  // sunshine
  { id: 'ladybird', n: 'Button Ladybird', moods: ['sun'], need: { daisy: 1 }, plan: 'beetle', size: .15, p: { col: '#d8362a', dark: '#241c22', spots: 1 }, lore: 'Counts her own spots at breakfast and is always pleased with the total.' },
  { id: 'butterfly', n: 'Marmalade Butterfly', moods: ['sun'], need: { daisy: 2 }, plan: 'fly', size: .3, p: { col: '#f58a1f', c2: '#ffd36b', edge: '#3c2320', body: '#3c2a2a' }, lore: 'Tastes with her feet, so she never lands on anything she does not like.' },
  { id: 'bee', n: 'Dozy Bumblebee', moods: ['sun'], need: { lavender: 2 }, plan: 'fly', size: .2, p: { bee: 1, col: '#f5b52e', dark: '#2d2320', body: '#2d2320' }, lore: 'Too round to fly, by some accounts. Has not read them.' },
  { id: 'lizard', n: 'Sunning Lizard', moods: ['sun'], need: { stonecrop: 1 }, plan: 'lizard', size: .34, p: { col: '#5fae5a', belly: '#e8d98a', dark: '#2f6b4a' }, lore: 'Runs on warmth. Does one press-up for every compliment.' },
  // cloud
  { id: 'mouse', n: 'Acorn Mouse', moods: ['cloud', 'fog'], need: { daisy: 1 }, plan: 'quad', size: .27, p: { col: '#b98a62', belly: '#f3e3cf', dark: '#7a5540', len: 1.05, leg: .3, ear: 'round', earL: .62, tail: 'thin', head: .86, snout: .5 }, lore: 'Prefers a flat grey sky. It makes her feel properly tucked in.' },
  { id: 'hedgehog', n: 'Thimble Hedgehog', moods: ['cloud', 'rain'], need: { fern: 2 }, plan: 'quad', size: .32, p: { col: '#8a6a52', belly: '#ead6bb', dark: '#5a4334', len: 1.1, leg: .24, ear: 'round', earL: .3, tail: 'none', head: .74, snout: .85, spikes: 1 }, lore: 'Has around five thousand spines and has named most of them.' },
  { id: 'robin', n: 'Winter Robin', moods: ['cloud', 'snow'], need: { berry: 1 }, plan: 'bird', size: .27, p: { col: '#8a6f55', belly: '#f0e6d6', chest: '#e8622c', beak: '#4a3b30' }, lore: 'Sings through the cold months to say the garden is taken.' },
  // wind
  { id: 'swallow', n: 'Kite Swallow', moods: ['wind'], need: {}, plan: 'bird', size: .26, move: 'glide', p: { col: '#2c4f8f', belly: '#f6ead8', chest: '#b5482f', beak: '#22222a', fork: 1, wing: 1.5 }, lore: 'Sleeps, eats and argues on the wing. Landing is for weddings.' },
  { id: 'squirrel', n: 'Weathervane Squirrel', moods: ['wind', 'sun'], need: { oak: 1 }, plan: 'quad', size: .32, p: { col: '#c4622f', belly: '#fbeedd', dark: '#8d3f1d', len: 1, leg: .36, ear: 'point', earL: .6, tail: 'plume', head: .8, snout: .4 }, lore: 'You can read the wind from whichever way the tail is pointing.' },
  { id: 'sprite', n: 'Dandelion Sprite', moods: ['wind'], need: { dandelion: 2 }, plan: 'sprite', size: .4, p: { col: '#8fbf5a', puff: '#ffffff' }, lore: 'Goes bald every time it sneezes and grows it back by Thursday.' },
  // fog
  { id: 'moth', n: 'Lint Moth', moods: ['fog', 'stars'], need: { mushroom: 1 }, plan: 'fly', size: .29, p: { col: '#cbbfae', c2: '#f3ecdf', edge: '#8c7b6b', body: '#d9cdbd', fuzzy: 1, eye: '#c57f5a' }, lore: 'Found behind every wardrobe of cloud.' },
  { id: 'heron', n: 'Patient Heron', moods: ['fog', 'cloud'], need: { reed: 2 }, plan: 'bird', size: .5, p: { col: '#8fa0ae', belly: '#eef0ee', chest: '#d7dcdd', beak: '#e0a13c', neck: 1.7, legs: 1.7, long: 1 }, lore: 'Has been about to move since Tuesday.' },
  { id: 'deer', n: 'Hush Deer', moods: ['fog'], need: { birch: 2 }, plan: 'quad', size: .5, p: { col: '#b9875a', belly: '#f4e4cc', dark: '#6b4a35', len: 1.15, leg: 1.25, ear: 'leaf', earL: .7, tail: 'short', head: .66, snout: .75, neck: .8, fawn: 1 }, lore: 'Only walks where nobody will hear it, which today is here.' },
  // rain
  { id: 'frog', n: 'Puddle Frog', moods: ['rain'], need: { lily: 1 }, plan: 'frog', size: .29, p: { col: '#6bbb3f', belly: '#f0f3b5', dark: '#3d8a34' }, lore: 'Drinks through his skin, so rain is a drink he can wear.' },
  { id: 'snail', n: 'Lodger Snail', moods: ['rain', 'fog'], need: { fern: 1 }, plan: 'snail', size: .3, p: { col: '#d9b48a', shell: '#a9552f', shell2: '#f0c98b' }, lore: 'Carries the spare room everywhere in case you want to stay.' },
  { id: 'duck', n: 'Teacup Duck', moods: ['rain'], need: { reed: 1 }, plan: 'bird', size: .33, move: 'paddle', p: { col: '#f4d35e', belly: '#fff3c4', chest: '#f7dd7f', beak: '#ee8a2c', flat: 1 }, lore: 'Rain runs straight off. So does most advice.' },
  { id: 'newt', n: 'Ink Newt', moods: ['rain', 'fog'], need: { mushroom: 2 }, plan: 'lizard', size: .3, p: { col: '#3b3f63', belly: '#f2803a', dark: '#23264a', newt: 1 }, lore: 'Dark on top, sunset underneath. Shows you only if you are kind.' },
  // snow
  { id: 'hare', n: 'Drift Hare', moods: ['snow'], need: { pine: 1 }, plan: 'quad', size: .34, p: { col: '#f3f4f2', belly: '#ffffff', dark: '#c4c8cc', len: 1.1, leg: .55, ear: 'long', earL: 1.25, tail: 'puff', head: .74, snout: .5, hop: 1, tip: '#3b3a40' }, lore: 'Turns white for winter, all but the ear tips, which it forgets.' },
  { id: 'penguin', n: 'Pocket Penguin', moods: ['snow'], need: {}, plan: 'bird', size: .36, p: { col: '#2f3a4d', belly: '#ffffff', chest: '#ffffff', beak: '#f0a03a', upright: 1 }, lore: 'A long way from home and completely unbothered.' },
  { id: 'ermine', n: 'Quill Ermine', moods: ['snow', 'cloud'], need: { birch: 1 }, plan: 'quad', size: .27, p: { col: '#f7f4ec', belly: '#ffffff', dark: '#d8d2c6', len: 1.9, leg: .4, ear: 'round', earL: .3, tail: 'brush', head: .72, snout: .5, hop: 1, tip: '#2b2730' }, lore: 'Signs the snow with the black tip of its tail.' },
  // storm
  { id: 'beetle', n: 'Storm Beetle', moods: ['storm'], need: { mushroom: 1 }, plan: 'beetle', size: .22, p: { col: '#3d5fa8', dark: '#1c2038', horn: 1, metal: 1 }, lore: 'The shell keeps a little of every flash it has seen.' },
  { id: 'toad', n: 'Thunder Toad', moods: ['storm', 'rain'], need: { lily: 2 }, plan: 'frog', size: .37, p: { col: '#8a7a45', belly: '#efe0a8', dark: '#5b4d31', warts: 1 }, lore: 'Answers thunder at exactly its own volume.' },
  { id: 'raven', n: 'Umbra Raven', moods: ['storm', 'wind'], need: { pine: 2 }, plan: 'bird', size: .34, p: { col: '#2a2b3e', belly: '#3b3d57', chest: '#33344b', beak: '#1b1b24', wing: 1.2 }, lore: 'Plays in bad weather on purpose, then acts as if it was work.' },
  // clear night
  { id: 'firefly', n: 'Lamplighter Firefly', moods: ['stars'], need: { fern: 2 }, plan: 'fly', size: .16, p: { fire: 1, col: '#5a4a3a', dark: '#5a4a3a', body: '#3b3330' }, lore: 'Says one word over and over, in light. The word is hello.' },
  { id: 'owl', n: 'Footnote Owl', moods: ['stars'], need: { pine: 2 }, plan: 'bird', size: .36, p: { col: '#a4805a', belly: '#f1e2c8', chest: '#d9bd94', beak: '#d9a441', owl: 1 }, lore: 'Turns its head most of the way round to check the reference.' },
  { id: 'fox', n: 'Ember Fox', moods: ['stars', 'fog'], need: { berry: 1 }, plan: 'quad', size: .4, p: { col: '#e0702c', belly: '#fff1de', dark: '#4a2a22', len: 1.2, leg: .66, ear: 'point', earL: .72, tail: 'bushy', head: .8, snout: .85, tip: '#fff6ea' }, lore: 'Listens to the ground, then dives at what the ground said.' },
  { id: 'bat', n: 'Umbrella Bat', moods: ['stars', 'storm'], need: { oak: 1 }, plan: 'fly', size: .28, p: { bat: 1, col: '#5a4a63', c2: '#8a728f', body: '#4a3b50' }, lore: 'Folds up small. Opens in any weather.' },
  // one for each soil
  { id: 'fennec', n: 'Dune Fennec', moods: ['sun', 'stars', 'wind'], biome: 'dune', need: {}, plan: 'quad', size: .32, p: { col: '#efc48b', belly: '#fff6e6', dark: '#b98a5a', len: 1.05, leg: .55, ear: 'point', earL: 1.45, tail: 'bushy', head: .8, snout: .55, tip: '#4a3a33' }, lore: 'Can hear a beetle change its mind under the sand.' },
  { id: 'crab', n: 'Side Street Crab', moods: ['sun', 'cloud', 'rain', 'wind'], biome: 'shore', need: {}, plan: 'crab', size: .27, p: { col: '#ea6a4b', belly: '#ffd9b8' }, lore: 'Straight ahead is a rumour. Everything good is to the left.' },
  { id: 'calf', n: 'Heather Calf', moods: ['fog', 'rain', 'wind', 'cloud', 'snow'], biome: 'moor', need: {}, plan: 'quad', size: .46, p: { col: '#c27434', belly: '#dd9a56', dark: '#8a4a20', len: 1.15, leg: .62, ear: 'leaf', earL: .5, tail: 'thin', head: .84, snout: .8, wool: '#cf8440', horn: 'cow', fringe: 1 }, lore: 'Sees the world through a fringe and likes what it sees.' },
  // only when two weathers meet
  { id: 'brideFox', n: 'Sunshower Bride', blend: 'rain+sun', need: {}, plan: 'quad', size: .42, rare: 1, p: { col: '#fbf3ea', belly: '#ffffff', dark: '#e2725b', len: 1.2, leg: .68, ear: 'point', earL: .75, tail: 'bushy', head: .8, snout: .85, tip: '#e2725b', glow: '#ffd9a0', veil: 1 }, lore: 'In Japan, rain through sunshine means a fox is getting married.' },
  { id: 'eclipseStag', n: 'Eclipse Stag', blend: 'stars+sun', need: {}, plan: 'quad', size: .54, rare: 1, p: { col: '#2b2a4a', belly: '#6a5f9a', dark: '#17162e', len: 1.15, leg: 1.25, ear: 'leaf', earL: .6, tail: 'short', head: .66, snout: .75, neck: .85, horn: 'stag', hornCol: '#ffd98a', glow: '#ffcf7a' }, lore: 'Carries the ring of the sun between its antlers until the moon is done.' },
  { id: 'auroraWhale', n: 'Aurora Whale', blend: 'stars+storm', need: {}, plan: 'whale', size: .78, rare: 1, p: { col: '#2f6f8f', belly: '#c9fff0', glow: '#7dffd0' }, lore: 'The lights are only its song, seen from underneath.' },
  { id: 'jelly', n: 'Lantern Jelly', blend: 'fog+stars', need: {}, plan: 'jelly', size: .42, rare: 1, p: { col: '#ffc9e6', glow: '#ff9fd6' }, lore: 'Mistook the fog for the sea and has been very happy since.' },
  { id: 'glassOwl', n: 'Diamond Dust Owl', blend: 'snow+stars', need: {}, plan: 'bird', size: .4, rare: 1, p: { col: '#cfe6f7', belly: '#ffffff', chest: '#eaf6ff', beak: '#8fb6d9', owl: 1, glow: '#bfe4ff', ice: 1 }, lore: 'So quiet that the snow asks it to keep the noise up.' },
  { id: 'cometKoi', n: 'Comet Koi', blend: 'stars+wind', need: {}, plan: 'fish', size: .46, rare: 1, p: { col: '#fff4e6', c2: '#ff7a45', glow: '#ffb37a' }, lore: 'Swam up a waterfall, missed the top, kept going.' },
  { id: 'thunderHare', n: 'Thundersnow Hare', blend: 'snow+storm', need: {}, plan: 'quad', size: .38, rare: 1, p: { col: '#cfd0ff', belly: '#ffffff', dark: '#7a6be0', len: 1.1, leg: .6, ear: 'long', earL: 1.5, tail: 'puff', head: .74, snout: .5, hop: 1, tip: '#7a6be0', glow: '#c9b8ff' }, lore: 'Each landing is a very small thunderclap.' },
  { id: 'cloudSheep', n: 'Cloud Sheep', blend: 'cloud+fog', need: {}, plan: 'quad', size: .44, rare: 1, p: { col: '#fbfbf7', belly: '#e8ecee', dark: '#4b4a55', len: 1.05, leg: .6, ear: 'leaf', earL: .45, tail: 'none', head: .62, snout: .6, wool: '#ffffff', face: '#4b4a55' }, lore: 'If you count it you will need to lie down.' },
  { id: 'honeyBear', n: 'Honey Haze Bear', blend: 'fog+sun', need: {}, plan: 'quad', size: .46, rare: 1, p: { col: '#c98a3e', belly: '#ffe0a3', dark: '#8a5a26', len: 1, leg: .5, ear: 'round', earL: .42, tail: 'puff', head: .88, snout: .55, fat: 1.15, glow: '#ffd27a' }, lore: 'Woke up because the whole morning smelled of breakfast.' },
  { id: 'galeMouse', n: 'Squall Mouse', blend: 'rain+wind', need: {}, plan: 'quad', size: .29, rare: 1, p: { col: '#8d93a5', belly: '#eef0f5', dark: '#5b6072', len: 1.05, leg: .3, ear: 'round', earL: .62, tail: 'thin', head: .86, snout: .5, brolly: '#d94f4f' }, lore: 'Owns one umbrella and, now and then, is owned by it.' },
];
const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));

const COATS = {
  plain:  { n: 'Everyday coat', d: 'Between 4 and 23 degrees' },
  pale:   { n: 'Pale coat', d: '3 degrees or colder' },
  ember:  { n: 'Ember coat', d: '24 degrees or warmer' },
  gilded: { n: 'Gilded coat', d: 'Pure luck, likelier in doubled weather' },
};

const BLENDS = {
  'rain+sun': ['Sunshower', 'Rain that did not check with the sun.'],
  'snow+sun': ['Glitterfall', 'Every flake catches the light once.'],
  'fog+sun': ['Honey haze', 'Morning, poured slowly.'],
  'sun+wind': ['Zephyr', 'The warm wind that dries washing and tempers.'],
  'cloud+sun': ['Dapple', 'Patches of light, out for a walk.'],
  'storm+sun': ['Fire rainbow light', 'A black sky with one bright door left open.'],
  'stars+sun': ['Eclipse', 'Noon, with the lamp turned down.'],
  'rain+stars': ['Moonbow', 'A rainbow for people who stay up.'],
  'snow+stars': ['Diamond dust', 'Ice falling out of a clear sky.'],
  'fog+stars': ['Ghostlight', 'The dark, with the edges rubbed off.'],
  'stars+wind': ['Starfall', 'Something shook the sky.'],
  'cloud+stars': ['Moon halo', 'A ring round the moon. Rain by morning, they say.'],
  'stars+storm': ['Aurora', 'The sky, thinking out loud in green.'],
  'cloud+rain': ['Mizzle', 'Too thick for mist, too shy for drizzle.'],
  'cloud+snow': ['Hushfall', 'Snow with the sound turned off.'],
  'cloud+fog': ['Cloud sea', 'The sky came down to sit with you.'],
  'cloud+wind': ['Mackerel sky', 'Small clouds, swimming in rows.'],
  'cloud+storm': ['Mammatus', 'The clouds hang upside down to look at you.'],
  'rain+snow': ['Sleet lace', 'Rain that began to change its mind.'],
  'fog+rain': ['Soft day', 'What they call this in Ireland, and they would know.'],
  'rain+wind': ['Squall', 'Rain with somewhere to be.'],
  'rain+storm': ['Monsoon', 'All of the water, all at once.'],
  'fog+snow': ['Rime', 'Fog that froze to whatever it was hugging.'],
  'snow+wind': ['Flurry', 'Snow going sideways, for fun.'],
  'snow+storm': ['Thundersnow', 'The rarest argument in the sky.'],
  'fog+wind': ['Haar', 'Sea fog on the move.'],
  'fog+storm': ['Will-o\u2019-the-wisp', 'Small lights that know the way somewhere.'],
  'storm+wind': ['Gale', 'Hold on to your leaves.'],
};
const blendKey = (a, b) => [a, b].sort().join('+');

// twelve home-made constellations: points in -1..1 and the lines between them
const STARS = {
  kettle:   ['The Kettle', [[-.5, -.5], [.4, -.5], [.55, .1], [.2, .45], [-.3, .45], [-.62, .1], [.95, .35], [-.05, .75]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [2, 6], [3, 7], [7, 4]]],
  snail:    ['The Slow Traveller', [[-.9, -.5], [.6, -.5], [.9, .1], [.45, -.05], [.1, .5], [-.4, .35], [-.35, -.15], [0, .05]], [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7]]],
  heron:    ['The Waiting Bird', [[-.1, -.9], [-.05, -.2], [-.6, .05], [.25, .1], [.1, .55], [.3, .85], [.85, .7]], [[0, 1], [1, 2], [2, 3], [3, 1], [3, 4], [4, 5], [5, 6]]],
  key:      ['The Lost Key', [[-.8, .3], [-.5, .6], [-.2, .3], [-.5, 0], [.4, .3], [.85, .3], [.4, -.1], [.75, -.1]], [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [4, 6], [5, 7]]],
  fish:     ['The Skipping Fish', [[-.85, 0], [-.3, .45], [.35, .2], [.35, -.2], [-.3, -.45], [.85, .45], [.85, -.45]], [[0, 1], [1, 2], [2, 5], [5, 6], [6, 3], [3, 4], [4, 0]]],
  umbrella: ['The Umbrella', [[-.85, .1], [-.4, .6], [0, .8], [.4, .6], [.85, .1], [0, .1], [0, -.7], [.25, -.85]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 6], [6, 7]]],
  fox:      ['The Listening Fox', [[-.75, .85], [-.45, .25], [0, .3], [.45, .25], [.75, .85], [.35, -.35], [0, -.8], [-.35, -.35]], [[0, 1], [0, 2], [2, 4], [4, 3], [3, 5], [5, 6], [6, 7], [7, 1]]],
  boat:     ['The Paper Boat', [[-.9, -.1], [-.5, -.6], [.5, -.6], [.9, -.1], [0, -.1], [0, .8]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [5, 3], [5, 0]]],
  moth:     ['The Lamp Moth', [[0, .4], [0, -.5], [-.8, .7], [-.65, -.2], [.8, .7], [.65, -.2]], [[0, 1], [0, 2], [2, 3], [3, 1], [0, 4], [4, 5], [5, 1]]],
  mushroom: ['The Small Shelter', [[-.8, .05], [-.45, .6], [.05, .75], [.5, .55], [.8, .05], [.2, .05], [.25, -.75], [-.25, -.75], [-.2, .05]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0]]],
  teacup:   ['The Teacup', [[-.7, .4], [.4, .4], [.3, -.3], [-.55, -.3], [.8, .25], [.7, -.1], [-.85, -.55], [.6, -.55]], [[0, 1], [1, 2], [2, 3], [3, 0], [1, 4], [4, 5], [5, 2], [6, 7]]],
  whale:    ['The Long Song', [[-.9, .1], [-.5, .4], [.1, .3], [.55, .0], [.8, .45], [1, .1], [.1, -.3], [-.6, -.25]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 3], [3, 6], [6, 7], [7, 0]]],
};

// clouds that can be kneaded: puffs as x, y, z, radius
const SHAPES = {
  whale: ['A whale', [[-.7, 0, 0, .42], [-.2, .06, 0, .5], [.3, 0, 0, .38], [.7, .05, 0, .24], [1, .25, .14, .2], [1, .25, -.14, .2], [-.45, .72, 0, .13], [-.62, .84, 0, .1], [-.28, .84, 0, .1]]],
  hare: ['A hare', [[-.1, -.1, 0, .45], [.3, -.15, 0, .38], [-.5, .25, 0, .3], [-.42, .68, .1, .15], [-.38, .95, .1, .13], [-.42, .68, -.12, .15], [-.38, .95, -.12, .13], [.68, -.05, 0, .16], [-.35, -.45, 0, .18], [.35, -.48, 0, .2]]],
  snail: ['A snail', [[.1, .15, 0, .5], [-.45, -.32, 0, .22], [-.1, -.4, 0, .24], [.35, -.4, 0, .24], [.72, -.42, 0, .16], [-.72, -.15, 0, .22], [-.85, .16, .08, .08], [-.75, .2, -.08, .08]]],
  teapot: ['A teapot', [[0, 0, 0, .5], [-.55, .02, 0, .18], [-.78, .22, 0, .14], [.55, .22, 0, .15], [.74, 0, 0, .14], [.56, -.22, 0, .15], [0, .52, 0, .2], [0, .74, 0, .11]]],
  sheep: ['A sheep, obviously', [[0, .05, 0, .42], [.36, .1, 0, .34], [-.32, .12, 0, .34], [.05, .36, 0, .3], [-.68, .2, 0, .22], [-.25, -.45, .1, .13], [.3, -.45, .1, .13], [-.25, -.45, -.12, .13], [.3, -.45, -.12, .13]]],
  duck: ['A duck', [[.12, -.15, 0, .46], [-.25, -.08, 0, .36], [.55, .05, 0, .24], [-.42, .42, 0, .3], [-.74, .38, 0, .13], [-.86, .36, 0, .09]]],
  heart: ['A heart', [[-.3, .3, 0, .36], [.3, .3, 0, .36], [0, .08, 0, .38], [-.18, -.16, 0, .28], [.18, -.16, 0, .28], [0, -.45, 0, .2], [0, -.66, 0, .1]]],
  boat: ['A boat', [[-.5, -.3, 0, .26], [0, -.36, 0, .3], [.5, -.3, 0, .26], [-.78, -.12, 0, .16], [.78, -.12, 0, .16], [.05, .1, 0, .16], [.05, .35, 0, .18], [.2, .2, 0, .2], [.05, .62, 0, .12]]],
};

const FINDS = {
  acorn: ['Last autumn\u2019s acorn', 'Buried with great care and then forgotten.'],
  marble: ['A glass marble', 'Has its own weather inside. You try not to look too long.'],
  key: ['A very small key', 'Fits nothing here. Yet.'],
  bell: ['A sleigh bell', 'Still rings a little when it is cold.'],
  button: ['A coat button', 'Four holes, one thread, no coat.'],
  shell: ['A sea shell', 'You can hear the pond in it.'],
  ring: ['A brass ring', 'Someone said yes near here.'],
  star: ['A fallen star', 'Cold now. Warm by morning.'],
  bulb: ['A crocus bulb', 'Already knows about spring.'],
  thimble: ['A tin thimble', 'The hedgehog says it is not his.'],
};

const PLINTHS = {
  walnut: { n: 'Walnut', at: 0, c: '#7f5239', r: .5, m: 0 },
  slate: { n: 'Slate', at: 7, c: '#5d6b75', r: .7, m: 0 },
  celadon: { n: 'Celadon', at: 13, c: '#9cc7b2', r: .22, m: 0 },
  plum: { n: 'Plum glaze', at: 20, c: '#7c4a6b', r: .2, m: 0 },
  brass: { n: 'Brass', at: 32, c: '#d9b061', r: .28, m: .9 },
};

const TOTAL = SPECIES.length + Object.keys(BLENDS).length + Object.keys(STARS).length + Object.keys(SHAPES).length + Object.keys(FINDS).length;
const ROOM = [[0, 12], [6, 16], [12, 20], [20, 24], [30, 30], [45, 36]];
const SLOTS = [[0, 6], [9, 9], [21, 12]];
const stepAt = (table, n) => table.reduce((v, [at, x]) => n >= at ? x : v, table[0][1]);

// five leaf cups, pentatonic: melodies are cup numbers, -1 rests
const TUNES = [
  [0, 2, 4, 3, 2, 0, 1, 2], [4, 3, 2, 0, 1, -1, 2, 4], [0, 1, 2, 4, 2, 1, 0, 3], [2, 2, 3, 4, 4, 3, 2, 0],
  [0, 4, 3, 4, 1, 2, 0, -1], [3, 1, 2, 0, 3, 1, 4, 2], [0, 0, 2, 1, 1, 3, 4, 2], [4, 2, 3, 1, 2, 0, -1, 0],
];
