// The Jade Apiary — keyboard + mouse state. WASD/arrows fly the firefly,
// Space or a mouse click dashes, moving the mouse steers toward the
// pointer, M mutes, R restarts from the game-over / victory screen,
// Enter starts from the title.
function createJadeInput(canvas) {
  const keys = {};
  const mouse = { x: 640, y: 360, inside: false, down: false };

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  const pressed = {}; // edge-triggered keys, consumed by the game each frame
  window.addEventListener('keydown', (event) => {
    const name = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (!keys[name]) pressed[name] = true;
    keys[name] = true;
  });
  window.addEventListener('keyup', (event) => {
    keys[event.key.length === 1 ? event.key.toLowerCase() : event.key] = false;
  });
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.inside = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse.down = true;
    if (event.button === 0) pressed['mousedash'] = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  function axis() {
    let x = 0;
    let y = 0;
    if (keys['a'] || keys['ArrowLeft']) x -= 1;
    if (keys['d'] || keys['ArrowRight']) x += 1;
    if (keys['w'] || keys['ArrowUp']) y -= 1;
    if (keys['s'] || keys['ArrowDown']) y += 1;
    return { x, y };
  }

  function steerVector(shipX, shipY) {
    // Mouse steering: when the pointer is inside the canvas and no keys are
    // held, drift toward the pointer; keyboard always wins.
    const k = axis();
    if (k.x !== 0 || k.y !== 0) return k;
    if (!mouse.inside) return { x: 0, y: 0 };
    const dx = mouse.x - shipX;
    const dy = mouse.y - shipY;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) return { x: 0, y: 0 };
    return { x: dx / dist, y: dy / dist, strength: Math.min(1, dist / 160) };
  }

  return {
    keys,
    mouse,
    axis,
    steerVector,
    dashPressed() {
      return pressed[' '] || pressed['mousedash'] || false;
    },
    consume(name) {
      const hit = !!pressed[name];
      pressed[name] = false;
      return hit;
    },
    clearPressed() {
      for (const k of Object.keys(pressed)) pressed[k] = false;
    },
  };
}
