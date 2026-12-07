// Kampung Kickoff — keyboard and mouse state. The game reads this module
// only; nothing else touches key or pointer events directly.

const KEYS = new Set();

export const input = {
  moveX: 0,
  moveY: 0,
  sprint: false,
  mouseX: 0,
  mouseY: 0,
  mouseDown: false,
  clicked: false,
};

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

// Recompute the movement vector from whatever keys are held down.
export function refreshMoveVector() {
  let x = 0;
  let y = 0;
  for (const code of KEYS) {
    const dir = MOVE_KEYS[code];
    if (dir) {
      x += dir[0];
      y += dir[1];
    }
  }
  const length = Math.hypot(x, y);
  input.moveX = length > 0 ? x / length : 0;
  input.moveY = length > 0 ? y / length : 0;
  input.sprint = KEYS.has('ShiftLeft') || KEYS.has('ShiftRight');
}

export function keyIsDown(code) {
  return KEYS.has(code);
}

// Call once at startup; `handlers` receives the interesting presses.
export function attachInput(canvas, handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    KEYS.add(event.code);
    refreshMoveVector();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'Space') handlers.onShootKey();
    if (event.code === 'KeyX') handlers.onPassKey();
    if (event.code === 'Enter') handlers.onConfirm();
    if (event.code === 'KeyR') handlers.onRestart();
    if (event.code === 'KeyP') handlers.onPause();
    if (event.code === 'KeyM') handlers.onMute();
  });
  window.addEventListener('keyup', (event) => {
    KEYS.delete(event.code);
    refreshMoveVector();
  });
  window.addEventListener('blur', () => {
    KEYS.clear();
    refreshMoveVector();
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseDown = true;
    input.clicked = true;
    handlers.onShootMouse();
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
}

// The game consumes a click exactly once per frame.
export function consumeClick() {
  const was = input.clicked;
  input.clicked = false;
  return was;
}
