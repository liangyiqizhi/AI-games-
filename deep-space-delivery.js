const area = document.getElementById('gameArea');
area.innerHTML = '<div class="maze-layout"><div id="mazeBoard" class="maze-board" role="grid" aria-label="深空快递迷宫"></div><aside class="maze-help"><strong>配送清单</strong><br><span id="cargoCount">货物：0/3</span><br><br>先收齐三件货物，再前往绿色出口。剩余时间归零前完成配送！</aside></div>';

const map = [
  '111111111111',
  '100000000001',
  '101110111101',
  '100010000001',
  '111010111101',
  '100000000101',
  '101111110101',
  '100000100001',
  '101110000101',
  '111111111111'
];
const exit = { x: 10, y: 8 };
let player;
let packages;
let elapsed;
let finished;
let lastMove = 0;
let lastTime = 0;

function render() {
  const board = document.getElementById('mazeBoard');
  let html = '';
  for (let y = 0; y < map.length; y++) {
    for (let x = 0; x < map[y].length; x++) {
      const wall = map[y][x] === '1';
      const hasPackage = packages.some(item => item.x === x && item.y === y);
      const isPlayer = player.x === x && player.y === y;
      const isExit = exit.x === x && exit.y === y;
      const type = isPlayer ? 'player' : hasPackage ? 'package' : isExit ? 'exit' : wall ? 'wall' : '';
      const icon = isPlayer ? '✦' : hasPackage ? '◆' : isExit ? '◎' : '';
      html += `<div class="maze-cell ${type}" role="gridcell" aria-label="${isPlayer ? '飞船' : hasPackage ? '货物' : isExit ? '出口' : wall ? '墙壁' : '通道'}">${icon}</div>`;
    }
  }
  board.innerHTML = html;
  document.getElementById('cargoCount').textContent = `货物：${3 - packages.length}/3`;
  updateStats();
}

function updateStats() {
  document.getElementById('gameStats').innerHTML = [
    ['货物', `${3 - packages.length}/3`],
    ['剩余时间', `${Math.max(0, Math.ceil(90 - elapsed))} 秒`]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');
}

function finishDelivery(delivered) {
  if (finished) return;
  finished = true;
  const elapsedSeconds = Math.ceil(elapsed);
  const remainingSeconds = Math.max(0, 90 - elapsedSeconds);
  const score = delivered ? 1000 + remainingSeconds : 0;
  const summary = delivered
    ? `配送成功 · 用时 ${elapsedSeconds} 秒 · 剩余 ${remainingSeconds} 秒`
    : `配送超时 · 尚缺 ${packages.length} 件货物`;
  document.getElementById('gameMessage').textContent = delivered
    ? `配送成功！用了 ${elapsedSeconds} 秒。`
    : '配送时间耗尽！重新开始再试一次。';
  window.recordMiniGameResult(score, summary);
}

function move(dx, dy) {
  if (finished) return;
  const x = player.x + dx;
  const y = player.y + dy;
  if (map[y]?.[x] !== '0') return;
  player.x = x;
  player.y = y;

  const found = packages.findIndex(item => item.x === x && item.y === y);
  if (found >= 0) {
    packages.splice(found, 1);
    document.getElementById('gameMessage').textContent = '货物已装载，继续寻找剩余包裹。';
  }
  if (exit.x === x && exit.y === y) {
    if (packages.length === 0) {
      finishDelivery(true);
    } else {
      document.getElementById('gameMessage').textContent = `出口已定位，还差 ${packages.length} 件货物。`;
    }
  }
  render();
}

function resetGame() {
  player = { x: 1, y: 1 };
  packages = [{ x: 10, y: 1 }, { x: 2, y: 5 }, { x: 6, y: 8 }];
  elapsed = 0;
  finished = false;
  lastMove = 0;
  document.getElementById('gameMessage').textContent = '收到配送委托，出发吧！';
  render();
  lastTime = performance.now();
}

function loop(timestamp) {
  const dt = Math.min(.05, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  if (!finished) {
    elapsed += dt;
    if (elapsed >= 90) {
      finishDelivery(false);
    }
    updateStats();
  }
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', event => {
  const directions = {
    ArrowUp: [0, -1], w: [0, -1],
    ArrowDown: [0, 1], s: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0]
  };
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (!directions[key]) return;
  event.preventDefault();
  const now = performance.now();
  if (now - lastMove < 115) return;
  lastMove = now;
  move(...directions[key]);
});

window.restartMiniGame = resetGame;
resetGame();
requestAnimationFrame(loop);
