// render-world.js — dawn sky, floating islands with visible undersides,
// player-built plank bridges, landmark silhouettes, hero and raft.
// One fixed chase projection: world x across, world y squashed, z up.

import { ISLANDS, LANDMARKS } from './world-data.js';
import { deckEnds, finishedBridges } from './bridges.js';

export const VIEW = { w: 1280, h: 720 };
export function project(cam, x, y, z = 0) {
  return {
    x: VIEW.w / 2 + (x - cam.x) * cam.zoom,
    y: VIEW.h / 2 + (y - cam.y) * cam.zoom * 0.66 - z * cam.zoom,
  };
}
function blobRadius(seed, ang) {
  return 1 + 0.07 * Math.sin(ang * 3 + seed * 1.7) + 0.05 * Math.sin(ang * 5 + seed * 4.1);
}
function islandPath(ctx, cam, isl, lift = 0) {
  const c = project(cam, isl.x, isl.y, lift);
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rr = isl.r * cam.zoom * blobRadius(isl.id, a);
    const px = c.x + Math.cos(a) * rr, py = c.y + Math.sin(a) * rr * 0.66;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  return c;
}

export function drawSky(ctx, t, storm) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  if (storm > 0.5) { g.addColorStop(0, '#2b3358'); g.addColorStop(0.55, '#5a4a72'); g.addColorStop(1, '#c97b5a'); }
  else { g.addColorStop(0, '#7ec8e3'); g.addColorStop(0.45, '#f7d9a0'); g.addColorStop(0.78, '#ffb37a'); g.addColorStop(1, '#e8836b'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // sun + halo, upper right: one clean light source
  const sun = ctx.createRadialGradient(1050, 120, 10, 1050, 120, 260);
  sun.addColorStop(0, 'rgba(255,244,200,0.95)'); sun.addColorStop(0.25, 'rgba(255,214,140,0.55)'); sun.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = sun; ctx.fillRect(700, 0, 580, 420);
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1050, 120, 44, 0, 7); ctx.fill();
  // drifting cloud sea far below
  ctx.fillStyle = 'rgba(255,240,220,0.75)';
  for (let i = 0; i < 26; i++) {
    const cx = ((i * 173 + t * (6 + (i % 5) * 3)) % 1500) - 110;
    const cy = 560 + (i % 6) * 30 + Math.sin(t * 0.4 + i) * 6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90 + (i % 4) * 35, 20 + (i % 3) * 7, 0, 0, 7);
    ctx.ellipse(cx + 55, cy - 12, 60, 16, 0, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(43,32,72,0.18)'; ctx.fillRect(0, 665, VIEW.w, 55);
}

function drawIsland(ctx, cam, isl, t) {
  const c = project(cam, isl.x, isl.y, Math.sin(t * 0.5 + isl.id) * 4);
  const rx = isl.r * cam.zoom, ry = rx * 0.66;
  if (c.x < -rx - 80 || c.x > VIEW.w + rx + 80 || c.y < -ry - 260 || c.y > VIEW.h + ry + 320) return;
  // underside: tapering rock cone with strata — reads "floating" at 300px
  const tipY = c.y + isl.r * cam.zoom * 0.94;
  const ug = ctx.createLinearGradient(0, c.y, 0, tipY);
  ug.addColorStop(0, isl.side); ug.addColorStop(1, '#46355c');
  ctx.fillStyle = ug;
  ctx.beginPath();
  ctx.moveTo(c.x - rx * 0.98, c.y + ry * 0.25);
  ctx.quadraticCurveTo(c.x - rx * 0.55, c.y + ry * 1.7, c.x, tipY);
  ctx.quadraticCurveTo(c.x + rx * 0.55, c.y + ry * 1.7, c.x + rx * 0.98, c.y + ry * 0.25);
  ctx.quadraticCurveTo(c.x, c.y + ry * 0.95, c.x - rx * 0.98, c.y + ry * 0.25);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.20)'; ctx.lineWidth = 3;
  for (const f of [0.35, 0.58, 0.8]) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + (tipY - c.y) * f, rx * (1 - f) * 0.92, ry * (1 - f) * 0.7, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // top
  islandPath(ctx, cam, isl, Math.sin(t * 0.5 + isl.id) * 4);
  const tg = ctx.createRadialGradient(c.x - rx * 0.3, c.y - ry * 0.4, rx * 0.1, c.x, c.y, rx);
  tg.addColorStop(0, isl.top); tg.addColorStop(0.55, isl.top); tg.addColorStop(1, isl.side);
  ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = 'rgba(58,36,20,0.55)'; ctx.lineWidth = 3; ctx.stroke();
  // paths to the landmark slots + trees/rocks (deterministic)
  ctx.strokeStyle = 'rgba(255,246,220,0.38)'; ctx.lineWidth = 7 * cam.zoom; ctx.lineCap = 'round';
  for (const [dx, dy] of [[0,-95],[150,55],[-145,70],[55,125],[-70,-150],[130,-120]]) {
    ctx.beginPath(); ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + dx * cam.zoom, c.y + dy * cam.zoom * 0.66); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 2.7 + isl.id * 1.3, rr = 0.35 + ((i * 29 + isl.id * 7) % 55) / 100;
    const tx = c.x + Math.cos(a) * rx * rr, ty = c.y + Math.sin(a) * ry * rr;
    if (i % 3 === 2) { ctx.fillStyle = 'rgba(70,52,66,0.8)';
      ctx.beginPath(); ctx.moveTo(tx-13*cam.zoom, ty); ctx.lineTo(tx, ty-24*cam.zoom); ctx.lineTo(tx+13*cam.zoom, ty); ctx.fill();
    } else { ctx.fillStyle = isl.side;
      ctx.beginPath(); ctx.moveTo(tx-14*cam.zoom, ty); ctx.lineTo(tx, ty-42*cam.zoom); ctx.lineTo(tx+14*cam.zoom, ty); ctx.fill();
      ctx.fillStyle = isl.accent; ctx.beginPath(); ctx.arc(tx, ty-44*cam.zoom, 6*cam.zoom, 0, 7); ctx.fill();
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = i * 2.399 + isl.id, rr = ((i * 37 + isl.id * 11) % 80) / 100;
    ctx.fillStyle = i % 3 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(c.x + Math.cos(a) * rx * rr, c.y + Math.sin(a) * ry * rr, 7 * cam.zoom, 4 * cam.zoom, a, 0, 7);
    ctx.fill();
  }
  // name pill (skip when it would hide under the banner)
  if (c.y - ry - 44 * cam.zoom < 82) return;
  ctx.font = `700 ${Math.max(15, 19 * cam.zoom)}px system-ui, sans-serif`;
  const label = isl.name.toUpperCase();
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(36,24,52,0.78)';
  ctx.beginPath(); ctx.roundRect(c.x - w / 2, c.y - ry - 44 * cam.zoom, w, 30 * cam.zoom, 15 * cam.zoom); ctx.fill();
  ctx.fillStyle = '#ffe9bd'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, c.x, c.y - ry - 28 * cam.zoom);
}

function drawBridgeDeck(ctx, cam, route, br, t) {
  const d = deckEnds(route, br);
  const A = ISLANDS[route.a], B = ISLANDS[route.b];
  const p1 = project(cam, d.x1, d.y1, 6), p2 = project(cam, d.x2, d.y2, 6);
  const full2 = project(cam, B.x, B.y, 6), full1 = project(cam, A.x, A.y, 6);
  // ghost of the unbuilt remainder: the player's chosen route, dashed
  if (!br.done) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(br.from === route.a ? full2.x : full1.x, br.from === route.a ? full2.y : full1.y);
    ctx.stroke(); ctx.restore();
  }
  const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  const nx = -Math.sin(ang), ny = Math.cos(ang);
  const half = 30 * cam.zoom;
  // shadow on cloud sea
  ctx.strokeStyle = 'rgba(43,32,72,0.25)'; ctx.lineWidth = half * 1.7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p1.x + 26, p1.y + 120); ctx.lineTo(p2.x + 26, p2.y + 120); ctx.stroke();
  // deck
  ctx.fillStyle = '#9a6a3b';
  ctx.beginPath();
  ctx.moveTo(p1.x + nx * half, p1.y + ny * half); ctx.lineTo(p2.x + nx * half, p2.y + ny * half);
  ctx.lineTo(p2.x - nx * half, p2.y - ny * half); ctx.lineTo(p1.x - nx * half, p1.y - ny * half);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d3d1e'; ctx.lineWidth = 3; ctx.stroke();
  // uneven player-laid planks
  const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const planks = Math.max(2, Math.floor(len / (26 * cam.zoom)));
  for (let i = 0; i <= planks; i++) {
    const f = i / planks, wob = Math.sin(i * 12.9898) * 3 * cam.zoom;
    const cx = p1.x + (p2.x - p1.x) * f, cy = p1.y + (p2.y - p1.y) * f;
    ctx.strokeStyle = i % 2 ? '#7d5527' : '#b07f45'; ctx.lineWidth = 5 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(cx + nx * (half - 2) + Math.cos(ang) * wob, cy + ny * (half - 2) + Math.sin(ang) * wob);
    ctx.lineTo(cx - nx * (half - 2) + Math.cos(ang) * wob, cy - ny * (half - 2) + Math.sin(ang) * wob);
    ctx.stroke();
  }
  // rails + posts + player flags
  for (const s of [1, -1]) {
    ctx.strokeStyle = '#6e4a24'; ctx.lineWidth = 4 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(p1.x + nx * half * s, p1.y + ny * half * s - 20 * cam.zoom);
    ctx.lineTo(p2.x + nx * half * s, p2.y + ny * half * s - 20 * cam.zoom);
    ctx.stroke();
  }
  const posts = Math.max(2, Math.floor(len / (95 * cam.zoom)));
  for (let i = 0; i <= posts; i++) {
    const f = i / posts;
    for (const s of [1, -1]) {
      const cx = p1.x + (p2.x - p1.x) * f + nx * half * s;
      const cy = p1.y + (p2.y - p1.y) * f + ny * half * s;
      ctx.strokeStyle = '#54371a'; ctx.lineWidth = 5 * cam.zoom;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 26 * cam.zoom); ctx.stroke();
      if (s === 1 && i % 2 === 0) {
        ctx.fillStyle = '#d63c2e';
        const wav = Math.sin(t * 5 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 26 * cam.zoom);
        ctx.lineTo(cx + 26 * cam.zoom, cy - 20 * cam.zoom + wav);
        ctx.lineTo(cx, cy - 13 * cam.zoom);
        ctx.fill();
      }
    }
  }
  // half-built end: scaffold + crane — the gap must read at 300px
  if (!br.done && br.built > 0) {
    ctx.strokeStyle = '#54371a'; ctx.lineWidth = 6 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(p2.x - nx * half, p2.y - ny * half); ctx.lineTo(p2.x - nx * half, p2.y - ny * half - 95 * cam.zoom);
    ctx.moveTo(p2.x + nx * half, p2.y + ny * half); ctx.lineTo(p2.x + nx * half, p2.y + ny * half - 95 * cam.zoom);
    ctx.moveTo(p2.x - nx * half, p2.y - ny * half - 95 * cam.zoom);
    ctx.lineTo(p2.x + nx * half + Math.cos(ang) * 90 * cam.zoom, p2.y + ny * half - 95 * cam.zoom + Math.sin(ang) * 90 * cam.zoom);
    ctx.stroke();
    const hx = p2.x + Math.cos(ang) * 78 * cam.zoom, hy = p2.y - 95 * cam.zoom + Math.sin(ang) * 78 * cam.zoom;
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy + 52 * cam.zoom); ctx.stroke();
    ctx.fillStyle = '#b07f45';
    ctx.save(); ctx.translate(hx, hy + 58 * cam.zoom); ctx.rotate(ang + Math.sin(t * 1.6) * 0.08);
    ctx.fillRect(-42 * cam.zoom, -7 * cam.zoom, 84 * cam.zoom, 14 * cam.zoom); ctx.restore();
  }
}

const KIND_H = { sundial: 95, 'root-arch': 120, 'coil-tree': 150, 'mirror-ring': 110, needle: 165, 'ice-spire': 150, 'lightning-mast': 160, kiln: 125, 'bone-willow': 140, 'bloom-beacon': 145, 'prism-crown': 130, 'anvil-arch': 120, dock: 80, vault: 85, hall: 95, vista: 70, shrine: 75 };
function drawLandmark(ctx, cam, lm, t, near) {
  const isl = ISLANDS[lm.island];
  const p = project(cam, lm.x, lm.y, 0);
  if (p.x < -160 || p.x > VIEW.w + 160 || p.y < -220 || p.y > VIEW.h + 160) return;
  const h = (KIND_H[lm.kind] || 90) * cam.zoom, w = h * 0.62;
  ctx.fillStyle = 'rgba(43,32,72,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x + 14, p.y + 8, w * 0.62, 13 * cam.zoom, 0, 0, 7); ctx.fill();
  const dark = '#3a2a44';
  ctx.lineJoin = 'round';
  if (lm.kind.includes('arch') || lm.kind === 'coil-tree' || lm.kind === 'bone-willow') {
    ctx.strokeStyle = isl.side; ctx.lineWidth = 15 * cam.zoom; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y);
    ctx.quadraticCurveTo(p.x - w / 2, p.y - h, p.x, p.y - h);
    ctx.quadraticCurveTo(p.x + w / 2, p.y - h, p.x + w / 2, p.y); ctx.stroke();
    ctx.fillStyle = isl.accent;
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (i / 6);
      ctx.beginPath(); ctx.arc(p.x - Math.cos(a) * w / 2, p.y - Math.sin(a) * h * 0.92 - 6, 11 * cam.zoom, 0, 7); ctx.fill();
    }
  } else if (lm.kind === 'mirror-ring' || lm.kind === 'sundial' || lm.kind === 'prism-crown') {
    ctx.strokeStyle = isl.accent; ctx.lineWidth = 11 * cam.zoom;
    ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.62, h * 0.38, 0, 7); ctx.stroke();
    ctx.fillStyle = isl.side;
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.42, p.y); ctx.lineTo(p.x, p.y - h * 0.45); ctx.lineTo(p.x + w * 0.42, p.y); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(p.x - h * 0.16, p.y - h * 0.78, 9 * cam.zoom, 0, 7); ctx.fill();
  } else if (lm.kind === 'dock' || lm.kind === 'vault' || lm.kind === 'hall' || lm.kind === 'vista' || lm.kind === 'shrine') {
    // work buildings, each a different silhouette
    ctx.fillStyle = isl.side; ctx.strokeStyle = 'rgba(40,24,44,0.6)'; ctx.lineWidth = 3;
    if (lm.kind === 'hall') {
      ctx.fillRect(p.x - w * 0.85, p.y - h * 0.62, w * 1.7, h * 0.62); ctx.strokeRect(p.x - w * 0.85, p.y - h * 0.62, w * 1.7, h * 0.62);
      ctx.fillStyle = dark; ctx.beginPath();
      ctx.moveTo(p.x - w, p.y - h * 0.62); ctx.lineTo(p.x, p.y - h); ctx.lineTo(p.x + w, p.y - h * 0.62); ctx.fill();
      ctx.fillStyle = isl.accent;
      for (const wx of [-0.55, 0, 0.55]) ctx.fillRect(p.x + wx * w - 8 * cam.zoom, p.y - h * 0.48, 16 * cam.zoom, 20 * cam.zoom);
    } else if (lm.kind === 'vault') {
      ctx.beginPath(); ctx.roundRect(p.x - w * 0.7, p.y - h * 0.8, w * 1.4, h * 0.8, 12 * cam.zoom); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b07f45'; ctx.strokeStyle = '#5d3d1e'; ctx.lineWidth = 3 * cam.zoom;
      ctx.fillRect(p.x - w * 0.52, p.y - h * 0.42, w * 0.48, h * 0.34); ctx.strokeRect(p.x - w * 0.52, p.y - h * 0.42, w * 0.48, h * 0.34);
      ctx.fillRect(p.x - w * 0.4, p.y - h * 0.72, w * 0.4, h * 0.3); ctx.strokeRect(p.x - w * 0.4, p.y - h * 0.72, w * 0.4, h * 0.3);
      ctx.fillStyle = '#fff3d6'; ctx.beginPath();
      ctx.moveTo(p.x + w * 0.08, p.y - h * 0.72); ctx.lineTo(p.x + w * 0.55, p.y - h * 0.2); ctx.lineTo(p.x + w * 0.08, p.y - h * 0.2); ctx.fill();
      ctx.fillStyle = '#d63c2e'; ctx.fillRect(p.x + w * 0.16, p.y - h * 0.55, w * 0.18, h * 0.16);
    } else if (lm.kind === 'dock') {
      ctx.strokeStyle = '#54371a'; ctx.lineWidth = 8 * cam.zoom; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.6, p.y); ctx.lineTo(p.x - w * 0.6, p.y - h);
      ctx.lineTo(p.x + w * 0.75, p.y - h); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x + w * 0.6, p.y - h); ctx.lineTo(p.x + w * 0.6, p.y - h * 0.55); ctx.stroke();
      ctx.fillStyle = '#b07f45'; ctx.fillRect(p.x + w * 0.6 - 22 * cam.zoom, p.y - h * 0.55, 44 * cam.zoom, 16 * cam.zoom);
      ctx.fillStyle = isl.top; ctx.fillRect(p.x - w * 0.85, p.y - 16 * cam.zoom, w * 1.7, 16 * cam.zoom);
    } else if (lm.kind === 'vista') {
      ctx.strokeStyle = dark; ctx.lineWidth = 9 * cam.zoom; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - 18 * cam.zoom, p.y); ctx.lineTo(p.x, p.y - h * 0.55);
      ctx.lineTo(p.x + 18 * cam.zoom, p.y); ctx.stroke();
      ctx.save(); ctx.translate(p.x, p.y - h * 0.62); ctx.rotate(-0.5);
      ctx.fillStyle = isl.accent; ctx.fillRect(-8 * cam.zoom, -46 * cam.zoom, 16 * cam.zoom, 62 * cam.zoom); ctx.restore();
    } else { // shrine: small arch + glowing stone
      ctx.strokeStyle = isl.side; ctx.lineWidth = 11 * cam.zoom; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x - w * 0.45, p.y); ctx.quadraticCurveTo(p.x, p.y - h * 1.15, p.x + w * 0.45, p.y); ctx.stroke();
      ctx.fillStyle = isl.accent; ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.34, 14 * cam.zoom, 0, 7); ctx.fill();
    }
    if (lm.kind === 'dock' || lm.kind === 'hall') {
      ctx.fillStyle = '#d63c2e';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x + 34 * cam.zoom, p.y - h + 10 * cam.zoom); ctx.lineTo(p.x, p.y - h + 20 * cam.zoom); ctx.fill();
    }
  } else {
    // tower family: kiln, needle, spire, mast, beacon
    const body = ctx.createLinearGradient(p.x - w / 2, 0, p.x + w / 2, 0);
    body.addColorStop(0, isl.side); body.addColorStop(0.5, isl.top); body.addColorStop(1, isl.side);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x - w * 0.3, p.y - h * 0.78);
    ctx.lineTo(p.x + w * 0.3, p.y - h * 0.78); ctx.lineTo(p.x + w / 2, p.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,24,44,0.6)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.48, p.y - h * 0.76); ctx.lineTo(p.x, p.y - h); ctx.lineTo(p.x + w * 0.48, p.y - h * 0.76);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = isl.accent;
    ctx.fillRect(p.x - 8 * cam.zoom, p.y - h * 0.58, 16 * cam.zoom, 22 * cam.zoom);
    ctx.fillStyle = '#2b1d33';
    ctx.beginPath(); ctx.roundRect(p.x - 13 * cam.zoom, p.y - 42 * cam.zoom, 26 * cam.zoom, 42 * cam.zoom, 12 * cam.zoom); ctx.fill();
    if (lm.kind === 'lightning-mast' || lm.kind === 'bloom-beacon' || lm.kind === 'kiln') {
      const pulse = 0.6 + 0.4 * Math.sin(t * 3 + lm.id);
      ctx.fillStyle = lm.kind === 'kiln' ? `rgba(255,122,61,${pulse})` : `rgba(255,240,170,${pulse})`;
      ctx.beginPath(); ctx.arc(p.x, p.y - h - 8 * cam.zoom, 13 * cam.zoom, 0, 7); ctx.fill();
    }
    if (lm.kind === 'dock' || lm.kind === 'vault') {
      ctx.fillStyle = '#d63c2e';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x + 34 * cam.zoom, p.y - h + 10 * cam.zoom); ctx.lineTo(p.x, p.y - h + 20 * cam.zoom); ctx.fill();
    }
  }
  if (near) {
    ctx.font = `700 ${17 * cam.zoom}px system-ui, sans-serif`;
    const label = lm.name;
    const tw = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(36,24,52,0.82)';
    ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y + 14 * cam.zoom, tw, 28 * cam.zoom, 14 * cam.zoom); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, p.y + 29 * cam.zoom);
  }
}

export function drawHero(ctx, cam, player, t, scale = 1) {
  const p = project(cam, player.x, player.y, player.mode === 'raft' ? 26 : 0);
  const s = cam.zoom * scale * 1.18, bob = Math.abs(Math.sin(player.walkPhase)) * 5 * s;
  ctx.fillStyle = 'rgba(43,32,72,0.32)';
  ctx.beginPath(); ctx.ellipse(p.x + 10 * s, p.y + 6 * s, 34 * s, 10 * s, 0, 0, 7); ctx.fill();
  const f = player.face;
  // cloak (one big red shape — the readable hero silhouette)
  ctx.fillStyle = '#c93327';
  ctx.beginPath();
  ctx.moveTo(p.x - 30 * s, p.y - bob);
  ctx.quadraticCurveTo(p.x - 38 * s, p.y - 78 * s - bob, p.x - 6 * s, p.y - 96 * s - bob);
  ctx.quadraticCurveTo(p.x + 26 * s, p.y - 92 * s - bob, p.x + 30 * s, p.y - bob);
  ctx.quadraticCurveTo(p.x, p.y + 8 * s - bob, p.x - 30 * s, p.y - bob);
  ctx.fill();
  ctx.strokeStyle = '#7e1d14'; ctx.lineWidth = 3 * s; ctx.stroke();
  // plank backpack: this hero builds bridges
  ctx.save(); ctx.translate(p.x - 20 * s * f, p.y - 66 * s - bob); ctx.rotate(-0.5 * f);
  ctx.fillStyle = '#b07f45'; ctx.fillRect(-7 * s, -46 * s, 14 * s, 72 * s);
  ctx.fillStyle = '#8a5f30'; ctx.fillRect(6 * s, -38 * s, 12 * s, 62 * s);
  ctx.restore();
  // head + hood + scarf
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(p.x + 4 * s * f, p.y - 104 * s - bob, 17 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a2a1e';
  ctx.beginPath(); ctx.arc(p.x + 1 * s * f, p.y - 110 * s - bob, 19 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#f2b33d';
  ctx.beginPath();
  ctx.moveTo(p.x - 14 * s, p.y - 88 * s - bob);
  ctx.quadraticCurveTo(p.x - 58 * s * f, p.y - 82 * s - bob + Math.sin(t * 6) * 5 * s, p.x - 72 * s * f, p.y - 66 * s - bob);
  ctx.quadraticCurveTo(p.x - 40 * s * f, p.y - 70 * s - bob, p.x - 12 * s, p.y - 74 * s - bob);
  ctx.fill();
  // lantern arm
  ctx.strokeStyle = '#8a2a1e'; ctx.lineWidth = 10 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x + 18 * s * f, p.y - 72 * s - bob);
  ctx.lineTo(p.x + 44 * s * f, p.y - 46 * s - bob); ctx.stroke();
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(p.x + 44 * s * f - 9 * s, p.y - 46 * s - bob, 18 * s, 24 * s);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(p.x + 44 * s * f - 5 * s, p.y - 41 * s - bob, 10 * s, 14 * s);
  if (player.carrying) {
    ctx.fillStyle = '#a9743a'; ctx.strokeStyle = '#5d3d1e'; ctx.lineWidth = 3 * s;
    ctx.fillRect(p.x - 24 * s, p.y - 58 * s - bob, 48 * s, 36 * s);
    ctx.strokeRect(p.x - 24 * s, p.y - 58 * s - bob, 48 * s, 36 * s);
  }
  return p;
}

export function drawRaft(ctx, cam, player, t, occupied) {
  const rx = occupied ? player.x : player.raft.x;
  const ry = occupied ? player.y : player.raft.y;
  const p = project(cam, rx, ry, 22 + Math.sin(t * 1.8) * 4);
  const s = cam.zoom, f = player.face;
  ctx.fillStyle = 'rgba(43,32,72,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x + 30 * s, p.y + 105 * s, 105 * s, 22 * s, 0, 0, 7); ctx.fill();
  // hull of lashed planks + barrels: visibly assembled, not a ship
  ctx.fillStyle = '#8a5f30';
  ctx.beginPath();
  ctx.moveTo(p.x - 105 * s, p.y); ctx.lineTo(p.x + 105 * s, p.y);
  ctx.lineTo(p.x + 78 * s, p.y + 34 * s); ctx.lineTo(p.x - 78 * s, p.y + 34 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#54371a'; ctx.lineWidth = 4 * s; ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    ctx.strokeStyle = i % 2 ? '#a9743a' : '#6e4a24'; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(p.x + i * 27 * s, p.y + 2 * s); ctx.lineTo(p.x + i * 24 * s, p.y + 32 * s); ctx.stroke();
  }
  for (const bx of [-82, 82]) {
    ctx.fillStyle = '#b07f45'; ctx.strokeStyle = '#54371a'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.roundRect(p.x + (bx - 15) * s, p.y - 34 * s, 30 * s, 38 * s, 8 * s); ctx.fill(); ctx.stroke();
  }
  if (player.raft.parts.cargo) {
    ctx.fillStyle = '#a9743a'; ctx.strokeStyle = '#5d3d1e';
    ctx.fillRect(p.x - 88 * s, p.y - 62 * s, 52 * s, 34 * s); ctx.strokeRect(p.x - 88 * s, p.y - 62 * s, 52 * s, 34 * s);
  }
  // mast + patchwork sail (always a small starter sail; part = big sail)
  const big = player.raft.parts.sail;
  ctx.strokeStyle = '#54371a'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 8 * s, p.y); ctx.lineTo(p.x - 8 * s, p.y - (big ? 205 : 150) * s); ctx.stroke();
  const top = p.y - (big ? 205 : 150) * s, foot = p.y - 28 * s, billow = Math.sin(t * 2.4) * 9 * s;
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.moveTo(p.x - 4 * s, top);
  ctx.quadraticCurveTo(p.x + (86 + billow / s) * s * f, (top + foot) / 2, p.x + 62 * s * f, foot);
  ctx.lineTo(p.x - 4 * s, foot); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3 * s; ctx.stroke();
  ctx.fillStyle = '#d63c2e'; ctx.fillRect(p.x + 12 * s * f - 14 * s, top + 42 * s, 30 * s, 30 * s);
  ctx.fillStyle = '#3fa8a0'; ctx.fillRect(p.x + 24 * s * f - 12 * s, top + 86 * s, 26 * s, 26 * s);
  if (player.raft.parts.kite) {
    ctx.fillStyle = '#f2b33d';
    ctx.beginPath();
    ctx.moveTo(p.x - 8 * s, top - 6 * s);
    ctx.lineTo(p.x - 118 * s * f, top + 34 * s);
    ctx.lineTo(p.x - 30 * s * f, top + 58 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a9741e'; ctx.stroke();
  }
  if (player.raft.parts.lantern) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(p.x + 96 * s * f, p.y - 52 * s, 12 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = '#54371a'; ctx.beginPath();
    ctx.moveTo(p.x + 82 * s * f, p.y - 30 * s); ctx.lineTo(p.x + 96 * s * f, p.y - 52 * s); ctx.stroke();
  }
  ctx.fillStyle = '#d63c2e';
  ctx.beginPath(); ctx.moveTo(p.x - 8 * s, top); ctx.lineTo(p.x + 38 * s * f, top + 9 * s); ctx.lineTo(p.x - 8 * s, top + 19 * s); ctx.fill();
  return p;
}

export function drawCart(ctx, cam, player, t) {
  const p = project(cam, player.x, player.y, 8);
  const s = cam.zoom;
  ctx.fillStyle = '#7d5527'; ctx.strokeStyle = '#432c12'; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.roundRect(p.x - 62 * s, p.y - 34 * s, 124 * s, 40 * s, 10 * s); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b07f45'; ctx.fillRect(p.x - 52 * s, p.y - 66 * s, 60 * s, 34 * s);
  for (const wx of [-42, 42]) {
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath(); ctx.arc(p.x + wx * s, p.y + 12 * s, 17 * s, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.arc(p.x + wx * s, p.y + 12 * s, 10 * s, 0, 7); ctx.stroke();
  }
  ctx.strokeStyle = '#54371a'; ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(p.x + 20 * s, p.y - 30 * s); ctx.lineTo(p.x + 20 * s, p.y - 118 * s); ctx.stroke();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath(); ctx.moveTo(p.x + 24 * s, p.y - 118 * s); ctx.lineTo(p.x + 78 * s, p.y - 66 * s); ctx.lineTo(p.x + 24 * s, p.y - 58 * s); ctx.fill();
}

export function drawWorld(ctx, game, t) {
  const cam = game.cam;
  drawSky(ctx, t, game.storm);
  const sorted = [...ISLANDS].sort((a, b) => a.y - b.y);
  for (const isl of sorted) drawIsland(ctx, cam, isl, t);
  // planned route ghost from current island
  if (game.plan && game.mode === 'play') {
    const from = ISLANDS[game.planFrom], to = ISLANDS[game.plan.target];
    const p1 = project(cam, from.x, from.y, 6), p2 = project(cam, to.x, to.y, 6);
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4; ctx.setLineDash([6, 14]);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    ctx.restore();
  }
  for (const [id, br] of Object.entries(game.bridges)) {
    if (!br.built) continue;
    const [a, b] = id.split('-').map(Number);
    const route = game.routeLookup(a, b);
    drawBridgeDeck(ctx, cam, route, br, t);
  }
  // task markers
  if (game.activeTask) drawTaskMarkers(ctx, cam, game, t);
  // landmarks + raft + hero sorted by y for simple depth
  const actors = LANDMARKS.map(lm => ({ y: lm.y, draw: () => drawLandmark(ctx, cam, lm, t, game.nearLandmark === lm.id || game.showLabels) }));
  if (game.player.mode !== 'raft') actors.push({ y: game.player.raft.y, draw: () => drawRaft(ctx, cam, game.player, t, false) });
  actors.push({
    y: game.player.y + 30,
    draw: () => {
      if (game.player.mode === 'raft') { drawRaft(ctx, cam, game.player, t, true); drawHero(ctx, cam, game.player, t); }
      else if (game.player.mode === 'cart') { drawCart(ctx, cam, game.player, t); drawHero(ctx, cam, game.player, t, 0.92); }
      else drawHero(ctx, cam, game.player, t);
    },
  });
  actors.sort((a, b) => a.y - b.y).forEach(a => a.draw());
  // particles (hammer chips, span sparkle)
  for (const pt of game.particles) {
    const p = project(cam, pt.x, pt.y, pt.z);
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, pt.r * cam.zoom, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawTaskMarkers(ctx, cam, game, t) {
  const st = game.activeTask;
  const ring = (x, y, color, label) => {
    const p = project(cam, x, y, 4);
    ctx.strokeStyle = color; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 44 * cam.zoom, 28 * cam.zoom, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 74 * cam.zoom + Math.sin(t * 4) * 6);
    ctx.lineTo(p.x - 14 * cam.zoom, p.y - 100 * cam.zoom + Math.sin(t * 4) * 6);
    ctx.lineTo(p.x + 14 * cam.zoom, p.y - 100 * cam.zoom + Math.sin(t * 4) * 6);
    ctx.fill();
    if (label) {
      ctx.font = `700 ${16 * cam.zoom}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(36,24,52,0.85)'; ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 18;
      ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 140 * cam.zoom, w, 27 * cam.zoom, 13 * cam.zoom); ctx.fill();
      ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, p.x, p.y - 126 * cam.zoom);
    }
  };
  if (st.nodes) st.nodes.forEach((n, i) => { if (!n.hit) ring(n.x, n.y, i === st.progress ? '#ffd76a' : '#ffffff', `NODE ${i + 1}`); });
  if (st.bolts) st.bolts.forEach(b => { if (!b.got) ring(b.x, b.y, '#ffd76a', 'BOLT'); });
  if (st.target) ring(st.target.x, st.target.y, '#7be382', st.target.name);
  if (st.task.kind === 'survey') { const lm = LANDMARKS[st.task.landmark]; ring(lm.x, lm.y, '#7be382', 'SURVEY RING'); }
}
export { finishedBridges };
