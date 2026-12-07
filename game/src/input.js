// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (shoot, pass, restart) are queued as flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
export const ACTION_SHOOT = 1;
export const ACTION_PASS = 2;
export const ACTION_RESTART = 4;
export const ACTION_START = 8;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const UP_KEYS = new Set(['ArrowUp', 'KeyW']);
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS']);
const SPRINT_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.queued = 0;
    this.clickPoint = null;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.held.add(event.code);
      if (event.code === 'Space') this.queued |= ACTION_SHOOT;
      if (event.code === 'KeyX') this.queued |= ACTION_PASS;
      if (event.code === 'KeyR') this.queued |= ACTION_RESTART;
      if (event.code === 'Enter') this.queued |= ACTION_START;
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => this.held.clear());
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.clickPoint = {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      };
    });
  }

  // Steering direction from the held movement keys, normalised.
  moveDirection() {
    let x = 0;
    let y = 0;
    for (const code of this.held) {
      if (LEFT_KEYS.has(code)) x -= 1;
      if (RIGHT_KEYS.has(code)) x += 1;
      if (UP_KEYS.has(code)) y -= 1;
      if (DOWN_KEYS.has(code)) y += 1;
    }
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const length = Math.hypot(x, y);
    return { x: x / length, y: y / length };
  }

  sprinting() {
    for (const code of this.held) if (SPRINT_KEYS.has(code)) return true;
    return false;
  }

  takeActions() {
    const actions = this.queued;
    this.queued = 0;
    return actions;
  }

  takeClickPoint() {
    const point = this.clickPoint;
    this.clickPoint = null;
    return point;
  }
}
