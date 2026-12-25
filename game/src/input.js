// input.js — keyboard state, one job: what is held, what was just pressed.
export const keys = {};
export const pressed = {};
export function installInput() {
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (!keys[k]) pressed[k] = true;
    keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
}
export function takePress(k) { const v = !!pressed[k]; pressed[k] = false; return v; }
export function clearPresses() { for (const k in pressed) pressed[k] = false; }
export function moveVector() {
  let x = 0, y = 0;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;
  if (keys['w'] || keys['arrowup']) y -= 1;
  if (keys['s'] || keys['arrowdown']) y += 1;
  const m = Math.hypot(x, y) || 1;
  return { x: x / m, y: y / m, moving: x !== 0 || y !== 0 };
}
