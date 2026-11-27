// Turkey Run — keyboard and mouse input.
// One job: turn raw key presses and clicks into game intents (jump,
// slide, dash, start, restart, pause, mute) and remember what is held.

export function createInput(canvas) {
  const input = {
    jumpPressed: false, // set on the frame a jump key/click lands
    slideHeld: false,
    dashPressed: false,
    startPressed: false, // any key or click that should start/restart
    pausePressed: false,
    mutePressed: false,
    pointerX: 0,
    pointerY: 0,
    pointerDown: false,
  };

  const jumpKeys = new Set(['Space', 'ArrowUp', 'KeyW']);
  const slideKeys = new Set(['ArrowDown', 'KeyS']);
  const dashKeys = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);

  function pressJump() {
    input.jumpPressed = true;
    input.startPressed = true;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (jumpKeys.has(event.code)) {
      event.preventDefault();
      pressJump();
    } else if (slideKeys.has(event.code)) {
      event.preventDefault();
      input.slideHeld = true;
    } else if (dashKeys.has(event.code)) {
      input.dashPressed = true;
    } else if (event.code === 'KeyR') {
      input.startPressed = true;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      input.pausePressed = true;
    } else if (event.code === 'KeyM') {
      input.mutePressed = true;
    } else if (event.code === 'Enter') {
      input.startPressed = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (slideKeys.has(event.code)) input.slideHeld = false;
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    input.pointerX = p.x;
    input.pointerY = p.y;
    input.pointerDown = true;
    pressJump();
  });
  canvas.addEventListener('pointerup', () => {
    input.pointerDown = false;
  });

  // The main loop calls this after each frame so one press is never
  // read twice.
  input.consumeFrame = () => {
    input.jumpPressed = false;
    input.dashPressed = false;
    input.startPressed = false;
    input.pausePressed = false;
    input.mutePressed = false;
  };

  return input;
}
