const area = document.getElementById('gameArea');
area.innerHTML = `
  <div class="defense-layout">
    <canvas id="defenseCanvas" class="game-canvas" width="800" height="420" aria-label="双路径轨道防线战场"></canvas>
    <div class="tower-type-row" role="group" aria-label="选择炮塔类型">
      <button class="game-button selected" data-tower-type="pierce">穿刺炮 · 50</button>
      <button class="game-button" data-tower-type="scatter">散射炮 · 70</button>
      <button class="game-button" data-tower-type="anchor">引力锚 · 60</button>
    </div>
    <div class="action-row defense-actions">
      <button class="game-button" id="defenseStart">开始敌潮</button>
      <button class="game-button" id="upgradeTower" disabled>升级选中炮塔</button>
      <button class="game-button" id="sellTower" disabled>出售选中炮塔</button>
      <button class="game-button" id="towerPriority" disabled>优先目标：最前</button>
      <button class="game-button" id="repairTower" disabled>修复炮塔 · 20</button>
      <button class="game-button" id="defenseSpeed">速度 ×1</button>
    </div>
    <p class="wave-forecast" id="waveForecast" aria-live="polite"></p>
  </div>`;

const canvas = document.getElementById('defenseCanvas');
const ctx = canvas.getContext('2d');
const pads = [{ x: 180, y: 92 }, { x: 320, y: 92 }, { x: 470, y: 92 }, { x: 620, y: 92 }, { x: 250, y: 328 }, { x: 400, y: 328 }, { x: 550, y: 328 }, { x: 690, y: 328 }];
const routes = [
  [{ x: 40, y: 105 }, { x: 190, y: 105 }, { x: 320, y: 315 }, { x: 470, y: 315 }, { x: 610, y: 130 }, { x: 760, y: 210 }],
  [{ x: 40, y: 315 }, { x: 190, y: 315 }, { x: 320, y: 105 }, { x: 470, y: 105 }, { x: 610, y: 290 }, { x: 760, y: 210 }]
];
const towerTypes = {
  pierce: { name: '穿刺炮', cost: 50, color: '#77e6ff', range: 170, cooldown: 1.05, damage: 3, splash: 0 },
  scatter: { name: '散射炮', cost: 70, color: '#ffd76a', range: 132, cooldown: 1.3, damage: 1, splash: 34 },
  anchor: { name: '引力锚', cost: 60, color: '#c4a4ff', range: 158, cooldown: .82, damage: 1, slow: 1.8, splash: 0 }
};
let towers = [];
let enemies = [];
let shots = [];
let energy = 130;
let baseHealth = 10;
let wave = 1;
let kills = 0;
let remaining = 0;
let spawnTimer = 0;
let prepTime = 0;
let active = true;
let waveRunning = false;
let selectedTowerIndex = -1;
let selectedTowerType = 'pierce';
let gameSpeed = 1;
let lastTime = 0;

function updateStats() {
  document.getElementById('gameStats').innerHTML = [
    ['波次', wave], ['核心耐久', `${baseHealth}/10`], ['能源', energy], ['击破', kills]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');
  updateControls();
}

function setMessage(text) {
  document.getElementById('gameMessage').textContent = text;
}

function updateControls() {
  const tower = towers[selectedTowerIndex];
  document.getElementById('upgradeTower').disabled = !tower || !active || energy < upgradeCost(tower);
  document.getElementById('sellTower').disabled = !tower || !active;
  document.getElementById('towerPriority').disabled = !tower || !active;
  const priorityLabels = { first: '最前', strongest: '最强', nearest: '最近' };
  document.getElementById('towerPriority').textContent = `优先目标：${priorityLabels[tower ? tower.priority : 'first']}`;
  document.getElementById('repairTower').disabled = !tower || tower.health >= 3 || !active || energy < 20;
  const start = document.getElementById('defenseStart');
  start.disabled = !active || waveRunning;
  start.textContent = waveRunning ? '敌潮进行中' : prepTime > 0 ? `提前开始第 ${wave} 波` : `开始第 ${wave} 波`;
  document.getElementById('waveForecast').textContent = wave % 5 === 0
    ? `第 ${wave} 波预告：${7 + wave * 2} 名敌人 · 首领即将摧毁附近炮塔 · ${prepTime > 0 ? `备战 ${Math.ceil(prepTime)} 秒` : '炮塔路径随敌群变化'}`
    : `第 ${wave} 波预告：${7 + wave * 2} 名敌人 · 两条 S 形航道随机来袭 · ${prepTime > 0 ? `备战 ${Math.ceil(prepTime)} 秒` : '部署炮塔后开始'}`;
}

function upgradeCost(tower) {
  return Math.ceil(40 * 1.35 ** (tower.level - 1));
}

function pathLength(route) {
  let length = 0;
  for (let index = 1; index < route.length; index++) {
    length += Math.hypot(route[index].x - route[index - 1].x, route[index].y - route[index - 1].y);
  }
  return length;
}

function startWave() {
  if (!active || waveRunning || ArcadeCommon.Pause.isPaused()) return;
  remaining = 7 + wave * 2;
  spawnTimer = .35;
  prepTime = 0;
  waveRunning = true;
  setMessage(`第 ${wave} 波敌潮正在接近！`);
  updateControls();
}

function finishGame() {
  if (!active) return;
  active = false;
  const score = kills * 100 + wave * 10 + Math.max(0, baseHealth) + Math.floor(energy * .5);
  const summary = `守到第 ${wave} 波 · 击破 ${kills} · 剩余能源 ${energy}`;
  setMessage(`防线失守！${summary}`);
  window.recordMiniGameResult(score, summary);
  updateControls();
}

function resetGame() {
  towers = [];
  enemies = [];
  shots = [];
  energy = 130;
  baseHealth = 10;
  wave = 1;
  kills = 0;
  remaining = 0;
  spawnTimer = 0;
  prepTime = 0;
  active = true;
  waveRunning = false;
  selectedTowerIndex = -1;
  selectedTowerType = 'pierce';
  gameSpeed = 1;
  document.querySelectorAll('[data-tower-type]').forEach(button => button.classList.toggle('selected', button.dataset.towerType === selectedTowerType));
  document.getElementById('defenseSpeed').textContent = '速度 ×1';
  updateStats();
  setMessage('选择炮塔类型并部署；每波间隔 15 秒备战，首领波会攻击炮塔。');
}

function pathPoint(route, distance) {
  let remainingDistance = distance;
  for (let index = 1; index < route.length; index++) {
    const from = route[index - 1];
    const to = route[index];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (remainingDistance <= length) {
      const ratio = remainingDistance / length;
      return { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio };
    }
    remainingDistance -= length;
  }
  return route[route.length - 1];
}

function addEnemy() {
  const isBoss = wave % 5 === 0 && remaining === 7 + wave * 2;
  const type = isBoss ? 'boss' : Math.random() < .18 ? 'swift' : 'regular';
  const hp = isBoss ? 40 + wave * 2 : 2 + Math.floor(wave / 3) + (type === 'swift' ? -1 : 0);
  const routeIndex = Math.random() < .5 ? 0 : 1;
  const route = routes[routeIndex];
  enemies.push({
    x: route[0].x,
    y: route[0].y,
    route,
    routeIndex,
    progress: 0,
    hp,
    maxHp: hp,
    speed: isBoss ? 24 + Math.min(wave, 20) : type === 'swift' ? 54 + Math.min(wave, 25) : 34 + Math.min(wave * 2, 35),
    r: isBoss ? 22 : type === 'swift' ? 9 : 12,
    type,
    isBoss,
    slow: 0,
    siegeTimer: 0
  });
}

function targetEnemy(tower) {
  const candidates = enemies.filter(enemy => Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= tower.range);
  if (tower.priority === 'strongest') return candidates.sort((a, b) => b.hp - a.hp)[0];
  if (tower.priority === 'nearest') return candidates.sort((a, b) => Math.hypot(a.x - tower.x, a.y - tower.y) - Math.hypot(b.x - tower.x, b.y - tower.y))[0];
  return candidates.sort((a, b) => b.progress - a.progress)[0];
}

function update(dt) {
  if (!active) return;
  if (prepTime > 0 && !waveRunning) {
    prepTime -= dt;
    if (prepTime <= 0) startWave();
  }
  if (!waveRunning) {
    updateStats();
    return;
  }
  if (remaining > 0) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      addEnemy();
      remaining--;
      spawnTimer = Math.max(.38, .95 - wave * .025);
    }
  }

  for (const enemy of enemies) {
    enemy.slow = Math.max(0, enemy.slow - dt);
    enemy.progress += enemy.speed * (enemy.slow > 0 ? .45 : 1) * dt;
    const position = pathPoint(enemy.route, enemy.progress);
    enemy.x = position.x;
    enemy.y = position.y;
    if (enemy.progress >= pathLength(enemy.route)) {
      enemy.leaked = true;
      baseHealth--;
      if (baseHealth <= 0) {
        finishGame();
        return;
      }
    }
    if (enemy.isBoss) {
      enemy.siegeTimer -= dt;
      if (enemy.siegeTimer <= 0) {
        const target = towers.find(tower => tower && Math.hypot(tower.x - enemy.x, tower.y - enemy.y) < 52);
        if (target) {
          target.health--;
          enemy.siegeTimer = 1.2;
          ArcadeCommon.Fx.playTone(100, .1, 'sawtooth');
          if (target.health <= 0) {
            const towerIndex = towers.indexOf(target);
            towers[towerIndex] = null;
            if (towerIndex === selectedTowerIndex) selectedTowerIndex = -1;
            setMessage('首领摧毁了一座炮塔！可在备战期重新部署。');
          }
        }
      }
    }
  }
  enemies = enemies.filter(enemy => !enemy.leaked);

  for (const tower of towers) {
    if (!tower) continue;
    tower.cooldown -= dt;
    if (tower.cooldown > 0) continue;
    const target = targetEnemy(tower);
    if (!target) continue;
    const angle = Math.atan2(target.y - tower.y, target.x - tower.x);
    const type = towerTypes[tower.type];
    shots.push({
      x: tower.x,
      y: tower.y,
      vx: Math.cos(angle) * 300,
      vy: Math.sin(angle) * 300,
      damage: type.damage * tower.level,
      type: tower.type,
      splash: type.splash,
      slow: type.slow || 0
    });
    tower.cooldown = Math.max(.28, type.cooldown / (1 + (tower.level - 1) * .06));
  }

  for (const shot of shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  shots = shots.filter(shot => shot.x < 810 && shot.x > -10 && shot.y > -10 && shot.y < 430);
  for (let i = shots.length - 1; i >= 0; i--) {
    const enemy = enemies.find(candidate => Math.hypot(candidate.x - shots[i].x, candidate.y - shots[i].y) < candidate.r + 6);
    if (!enemy) continue;
    enemy.hp -= shots[i].damage;
    if (shots[i].slow) enemy.slow = Math.max(enemy.slow, shots[i].slow);
    if (shots[i].splash) {
      for (const nearby of enemies) {
        if (nearby !== enemy && Math.hypot(nearby.x - enemy.x, nearby.y - enemy.y) < shots[i].splash) nearby.hp -= shots[i].damage;
      }
    }
    shots.splice(i, 1);
    const defeated = enemies.filter(target => target.hp <= 0);
    if (defeated.length) {
      enemies = enemies.filter(target => {
        if (target.hp > 0) return true;
        kills++;
        energy += target.isBoss ? 55 : 9;
        ArcadeCommon.Fx.playTone(target.isBoss ? 170 : 350, target.isBoss ? .24 : .04, 'triangle');
        return false;
      });
    }
  }

  if (remaining === 0 && enemies.length === 0) {
    waveRunning = false;
    wave++;
    energy += 25;
    prepTime = 15;
    setMessage(`敌潮清除！获得 25 能源，下一波 ${wave} 将在 15 秒后到来。`);
  }
  updateStats();
}

function drawPath(route) {
  ctx.beginPath();
  ctx.moveTo(route[0].x, route[0].y);
  route.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
  ctx.lineWidth = 34;
  ctx.strokeStyle = 'rgba(119, 230, 255, .08)';
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 8]);
  ctx.strokeStyle = 'rgba(119, 230, 255, .3)';
  ctx.stroke();
  ctx.setLineDash([]);
}

function draw() {
  ctx.fillStyle = '#090d27';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(119, 230, 255, .055)';
  for (let x = 20; x < 800; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 420); ctx.stroke();
  }
  for (let y = 20; y < 420; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(800, y); ctx.stroke();
  }
  routes.forEach(drawPath);

  ctx.fillStyle = '#78e8ff';
  ctx.shadowColor = '#77e6ff'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.arc(760, 210, 23, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#102339';
  ctx.beginPath(); ctx.arc(760, 210, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dffcff'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('核心', 760, 250);

  pads.forEach((pad, index) => {
    const tower = towers[index];
    const selected = index === selectedTowerIndex;
    ctx.strokeStyle = selected ? '#fff2bd' : tower ? 'rgba(119, 230, 255, .3)' : 'rgba(166, 185, 255, .22)';
    ctx.fillStyle = tower ? `${towerTypes[tower.type].color}22` : 'rgba(22, 29, 61, .8)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.beginPath(); ctx.arc(pad.x, pad.y, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (tower) {
      if (selected) {
        ctx.strokeStyle = 'rgba(119, 230, 255, .17)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(pad.x, pad.y, tower.range, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = towerTypes[tower.type].color;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(pad.x, pad.y, 10 + tower.level, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#10152e'; ctx.font = 'bold 10px sans-serif';
      ctx.fillText(tower.level, pad.x, pad.y + 3);
      ctx.fillStyle = '#ffb8cb';
      ctx.fillRect(pad.x - 12, pad.y + 16, 24 * Math.max(0, tower.health / 3), 3);
    } else {
      ctx.fillStyle = '#8893b8'; ctx.font = '18px sans-serif'; ctx.fillText('+', pad.x, pad.y + 6);
    }
  });

  enemies.forEach(enemy => {
    ctx.fillStyle = enemy.isBoss ? '#ff526e' : enemy.type === 'swift' ? '#ffd76a' : '#ff789f';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = enemy.isBoss ? 20 : 12;
    ctx.beginPath(); ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#24112d';
    ctx.fillRect(enemy.x - enemy.r, enemy.y - enemy.r - 8, enemy.r * 2, 3);
    ctx.fillStyle = '#ffccdc';
    ctx.fillRect(enemy.x - enemy.r, enemy.y - enemy.r - 8, enemy.r * 2 * Math.max(0, enemy.hp / enemy.maxHp), 3);
  });
  shots.forEach(shot => {
    ctx.fillStyle = towerTypes[shot.type].color; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(shot.x, shot.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  });
}

function selectTower(index) {
  const tower = towers[index];
  if (!tower) {
    const type = towerTypes[selectedTowerType];
    if (energy < type.cost) {
      setMessage(`能源不足：${type.name}需要 ${type.cost} 能源。`);
      return;
    }
    towers[index] = {
      x: pads[index].x,
      y: pads[index].y,
      type: selectedTowerType,
      level: 1,
      health: 3,
      range: type.range,
      cooldown: .2,
      priority: 'first',
      invested: type.cost
    };
    energy -= type.cost;
    setMessage(`${type.name}已部署。炮塔可能在首领波中受损。`);
    ArcadeCommon.Fx.playTone(520, .08, 'triangle');
  } else {
    selectedTowerIndex = index;
    setMessage(`${towerTypes[tower.type].name} Lv.${tower.level} · ${tower.health}/3 耐久。`);
  }
  selectedTowerIndex = index;
  updateStats();
}

function upgradeSelectedTower() {
  const tower = towers[selectedTowerIndex];
  if (!tower || ArcadeCommon.Pause.isPaused()) return;
  const cost = upgradeCost(tower);
  if (energy < cost) return;
  energy -= cost;
  tower.invested += cost;
  tower.level++;
  tower.range += 12;
  setMessage(`炮塔升级至 ${tower.level} 级，消耗 ${cost} 能源。`);
  ArcadeCommon.Fx.playTone(650, .08, 'triangle');
  updateStats();
}

function sellSelectedTower() {
  const tower = towers[selectedTowerIndex];
  if (!tower || ArcadeCommon.Pause.isPaused()) return;
  const refund = Math.floor(tower.invested * .6);
  energy += refund;
  towers[selectedTowerIndex] = null;
  selectedTowerIndex = -1;
  setMessage(`炮塔已回收，返还 ${refund} 能源。`);
  updateStats();
}

canvas.addEventListener('click', event => {
  if (ArcadeCommon.Pause.isPaused()) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * canvas.width;
  const y = (event.clientY - rect.top) / rect.height * canvas.height;
  const index = pads.findIndex(pad => Math.hypot(pad.x - x, pad.y - y) < 36);
  if (index >= 0) selectTower(index);
});

document.querySelectorAll('[data-tower-type]').forEach(button => button.addEventListener('click', () => {
  if (ArcadeCommon.Pause.isPaused()) return;
  selectedTowerType = button.dataset.towerType;
  document.querySelectorAll('[data-tower-type]').forEach(option => option.classList.toggle('selected', option === button));
  setMessage(`${towerTypes[selectedTowerType].name}已选中；点击空置炮位部署。`);
}));
document.getElementById('defenseStart').addEventListener('click', startWave);
document.getElementById('upgradeTower').addEventListener('click', upgradeSelectedTower);
document.getElementById('sellTower').addEventListener('click', sellSelectedTower);
document.getElementById('repairTower').addEventListener('click', () => {
  const tower = towers[selectedTowerIndex];
  if (!tower || energy < 20 || ArcadeCommon.Pause.isPaused()) return;
  energy -= 20;
  tower.health = 3;
  updateStats();
  setMessage('炮塔已修复至满耐久。');
});
document.getElementById('towerPriority').addEventListener('click', () => {
  const tower = towers[selectedTowerIndex];
  if (!tower || ArcadeCommon.Pause.isPaused()) return;
  const priorities = ['first', 'strongest', 'nearest'];
  tower.priority = priorities[(priorities.indexOf(tower.priority) + 1) % priorities.length];
  const labels = { first: '最前', strongest: '最强', nearest: '最近' };
  document.getElementById('towerPriority').textContent = `优先目标：${labels[tower.priority]}`;
});
document.getElementById('defenseSpeed').addEventListener('click', event => {
  if (ArcadeCommon.Pause.isPaused()) return;
  gameSpeed = gameSpeed === 1 ? 2 : 1;
  event.currentTarget.textContent = `速度 ×${gameSpeed}`;
});

window.restartMiniGame = resetGame;
resetGame();
ArcadeCommon.Loop.start(dt => update(dt * gameSpeed), draw);
