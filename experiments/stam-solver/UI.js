const CONFIG = {
  debug: true,
  showGrid: true,
  useImageBuffer: true,
  numCells: 64
};

function setupUI(onResetCallback) {
  const debugToggle = document.getElementById('debug-toggle');
  const gridToggle = document.getElementById('grid-toggle');
  const imgRenderToggle = document.getElementById('img-render-toggle');
  const numCellsSelect = document.getElementById('num-cells-select');
  const resetBtn = document.getElementById('reset-btn');
  const debugPanel = document.getElementById('debug-panel');

  debugToggle.addEventListener('change', (e) => {
    CONFIG.debug = e.target.checked;
    debugPanel.style.display = CONFIG.debug ? 'block' : 'none';
  });

  gridToggle.addEventListener('change', (e) => {
    CONFIG.showGrid = e.target.checked;
  });

  imgRenderToggle.addEventListener('change', (e) => {
    CONFIG.useImageBuffer = e.target.checked;
  });

  numCellsSelect.addEventListener('change', (e) => {
    CONFIG.numCells = parseInt(e.target.value, 10);
    onResetCallback(); // Re-initialize solver & buffers for new grid size
  });

  resetBtn.addEventListener('click', () => {
    onResetCallback();
  });
}
