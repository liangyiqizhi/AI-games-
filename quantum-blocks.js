const area = document.getElementById('gameArea');
area.innerHTML = '<div><canvas id="blocksCanvas" class="game-canvas" width="300" height="600" aria-label="量子方块棋盘"></canvas><div class="action-row"><button class="game-button" data-action="left">←</button><button class="game-button" data-action="rotate">旋转</button><button class="game-button" data-action="right">→</button><button class="game-button" data-action="drop">落下</button></div></div>';
const canvas = document.getElementById('blocksCanvas');
const ctx = canvas.getContext('2d');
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
let active;
let lastTime = 0;

function updateStats() {
  document.getElementById('gameStats').innerHTML = [
    ['分数', score], ['消行', cleared], ['等级', level]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');
}

function spawnPiece() {
  const piece = pieces[Math.floor(Math.random() * pieces.length)];
  current = {
    shape: piece.shape.map(row => row.slice()),
    color: piece.color,
    x: Math.floor(cols / 2) - Math.ceil(piece.shape[0].length / 2),
    y: 0
  };
  if (collides(current.x, current.y, current.shape)) {
    active = false;
    const summary = `消除 ${cleared} 行 · 等级 ${level}`;
    document.getElementById('gameMessage').textContent = `方块堆叠到顶！最终得分 ${score}。`;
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
  const rotated = current.shape[0].map((_, index) =>
    current.shape.map(row => row[index]).reverse()
  );
  if (!collides(current.x, current.y, rotated)) current.shape = rotated;
}

function lockPiece() {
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
    score += [0, 100, 300, 500, 800][lines] * level;
    level = Math.floor(cleared / 10) + 1;
    document.getElementById('gameMessage').textContent = `${lines} 行消除！`;
  }
  updateStats();
  spawnPiece();
}

function moveDown() {
  if (!collides(current.x, current.y + 1, current.shape)) {
    current.y++;
  } else {
    lockPiece();
  }
}

function hardDrop() {
  if (!active) return;
  while (!collides(current.x, current.y + 1, current.shape)) {
    current.y++;
    score += 2;
  }
  lockPiece();
  updateStats();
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
  if (current) current.shape.forEach((row, y) => row.forEach((value, x) => {
    if (value && current.y + y >= 0) drawBlock(current.x + x, current.y + y, current.color);
  }));
}

function loop(timestamp) {
  const dt = Math.min(.05, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  if (active) {
    dropTimer += dt;
    if (dropTimer > Math.max(.12, .72 - (level - 1) * .055)) {
      moveDown();
      dropTimer = 0;
    }
  }
  draw();
  requestAnimationFrame(loop);
}

function moveHorizontal(direction) {
  if (active && !collides(current.x + direction, current.y, current.shape)) current.x += direction;
}

function resetGame() {
  board = Array.from({ length: rows }, () => Array(cols).fill(0));
  score = 0;
  cleared = 0;
  level = 1;
  dropTimer = 0;
  active = true;
  document.getElementById('gameMessage').textContent = '完成整行即可消除，空格可以快速落下。';
  updateStats();
  spawnPiece();
  lastTime = performance.now();
}

document.addEventListener('keydown', event => {
  if (!active) return;
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(event.key)) event.preventDefault();
  if (event.key === 'ArrowLeft') moveHorizontal(-1);
  else if (event.key === 'ArrowRight') moveHorizontal(1);
  else if (event.key === 'ArrowDown') { moveDown(); score++; updateStats(); }
  else if (event.key === 'ArrowUp') rotatePiece();
  else if (event.key === ' ') hardDrop();
});
area.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'left') moveHorizontal(-1);
  if (action === 'right') moveHorizontal(1);
  if (action === 'rotate' && active) rotatePiece();
  if (action === 'drop') hardDrop();
});

window.restartMiniGame = resetGame;
resetGame();
requestAnimationFrame(loop);
