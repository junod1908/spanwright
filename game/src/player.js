// player.js — the spanwright, the raft you assemble part by part, and the
// bridge cart. Three ways across: boots (islands + your decks), raft
// (short hops over the void on wind charge), cart (fast, only on bridges
// you finished). Long direct spans still need a bridge: charge runs out.

export const RAFT_PARTS = [
  { id: 'sail',    name: 'Patchwork Sail',  cost: { timber: 8,  rope: 4 },  effect: 'raft speed +60' },
  { id: 'kite',    name: 'Kite Wing',       cost: { timber: 6,  rope: 8 },  effect: 'wind charge +40' },
  { id: 'cargo',   name: 'Cargo Bed',       cost: { timber: 10, rope: 3 },  effect: 'gathering yields double' },
  { id: 'lantern', name: 'Storm Lantern',   cost: { timber: 4,  rope: 4 },  effect: 'charge drains a third slower' },
  { id: 'hull',    name: 'Reinforced Hull', cost: { timber: 12, rope: 6 },  effect: 'fall rescue keeps your cargo' },
];

export function newPlayer(start) {
  return {
    x: start.x, y: start.y - 40, vx: 0, vy: 0, face: 1, walkPhase: 0,
    mode: 'foot',           // foot | raft | cart
    raft: { x: start.x + 120, y: start.y + 90, parts: {} },
    charge: 100, falling: 0, lastIsland: start.id,
    carrying: false,
  };
}

export function maxCharge(player) { return 100 + (player.raft.parts.kite ? 40 : 0); }
export function raftSpeed(player) { return 300 + (player.raft.parts.sail ? 60 : 0); }
// Drain is tuned so even a fully assembled raft (360 speed, 140 charge,
// lantern) ranges ~2,580u over the void: neighbour gaps (226-546u) and
// medium hops are raftable, the longest spans (3,046u edge to edge) are
// not. Long bridges stay necessary; bridges never run out.
export function chargeDrain(player) { return player.raft.parts.lantern ? 19.5 : 30; }
export function voidRange(player) { return raftSpeed(player) * maxCharge(player) / chargeDrain(player); }

export function buildPart(player, inv, partId) {
  const part = RAFT_PARTS.find(p => p.id === partId);
  if (!part) return { ok: false, reason: 'no such part' };
  if (player.raft.parts[partId]) return { ok: false, reason: `${part.name} already fitted` };
  if (inv.timber < part.cost.timber || inv.rope < part.cost.rope) {
    return { ok: false, reason: `${part.name} needs ${part.cost.timber} timber + ${part.cost.rope} rope` };
  }
  inv.timber -= part.cost.timber; inv.rope -= part.cost.rope;
  player.raft.parts[partId] = true;
  // Fitting the kite grows the tank: grant the new headroom at once, so
  // the part is useful the moment it is built, not only after a refill.
  if (partId === 'kite') player.charge = Math.min(maxCharge(player), player.charge + 40);
  return { ok: true, part };
}
export function nextPart(player) {
  return RAFT_PARTS.find(p => !player.raft.parts[p.id]) || null;
}
