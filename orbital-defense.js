const area = document.getElementById('gameArea');
area.innerHTML = '<div><canvas id="defenseCanvas" class="game-canvas" width="800" height="420" aria-label="轨道防线战场"></canvas><div class="action-row"><button class="game-button" id="defenseStart">开始敌潮</button></div></div>';
const canvas = document.getElementById('defenseCanvas');
const ctx = canvas.getContext('2d');
const pads = [{ x: 180, y: 92 }, { x: 320, y: 92 }, { x: 470, y: 92 }, { x: 620, y: 92 }, { x: 250, y: 328 }, { x: 400, y: 328 }, { x: 550, y: 328 }, { x: 690, y: 328 }];
let towers = [];
let enemies = [];
let shots = [];
let energy = 130;
let baseHealth = 10;
let wave = 1;
let kills = 0;
let remaining = 8;
let spawnTimer = 0;
let waveDelay = 0;
let active = true;
let lastTime = 0;

function updateStats() {
  document.getElementById('gameStats').innerHTML = [
    ['波次', wave], ['核心耐久', `${baseHealth}/10`], ['能源', energy], ['击破', kills]
  ].map(([label, value]) => `<div class="game-stat">${label}<strong>${value}</strong></div>`).join('');
}

function setMessage(text) {
  document.getElementById('gameMessage').textContent = text;
}

function startWave() {
  remaining = 7 + wave * 2;
  spawnTimer = .35;
  waveDelay = 0;
  active = true;
  const startButton = document.getElementById('defenseStart');
  if (startButton) {
    startButton.disabled = true;
    startButton.textContent = '敌潮进行中';
  }
  setMessage(`第 ${wave} 波敌潮正在接近！`);
}

function finishGame() {
  if (!active) return;
  active = false;
  const score = kills * 100 + wave * 10 + Math.max(0, baseHealth);
  const summary = `守到第 ${wave} 波 · 击破 ${kills}`;
  setMessage(`防线失守！${summary}`);
  window.recordMiniGameResult(score, summary);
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
  waveDelay = 0;
  active = false;
  const startButton = document.getElementById('defenseStart');
  startButton.disabled = false;
  startButton.textContent = '开始敌潮';
  updateStats();
  setMessage('先部署炮塔，再开始第一波敌潮。');
  lastTime = performance.now();
}

function addEnemy() {
  enemies.push({
    x: 44,
    y: 210 + (Math.random() - .5) * 28,
    hp: 2 + Math.floor(wave / 3),
    maxHp: 2 + Math.floor(wave / 3),
    speed: 28 + Math.min(wave * 2, 35),
    r: 12 + Math.min(wave * .2, 4)
  });
}

function update(dt) {
  if (!active) return;
  if (remaining > 0) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      addEnemy();
      remaining--;
      spawnTimer = Math.max(.38, .95 - wave * .025);
    }
  }

  for (const enemy of enemies) {
    enemy.x += enemy.speed * dt;
    if (enemy.x > 754) {
      enemy.leaked = true;
      baseHealth--;
      if (baseHealth <= 0) {
        finishGame();
        break;
      }
    }
  }
  enemies = enemies.filter(enemy => !enemy.leaked);

  for (const tower of towers) {
    if (!tower) continue;
    tower.cooldown -= dt;
    if (tower.cooldown > 0) continue;
    let target = null;
    let bestDistance = tower.range * tower.range;
    for (const enemy of enemies) {
      const dx = enemy.x - tower.x;
      const dy = enemy.y - tower.y;
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) { bestDistance = distance; target = enemy; }
    }
    if (target) {
      const angle = Math.atan2(target.y - tower.y, target.x - tower.x);
      shots.push({ x: tower.x, y: tower.y, vx: Math.cos(angle) * 300, vy: Math.sin(angle) * 300, damage: tower.level });
      tower.cooldown = Math.max(.28, .82 - tower.level * .06);
    }
  }

  for (const shot of shots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  shots = shots.filter(shot => shot.x < 810 && shot.x > -10 && shot.y > -10 && shot.y < 430);
  for (let i = shots.length - 1; i >= 0; i--) {
    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const dx = shots[i].x - enemies[j].x;
      const dy = shots[i].y - enemies[j].y;
      if (dx * dx + dy * dy < (enemies[j].r + 5) ** 2) {
        enemies[j].hp -= shots[i].damage;
        shots.splice(i, 1);
        hit = true;
        if (enemies[j].hp <= 0) {
          enemies.splice(j, 1);
          kills++;
          energy += 9;
        }
        break;
      }
    }
    if (hit) continue;
  }

  if (remaining === 0 && enemies.length === 0 && active) {
    waveDelay += dt;
    if (waveDelay > 1.5) {
      wave++;
      energy += 25;
      startWave();
    }
  }
  updateStats();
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

  ctx.fillStyle = 'rgba(119, 230, 255, .08)';
  ctx.fillRect(40, 188, 720, 44);
  ctx.strokeStyle = 'rgba(119, 230, 255, .3)';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.moveTo(40, 210); ctx.lineTo(760, 210); ctx.stroke();
  ctx.setLineDash([]);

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
    ctx.strokeStyle = tower ? 'rgba(119, 230, 255, .24)' : 'rgba(166, 185, 255, .22)';
    ctx.fillStyle = tower ? 'rgba(119, 230, 255, .08)' : 'rgba(22, 29, 61, .8)';
    ctx.beginPath(); ctx.arc(pad.x, pad.y, 23, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (tower) {
      ctx.strokeStyle = 'rgba(119, 230, 255, .09)';
      ctx.beginPath(); ctx.arc(pad.x, pad.y, tower.range, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = tower.level > 1 ? '#ffd76a' : '#77e6ff';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(pad.x, pad.y, 12 + tower.level, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#10152e'; ctx.font = 'bold 10px sans-serif';
      ctx.fillText(tower.level, pad.x, pad.y + 3);
    } else {
      ctx.fillStyle = '#8893b8'; ctx.font = '18px sans-serif'; ctx.fillText('+', pad.x, pad.y + 6);
    }
  });

  enemies.forEach(enemy => {
    ctx.fillStyle = '#ff789f'; ctx.shadowColor = '#ff5d83'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(enemy.x, enemy.y, enemy.r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#24112d';
    ctx.fillRect(enemy.x - 12, enemy.y - enemy.r - 8, 24, 3);
    ctx.fillStyle = '#ffccdc';
    ctx.fillRect(enemy.x - 12, enemy.y - enemy.r - 8, 24 * Math.max(0, enemy.hp / enemy.maxHp), 3);
  });
  shots.forEach(shot => {
    ctx.fillStyle = '#fff1aa'; ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(shot.x, shot.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  });
}

function loop(timestamp) {
  const dt = Math.min(.04, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

canvas.addEventListener('click', event => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width * canvas.width;
  const y = (event.clientY - rect.top) / rect.height * canvas.height;
  const index = pads.findIndex(pad => Math.hypot(pad.x - x, pad.y - y) < 27);
  if (index < 0) return;
  if (!towers[index] && energy >= 50) {
    towers[index] = { x: pads[index].x, y: pads[index].y, level: 1, range: 145, cooldown: .2 };
    energy -= 50;
    setMessage('炮塔已部署。再次点击炮塔可升级。');
  } else if (towers[index] && energy >= 40) {
    towers[index].level++;
    towers[index].range += 12;
    energy -= 40;
    setMessage(`炮塔升级至 ${towers[index].level} 级。`);
  } else {
    setMessage('能源不足：部署需要 50，升级需要 40。');
  }
  updateStats();
});
document.getElementById('defenseStart').addEventListener('click', startWave);

window.restartMiniGame = resetGame;
resetGame();
requestAnimationFrame(loop);
