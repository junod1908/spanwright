// tasks.js — 216 tasks: six kinds with six different mechanics, three
// tasks at each of the 72 landmarks (kind rotates so each kind has 36).
// One active task at a time; starting another is refused, never overwritten.

import { LANDMARKS, ISLANDS, dist } from './world-data.js';

export const TASK_KINDS = [
  { id: 'anchor',  name: 'Anchor Pin',    verb: 'stop the needle in the green to pin this anchor' },
  { id: 'weave',   name: 'Cable Weave',   verb: 'touch the 3 wind nodes in order' },
  { id: 'load',    name: 'Load Trial',    verb: 'carry the crate to the marked landmark' },
  { id: 'sprint',  name: 'Scaffold Sprint', verb: 'grab 5 bolts before the timer ends' },
  { id: 'ferry',   name: 'Sky Ferry',     verb: 'deliver the parcel to another island' },
  { id: 'survey',  name: 'Vista Survey',  verb: 'stand in the ring and hold the survey' },
];

export const TASKS = [];
for (const lm of LANDMARKS) {
  for (let slot = 0; slot < 3; slot++) {
    const kind = TASK_KINDS[(lm.id + slot) % 6];
    TASKS.push({ id: lm.id * 3 + slot, landmark: lm.id, island: lm.island, kind: kind.id, done: false });
  }
}
export function tasksAt(landmarkId) { return TASKS.filter(t => t.landmark === landmarkId); }
export function kindOf(task) { return TASK_KINDS.find(k => k.id === task.kind); }

// Start a task: builds its live state (nodes, bolts, target...).
function onIsland(islandId, x, y) {
  const isl = ISLANDS[islandId];
  const d = Math.hypot(x - isl.x, y - isl.y), max = isl.r - 45;
  if (d <= max) return { x, y };
  return { x: isl.x + (x - isl.x) * max / d, y: isl.y + (y - isl.y) * max / d };
}
export function startTask(task, now) {
  const lm = LANDMARKS[task.landmark];
  const st = { task, startedAt: now, progress: 0, carrying: false };
  if (task.kind === 'weave') {
    st.nodes = [0, 1, 2].map(i => {
      const a = (i / 3) * Math.PI * 2 + lm.id;
      return { ...onIsland(lm.island, lm.x + Math.cos(a) * 130, lm.y + Math.sin(a) * 130), hit: false };
    });
  } else if (task.kind === 'sprint') {
    st.bolts = [0, 1, 2, 3, 4].map(i => {
      const a = (i / 5) * Math.PI * 2 + lm.id * 0.7;
      return { ...onIsland(lm.island, lm.x + Math.cos(a) * (70 + (i % 3) * 45), lm.y + Math.sin(a) * (70 + (i % 3) * 45)), got: false };
    });
    st.deadline = now + 45;
  } else if (task.kind === 'load') {
    const others = LANDMARKS.filter(l => l.island === lm.island && l.id !== lm.id);
    st.target = others[lm.id % others.length];
    st.carrying = true;
  } else if (task.kind === 'ferry') {
    const others = ISLANDS.filter(i => i.id !== lm.island)
      .sort((p, q) => dist(p, ISLANDS[lm.island]) - dist(q, ISLANDS[lm.island]));
    const dest = others[lm.id % 3];
    st.target = LANDMARKS[dest.id * 6 + 3]; // the hall of the destination
    st.carrying = true;
  } else if (task.kind === 'anchor') {
    st.needleAt = now;
  } else if (task.kind === 'survey') {
    st.held = 0;
  }
  return st;
}

// Anchor needle position 0..1 (oscillates); green zone is 0.42..0.58.
export function needlePos(st, now) {
  const t = (now - st.needleAt) * 0.9;
  return 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
}

// Advance live task state. Returns 'done' | 'failed' | null.
export function updateTask(st, player, dt, now) {
  const lm = LANDMARKS[st.task.landmark];
  switch (st.task.kind) {
    case 'weave': {
      const node = st.nodes[st.progress];
      if (node && dist(player, node) < 46) { node.hit = true; st.progress++; }
      return st.progress >= 3 ? 'done' : null;
    }
    case 'sprint': {
      for (const b of st.bolts) if (!b.got && dist(player, b) < 42) { b.got = true; st.progress++; }
      if (st.progress >= 5) return 'done';
      return now > st.deadline ? 'failed' : null;
    }
    case 'load':
    case 'ferry':
      return dist(player, st.target) < 62 ? 'done' : null;
    case 'survey': {
      if (dist(player, lm) < 58) st.held += dt; else st.held = Math.max(0, st.held - dt);
      st.progress = Math.min(3, st.held);
      return st.held >= 3 ? 'done' : null;
    }
    default:
      return null; // anchor resolves on the second E press
  }
}

export function resolveAnchor(st, now) {
  const p = needlePos(st, now);
  return p >= 0.42 && p <= 0.58 ? 'done' : 'failed';
}

export const TASK_REWARD = { timber: 10, rope: 5, score: 120 };
