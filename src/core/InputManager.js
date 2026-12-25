export class InputManager {
  constructor() {
    this.move = { x: 0, z: 0 };
    this.keys = {};
    this.actionCallbacks = [];
    this._initKeyboard();
    this._initTouchControls();
  }

  onAction(callback) {
    this.actionCallbacks.push(callback);
  }

  _triggerAction(actionName) {
    this.actionCallbacks.forEach((cb) => cb(actionName));
  }

  _initKeyboard() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys[code] = true;
      if (code === 'Digit1' || code === 'KeyJ') this._triggerAction('slash');
      if (code === 'Digit2' || code === 'KeyK') this._triggerAction('wave');
      if (code === 'Digit3' || code === 'KeyL') this._triggerAction('slam');
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  _initTouchControls() {
    const joyZone = document.getElementById('joystick-zone');
    const joyKnob = document.getElementById('joystick-knob');
    if (!joyZone || !joyKnob) return;

    let activeTouchId = null;
    const maxRadius = 40;

    joyZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const touch = e.changedTouches[0];
      activeTouchId = touch.identifier;
    }, { passive: false });

    joyZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const touch of e.changedTouches) {
        if (touch.identifier === activeTouchId) {
          const rect = joyZone.getBoundingClientRect();
          const dx = touch.clientX - (rect.left + rect.width / 2);
          const dy = touch.clientY - (rect.top + rect.height / 2);
          const dist = Math.min(Math.hypot(dx, dy), maxRadius);
          const angle = Math.atan2(dy, dx);

          const knobX = Math.cos(angle) * dist;
          const knobY = Math.sin(angle) * dist;
          joyKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;

          this.move.x = knobX / maxRadius;
          this.move.z = knobY / maxRadius;
        }
      }
    }, { passive: false });

    const resetJoystick = (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === activeTouchId) {
          activeTouchId = null;
          joyKnob.style.transform = `translate(0px, 0px)`;
          this.move.x = 0;
          this.move.z = 0;
        }
      }
    };

    joyZone.addEventListener('touchend', resetJoystick);
    joyZone.addEventListener('touchcancel', resetJoystick);

    // 綁定手機技能按鈕
    document.querySelectorAll('[data-skill]').forEach((btn) => {
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        this._triggerAction(btn.dataset.skill);
      }, { passive: false });
      btn.addEventListener('click', () => {
        this._triggerAction(btn.dataset.skill);
      });
    });
  }

  update() {
    if (this.keys['KeyW'] || this.keys['ArrowUp']) this.move.z = -1;
    else if (this.keys['KeyS'] || this.keys['ArrowDown']) this.move.z = 1;
    else if (!('ontouchstart' in window)) this.move.z = 0;

    if (this.keys['KeyA'] || this.keys['ArrowLeft']) this.move.x = -1;
    else if (this.keys['KeyD'] || this.keys['ArrowRight']) this.move.x = 1;
    else if (!('ontouchstart' in window)) this.move.x = 0;

    const len = Math.hypot(this.move.x, this.move.z);
    if (len > 1) {
      this.move.x /= len;
      this.move.z /= len;
    }
  }
}
