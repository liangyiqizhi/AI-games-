const area = document.getElementById('gameArea');
area.innerHTML = '<div class="maze-layout"><div id="mazeBoard" class="maze-board" role="grid" aria-label="深空快递随机迷宫"></div><aside class="maze-help"><strong>配送清单</strong><br><span id="cargoCount">货物：0/3</span><br><span id="mazeTimeLimit"></span><br><br>先收齐三件货物，再前往绿色出口。小心巡逻无人机与传送门。</aside></div>';

const cols = 15;
const rows = 11;
const start = { x: 1, y: 1 };
let map;
let exit;
let packages;
let portals;
let drone;
let player;
let elapsed;
let timeLimit;
let finished;
let lastMove = 0;
let droneTimer = 0;
let cells = [];

function cellKey(point) {
  return `${point.x},${point.y}`;
}

function neighbors(point) {
  return [
    { x: point.x + 1, y: point.y },
    { x: point.x - 1, y: point.y },
    { x: point.x, y: point.y + 1 },
    { x: point.x, y: point.y - 1 }
  ].filter(next => next.x >= 0 && next.x < cols && next.y >= 0 && next.y < rows && map[next.y][next.x] === '0');
}

function breadthFirstSearch(origin) {
  const queue = [origin];
  const distances = new Map([[cellKey(origin), 0]]);
  for (let index = 0; index < queue.length; index++) {
    const point = queue[index];
    for (const next of neighbors(point)) {
      const key = cellKey(next);
      if (distances.has(key)) continue;
      distances.set(key, distances.get(cellKey(point)) + 1);
      queue.push(next);
    }
  }
  return distances;
}

function shuffle(items) {
  for (let index = items.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [items[index], items[swap]] = [items[swap], items[index]];
  }
  return items;
}

function generateMaze() {
  map = Array.from({ length: rows }, () => Array(cols).fill('1'));
  const stack = [start];
  map[start.y][start.x] = '0';
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = shuffle([
      { x: current.x + 2, y: current.y },
      { x: current.x - 2, y: current.y },
      { x: current.x, y: current.y + 2 },
      { x: current.x, y: current.y - 2 }
    ].filter(next => next.x > 0 && next.x < cols - 1 && next.y > 0 && next.y < rows - 1 && map[next.y][next.x] === '1'));
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const next = options[0];
    map[(current.y + next.y) / 2][(current.x + next.x) / 2] = '0';
    map[next.y][next.x] = '0';
    stack.push(next);
  }

  const reachable = breadthFirstSearch(start);
  const candidates = Array.from(reachable.keys(), key => {
    const [x, y] = key.split(',').map(Number);
    return { x, y };
  }).filter(point => cellKey(point) !== cellKey(start));
  candidates.sort((a, b) => reachable.get(cellKey(b)) - reachable.get(cellKey(a)));
  exit = candidates.shift();
  const cargoPool = shuffle(candidates.filter(point => reachable.get(cellKey(point)) > 2));
  packages = cargoPool.slice(0, 3);
  if (packages.length !== 3) throw new Error('随机迷宫未能放置全部货物');

  const occupied = new Set([cellKey(start), cellKey(exit), ...packages.map(cellKey)]);
  const portalPool = shuffle(candidates.filter(point => !occupied.has(cellKey(point))));
  portals = portalPool.length >= 2 ? portalPool.slice(0, 2) : [];

  timeLimit = Math.ceil(Math.max(45, shortestDeliveryRoute(reachable) * 1.6));
}

function shortestDeliveryRoute(fromStart) {
  const targets = packages.map(point => point);
  let best = Infinity;
  for (const first of targets) {
    for (const second of targets) {
      if (second === first) continue;
      const third = targets.find(point => point !== first && point !== second);
      const order = [start, first, second, third, exit];
      let total = 0;
      for (let index = 1; index < order.length; index++) {
        const distance = index === 1
          ? fromStart.get(cellKey(order[index]))
          : breadthFirstSearch(order[index - 1]).get(cellKey(order[index]));
        total += distance;
      }
      best = Math.min(best, total);
    }
  }
  return best;
}

function ensureBoard() {
  const board = document.getElementById('mazeBoard');
  if (cells.length === cols * rows) return board;
  board.replaceChildren();
  board.style.setProperty('--maze-cols', cols);
  cells = [];
  for (let index = 0; index < cols * rows; index++) {
    const cell = document.createElement('div');
    cell.className = 'maze-cell';
    cell.setAttribute('role', 'gridcell');
    board.appendChild(cell);
    cells.push(cell);
  }
  return board;
}

function render() {
  ensureBoard();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const point = { x, y };
      const index = y * cols + x;
      const cell = cells[index];
      const hasPackage = packages.some(item => item.x === x && item.y === y);
      const isPlayer = player.x === x && player.y === y;
      const isExit = exit.x === x && exit.y === y;
      const isPortal = portals.some(item => item.x === x && item.y === y);
      const isDrone = drone.x === x && drone.y === y;
      const wall = map[y][x] === '1';
      const type = isPlayer ? 'player' : isDrone ? 'drone' : hasPackage ? 'package' : isExit ? 'exit' : isPortal ? 'portal' : wall ? 'wall' : '';
      const icon = isPlayer ? '✦' : isDrone ? '🛸' : hasPackage ? '◆' : isExit ? '◎' : isPortal ? '◉' : '';
      const label = isPlayer ? '飞船' : isDrone ? '巡逻无人机' : hasPackage ? '货物' : isExit ? '出口' : isPortal ? '传送门' : wall ? '墙壁' : '通道';
      cell.className = `maze-cell ${type}`;
      cell.textContent = icon;
      cell.setAttribute('aria-label', label);
    }
  }
  document.getElementById('cargoCount').textContent = `货物：${3 - packages.length}/3`;
  document.getElementById('mazeTimeLimit').textContent = `路线时限：${timeLimit} 秒`;
  updateStats();
}

function updateStats() {
  document.getElementById('gameStats').innerHTML = [
    ['货物', `${3 - packages.length}/3`],
    ['剩余时间', `${Math.max(0, Math.ceil(timeLimit - elapsed))} 秒`]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');
}

function finishDelivery(delivered) {
  if (finished) return;
  finished = true;
  const elapsedSeconds = Math.ceil(elapsed);
  const remainingSeconds = Math.max(0, Math.ceil(timeLimit - elapsed));
  const score = delivered ? 1000 + remainingSeconds : 0;
  const summary = delivered
    ? `配送成功 · 用时 ${elapsedSeconds} 秒 · 剩余 ${remainingSeconds} 秒`
    : `配送超时 · 尚缺 ${packages.length} 件货物`;
  document.getElementById('gameMessage').textContent = delivered
    ? `配送成功！用了 ${elapsedSeconds} 秒。`
    : '配送时间耗尽！重新开始再试一次。';
  window.recordMiniGameResult(score, summary);
}

function teleportPlayer() {
  const portal = portals.find(point => point.x === player.x && point.y === player.y);
  if (!portal) return false;
  const destination = portals.find(point => point !== portal);
  if (!destination) return false;
  player.x = destination.x;
  player.y = destination.y;
  document.getElementById('gameMessage').textContent = '穿过传送门，航线已跃迁。';
  ArcadeCommon.Fx.playTone(520, .12, 'sine');
  return true;
}

function move(dx, dy) {
  if (finished || ArcadeCommon.Pause.isPaused()) return;
  const x = player.x + dx;
  const y = player.y + dy;
  if (map[y]?.[x] !== '0') return;
  player.x = x;
  player.y = y;

  const found = packages.findIndex(item => item.x === x && item.y === y);
  if (found >= 0) {
    packages.splice(found, 1);
    document.getElementById('gameMessage').textContent = '货物已装载，继续寻找剩余包裹。';
    ArcadeCommon.Fx.playTone(720, .08, 'triangle');
  }
  teleportPlayer();
  if (exit.x === player.x && exit.y === player.y) {
    if (packages.length === 0) {
      finishDelivery(true);
    } else {
      document.getElementById('gameMessage').textContent = `出口已定位，还差 ${packages.length} 件货物。`;
    }
  }
  if (player.x === drone.x && player.y === drone.y) {
    elapsed = Math.min(timeLimit, elapsed + 10);
    document.getElementById('gameMessage').textContent = '无人机撞击！配送时限损失 10 秒。';
    drone = { ...findFarthestPoint(player) };
  }
  render();
}

function findFarthestPoint(origin) {
  const distances = breadthFirstSearch(origin);
  const farthest = Array.from(distances.entries()).sort((a, b) => b[1] - a[1])[0][0];
  const [x, y] = farthest.split(',').map(Number);
  return { x, y };
}

function updateDrone(dt) {
  droneTimer -= dt;
  if (droneTimer > 0 || finished) return;
  droneTimer = .58;
  const options = neighbors(drone);
  if (!options.length) return;
  if (Math.abs(drone.x - player.x) + Math.abs(drone.y - player.y) <= 5) {
    const distances = breadthFirstSearch(player);
    options.sort((a, b) => distances.get(cellKey(a)) - distances.get(cellKey(b)));
    if (options.length > 1 && Math.random() < .1) options.reverse();
    drone = options[0];
  } else {
    drone = options[Math.floor(Math.random() * options.length)];
  }
  if (drone.x === player.x && drone.y === player.y) {
    elapsed = Math.min(timeLimit, elapsed + 10);
    document.getElementById('gameMessage').textContent = '巡逻无人机追上了飞船！配送时限损失 10 秒。';
    drone = { ...findFarthestPoint(player) };
  }
  render();
}

function resetGame() {
  generateMaze();
  player = { ...start };
  elapsed = 0;
  finished = false;
  lastMove = 0;
  droneTimer = 1;
  drone = findFarthestPoint(player);
  document.getElementById('gameMessage').textContent = '收到随机配送委托，出发吧！';
  render();
}

function update(dt) {
  if (finished) return;
  elapsed += dt;
  if (elapsed >= timeLimit) {
    finishDelivery(false);
    return;
  }
  updateDrone(dt);
  updateStats();
}

document.addEventListener('keydown', event => {
  const directions = {
    ArrowUp: [0, -1], w: [0, -1],
    ArrowDown: [0, 1], s: [0, 1],
    ArrowLeft: [-1, 0], a: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0]
  };
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (!directions[key] || ArcadeCommon.Pause.isPaused()) return;
  event.preventDefault();
  const now = performance.now();
  if (now - lastMove < 115) return;
  lastMove = now;
  move(...directions[key]);
});

window.restartMiniGame = resetGame;
resetGame();
ArcadeCommon.Loop.start(update, () => {});
