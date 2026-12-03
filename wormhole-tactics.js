const area = document.getElementById('gameArea');
const size = 7;
let walls = new Set();
let player;
let enemies;
let guarding;
let actionPoints;
let playerTurns;
let difficulty = 1;
let finished;

function isAdjacent(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

function key(point) {
  return `${point.x},${point.y}`;
}

function openNeighbors(point) {
  return [
    { x: point.x + 1, y: point.y },
    { x: point.x - 1, y: point.y },
    { x: point.x, y: point.y + 1 },
    { x: point.x, y: point.y - 1 }
  ].filter(next => next.x >= 0 && next.x < size && next.y >= 0 && next.y < size && !walls.has(key(next)));
}

function distancesFrom(origin) {
  const queue = [origin];
  const distances = new Map([[key(origin), 0]]);
  for (let index = 0; index < queue.length; index++) {
    const point = queue[index];
    for (const next of openNeighbors(point)) {
      if (distances.has(key(next))) continue;
      distances.set(key(next), distances.get(key(point)) + 1);
      queue.push(next);
    }
  }
  return distances;
}

function connectedAfterWall(candidate) {
  walls.add(key(candidate));
  const reachable = distancesFrom(player);
  const openCount = size * size - walls.size;
  if (reachable.size === openCount) return true;
  walls.delete(key(candidate));
  return false;
}

function createMap() {
  walls = new Set();
  const candidates = [];
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      if (x === player.x && y === player.y) continue;
      candidates.push({ x, y });
    }
  }
  for (let index = candidates.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [candidates[index], candidates[swap]] = [candidates[swap], candidates[index]];
  }
  const wallCount = 4 + Math.floor(Math.random() * 5);
  for (const candidate of candidates) {
    if (walls.size >= wallCount) break;
    connectedAfterWall(candidate);
  }

  const available = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const point = { x, y };
      if (!walls.has(key(point)) && !(x === player.x && y === player.y)) available.push(point);
    }
  }
  for (let index = available.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [available[index], available[swap]] = [available[swap], available[index]];
  }
  const enemyCount = 4 + (difficulty - 1) * 2;
  enemies = available.slice(0, enemyCount).map((point, index) => ({
    ...point,
    hp: difficulty > 1 ? 3 : 2,
    type: index % 3 === 0 ? 'ranged' : 'melee',
    moved: false
  }));
}

function render() {
  document.getElementById('gameStats').innerHTML = [
    ['我方生命', `${player.hp}/${player.maxHp}`],
    ['敌军', enemies.length],
    ['行动点', `${actionPoints}/2`],
    ['回合', playerTurns]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');

  const enemyAt = new Map(enemies.map(enemy => [key(enemy), enemy]));
  let html = `<label class="tactics-difficulty">任务难度 <select id="tacticsDifficulty" aria-label="任务难度"><option value="1" ${difficulty === 1 ? 'selected' : ''}>巡航</option><option value="2" ${difficulty === 2 ? 'selected' : ''}>警戒</option><option value="3" ${difficulty === 3 ? 'selected' : ''}>噩梦</option></select></label><div class="tactical-grid" role="grid" aria-label="虫洞棋局随机战场">`;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const point = { x, y };
      const enemy = enemyAt.get(key(point));
      const isPlayer = player.x === x && player.y === y;
      const wall = walls.has(key(point));
      const icon = isPlayer ? '✦' : enemy ? `${enemy.type === 'ranged' ? '⌁' : '☄'}${enemy.hp}` : wall ? '▪' : '';
      const className = isPlayer ? 'player-cell' : enemy ? `enemy-cell ${enemy.type}${enemy.moved ? ' enemy-arrive' : ''}` : wall ? 'wall-cell' : '';
      const label = isPlayer ? `玩家，生命 ${player.hp}` : enemy ? `${enemy.type === 'ranged' ? '远程' : '近战'}敌人，生命 ${enemy.hp}` : wall ? '障碍' : '空地';
      html += `<button class="tactical-cell ${className}" data-x="${x}" data-y="${y}" aria-label="${label}">${icon}</button>`;
    }
  }
  html += `</div><div class="action-row"><button class="game-button" id="dashAction" ${finished || actionPoints < 1 ? 'disabled' : ''}>闪现冲刺 · 1点</button><button class="game-button" id="guardAction" ${finished || actionPoints < 1 ? 'disabled' : ''}>坚守防御 · 1点</button></div>`;
  area.innerHTML = html;
  area.querySelectorAll('.tactical-cell').forEach(cell => cell.addEventListener('click', () => act(Number(cell.dataset.x), Number(cell.dataset.y))));
  document.getElementById('guardAction').addEventListener('click', guard);
  document.getElementById('dashAction').addEventListener('click', dash);
  document.getElementById('tacticsDifficulty').addEventListener('change', event => {
    difficulty = Number(event.target.value);
    resetGame();
  });
}

function report(text) {
  document.getElementById('gameMessage').textContent = text;
}

function finish(won) {
  if (finished) return;
  finished = true;
  const defeated = 4 + (difficulty - 1) * 2 - enemies.length;
  const score = won
    ? Math.max(0, 1000 - playerTurns * 40) + player.hp * 100
    : Math.max(0, defeated) * 100 + Math.max(0, player.hp) * 10;
  const summary = won
    ? `战斗胜利 · ${playerTurns} 回合 · 剩余生命 ${player.hp}`
    : `任务失败 · 击败 ${defeated} · ${playerTurns} 回合`;
  report(won ? '战场肃清，虫洞航线安全了！' : '小队失去战斗能力，任务失败。');
  window.recordMiniGameResult(score, summary);
  render();
}

function hasClearShot(a, b) {
  if (a.x !== b.x && a.y !== b.y) return false;
  const dx = Math.sign(b.x - a.x);
  const dy = Math.sign(b.y - a.y);
  let point = { x: a.x + dx, y: a.y + dy };
  while (point.x !== b.x || point.y !== b.y) {
    if (walls.has(key(point))) return false;
    point = { x: point.x + dx, y: point.y + dy };
  }
  return true;
}

function enemyTurn() {
  playerTurns++;
  for (const enemy of enemies) {
    enemy.moved = false;
    const distance = Math.abs(enemy.x - player.x) + Math.abs(enemy.y - player.y);
    const rangedShot = enemy.type === 'ranged' && distance <= 3 && hasClearShot(enemy, player);
    if (isAdjacent(enemy, player) || rangedShot) {
      if (guarding) guarding = false;
      else player.hp -= 1;
      if (player.hp <= 0) {
        finish(false);
        return;
      }
      continue;
    }

    const distances = distancesFrom(player);
    const options = openNeighbors(enemy).filter(point =>
      !(point.x === player.x && point.y === player.y) &&
      !enemies.some(other => other !== enemy && other.x === point.x && other.y === point.y)
    );
    if (enemy.type === 'ranged' && distance <= 2) {
      options.sort((a, b) => {
        const da = Math.abs(a.x - player.x) + Math.abs(a.y - player.y);
        const db = Math.abs(b.x - player.x) + Math.abs(b.y - player.y);
        return db - da;
      });
    } else {
      options.sort((a, b) => distances.get(key(a)) - distances.get(key(b)));
    }
    if (options.length) {
      if (options.length > 1 && Math.random() < .1) options.reverse();
      const bestDistance = distances.get(key(options[0]));
      const choices = options.filter(point => distances.get(key(point)) === bestDistance);
      const destination = choices[Math.floor(Math.random() * choices.length)];
      enemy.x = destination.x;
      enemy.y = destination.y;
      enemy.moved = true;
    }
  }
}

function spendAction(message) {
  actionPoints--;
  if (enemies.length === 0) {
    finish(true);
    return;
  }
  if (actionPoints === 0) {
    enemyTurn();
    if (finished) return;
    actionPoints = 2;
    guarding = false;
  }
  report(message);
  render();
}

function act(x, y) {
  if (finished || ArcadeCommon.Pause.isPaused() || actionPoints < 1) return;
  const enemy = enemies.find(item => item.x === x && item.y === y);
  if (enemy) {
    if (!isAdjacent(player, enemy)) {
      report('只能攻击相邻敌人。');
      return;
    }
    enemy.hp--;
    ArcadeCommon.Fx.playTone(160, .08, 'triangle');
    if (enemy.hp <= 0) enemies = enemies.filter(item => item !== enemy);
    ArcadeCommon.Fx.playTone(160, .08, 'triangle');
    spendAction(enemy.hp <= 0 ? '命中！还可以继续行动。' : '敌人受伤了，还可以继续行动。');
    return;
  }
  if (Math.abs(x - player.x) + Math.abs(y - player.y) !== 1 || walls.has(`${x},${y}`)) {
    report('每次移动消耗 1 点行动力；障碍无法通过。');
    return;
  }
  player.x = x;
  player.y = y;
  ArcadeCommon.Fx.playTone(420, .045, 'sine');
  spendAction('完成移动。行动点耗尽后敌军才会行动。');
}

function dash() {
  if (finished || ArcadeCommon.Pause.isPaused() || actionPoints < 1) return;
  const target = enemies
    .map(enemy => ({ enemy, distance: Math.abs(enemy.x - player.x) + Math.abs(enemy.y - player.y) }))
    .sort((a, b) => a.distance - b.distance)[0];
  if (!target) return;
  const options = openNeighbors(player)
    .filter(point => !enemies.some(enemy => enemy.x === point.x && enemy.y === point.y))
    .flatMap(first => openNeighbors(first)
      .filter(second => !(second.x === player.x && second.y === player.y) && !enemies.some(enemy => enemy.x === second.x && enemy.y === second.y))
      .map(second => ({ first, second })))
    .sort((a, b) =>
      Math.abs(a.second.x - target.enemy.x) + Math.abs(a.second.y - target.enemy.y) -
      (Math.abs(b.second.x - target.enemy.x) + Math.abs(b.second.y - target.enemy.y))
    );
  if (!options.length) {
    report('周围没有可冲刺的路线。');
    return;
  }
  player.x = options[0].second.x;
  player.y = options[0].second.y;
  ArcadeCommon.Fx.playTone(610, .1, 'triangle');
  spendAction('闪现冲刺完成。');
}

function guard() {
  if (finished || ArcadeCommon.Pause.isPaused() || actionPoints < 1) return;
  guarding = true;
  ArcadeCommon.Fx.playTone(300, .1, 'sine');
  spendAction('防御已准备，可抵挡敌军下一次命中。');
}

function resetGame() {
  player = { x: 3, y: 3, hp: 8, maxHp: 8 };
  guarding = false;
  actionPoints = 2;
  playerTurns = 0;
  finished = false;
  createMap();
  report('地图与敌军每局随机生成。每回合有 2 点行动力；近战攻击、移动和冲刺各消耗 1 点。');
  render();
}

window.restartMiniGame = resetGame;
resetGame();
