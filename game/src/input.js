// Ember Clash — keyboard and mouse input.
// Player 1 uses WASD + F/G/H, Player 2 uses the arrow keys + , . /
// The mouse clicks menu buttons and the mute toggle. A tiny "shot"
// hook lets the screenshot script force a scene with ?shot=....

// Held keys, by KeyboardEvent.code, so layouts do not matter.
const held = new Set();
const pressed = new Set(); // edge-triggered: consumed once per frame
let mouse = { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 };

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', special: 'Slash',
};

const GAME_KEYS = new Set([
  ...Object.values(P1_KEYS), ...Object.values(P2_KEYS),
  'Enter', 'Space', 'KeyM', 'KeyR',
]);

export function installInput(canvas, onFirstGesture) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      if (onFirstGesture) onFirstGesture();
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.clicked = true;
    mouse.clickedX = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.clickedY = (e.clientY - r.top) * (canvas.height / r.height);
    if (onFirstGesture) onFirstGesture();
  });
}

export function isHeld(code) { return held.has(code); }
export function wasPressed(code) { return pressed.has(code); }
export function endFrameInput() { pressed.clear(); mouse.clicked = false; }

// Read one player's intent for this frame from the held/pressed sets.
export function readPlayerInput(keys) {
  return {
    left: held.has(keys.left),
    right: held.has(keys.right),
    jump: pressed.has(keys.jump),
    block: held.has(keys.block),
    jab: pressed.has(keys.jab),
    heavy: pressed.has(keys.heavy),
    special: pressed.has(keys.special),
  };
}

export function mouseClick() {
  if (!mouse.clicked) return null;
  return { x: mouse.clickedX, y: mouse.clickedY };
}

export function mousePos() { return { x: mouse.x, y: mouse.y }; }

export function shotMode() {
  const q = new URLSearchParams(window.location.search).get('shot');
  return q === 'start' || q === 'fight' || q === 'special' || q === 'ko' ? q : null;
}

// Exposed for the play-test harness: lets a script drive a player
// without a real keyboard.
export function debugPress(code) { held.add(code); pressed.add(code); }
export function debugRelease(code) { held.delete(code); }
