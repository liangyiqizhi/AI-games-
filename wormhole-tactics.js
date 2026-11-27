const area = document.getElementById('gameArea');
const size = 7;
const walls = new Set(['2,2', '4,2', '2,4', '4,4']);
let player;
let enemies;
let guarding;
let finished;

function isAdjacent(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

function render() {
  document.getElementById('gameStats').innerHTML = [
    ['我方生命', `${player.hp}/${player.maxHp}`],
    ['敌军', enemies.length],
    ['战术', guarding ? '防御就绪' : '等待行动']
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');

  const enemyAt = new Map(enemies.map(enemy => [`${enemy.x},${enemy.y}`, enemy]));
  let html = '<div>';
  html += '<div class="tactical-grid" role="grid" aria-label="虫洞棋局战场">';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const key = `${x},${y}`;
      const enemy = enemyAt.get(key);
      const isPlayer = player.x === x && player.y === y;
      const wall = walls.has(key);
      const icon = isPlayer ? '✦' : enemy ? `☄${enemy.hp}` : wall ? '▪' : '';
      const className = isPlayer ? 'player-cell' : enemy ? 'enemy-cell' : wall ? 'wall-cell' : '';
      const label = isPlayer ? `玩家，生命 ${player.hp}` : enemy ? `敌人，生命 ${enemy.hp}` : wall ? '障碍' : '空地';
      html += `<button class="tactical-cell ${className}" data-x="${x}" data-y="${y}" aria-label="${label}">${icon}</button>`;
    }
  }
  html += `</div><div class="action-row"><button class="game-button" id="guardAction" ${finished ? 'disabled' : ''}>坚守防御</button></div></div>`;
  area.innerHTML = html;
  area.querySelectorAll('.tactical-cell').forEach(cell => cell.addEventListener('click', () => act(Number(cell.dataset.x), Number(cell.dataset.y))));
  document.getElementById('guardAction').addEventListener('click', guard);
}

function report(text) {
  document.getElementById('gameMessage').textContent = text;
}

function finish(won) {
  if (finished) return;
  finished = true;
  const defeated = 4 - enemies.length;
  const score = won
    ? 1000 + player.hp * 100
    : Math.max(0, defeated) * 100 + Math.max(0, player.hp) * 10;
  const summary = won
    ? `战斗胜利 · 剩余生命 ${player.hp}`
    : `任务失败 · 击败 ${defeated}/4`;
  report(won ? '战场肃清，虫洞航线安全了！' : '小队失去战斗能力，任务失败。');
  window.recordMiniGameResult(score, summary);
  render();
}

function enemyTurn() {
  for (const enemy of enemies) {
    if (isAdjacent(enemy, player)) {
      player.hp -= guarding ? 0 : 1;
      guarding = false;
      if (player.hp <= 0) {
        finish(false);
        return;
      }
      continue;
    }

    const options = [
      { x: enemy.x + 1, y: enemy.y },
      { x: enemy.x - 1, y: enemy.y },
      { x: enemy.x, y: enemy.y + 1 },
      { x: enemy.x, y: enemy.y - 1 }
    ].filter(point =>
      point.x >= 0 && point.x < size &&
      point.y >= 0 && point.y < size &&
      !walls.has(`${point.x},${point.y}`) &&
      !(point.x === player.x && point.y === player.y) &&
      !enemies.some(other => other !== enemy && other.x === point.x && other.y === point.y)
    );
    options.sort((a, b) =>
      Math.abs(a.x - player.x) + Math.abs(a.y - player.y) -
      (Math.abs(b.x - player.x) + Math.abs(b.y - player.y))
    );
    if (options.length) {
      enemy.x = options[0].x;
      enemy.y = options[0].y;
    }
  }
}

function endTurn(message) {
  if (enemies.length === 0) {
    finish(true);
    return;
  }
  enemyTurn();
  if (finished) return;
  guarding = false;
  report(message);
  render();
}

function act(x, y) {
  if (finished) return;
  const enemy = enemies.find(item => item.x === x && item.y === y);
  if (enemy) {
    if (!isAdjacent(player, enemy)) {
      report('只能攻击相邻敌人。');
      return;
    }
    enemy.hp--;
    if (enemy.hp <= 0) enemies = enemies.filter(item => item !== enemy);
    endTurn(enemy.hp <= 0 ? '命中！敌军回合。' : '敌人受伤了，敌军回合。');
    return;
  }
  if (Math.abs(x - player.x) + Math.abs(y - player.y) !== 1 || walls.has(`${x},${y}`)) {
    report('每回合移动一格，障碍无法通过。');
    return;
  }
  player.x = x;
  player.y = y;
  endTurn('完成移动，敌军正在逼近。');
}

function guard() {
  if (finished) return;
  guarding = true;
  endTurn('进入防御姿态，抵挡了本回合的首次攻击。');
}

function resetGame() {
  player = { x: 3, y: 3, hp: 8, maxHp: 8 };
  enemies = [
    { x: 1, y: 1, hp: 2 },
    { x: 5, y: 1, hp: 2 },
    { x: 1, y: 5, hp: 2 },
    { x: 5, y: 5, hp: 2 }
  ];
  guarding = false;
  finished = false;
  report('移动或攻击都会结束你的回合；敌人会随后行动。');
  render();
}

window.restartMiniGame = resetGame;
resetGame();
