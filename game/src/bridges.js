// bridges.js — the bridge-building system. A bridge is real geometry:
// segments are bought with timber and rope, the deck grows from the island
// you stand on, the built part is walkable at once, and a finished bridge
// is a permanent route that joins the network for the rest of the run.

import { ISLANDS, routeBetween } from './world-data.js';

export function newBridgeState() {
  // key: route id "a-b" -> { built: segments built, from: island id the
  // deck grows from, done: boolean }
  return {};
}

export function bridgeOf(state, a, b) {
  const r = routeBetween(a, b);
  return r ? state[r.id] || null : null;
}

// Try to build the next segment of route a<->b, growing from island `from`.
// Returns a result object; never mutates materials on failure.
export function buildSegment(state, inv, from, target) {
  const route = routeBetween(from, target);
  if (!route) return { ok: false, reason: 'no such route' };
  let br = state[route.id];
  if (br && br.done) return { ok: false, reason: 'bridge already spans this route' };
  if (br && br.from !== from && br.built > 0) {
    // Deck already grows from the far side: meet it from here is allowed
    // only by finishing from that side, so route choice stays readable.
    return { ok: false, reason: `deck grows from ${ISLANDS[br.from].name} — build from there` };
  }
  if (inv.timber < route.timberPerSegment || inv.rope < route.ropePerSegment) {
    return { ok: false, reason: `needs ${route.timberPerSegment} timber + ${route.ropePerSegment} rope per segment` };
  }
  inv.timber -= route.timberPerSegment;
  inv.rope -= route.ropePerSegment;
  if (!br) { br = { built: 0, from, done: false }; state[route.id] = br; }
  br.built += 1;
  if (br.built >= route.segments) { br.built = route.segments; br.done = true; }
  return { ok: true, route, bridge: br, finished: br.done };
}

// Deck geometry: the built fraction of the straight span, from `from`.
export function deckEnds(route, br) {
  const A = ISLANDS[route.a], B = ISLANDS[route.b];
  const fromIsl = ISLANDS[br.from], toIsl = br.from === route.a ? B : A;
  const frac = br.built / route.segments;
  return {
    x1: fromIsl.x, y1: fromIsl.y,
    x2: fromIsl.x + (toIsl.x - fromIsl.x) * frac,
    y2: fromIsl.y + (toIsl.y - fromIsl.y) * frac,
    frac,
  };
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

// Is this point standing on any built deck (finished or half-built)?
export function onDeck(state, x, y, halfWidth = 36) {
  for (const [id, br] of Object.entries(state)) {
    if (!br.built) continue;
    const [a, b] = id.split('-').map(Number);
    const route = routeBetween(a, b);
    const d = deckEnds(route, br);
    if (distToSegment(x, y, d.x1, d.y1, d.x2, d.y2) <= halfWidth) {
      return { route, bridge: br };
    }
  }
  return null;
}

export function finishedBridges(state) {
  return Object.entries(state).filter(([, br]) => br.done)
    .map(([id, br]) => { const [a, b] = id.split('-').map(Number); return { route: routeBetween(a, b), bridge: br }; });
}

// Largest joined component of finished bridges = "skies joined" score.
export function joinedCount(state) {
  const adj = ISLANDS.map(() => []);
  for (const { route } of finishedBridges(state)) {
    adj[route.a].push(route.b); adj[route.b].push(route.a);
  }
  const seen = new Set(); let best = 1;
  for (let s = 0; s < ISLANDS.length; s++) {
    if (seen.has(s)) continue;
    let n = 0; const stack = [s]; seen.add(s);
    while (stack.length) {
      const u = stack.pop(); n++;
      for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); stack.push(v); }
    }
    best = Math.max(best, n);
  }
  return best;
}
