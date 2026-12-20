const CONFIG = {
  debug: true,
  showGrid: true,
  showVelocity: false,
  useImageBuffer: true,
  numCells: 64,
  dt: 0.25, // time step
  diffusion: 0.00025, // diffuse component
  iterations: 20,  // linear solve iterations
};

// Cached debug DOM references
let debugEls = {};

function setupUI(onResetCallback) {
  const debugToggle = document.getElementById('debug-toggle');
  const gridToggle = document.getElementById('grid-toggle');
  const velocityToggle = document.getElementById('velocity-toggle');
  const imgRenderToggle = document.getElementById('img-render-toggle');
  const numCellsSelect = document.getElementById('num-cells-select');
  const resetBtn = document.getElementById('reset-btn');

  debugEls = {
    panel: document.getElementById('debug-panel'),
    drawTime: document.getElementById('draw-time'),
    fps: document.getElementById('fps-display'),
    gridRes: document.getElementById('grid-res-display'),
    cellSize: document.getElementById('cell-size-display'),
    renderMode: document.getElementById('render-mode-display')
  };

  // Sync initial UI state with CONFIG
  debugToggle.checked = CONFIG.debug;
  gridToggle.checked = CONFIG.showGrid;
  velocityToggle.checked = CONFIG.showVelocity;
  imgRenderToggle.checked = CONFIG.useImageBuffer;
  numCellsSelect.value = String(CONFIG.numCells);
  syncDebugVisibility();

  debugToggle.addEventListener('change', (e) => {
    CONFIG.debug = e.target.checked;
    syncDebugVisibility();
  });

  gridToggle.addEventListener('change', (e) => {
    CONFIG.showGrid = e.target.checked;
  });

  velocityToggle.addEventListener('change', (e) => {
    CONFIG.showVelocity = e.target.checked;
  });

  imgRenderToggle.addEventListener('change', (e) => {
    CONFIG.useImageBuffer = e.target.checked;
    if (debugEls.renderMode) {
      debugEls.renderMode.innerText = CONFIG.useImageBuffer ? 'ImageData (Uint32)' : 'Direct fillRect';
    }
  });

  numCellsSelect.addEventListener('change', (e) => {
    CONFIG.numCells = parseInt(e.target.value, 10);
    onResetCallback();
  });

  resetBtn.addEventListener('click', () => {
    onResetCallback();
  });
}

const MOUSE = {
  isDown: false,
  button: 0, // 0 = left, 2 = right
  x: 0,
  y: 0,
  prevX: 0,
  prevY: 0
};

function setupCanvasMouse(canvasElement, onInteractCallback) {
  // Prevent right-click context menu on the canvas
  canvasElement.addEventListener('contextmenu', (e) => e.preventDefault());

  canvasElement.addEventListener('mousedown', (e) => {
    MOUSE.isDown = true;
    MOUSE.button = e.button;
    MOUSE.x = e.offsetX;
    MOUSE.y = e.offsetY;
    MOUSE.prevX = e.offsetX;
    MOUSE.prevY = e.offsetY;

    if (onInteractCallback) onInteractCallback(MOUSE);
  });

  canvasElement.addEventListener('mousemove', (e) => {
    if (!MOUSE.isDown) return;
    MOUSE.prevX = MOUSE.x;
    MOUSE.prevY = MOUSE.y;
    MOUSE.x = e.offsetX;
    MOUSE.y = e.offsetY;

    if (onInteractCallback) onInteractCallback(MOUSE);
  });

  window.addEventListener('mouseup', () => {
    MOUSE.isDown = false;
  });
}

function syncDebugVisibility() {
  if (!debugEls.panel) return;
  debugEls.panel.style.display = CONFIG.debug ? 'block' : 'none';
}

// Called from index.js on init/reset to update static simulation metadata
function uiUpdateSimMetadata(numCells, cellSize) {
  if (!debugEls.panel) return;
  if (debugEls.gridRes) debugEls.gridRes.innerText = `${numCells} x ${numCells}`;
  if (debugEls.cellSize) debugEls.cellSize.innerText = cellSize.toFixed(2);
  if (debugEls.renderMode) {
    debugEls.renderMode.innerText = CONFIG.useImageBuffer ? 'ImageData (Uint32)' : 'Direct fillRect';
  }
}

// Called from index.js every 60 frames when CONFIG.debug is true
function uiUpdateDebugStats(avgFrameTimeMs, decimalPlaces = 3) {
  if (!CONFIG.debug || !debugEls.panel) return;

  if (debugEls.drawTime) {
    debugEls.drawTime.innerText = avgFrameTimeMs.toFixed(decimalPlaces);
  }
  if (debugEls.fps) {
    // Frame work time gives theoretical max FPS (capped at display refresh in practice)
    const maxFps = avgFrameTimeMs > 0 ? Math.min(999, Math.round(1000 / avgFrameTimeMs)) : 999;
    debugEls.fps.innerText = `${maxFps} (theoretical max)`;
  }
}
