// hud.js — one top banner, one bottom bar, a compass strip. Nothing else
// sits on the cover: the world itself carries the selling.
import { VIEW } from './render-world.js';
import { ISLANDS } from './world-data.js';
import { kindOf, needlePos } from './tasks.js';
import { nextPart, maxCharge } from './player.js';

function pill(ctx, x, y, w, h, fill = 'rgba(36,24,52,0.82)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
}
export function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function drawHud(ctx, game, t) {
  const { inv, player } = game;
  // top banner: title + objective progress, readable at 300px
  pill(ctx, 190, 16, 900, 58);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9bd'; ctx.font = '800 31px system-ui, sans-serif';
  ctx.fillText(`SPANWRIGHT — BUILD THE BRIDGE · ${game.joined}/12 SKIES JOINED`, VIEW.w / 2, 46);
  // materials + storm clock, top corners
  pill(ctx, 16, 16, 158, 58);
  ctx.fillStyle = '#fff3d6'; ctx.font = '700 21px system-ui, sans-serif';
  ctx.fillText(`🪵 ${inv.timber}   🪢 ${inv.rope}`, 95, 46);
  pill(ctx, VIEW.w - 174, 16, 158, 58, game.timeLeft < 180 ? 'rgba(150,40,30,0.9)' : 'rgba(36,24,52,0.82)');
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(`⛈ ${fmtTime(game.timeLeft)}`, VIEW.w - 95, 46);
  // raft charge when relevant
  if (player.mode === 'raft' || player.charge < maxCharge(player) - 1) {
    pill(ctx, 16, VIEW.h - 118, 300, 26, 'rgba(36,24,52,0.6)');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.roundRect(26, VIEW.h - 111, 280, 12, 6); ctx.fill();
    ctx.fillStyle = player.charge < 25 ? '#ff7a5c' : '#7be382';
    ctx.beginPath(); ctx.roundRect(26, VIEW.h - 111, 280 * Math.max(0, player.charge / maxCharge(player)), 12, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText('WIND CHARGE', 166, VIEW.h - 104);
  }
  // active task line
  if (game.activeTask) {
    const st = game.activeTask, k = kindOf(st.task);
    let detail = k.verb;
    if (st.task.kind === 'weave') detail = `Cable Weave — node ${Math.min(3, st.progress + 1)}/3`;
    if (st.task.kind === 'sprint') detail = `Scaffold Sprint — ${st.progress}/5 bolts · ${fmtTime(st.deadline - game.now)}`;
    if (st.task.kind === 'survey') detail = `Vista Survey — hold ${st.progress.toFixed(1)}/3s`;
    if (st.target) detail = `${k.name} — to ${st.target.name}`;
    if (st.task.kind === 'anchor') detail = 'Anchor Pin — press E in the green!';
    pill(ctx, 290, 84, 700, 40, 'rgba(90,52,20,0.88)');
    ctx.fillStyle = '#ffe9bd'; ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(`★ ${detail}   (X cancel)`, VIEW.w / 2, 105);
    if (st.task.kind === 'anchor') {
      const p = needlePos(st, game.now);
      ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(440, 132, 400, 16);
      ctx.fillStyle = '#7be382'; ctx.fillRect(440 + 400 * 0.42, 132, 400 * 0.16, 16);
      ctx.fillStyle = '#d63c2e'; ctx.fillRect(440 + 400 * p - 4, 126, 8, 28);
    }
  }
  // bridge planner card (only while planning)
  if (game.plan) {
    const r = game.plan.route, to = ISLANDS[game.plan.target];
    const br = game.bridges[r.id];
    const built = br ? br.built : 0;
    pill(ctx, 210, VIEW.h - 148, 860, 62, 'rgba(36,24,52,0.9)');
    ctx.fillStyle = '#7be382'; ctx.font = '800 23px system-ui, sans-serif';
    ctx.fillText(`BRIDGE ${ISLANDS[game.planFrom].name} → ${to.name}: ${built}/${r.segments} segments · ${r.wind} wind`, VIEW.w / 2, VIEW.h - 128);
    ctx.fillStyle = '#fff3d6'; ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`F build next segment (${r.timberPerSegment} timber + ${r.ropePerSegment} rope) · B / Tab choose another of 66 routes`, VIEW.w / 2, VIEW.h - 100);
  }
  // toast
  if (game.toast && game.now < game.toastUntil) {
    ctx.font = '700 23px system-ui, sans-serif';
    const w = ctx.measureText(game.toast).width + 44;
    pill(ctx, VIEW.w / 2 - w / 2, VIEW.h - 210, w, 46, 'rgba(150,90,30,0.92)');
    ctx.fillStyle = '#fff8e6'; ctx.fillText(game.toast, VIEW.w / 2, VIEW.h - 186);
  }
  // bottom bar: context + controls, one line
  pill(ctx, 90, VIEW.h - 72, 1100, 52);
  ctx.fillStyle = '#fff3d6'; ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(game.contextLine(), VIEW.w / 2, VIEW.h - 45);
}

export function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(24,18,44,0.35)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd'; ctx.font = '900 92px system-ui, sans-serif';
  ctx.strokeStyle = 'rgba(60,32,16,0.9)'; ctx.lineWidth = 10;
  ctx.strokeText('SPANWRIGHT', VIEW.w / 2, 210); ctx.fillText('SPANWRIGHT', VIEW.w / 2, 210);
  ctx.font = '800 34px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('No bridge exists until you build it.', VIEW.w / 2, 268);
  ctx.font = '600 25px system-ui, sans-serif';
  ctx.fillText('12 sky islands · 72 landmarks · 66 bridge routes you may build · 216 jobs', VIEW.w / 2, 316);
  ctx.fillText('Join all 12 skies into one network before the storm season ends.', VIEW.w / 2, 356);
  const pulse = 0.75 + 0.25 * Math.sin(t * 4);
  ctx.fillStyle = `rgba(255,215,106,${pulse})`; ctx.font = '800 32px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to start building', VIEW.w / 2, 440);
  ctx.font = '600 21px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  ctx.fillText('WASD move · E work/gather · B plan bridge · F build segment · V raft/cart · G fit raft part · M map · Q jobs', VIEW.w / 2, 500);
}

export function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(24,18,44,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = game.mode === 'won' ? '#ffd76a' : '#ffb37a';
  ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText(game.mode === 'won' ? 'ALL TWELVE SKIES JOINED!' : 'THE STORM SEASON ENDS', VIEW.w / 2, 250);
  ctx.fillStyle = '#fff3d6'; ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText(game.mode === 'won'
    ? 'Every road in this sky is one you chose and built.'
    : `${game.joined}/12 skies joined — the unfinished spans wait for next season.`, VIEW.w / 2, 316);
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(`Bridges finished ${game.bridgesFinished} · jobs done ${game.tasksDone}/216 · score ${game.score}`, VIEW.w / 2, 376);
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText('Press R to build again', VIEW.w / 2, 460);
}

export function drawQuestLog(ctx, game) {
  ctx.fillStyle = 'rgba(24,18,44,0.88)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 42px system-ui, sans-serif';
  ctx.fillText('SPANWRIGHT JOB LOG — 216 JOBS, SIX KINDS', VIEW.w / 2, 84);
  ctx.font = '600 24px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  const lines = [
    'Anchor Pin — stop the needle in the green at a landmark',
    'Cable Weave — touch 3 wind nodes in order',
    'Load Trial — carry a crate across the island (boots or cart)',
    'Scaffold Sprint — grab 5 bolts before the timer ends',
    'Sky Ferry — deliver a parcel to another island, your route',
    'Vista Survey — stand in the ring and hold the survey',
    '',
    `Done ${game.tasksDone}/216 · bridges finished ${game.bridgesFinished} · skies joined ${game.joined}/12`,
    `Raft parts fitted: ${Object.keys(game.player.raft.parts).length}/5${nextPart(game.player) ? ` · next at a Part Vault (G): ${nextPart(game.player).name}` : ' — fully assembled!'}`,
    '',
    'Q or Esc to return',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, VIEW.w / 2, 150 + i * 42));
}
