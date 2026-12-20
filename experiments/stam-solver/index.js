const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const CANVAS_SIZE = canvas.clientWidth; // size of the canvas element (1:1 aspect)
canvas.width = CANVAS_SIZE;
canvas.height = CANVAS_SIZE;

const simCanvas = document.createElement('canvas');
const simCtx = simCanvas.getContext('2d');

let img;
let buf32; // 32 byte buffer for writing the image data
let CELL_SIZE;
let SOLVER;

////////////////////////////////////////////////////////////////
// SIMULATION PARAMETERS
////////////////////////////////////////////////////////////////
const NUM_CELLS = 256; // number of grid cells in one dimension

///////////////////////////////////////////////////////////////
// RUNTIME CONSTANTS/VALUES
///////////////////////////////////////////////////////////////
const debug = true;
let frameCount = 0;
let totalDrawTime = 0;
let animId = null;

///////////////////////////////////////////////////////////////
// UI ELEMENTS
///////////////////////////////////////////////////////////////
const drawTimeSpan = document.getElementById('draw-time');



///////////////////////////////////////////////////////////////
// init
///////////////////////////////////////////////////////////////
function init() {
  if (animId) cancelAnimationFrame(animId);

  const N = CONFIG.numCells;
  CELL_SIZE = CANVAS_SIZE / N;

  SOLVER = new FluidSolver(N, CONFIG.dt, CONFIG.diffusion, CONFIG.iterations);
  SOLVER.makeFakeField();
  SOLVER.p.set(SOLVER.testField);
  SOLVER.makeFakeVelocityField();

  simCanvas.width = N;
  simCanvas.height = N;
  img = simCtx.createImageData(N, N);
  buf32 = new Uint32Array(img.data.buffer);

  frameCount = 0;
  totalDrawTime = 0;

  uiUpdateSimMetadata(N, CELL_SIZE);
  anim();
}

// disable border image smoothing
ctx.imageSmoothingEnabled = false;

///////////////////////////////////////////////////////////////
// MAIN ANIMATION LOOP
///////////////////////////////////////////////////////////////
function anim() {
  const start = CONFIG.debug ? performance.now() : 0;

  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  drawScalarField(SOLVER.p, CONFIG.useImageBuffer);

  if (CONFIG.showVelocity) {
    drawVelocityField(SOLVER.u, SOLVER.v);
  }

  if (CONFIG.showGrid) {
    drawGrid(1, 'rgba(0, 200, 0, 0.2)');
  }

  if (CONFIG.debug) {
    totalDrawTime += performance.now() - start;
    frameCount++;
    if (frameCount >= 60) {
      uiUpdateDebugStats(totalDrawTime / frameCount, 3);
      frameCount = 0;
      totalDrawTime = 0;
    }
  }

  SOLVER.diffuseStep();

  animId = window.requestAnimationFrame(anim);
}

///////////////////////////////////////////////////////////////
// DRAW FUNCTIONS
///////////////////////////////////////////////////////////////
// draws a scalar field in grayscale based on the scalar value of the field
// field (Float32Array): the scalar field to draw
// toImg (boolean): render the field to an image instead of direct rect draw calls
function drawScalarField(field, toImg) {
  const N = CONFIG.numCells;

  for (let i = 1; i <= N; i++) {
    for (let j = 1; j <= N; j++) {
      const cellIndex = SOLVER.IX(i, j);
      // Fast clamp to [0, 255] integer
      const c = Math.max(0, Math.min(255, (field[cellIndex] * 255) | 0));
      const r = c; const g = c; const b = c; const a = 255;

      if (toImg) {
        const pixelIndex = (i - 1) + N * (j - 1);
        // buffer is packed as 0xAABBGGRR
        buf32[pixelIndex] = (a << 24) | (b << 16) | (g << 8) | r;
      } else {
        const dx = (i - 1) * CELL_SIZE;
        const dy = (j - 1) * CELL_SIZE;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fillRect(dx, dy, CELL_SIZE, CELL_SIZE);
      }
    }
  }

  if (toImg) {
    simCtx.putImageData(img, 0, 0);
    ctx.drawImage(simCanvas, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }
}

function drawVelocityField(uField, vField, scale = 500, color = 'rgba(255, 80, 80, 0.8)') {
  const N = CONFIG.numCells;
  // Aim for at most 32 arrows across the canvas so high-res grids stay readable & fast
  const step = Math.max(1, (N / 32) | 0);
  const halfCell = CELL_SIZE * 0.5;

  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();

  for (let j = 1; j <= N; j += step) {
    const cy = (j - 1) * CELL_SIZE + halfCell;
    for (let i = 1; i <= N; i += step) {
      const idx = SOLVER.IX(i, j);
      const u = uField[idx];
      const v = vField[idx];

      // Skip near-zero velocities to save path segments
      if (u * u + v * v < 1e-8) continue;

      const cx = (i - 1) * CELL_SIZE + halfCell;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + u * scale, cy + v * scale);
    }
  }

  ctx.stroke();
}

// debugging function for drawing the grid overlay
function drawGrid(lineWidth, color) {
  ctx.lineWidth = lineWidth || 0.25;
  ctx.strokeStyle = color || 'rgb(256,256,256)';
  ctx.beginPath();

  // const ceil_cell_size = Math.ceil(CELL_SIZE)
  const ceil_cell_size = CELL_SIZE;

  for (let i = 0; i <= CANVAS_SIZE; i += ceil_cell_size) {
    ctx.moveTo(i,0);
    ctx.lineTo(i, CANVAS_SIZE);
  }

  for (let i = 0; i < CANVAS_SIZE; i += ceil_cell_size) {
    ctx.moveTo(0, i);
    ctx.lineTo(CANVAS_SIZE, i);
  }

  ctx.stroke();
}


///////////////////////////////////////////////////////////////
// UI HELPER FUNCTIONS
///////////////////////////////////////////////////////////////
// helper to convert DOM element coords to cell index
// returns cell index
function getCellFromDOMCoordinates(x, y) {
  const N = CONFIG.numCells;
  const i = Math.max(1, Math.min(N, ((x / CELL_SIZE) | 0) + 1));
  const j = Math.max(1, Math.min(N, ((y / CELL_SIZE) | 0) + 1));

  return SOLVER.IX(i, j);
}

function handleCanvasInteraction(mouse) {
  const cellIndex = getCellFromDOMCoordinates(mouse.x, mouse.y);
  const density = SOLVER.p;

  if (mouse.button === 0) {
    // Left click: add density
    density[cellIndex] = Math.min(1.0, density[cellIndex] + 0.5);
  } else if (mouse.button === 2) {
    // Right click: remove density
    density[cellIndex] = Math.max(0.0, density[cellIndex] - 0.5);
  }
}

setupUI(init);
setupCanvasMouse(canvas, handleCanvasInteraction);
init();
