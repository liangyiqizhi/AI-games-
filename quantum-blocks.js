const area = document.getElementById('gameArea');
area.innerHTML = `
  <div class="blocks-layout">
    <canvas id="blocksCanvas" class="game-canvas blocks-board" width="300" height="600" aria-label="量子方块棋盘"></canvas>
    <aside class="blocks-side-panel">
      <div><strong>暂存</strong><canvas id="holdCanvas" width="120" height="90" aria-label="暂存方块"></canvas></div>
      <div><strong>下一个</strong><canvas id="nextCanvas" width="120" height="90" aria-label="下一个方块预览"></canvas></div>
      <button class="game-button" data-action="hold">暂存 / 交换</button>
    </aside>
  </div>
  <div class="action-row blocks-controls">
    <button class="game-button" data-action="left" aria-label="左移">←</button>
    <button class="game-button" data-action="rotate">旋转</button>
    <button class="game-button" data-action="right" aria-label="右移">→</button>
    <button class="game-button" data-action="soft" aria-label="按住软降">按住软降</button>
    <button class="game-button" data-action="drop">硬降</button>
  </div>`;
const canvas = document.getElementById('blocksCanvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextCanvas');
const holdCanvas = document.getElementById('holdCanvas');
const cols = 10;
const rows = 20;
const cell = 30;
const pieces = [
  { shape: [[1, 1, 1, 1]], color: '#78e8ff' },
  { shape: [[1, 1], [1, 1]], color: '#ffd76a' },
  { shape: [[0, 1, 0], [1, 1, 1]], color: '#c4a4ff' },
  { shape: [[1, 0, 0], [1, 1, 1]], color: '#ff9fca' },
  { shape: [[0, 0, 1], [1, 1, 1]], color: '#ffad73' },
  { shape: [[0, 1, 1], [1, 1, 0]], color: '#8ef0c8' },
  { shape: [[1, 1, 0], [0, 1, 1]], color: '#ff7f9f' }
];
let board;
let current;
let score;
let cleared;
let level;
let dropTimer;
let softDropTimer;
let lockTimer;
let active;
let bag;
let nextPiece;
let heldPiece;
let holdUsed;
let combo;
let lastRotated;
const keys = {};

function updateStats() {
  document.getElementById('gameStats').innerHTML = [
    ['分数', score], ['消行', cleared], ['等级', level], ['连击', Math.max(0, combo)]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');
}

function drawPreview(targetCanvas, pieceId) {
  const previewContext = targetCanvas.getContext('2d');
  previewContext.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  previewContext.fillStyle = '#090d27';
  previewContext.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
  if (pieceId === null || pieceId === undefined) return;
  const piece = pieces[pieceId];
  const size = 22;
  const width = piece.shape[0].length * size;
  const height = piece.shape.length * size;
  const offsetX = (targetCanvas.width - width) / 2;
  const offsetY = (targetCanvas.height - height) / 2;
  piece.shape.forEach((row, y) => row.forEach((value, x) => {
    if (!value) return;
    previewContext.fillStyle = piece.color;
    previewContext.fillRect(offsetX + x * size + 1, offsetY + y * size + 1, size - 2, size - 2);
  }));
}

function drawPreviews() {
  drawPreview(nextCanvas, nextPiece);
  drawPreview(holdCanvas, heldPiece);
}

function drawPiece(id, x, y) {
  const piece = pieces[id];
  current.shape.forEach((row, rowIndex) => row.forEach((value, colIndex) => {
    if (!value) return;
    ctx.globalAlpha = .3;
    ctx.strokeStyle = piece.color;
    ctx.lineWidth = 2;
    ctx.strokeRect((x + colIndex) * cell + 4, (y + rowIndex) * cell + 4, cell - 8, cell - 8);
    ctx.globalAlpha = 1;
  }));
}

function takeFromBag() {
  if (bag.length === 0) {
    bag = pieces.map((_, index) => index);
    for (let index = bag.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [bag[index], bag[swap]] = [bag[swap], bag[index]];
    }
  }
  return bag.pop();
}

function createPiece(pieceId) {
  const piece = pieces[pieceId];
  return {
    id: pieceId,
    shape: piece.shape.map(row => row.slice()),
    color: piece.color,
    x: Math.floor(cols / 2) - Math.ceil(piece.shape[0].length / 2),
    y: 0
  };
}

function spawnPiece(resetHold = true) {
  current = createPiece(nextPiece);
  nextPiece = takeFromBag();
  if (resetHold) holdUsed = false;
  drawPreviews();
  if (collides(current.x, current.y, current.shape)) {
    active = false;
    const summary = `消除 ${cleared} 行 · 等级 ${level}`;
    document.getElementById('gameMessage').textContent = `方块堆叠到顶！最终得分 ${score}。`;
    ArcadeCommon.Fx.playTone(90, .28, 'sawtooth');
    window.recordMiniGameResult(score, summary);
  }
}

function collides(x, y, shape) {
  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (!shape[row][col]) continue;
      const nextX = x + col;
      const nextY = y + row;
      if (nextX < 0 || nextX >= cols || nextY >= rows) return true;
      if (nextY >= 0 && board[nextY][nextX]) return true;
    }
  }
  return false;
}

function rotatePiece() {
  if (!active || ArcadeCommon.Pause.isPaused()) return;
  const rotated = current.shape[0].map((_, index) => current.shape.map(row => row[index]).reverse());
  const kicks = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]];
  for (const [dx, dy] of kicks) {
    if (collides(current.x + dx, current.y + dy, rotated)) continue;
    current.x += dx;
    current.y += dy;
    current.shape = rotated;
    lastRotated = true;
    lockTimer = 0;
    ArcadeCommon.Fx.playTone(430, .045, 'sine');
    return;
  }
}

function hasTSpin() {
  if (current.id !== 2 || !lastRotated) return false;
  const pivotX = current.x + 1;
  const pivotY = current.y + 1;
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  return corners.filter(([dx, dy]) => {
    const x = pivotX + dx;
    const y = pivotY + dy;
    return x < 0 || x >= cols || y < 0 || y >= rows || Boolean(board[y]?.[x]);
  }).length >= 3;
}

function lockPiece() {
  const tSpin = hasTSpin();
  current.shape.forEach((row, y) => row.forEach((value, x) => {
    if (value && current.y + y >= 0) board[current.y + y][current.x + x] = current.color;
  }));
  let lines = 0;
  for (let y = rows - 1; y >= 0; y--) {
    if (board[y].every(Boolean)) {
      board.splice(y, 1);
      board.unshift(Array(cols).fill(0));
      lines++;
      y++;
    }
  }
  if (lines) {
    cleared += lines;
    combo++;
    score += (tSpin ? 400 + lines * 200 : [0, 100, 300, 500, 800][lines]) * level;
    if (combo > 0) score += combo * 50 * level;
    level = Math.floor(cleared / 10) + 1;
    document.getElementById('gameMessage').textContent = tSpin
      ? `T-Spin！${lines} 行消除，连击 ${combo + 1}。`
      : `${lines} 行消除！${combo > 0 ? `连击 ${combo + 1}。` : ''}`;
    ArcadeCommon.Fx.playTone(tSpin ? 840 : 620, .12, 'triangle');
  } else {
    combo = -1;
  }
  lastRotated = false;
  lockTimer = 0;
  updateStats();
  spawnPiece();
}

function moveDown(soft = false) {
  if (!active || ArcadeCommon.Pause.isPaused()) return false;
  if (!collides(current.x, current.y + 1, current.shape)) {
    current.y++;
    if (soft) score++;
    lockTimer = 0;
    lastRotated = false;
    return true;
  }
  return false;
}

function hardDrop() {
  if (!active || ArcadeCommon.Pause.isPaused()) return;
  let distance = 0;
  while (!collides(current.x, current.y + 1, current.shape)) {
    current.y++;
    distance++;
  }
  score += distance * 2;
  ArcadeCommon.Fx.playTone(150, .08, 'square');
  lockPiece();
  updateStats();
}

function holdCurrent() {
  if (!active || holdUsed || ArcadeCommon.Pause.isPaused()) return;
  const currentId = current.id;
  ArcadeCommon.Fx.playTone(360, .06, 'triangle');
  if (heldPiece === null) {
    heldPiece = currentId;
    spawnPiece(false);
  } else {
    const swap = heldPiece;
    heldPiece = currentId;
    current = createPiece(swap);
    drawPreviews();
    if (collides(current.x, current.y, current.shape)) {
      active = false;
      window.recordMiniGameResult(score, `消除 ${cleared} 行 · 等级 ${level}`);
    }
  }
  holdUsed = true;
  lastRotated = false;
  lockTimer = 0;
}

function drawBlock(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, 4);
}

function draw() {
  ctx.fillStyle = '#090d27';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(166, 185, 255, .09)';
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, canvas.height); ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(canvas.width, y * cell); ctx.stroke();
  }
  board.forEach((row, y) => row.forEach((color, x) => { if (color) drawBlock(x, y, color); }));
  if (current) {
    let ghostY = current.y;
    while (!collides(current.x, ghostY + 1, current.shape)) ghostY++;
    drawPiece(current.id, current.x, ghostY);
    current.shape.forEach((row, y) => row.forEach((value, x) => {
      if (value && current.y + y >= 0) drawBlock(current.x + x, current.y + y, current.color);
    }));
  }
}

function update(dt) {
  if (!active) return;
  if (keys.ArrowDown) {
    softDropTimer += dt;
    if (softDropTimer >= .06) {
      moveDown(true);
      softDropTimer = 0;
    }
  } else {
    softDropTimer = 0;
  }
  if (collides(current.x, current.y + 1, current.shape)) {
    lockTimer += dt;
    if (lockTimer >= .5) lockPiece();
    return;
  }
  lockTimer = 0;
  dropTimer += dt;
  if (dropTimer > Math.max(.12, .72 - (level - 1) * .055)) {
    moveDown();
    dropTimer = 0;
  }
}

function moveHorizontal(direction) {
  if (active && !ArcadeCommon.Pause.isPaused() && !collides(current.x + direction, current.y, current.shape)) {
    current.x += direction;
    lastRotated = false;
    lockTimer = 0;
  }
}

function resetGame() {
  board = Array.from({ length: rows }, () => Array(cols).fill(0));
  score = 0;
  cleared = 0;
  level = 1;
  dropTimer = 0;
  softDropTimer = 0;
  lockTimer = 0;
  active = true;
  bag = [];
  heldPiece = null;
  holdUsed = false;
  combo = -1;
  lastRotated = false;
  nextPiece = takeFromBag();
  Object.keys(keys).forEach(key => { keys[key] = false; });
  document.getElementById('gameMessage').textContent = '7-bag 保证每 7 块各出现一次；可暂存、预览并微调落点。';
  updateStats();
  spawnPiece();
}

document.addEventListener('keydown', event => {
  if (!active || ArcadeCommon.Pause.isPaused()) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(event.key)) event.preventDefault();
  keys[event.key] = true;
  if (event.repeat) return;
  if (event.key === 'ArrowLeft') moveHorizontal(-1);
  else if (event.key === 'ArrowRight') moveHorizontal(1);
  else if (event.key === 'ArrowUp') rotatePiece();
  else if (event.key === ' ') hardDrop();
  else if (event.key.toLowerCase() === 'c' || event.key.toLowerCase() === 'shift') holdCurrent();
});
document.addEventListener('keyup', event => { keys[event.key] = false; });

area.addEventListener('click', event => {
  if (ArcadeCommon.Pause.isPaused()) return;
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'left') moveHorizontal(-1);
  if (action === 'right') moveHorizontal(1);
  if (action === 'rotate') rotatePiece();
  if (action === 'drop') hardDrop();
  if (action === 'hold') holdCurrent();
});

const softDropButton = area.querySelector('[data-action="soft"]');
softDropButton.addEventListener('pointerdown', event => {
  if (ArcadeCommon.Pause.isPaused()) return;
  event.preventDefault();
  softDropButton.setPointerCapture(event.pointerId);
  ArcadeCommon.Input.pressKey('ArrowDown', 'blocks-soft-drop');
});
const releaseSoftDrop = () => ArcadeCommon.Input.releaseKey('ArrowDown', 'blocks-soft-drop');
softDropButton.addEventListener('pointerup', releaseSoftDrop);
softDropButton.addEventListener('pointercancel', releaseSoftDrop);
softDropButton.addEventListener('lostpointercapture', releaseSoftDrop);

window.restartMiniGame = resetGame;
resetGame();
ArcadeCommon.Loop.start(update, draw);
