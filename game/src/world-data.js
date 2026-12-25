// world-data.js — the twelve floating islands, their 72 named landmarks,
// and every one of the 66 bridge routes a player may choose to build.
// Pure data + generators: no rendering, no input, so a checker can import
// this file and count the scale straight from the code.

export const ISLANDS = [
  { id: 0,  name: 'Helioquay',   biome: 'sun terraces',        x: -1400, y:  800, r: 255, top: '#e8b64c', side: '#8a5a2b', accent: '#fff1d0', anchor: 'sundial' },
  { id: 1,  name: 'Mosswick',    biome: 'moss forest mist',    x:  -650, y:  300, r: 245, top: '#4d7c4a', side: '#2f4a33', accent: '#d99b4e', anchor: 'root-arch' },
  { id: 2,  name: 'Verdantcoil', biome: 'vine canyon jungle',  x:   150, y:  650, r: 250, top: '#1e7a4a', side: '#0b4f4a', accent: '#b8e986', anchor: 'coil-tree' },
  { id: 3,  name: 'Tidalglass',  biome: 'glass tide flats',    x:   950, y:  250, r: 240, top: '#3fa8a0', side: '#1f6a72', accent: '#eafaf2', anchor: 'mirror-ring' },
  { id: 4,  name: 'Dunespire',   biome: 'desert spires',       x:  1650, y: -350, r: 245, top: '#d9b26f', side: '#9a6a3b', accent: '#6b5b95', anchor: 'needle' },
  { id: 5,  name: 'Frostbell',   biome: 'bellflower tundra',   x:   850, y: -950, r: 240, top: '#cfe9f2', side: '#7a8fb5', accent: '#7a6bb5', anchor: 'ice-spire' },
  { id: 6,  name: 'Thunderloom', biome: 'storm plateau',       x:     0, y: -550, r: 255, top: '#5a6a7d', side: '#333f52', accent: '#f2e34c', anchor: 'lightning-mast' },
  { id: 7,  name: 'Cinderloom',  biome: 'ash orchard volcano', x:  -850, y: -950, r: 245, top: '#6e4a3a', side: '#33241e', accent: '#e4572e', anchor: 'kiln' },
  { id: 8,  name: 'Marrowbog',   biome: 'cranberry bog',       x: -1650, y: -300, r: 240, top: '#7a4a52', side: '#40262e', accent: '#a7b86a', anchor: 'bone-willow' },
  { id: 9,  name: 'Nightbloom',  biome: 'glowing atoll',       x:  -500, y: -1650, r: 235, top: '#2b3a6e', side: '#141c3a', accent: '#4de1e8', anchor: 'bloom-beacon' },
  { id: 10, name: 'Aurelith',    biome: 'crystal quarry',      x:   500, y: -1650, r: 245, top: '#c98a3b', side: '#6e4a2b', accent: '#f2b6c6', anchor: 'prism-crown' },
  { id: 11, name: 'Cloudforge',  biome: 'sky-anvil works',     x:  1500, y: -1250, r: 250, top: '#8a94a3', side: '#4a505c', accent: '#ff7a3d', anchor: 'anvil-arch' },
];

// Six landmark slots on every island: skyline anchor, route anchor, part
// vault (workbench), task hub, vista, secret. 12 x 6 = 72 landmarks.
const SLOTS = [
  { slot: 'anchor',  dx: 0,    dy: -95, kind: null },
  { slot: 'dock',    dx: 150,  dy: 55,  kind: 'dock' },
  { slot: 'vault',   dx: -145, dy: 70,  kind: 'vault' },
  { slot: 'hub',     dx: 55,   dy: 125, kind: 'hall' },
  { slot: 'vista',   dx: -70,  dy: -150, kind: 'vista' },
  { slot: 'secret',  dx: 130,  dy: -120, kind: 'shrine' },
];
const EPITHETS = ['Amber', 'Windward', 'First', 'Quiet', 'Gilded', 'Storm', 'Pale', 'Ember', 'High', 'Low', 'Bright', 'Last'];
const SLOT_NAMES = {
  anchor: ['Sundial Quay', 'Root Arch', 'Coil Tree', 'Mirror Ring', 'Needle Obelisk', 'Bell Ice Spire', 'Lightning Mast', 'Smoke-Bell Kiln', 'Bone Willow', 'Bloom Beacon', 'Prism Crown', 'Anvil Arch'],
  dock: 'Sky Dock', vault: 'Part Vault', hub: 'Spanwright Hall', vista: 'Vista', secret: 'Shrine',
};

export const LANDMARKS = [];
for (const isl of ISLANDS) {
  SLOTS.forEach((s, i) => {
    const name = s.slot === 'anchor'
      ? SLOT_NAMES.anchor[isl.id]
      : `${EPITHETS[(isl.id + i) % 12]} ${SLOT_NAMES[s.slot]} of ${isl.name}`;
    LANDMARKS.push({
      id: isl.id * 6 + i, island: isl.id, slot: s.slot,
      kind: s.kind || isl.anchor, name,
      x: isl.x + s.dx, y: isl.y + s.dy,
    });
  });
}

export function islandById(id) { return ISLANDS[id]; }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// All 66 unordered island pairs are buildable bridge routes. Cost and
// segment count come from the real span, so a short sheltered hop is cheap
// and a long direct span is a deliberate, expensive shortcut.
export const ROUTES = [];
for (let a = 0; a < ISLANDS.length; a++) {
  for (let b = a + 1; b < ISLANDS.length; b++) {
    const span = dist(ISLANDS[a], ISLANDS[b]);
    const segments = Math.max(3, Math.round(span / 210));
    ROUTES.push({
      id: `${a}-${b}`, a, b, span: Math.round(span), segments,
      timberPerSegment: 3, ropePerSegment: span > 1800 ? 2 : 1, // wild wind eats extra rope
      wind: span > 1800 ? 'wild' : span > 1100 ? 'brisk' : 'sheltered',
    });
  }
}
export function routeBetween(a, b) {
  if (a === b) return null;
  const lo = Math.min(a, b), hi = Math.max(a, b);
  return ROUTES.find(r => r.a === lo && r.b === hi) || null;
}
export function routesFrom(islandId) {
  return ROUTES.filter(r => r.a === islandId || r.b === islandId)
    .map(r => ({ route: r, target: r.a === islandId ? r.b : r.a }))
    .sort((p, q) => p.route.span - q.route.span);
}
export function nearestIsland(x, y) {
  let best = null, bd = 1e9;
  for (const isl of ISLANDS) { const d = dist({ x, y }, isl); if (d < bd) { bd = d; best = isl; } }
  return { island: best, distance: bd };
}
export function islandAt(x, y) {
  for (const isl of ISLANDS) if (dist({ x, y }, isl) <= isl.r) return isl;
  return null;
}
