// sky-map.js — the archipelago chart. Same island positions as the world:
// built bridges are solid gold, the planned route is dashed, every other
// buildable route from where you stand is a faint dotted choice.
import { ISLANDS, routesFrom } from './world-data.js';
import { VIEW } from './render-world.js';

export function drawMap(ctx, game, t) {
  ctx.fillStyle = 'rgba(24,18,44,0.88)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#2b3358'); g.addColorStop(1, '#6e4a5a');
  ctx.fillStyle = g; ctx.fillRect(28, 24, VIEW.w - 56, VIEW.h - 48);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4; ctx.strokeRect(28, 24, VIEW.w - 56, VIEW.h - 48);
  const sx = x => VIEW.w / 2 + x * 0.315;
  const sy = y => VIEW.h / 2 + 42 + y * 0.168;
  // faint choices from current island (all 11 routes out of here)
  ctx.save(); ctx.setLineDash([2, 9]); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
  for (const { target } of routesFrom(game.currentIsland)) {
    const a = ISLANDS[game.currentIsland], b = ISLANDS[target];
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke();
  }
  ctx.restore();
  // built bridges: solid gold — your permanent routes
  for (const [id, br] of Object.entries(game.bridges)) {
    if (!br.built) continue;
    const [a, b] = id.split('-').map(Number);
    const A = ISLANDS[a], B = ISLANDS[b];
    const from = ISLANDS[br.from], to = br.from === a ? B : A;
    const frac = br.built / game.routeLookup(a, b).segments;
    ctx.strokeStyle = br.done ? '#ffd76a' : '#ffb37a'; ctx.lineWidth = br.done ? 9 : 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx(from.x), sy(from.y));
    ctx.lineTo(sx(from.x + (to.x - from.x) * frac), sy(from.y + (to.y - from.y) * frac)); ctx.stroke();
    if (!br.done) {
      ctx.save(); ctx.setLineDash([12, 10]); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx(from.x + (to.x - from.x) * frac), sy(from.y + (to.y - from.y) * frac));
      ctx.lineTo(sx(to.x), sy(to.y)); ctx.stroke(); ctx.restore();
    }
  }
  if (game.plan) {
    const a = ISLANDS[game.planFrom], b = ISLANDS[game.plan.target];
    ctx.save(); ctx.setLineDash([16, 12]); ctx.strokeStyle = '#7be382'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke(); ctx.restore();
  }
  for (const isl of ISLANDS) {
    const x = sx(isl.x), y = sy(isl.y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.moveTo(x - 52, y + 16); ctx.lineTo(x, y + 78); ctx.lineTo(x + 52, y + 16); ctx.fill();
    ctx.fillStyle = isl.top; ctx.strokeStyle = isl.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y, 58, 34, 0, 0, 7); ctx.fill(); ctx.stroke();
    // anchor silhouette tick
    ctx.fillStyle = isl.accent;
    ctx.beginPath(); ctx.moveTo(x - 9, y - 8); ctx.lineTo(x, y - 44); ctx.lineTo(x + 9, y - 8); ctx.fill();
    ctx.font = '700 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,18,44,0.8)';
    const w = ctx.measureText(isl.name.toUpperCase()).width + 18;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y + 38, w, 28, 14); ctx.fill();
    ctx.fillStyle = '#ffe9bd'; ctx.fillText(isl.name.toUpperCase(), x, y + 58);
  }
  // player marker
  const px = sx(game.player.x), py = sy(game.player.y);
  ctx.fillStyle = '#d63c2e'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(px, py - 14, 13, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui, sans-serif'; ctx.fillText('YOU', px, py - 38);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText('THE TWELVE SKIES — YOUR BRIDGES BECOME THE MAP', VIEW.w / 2, 66);
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  ctx.fillText(`Gold = bridges you built and finished  ·  dashed = planned  ·  dotted = 11 routes you could build from ${ISLANDS[game.currentIsland].name}`, VIEW.w / 2, VIEW.h - 44);
}
