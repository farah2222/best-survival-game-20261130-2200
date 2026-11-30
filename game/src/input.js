// Emberfall Wilds — keyboard and mouse. Keys are stored lowercased;
// mouse coordinates are in canvas pixels (the canvas is fixed at 1280x800).
const Input = {
  keys: {},
  mouse: { x: 0, y: 0, down: false },
  clickQueue: [],

  init(canvas, G) {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      Input.keys[k] = true;
      AudioSys.init();
      AudioSys.resume();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      Main.onKey(G, k, e);
    });
    window.addEventListener('keyup', (e) => {
      Input.keys[e.key.toLowerCase()] = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      Input.mouse.x = (e.clientX - r.left) * (1280 / r.width);
      Input.mouse.y = (e.clientY - r.top) * (800 / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      AudioSys.init();
      AudioSys.resume();
      Input.mouse.down = true;
      const r = canvas.getBoundingClientRect();
      Input.mouse.x = (e.clientX - r.left) * (1280 / r.width);
      Input.mouse.y = (e.clientY - r.top) * (800 / r.height);
      Input.clickQueue.push({ x: Input.mouse.x, y: Input.mouse.y });
    });
    window.addEventListener('mouseup', () => {
      Input.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },
};
