// main.js — game loop and rules wiring: movement across boots/raft/cart,
// bridge planning and building, jobs, gathering, win/lose, shot states
// for screenshots, and the deterministic ?test=1 playtest.
import { ISLANDS, LANDMARKS, ROUTES, routeBetween, routesFrom, islandAt, nearestIsland, dist } from './world-data.js';
import { newBridgeState, buildSegment, onDeck, joinedCount, finishedBridges } from './bridges.js';
import { TASKS, TASK_KINDS, tasksAt, startTask, updateTask, resolveAnchor, TASK_REWARD } from './tasks.js';
import { newPlayer, buildPart, nextPart, maxCharge, raftSpeed, chargeDrain, voidRange, RAFT_PARTS } from './player.js';
import { drawWorld, VIEW } from './render-world.js';
import { drawMap } from './sky-map.js';
import { drawHud, drawTitle, drawEnd, drawQuestLog } from './hud.js';
import { installInput, keys, takePress, clearPresses, moveVector } from './input.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const game = {
  mode: 'title', overlay: null, now: 0, timeLeft: 25 * 60, storm: 0,
  inv: { timber: 24, rope: 10 }, score: 0, tasksDone: 0,
  bridges: newBridgeState(), bridgesFinished: 0, joined: 1,
  player: newPlayer(ISLANDS[0]), cam: { x: ISLANDS[0].x, y: ISLANDS[0].y, zoom: 1 },
  currentIsland: 0, plan: null, planFrom: 0, planIndex: 0,
  activeTask: null, nearLandmark: -1, gatherReadyAt: {}, particles: [],
  toast: '', toastUntil: 0, showLabels: false,
  routeLookup: routeBetween,
  contextLine() {
    const p = this.player;
    if (p.mode === 'raft') return 'RAFT — WASD fly · charge drains over the void, refills over land/bridges · V land';
    if (p.mode === 'cart') return 'BRIDGE CART — fast on bridges you finished · V step off';
    const lm = this.nearLandmark >= 0 ? LANDMARKS[this.nearLandmark] : null;
    if (lm && lm.slot === 'vault' && selectedPart()) return `${lm.name} — G fit ${selectedPart().name} (${selectedPart().cost.timber} timber + ${selectedPart().cost.rope} rope: ${selectedPart().effect}) · H choose part · E work`;
    if (lm) return `${lm.name} — E ${this.activeTask ? 'gather timber & rope' : 'take a job / gather'} · B plan bridge · F build · V raft/cart · M map`;
    return 'WASD move · Shift run · E work/gather · B plan bridge (66 routes) · F build segment · V raft/cart · M map · Q jobs';
  },
};

function toast(msg, secs = 3.2) { game.toast = msg; game.toastUntil = game.now + secs; }
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y, z: 30 + Math.random() * 50, r: 3 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
      life: 0.9, color,
    });
  }
}
function refreshJoined() {
  game.joined = joinedCount(game.bridges);
  game.bridgesFinished = finishedBridges(game.bridges).length;
  if (game.joined >= 12 && game.mode === 'play') {
    game.mode = 'won'; game.score += Math.round(game.timeLeft) * 2; sfx.span();
  }
}

function setPlan(target) {
  const route = routeBetween(game.planFrom, target);
  if (!route) return;
  game.plan = { target, route };
  const br = game.bridges[route.id];
  toast(br && br.done
    ? `${ISLANDS[game.planFrom].name} → ${ISLANDS[target].name}: bridge already spans it`
    : `Planned: ${ISLANDS[game.planFrom].name} → ${ISLANDS[target].name}, ${route.segments} segments, ${route.wind} wind. F builds.`);
}
function cyclePlan(dir = 1) {
  game.planFrom = game.currentIsland;
  const opts = routesFrom(game.planFrom);
  game.planIndex = ((game.planIndex + dir) % opts.length + opts.length) % opts.length;
  setPlan(opts[game.planIndex].target);
}

function tryBuild() {
  if (game.player.mode !== 'foot') { toast('Building is boots work — step off the raft/cart (V) and stand on the deck.'); sfx.fail(); return; }
  if (!game.plan) { cyclePlan(0); return; }
  const p = game.player;
  const onFrom = islandAt(p.x, p.y)?.id === game.planFrom;
  const deck = onDeck(game.bridges, p.x, p.y);
  const onThisDeck = deck && deck.route.id === game.plan.route.id;
  if (!onFrom && !onThisDeck) {
    toast(`Stand on ${ISLANDS[game.planFrom].name} or its half-built deck to build this bridge.`);
    sfx.fail(); return;
  }
  const res = buildSegment(game.bridges, game.inv, game.planFrom, game.plan.target);
  if (!res.ok) { toast(`Cannot build: ${res.reason}. Gather at landmarks (E) or finish jobs.`); sfx.fail(); return; }
  sfx.hammer();
  const to = ISLANDS[game.plan.target], from = ISLANDS[game.planFrom];
  const f = res.bridge.built / res.route.segments;
  burst(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f, '#ffd76a', res.finished ? 42 : 16);
  if (res.finished) {
    sfx.span();
    toast(`SPAN COMPLETE: ${from.name} → ${to.name} is now a permanent road.`, 4.5);
    game.score += 300;
  } else {
    toast(`Segment ${res.bridge.built}/${res.route.segments} laid toward ${to.name}. The deck behind you is walkable.`);
  }
  refreshJoined();
}

function nearestLandmark(maxD = 95) {
  let best = -1, bd = maxD;
  for (const lm of LANDMARKS) {
    const d = dist(game.player, lm);
    if (d < bd) { bd = d; best = lm.id; }
  }
  return best;
}

function interact() {
  const p = game.player;
  if (game.activeTask && game.activeTask.task.kind === 'anchor') {
    const lm = LANDMARKS[game.activeTask.task.landmark];
    if (dist(game.player, lm) > 130) { toast(`Anchor Pin: stand at ${lm.name} to strike the pin.`); return; }
    finishTask(resolveAnchor(game.activeTask, game.now));
    return;
  }
  const lmId = nearestLandmark();
  if (lmId < 0) { toast('Nothing to work here — find a landmark.'); return; }
  const lm = LANDMARKS[lmId];
  if (!game.activeTask) {
    const task = tasksAt(lmId).find(t => !t.done);
    if (task) {
      game.activeTask = startTask(task, game.now);
      p.carrying = !!game.activeTask.carrying;
      toast(`Job taken at ${lm.name}. One job at a time — X cancels.`, 3.6);
      sfx.gather();
      return;
    }
  }
  // gather (repeatable, cooldown — materials can never soft-lock the win)
  const ready = game.gatherReadyAt[lmId] || 0;
  if (game.now < ready) { toast(`${lm.name} is picked clean — back in ${Math.ceil(ready - game.now)}s. Try another landmark.`); return; }
  game.gatherReadyAt[lmId] = game.now + 40;
  const mult = p.raft.parts.cargo ? 2 : 1;
  game.inv.timber += 8 * mult; game.inv.rope += 4 * mult;
  toast(`Gathered ${8 * mult} timber + ${4 * mult} rope at ${lm.name}.`);
  sfx.gather(); burst(lm.x, lm.y, '#b8e986', 10);
}

function finishTask(result) {
  const st = game.activeTask;
  if (!st) return;
  if (result === 'done') {
    st.task.done = true; game.tasksDone++;
    game.inv.timber += TASK_REWARD.timber; game.inv.rope += TASK_REWARD.rope;
    game.score += TASK_REWARD.score;
    toast(`Job done! +${TASK_REWARD.timber} timber, +${TASK_REWARD.rope} rope. (${game.tasksDone}/216)`, 3.6);
    sfx.task(); burst(game.player.x, game.player.y, '#7be382', 22);
  } else {
    toast('Job failed — it stays on the board, take it again at its landmark.');
    sfx.fail();
  }
  game.activeTask = null; game.player.carrying = false;
}

function boardOrLeave() {
  const p = game.player;
  if (p.mode !== 'foot') {
    if (p.mode === 'raft') { p.raft.x = p.x; p.raft.y = p.y; }
    p.mode = 'foot'; toast('On foot.'); sfx.board(); return;
  }
  const deck = onDeck(game.bridges, p.x, p.y);
  if (deck && deck.bridge.done) {
    p.mode = 'cart'; toast('Bridge cart — fast on the road you built.'); sfx.board(); return;
  }
  if (dist(p, p.raft) < 120) {
    p.mode = 'raft'; p.x = p.raft.x; p.y = p.raft.y;
    toast('Aboard your raft. Wind charge drains over the void.'); sfx.board(); return;
  }
  toast(deck ? 'Finish this bridge to run a cart on it. Your raft is where you left it.' : 'Your raft is where you left it — walk to it, or stand on a finished bridge for a cart.');
}

function selectedPart() {
  const open = RAFT_PARTS.filter(p => !game.player.raft.parts[p.id]);
  if (!open.length) return null;
  return open[((game.partIndex || 0) % open.length + open.length) % open.length];
}
function fitPart() {
  const lmId = nearestLandmark();
  const lm = lmId >= 0 ? LANDMARKS[lmId] : null;
  if (!lm || lm.slot !== 'vault') { toast('Fit raft parts at a Part Vault (one on every island).'); return; }
  const part = selectedPart();
  if (!part) { toast('Your raft is fully assembled: sail, kite, cargo, lantern, hull.'); return; }
  const res = buildPart(game.player, game.inv, part.id);
  if (!res.ok) { toast(`Cannot fit: ${res.reason}.`); sfx.fail(); return; }
  toast(`Fitted ${part.name} — ${part.effect}. Your raft, your build.`, 4);
  sfx.span(); burst(lm.x, lm.y, '#ffd76a', 24);
}

function rescue(reason) {
  const p = game.player, home = ISLANDS[p.lastIsland];
  p.x = home.x; p.y = home.y - 40; p.vx = p.vy = 0; p.falling = 0;
  if (p.mode === 'raft') { p.raft.x = home.x + 120; p.raft.y = home.y + 90; p.mode = 'foot'; }
  if (p.mode === 'cart') p.mode = 'foot';
  p.charge = maxCharge(p);
  if (!p.raft.parts.hull && game.activeTask?.carrying) {
    game.activeTask = null; p.carrying = false;
    toast(`${reason} The cargo is lost — job back on the board.`, 4);
  } else toast(reason, 4);
  game.timeLeft = Math.max(1, game.timeLeft - 15);
}

function step(dt) {
  game.now += dt;
  if (game.mode !== 'play') return;
  game.timeLeft -= dt;
  game.storm = game.timeLeft < 240 ? 1 - game.timeLeft / 240 : 0;
  if (game.timeLeft <= 0) { game.mode = 'lost'; sfx.fail(); return; }
  const p = game.player;

  if (takePress('m')) game.overlay = game.overlay === 'map' ? null : 'map';
  if (takePress('q')) game.overlay = game.overlay === 'quest' ? null : 'quest';
  if (takePress('escape')) game.overlay = null;
  if (takePress('n')) toast(toggleMute() ? 'Sound off' : 'Sound on');
  if (game.overlay) { clearPresses(); return; }

  if (takePress('b') || takePress('tab')) cyclePlan(1);
  if (takePress('f')) tryBuild();
  if (takePress('e')) interact();
  if (takePress('v')) boardOrLeave();
  if (takePress('g')) fitPart();
  if (takePress('h')) { game.partIndex = (game.partIndex || 0) + 1; const sp = selectedPart(); if (sp) toast(`Raft part chosen: ${sp.name} (${sp.cost.timber} timber + ${sp.cost.rope} rope: ${sp.effect}). G fits it at a Part Vault.`); }
  if (takePress('x') && game.activeTask) {
    toast('Job cancelled — back on the board, no penalty.');
    game.activeTask = null; p.carrying = false;
  }
  clearPresses();

  // movement with weight: accelerate toward target velocity
  const mv = moveVector();
  const run = keys['shift'];
  let speed = p.mode === 'raft' ? raftSpeed(p)
    : p.mode === 'cart' ? (onDeck(game.bridges, p.x, p.y)?.bridge.done ? 440 : 210)
    : (run ? 285 : 195) * (p.carrying ? 0.78 : 1);
  const accel = p.mode === 'raft' ? 2.2 : 7;
  p.vx += (mv.x * speed - p.vx) * Math.min(1, accel * dt);
  p.vy += (mv.y * speed - p.vy) * Math.min(1, accel * dt);
  if (mv.moving && Math.abs(mv.x) > 0.1) p.face = mv.x > 0 ? 1 : -1;
  if (p.falling > 0) {
    p.falling -= dt;
    if (p.falling <= 0) rescue('The wind catches you and drops you home. −15s.');
  } else {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (mv.moving) p.walkPhase += dt * (p.mode === 'foot' ? 11 : 4);
  }

  const isl = islandAt(p.x, p.y);
  const deck = onDeck(game.bridges, p.x, p.y);
  if (isl) { p.lastIsland = isl.id; game.currentIsland = isl.id; }
  else if (deck) game.currentIsland = nearestIsland(p.x, p.y).island.id;

  if (p.mode === 'foot' && !isl && !deck && p.falling <= 0) {
    p.falling = 1.1; sfx.fall(); toast('Off the edge — falling!', 1.4);
  }
  if (p.mode === 'cart' && !isl && !(deck && deck.bridge.done) && p.falling <= 0) {
    p.falling = 1.1; sfx.fall(); toast('The cart leaves the bridge — falling!', 1.4);
  }
  if (p.mode === 'raft') {
    if (!isl && !(deck && deck.bridge.done)) {
      p.charge -= chargeDrain(p) * dt;
      if (p.charge <= 0) { p.charge = 0; rescue('Wind charge spent — the raft glides home. Bridges never run out.'); }
    } else p.charge = Math.min(maxCharge(p), p.charge + 20 * dt);
    p.raft.x = p.x; p.raft.y = p.y;
  }
  game.nearLandmark = nearestLandmark();

  if (game.activeTask) {
    const footOnly = ['weave', 'sprint', 'survey'].includes(game.activeTask.task.kind);
    if (!footOnly || p.mode === 'foot') {
      const res = updateTask(game.activeTask, p, dt, game.now);
      if (res) finishTask(res);
    }
  }
  // camera: chase with lookahead, frames the distance
  const look = p.mode === 'foot' ? 60 : 130;
  const tx = p.x + p.vx * 0.35 + (mv.x * look), ty = p.y + p.vy * 0.35 + (mv.y * look * 0.6);
  game.cam.x += (tx - game.cam.x) * Math.min(1, 3.2 * dt);
  game.cam.y += (ty - game.cam.y) * Math.min(1, 3.2 * dt);
  game.cam.zoom += ((p.mode === 'raft' ? 0.88 : 1) - game.cam.zoom) * Math.min(1, 2 * dt);

  for (const pt of game.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += 26 * dt; pt.life -= dt;
  }
  game.particles = game.particles.filter(pt => pt.life > 0);
}

function reset() {
  game.mode = 'play'; game.overlay = null; game.now = 0; game.timeLeft = 25 * 60;
  game.inv = { timber: 24, rope: 10 }; game.score = 0; game.tasksDone = 0;
  game.bridges = newBridgeState(); game.activeTask = null; game.plan = null;
  game.gatherReadyAt = {}; game.particles = []; game.currentIsland = 0;
  for (const t of TASKS) t.done = false;
  game.player = newPlayer(ISLANDS[0]);
  game.cam = { x: ISLANDS[0].x, y: ISLANDS[0].y, zoom: 1 };
  refreshJoined();
  toast('Helioquay. Press B to plan your first bridge, F to lay a segment.', 5);
}

// ---- screenshot states: real, reachable game states, set up in code ----
function finishBridge(a, b) {
  const route = routeBetween(a, b);
  game.bridges[route.id] = { built: route.segments, from: a, done: true };
}
function halfBridge(a, b, built) {
  const route = routeBetween(a, b);
  game.bridges[route.id] = { built, from: a, done: false };
}
function shotState(name) {
  reset(); game.mode = 'play'; game.toast = ''; game.toastUntil = 0;
  const p = game.player;
  if (name === 'cover') {
    finishBridge(1, 2); finishBridge(2, 3); finishBridge(3, 4); finishBridge(4, 5);
    halfBridge(0, 1, 2);
    p.raft.parts = { sail: true, kite: true };
    p.mode = 'raft'; p.face = 1;
    // hero large on the raft beside the half-built deck end
    const a = ISLANDS[0], b = ISLANDS[1], route = routeBetween(0, 1);
    const f = 2 / route.segments;
    p.x = a.x + (b.x - a.x) * f - 60; p.y = a.y + (b.y - a.y) * f + 150;
    p.raft.x = p.x; p.raft.y = p.y; p.charge = 72;
    game.cam = { x: p.x + 300, y: p.y - 170, zoom: 0.86 };
    game.currentIsland = 0; game.inv = { timber: 31, rope: 14 }; game.timeLeft = 17 * 60 + 24;
  } else if (name === 'map') {
    finishBridge(1, 2); finishBridge(2, 3); finishBridge(3, 4); finishBridge(4, 5);
    halfBridge(0, 1, 2);
    game.planFrom = 0; setPlan(6); game.toast = ''; game.toastUntil = 0;
    game.overlay = 'map'; game.timeLeft = 17 * 60 + 24;
  } else if (name === 'vehicle') {
    finishBridge(2, 3); finishBridge(1, 2); finishBridge(3, 4);
    p.raft.parts = { sail: true, kite: true, cargo: true, lantern: true };
    p.mode = 'raft'; p.face = 1; p.carrying = true;
    const a = ISLANDS[2], b = ISLANDS[3];
    p.x = (a.x + b.x) / 2; p.y = (a.y + b.y) / 2 + 120;
    p.raft.x = p.x; p.raft.y = p.y; p.charge = 58;
    game.cam = { x: p.x + 170, y: p.y - 110, zoom: 0.88 };
    game.currentIsland = 2; game.inv = { timber: 26, rope: 11 }; game.timeLeft = 14 * 60 + 5;
  } else if (name === 'build') {
    finishBridge(0, 1); halfBridge(1, 6, 2);
    p.mode = 'foot'; p.face = 1;
    const a = ISLANDS[1], b = ISLANDS[6], route = routeBetween(1, 6);
    const f = 2 / route.segments;
    p.x = a.x + (b.x - a.x) * f; p.y = a.y + (b.y - a.y) * f;
    p.raft.x = ISLANDS[1].x + 150; p.raft.y = ISLANDS[1].y + 55;
    game.planFrom = 1; game.currentIsland = 1; setPlan(6);
    game.toast = ''; game.toastUntil = 0;
    const task = tasksAt(1 * 6 + 1).find(t => t.kind === 'weave') || tasksAt(1 * 6 + 1)[0];
    game.activeTask = startTask(task, 0);
    game.cam = { x: p.x + 210, y: p.y - 120, zoom: 0.9 };
    game.inv = { timber: 19, rope: 9 }; game.timeLeft = 19 * 60 + 40;
  }
  refreshJoined();
  game.mode = 'play';
}

// ---- deterministic playtest (?test=1): real functions, no teleports in
// the assertions that matter — deck geometry and costs are exercised. ----
function runTests() {
  const out = [];
  const ok = (name, cond) => out.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
  ok('12 islands', ISLANDS.length === 12 && new Set(ISLANDS.map(i => i.name)).size === 12);
  ok('72 landmarks unique, on their islands', LANDMARKS.length === 72
    && new Set(LANDMARKS.map(l => l.name)).size === 72
    && LANDMARKS.every(l => dist(l, ISLANDS[l.island]) <= ISLANDS[l.island].r));
  ok('66 routes = all island pairs', ROUTES.length === 66
    && new Set(ROUTES.map(r => r.id)).size === 66
    && ROUTES.every(r => r.a < r.b));
  const perKind = {};
  for (const t of TASKS) perKind[t.kind] = (perKind[t.kind] || 0) + 1;
  ok('216 tasks, 6 kinds x36', TASKS.length === 216 && TASK_KINDS.length === 6
    && Object.values(perKind).every(n => n === 36));
  // bridge building: cost, refusal, half deck walkable, gap not walkable
  const st = newBridgeState(); const inv = { timber: 24, rope: 10 };
  const r01 = routeBetween(0, 1);
  const before = { ...inv };
  const b1 = buildSegment(st, inv, 0, 1);
  ok('segment builds and costs 3 timber + 1 rope', b1.ok && inv.timber === before.timber - 3 && inv.rope === before.rope - 1);
  const a = ISLANDS[0], b = ISLANDS[1];
  const midDeck = { x: a.x + (b.x - a.x) * (0.5 / r01.segments), y: a.y + (b.y - a.y) * (0.5 / r01.segments) };
  const inGap = { x: a.x + (b.x - a.x) * 0.85, y: a.y + (b.y - a.y) * 0.85 };
  ok('half-built deck is walkable, the gap is not', !!onDeck(st, midDeck.x, midDeck.y) && !onDeck(st, inGap.x, inGap.y));
  const poor = { timber: 1, rope: 0 };
  ok('build refused without materials, nothing deducted', !buildSegment(st, poor, 0, 1).ok && poor.timber === 1);
  ok('deck cannot be built from the far side mid-span', !buildSegment(st, inv, 1, 0).ok);
  let guard = 0;
  while (!st[r01.id].done && guard++ < 30) buildSegment(st, inv, 0, 1);
  ok('bridge finishes and joins 2 skies', st[r01.id].done && joinedCount(st) === 2);
  ok('finished bridge walkable end to end', !!onDeck(st, (a.x + b.x) / 2, (a.y + b.y) / 2));
  // far direct route is buildable too (66 means 66)
  const far = routeBetween(0, 11); const rich = { timber: 999, rope: 999 };
  guard = 0; while (!st[far.id]?.done && guard++ < 40) buildSegment(st, rich, 0, 11);
  ok(`longest direct route buildable (${far.span}u, ${far.segments} segments)`, !!st[far.id]?.done);
  // win: spanning tree of 11 bridges joins 12
  const st2 = newBridgeState(); const rich2 = { timber: 9999, rope: 9999 };
  for (let i = 1; i < 12; i++) { guard = 0; while (!st2[routeBetween(0, i).id]?.done && guard++ < 40) buildSegment(st2, rich2, 0, i); }
  ok('11 bridges can join all 12 skies (win reachable)', joinedCount(st2) === 12);
  // raft parts
  const pl = newPlayer(ISLANDS[0]); const inv2 = { timber: 50, rope: 50 };
  ok('raft part fits and changes stats', buildPart(pl, inv2, 'sail').ok && raftSpeed(pl) === 360
    && buildPart(pl, inv2, 'kite').ok && maxCharge(pl) === 140
    && !buildPart(pl, inv2, 'sail').ok);
  ok('5 raft parts defined', RAFT_PARTS.length === 5);
  const full = newPlayer(ISLANDS[0]);
  for (const part of RAFT_PARTS) full.raft.parts[part.id] = true;
  const bare = newPlayer(ISLANDS[0]);
  ok(`raft void range bounded: bare ${Math.round(voidRange(bare))}u, full ${Math.round(voidRange(full))}u < longest gap 3046u`,
    voidRange(bare) < 1200 && voidRange(full) < 3046 && voidRange(bare) > 700);
  // task mechanics
  const weave = TASKS.find(t => t.kind === 'weave');
  const wst = startTask(weave, 0);
  let res = null;
  for (const n of wst.nodes) res = updateTask(wst, n, 0.1, 1) || res;
  ok('cable weave completes by visiting 3 nodes in order', res === 'done');
  const survey = TASKS.find(t => t.kind === 'survey');
  const sst = startTask(survey, 0);
  res = null;
  for (let i = 0; i < 40 && !res; i++) res = updateTask(sst, LANDMARKS[survey.landmark], 0.1, i * 0.1);
  ok('vista survey completes by holding the ring', res === 'done');
  const sprint = TASKS.find(t => t.kind === 'sprint');
  const pst = startTask(sprint, 0);
  ok('scaffold sprint fails after deadline', updateTask(pst, { x: 0, y: 0 }, 0.1, 999) === 'failed');
  const ferry = TASKS.find(t => t.kind === 'ferry');
  const fst = startTask(ferry, 0);
  ok('sky ferry target is on another island', fst.target.island !== ferry.island
    && updateTask(fst, fst.target, 0.1, 1) === 'done');
  const anchor = TASKS.find(t => t.kind === 'anchor');
  const ast = startTask(anchor, 0);
  // needle at t where sin = 0 -> pos 0.5, inside green
  ok('anchor pin resolves in the green zone', resolveAnchor(ast, 0) === 'done');
  // full loop in the live game object
  reset();
  game.planFrom = 0; setPlan(1);
  const invBefore = game.inv.timber;
  tryBuild();
  ok('live game: F builds a segment from spawn island', game.inv.timber === invBefore - 3 && game.bridges[routeBetween(0, 1).id].built === 1);
  game.player.x = LANDMARKS[3].x; game.player.y = LANDMARKS[3].y;
  interact();
  const tookJob = !!game.activeTask;
  interact(); // second E must not overwrite the active job
  ok('live game: one job at a time, never overwritten', tookJob && !!game.activeTask);
  game.timeLeft = 0.01; step(0.05);
  ok('lose when storm season ends', game.mode === 'lost');
  reset();
  ok('restart resets bridges, jobs, timer', game.mode === 'play' && Object.keys(game.bridges).length === 0 && game.timeLeft === 25 * 60);
  const fails = out.filter(l => l.startsWith('FAIL')).length;
  out.push(`RESULT ${out.length - fails}/${out.length} PASS`);
  document.getElementById('test-output').textContent = out.join('\n');
  document.title = fails ? 'SPANWRIGHT TEST FAIL' : 'SPANWRIGHT TEST PASS';
  return out;
}

installInput();
addEventListener('keydown', e => {
  if (game.mode === 'title' && (e.key === 'Enter' || e.key === ' ')) reset();
  else if ((game.mode === 'won' || game.mode === 'lost') && e.key.toLowerCase() === 'r') reset();
});
canvas.addEventListener('click', () => { if (game.mode === 'title') reset(); });

const shot = params.get('shot');
if (params.get('test')) runTests();
else if (shot) shotState(shot);
else { game.cam = { x: ISLANDS[0].x + 260, y: ISLANDS[0].y - 120, zoom: 0.95 }; halfBridge(0, 1, 2); finishBridge(1, 2); refreshJoined(); game.mode = 'title'; }

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs;
  if (!shot && !params.get('test')) step(dt);
  else game.now += dt;
  drawWorld(ctx, game, game.now);
  if (game.overlay === 'map') drawMap(ctx, game, game.now);
  else if (game.overlay === 'quest') drawQuestLog(ctx, game);
  else if (game.mode === 'title') drawTitle(ctx, game, game.now);
  else if (game.mode === 'won' || game.mode === 'lost') { drawHud(ctx, game, game.now); drawEnd(ctx, game); }
  else drawHud(ctx, game, game.now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__spanwright = game;
