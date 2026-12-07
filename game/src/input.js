// Pocket Strikers — keyboard and mouse state.
// One clear job: turn raw DOM events into the game's view of what the
// player is doing this frame. Nothing here knows about soccer.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseInside = false;
    this.mouseClicked = false;
    this.clickX = 0;
    this.clickY = 0;
    this.onFirstGesture = null;
    this._gestureFired = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.key.toLowerCase());
      this.down.add(event.key.toLowerCase());
      this._noteGesture();
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.down.clear();
    });

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseInside = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouseInside = false;
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouseClicked = true;
      this._noteGesture();
    });
    canvas.addEventListener('touchstart', () => this._noteGesture(), { passive: true });
  }

  _noteGesture() {
    if (!this._gestureFired) {
      this._gestureFired = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  /** Direction from the movement keys, normalised, or null. */
  moveAxis() {
    let x = 0;
    let y = 0;
    if (this.down.has('a') || this.down.has('arrowleft')) x -= 1;
    if (this.down.has('d') || this.down.has('arrowright')) x += 1;
    if (this.down.has('w') || this.down.has('arrowup')) y -= 1;
    if (this.down.has('s') || this.down.has('arrowdown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  isDown(key) {
    return this.down.has(key);
  }

  /** True once for the frame the key went down. Cleared by endFrame. */
  wasPressed(key) {
    return this.pressed.has(key);
  }

  /** True once for the frame the canvas was clicked. Cleared by endFrame. */
  takeClick() {
    const clicked = this.mouseClicked;
    this.mouseClicked = false;
    return clicked ? { x: this.clickX, y: this.clickY } : null;
  }

  endFrame() {
    this.pressed.clear();
  }
}
