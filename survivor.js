const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const killsEl = document.getElementById('kills');
const levelEl = document.getElementById('level');
const healthEl = document.getElementById('health');
const timerEl = document.getElementById('timer');
const xpBar = document.getElementById('xpBar');
const statusEl = document.getElementById('statusText');
const startScreen = document.getElementById('startScreen');
const levelUpScreen = document.getElementById('levelUpScreen');
const levelUpLevelEl = document.getElementById('levelUpLevel');
const upgradeChoicesEl = document.getElementById('upgradeChoices');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalKillsEl = document.getElementById('finalKills');
const finalTimeEl = document.getElementById('finalTime');

const W = canvas.width;
const H = canvas.height;
const keys = {};
const player = { x: W / 2, y: H / 2, r: 14, speed: 245, hp: 5, maxHp: 5, invulnerable: 0 };
const stars = Array.from({ length: 85 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  r: Math.random() * 1.4 + .3,
  alpha: Math.random() * .5 + .18
}));

let running = false;
let choosingUpgrade = false;
let lastTime = 0;
let elapsed = 0;
let kills = 0;
let level = 1;
let xp = 0;
let xpNeeded = 9;
let pendingLevelUps = 0;
let spawnTimer = 0;
let fireTimer = 0;
let damage = 1;
let fireInterval = .52;
let projectileCount = 1;
let projectileSpeed = 470;
let projectilePierce = 0;
let pickupRadius = 38;
let xpBonus = 0;
let enemies = [];
let projectiles = [];
let orbs = [];
let particles = [];
let pointerTarget = null;
let pointerActive = false;

const upgrades = [
  { id: 'power', name: '星核过载', description: '法术伤害 +1。' },
  { id: 'rapid', name: '瞬时咏唱', description: '法术攻击间隔缩短 14%。' },
  { id: 'orbit', name: '星环分裂', description: '每次施法额外发射一枚星弹。' },
  { id: 'swift', name: '轻羽步伐', description: '移动速度提升 30。' },
  { id: 'magnet', name: '引力罗盘', description: '星尘吸取范围扩大 18。' },
  { id: 'vitality', name: '生命涌流', description: '最大生命 +1，并恢复 1 点生命。' },
  { id: 'fortune', name: '丰收星尘', description: '每颗星尘提供的经验 +1。' },
  { id: 'pierce', name: '贯星术式', description: '星弹可以额外穿透一个敌人。' }
];

function resetGame() {
  elapsed = 0;
  kills = 0;
  level = 1;
  xp = 0;
  xpNeeded = 9;
  pendingLevelUps = 0;
  spawnTimer = .7;
  fireTimer = .2;
  damage = 1;
  fireInterval = .52;
  projectileCount = 1;
  projectileSpeed = 470;
  projectilePierce = 0;
  pickupRadius = 38;
  xpBonus = 0;
  player.x = W / 2;
  player.y = H / 2;
  player.speed = 245;
  player.hp = 5;
  player.maxHp = 5;
  player.invulnerable = 0;
  enemies = [];
  projectiles = [];
  orbs = [];
  particles = [];
  pointerTarget = null;
  choosingUpgrade = false;
  levelUpScreen.classList.add('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'true');
  updateHud();
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function updateHud() {
  killsEl.textContent = kills;
  levelEl.textContent = level;
  healthEl.textContent = `${player.hp}/${player.maxHp}`;
  timerEl.textContent = formatTime(elapsed);
  xpBar.style.width = `${Math.min(100, xp / xpNeeded * 100)}%`;
}

function addExperience(amount) {
  xp += amount;
  while (xp >= xpNeeded) {
    xp -= xpNeeded;
    level++;
    pendingLevelUps++;
    xpNeeded = 9 + (level - 1) * 3;
  }
  updateHud();
  if (pendingLevelUps > 0 && !choosingUpgrade) showLevelUp();
}

function availableUpgrades() {
  return upgrades.filter(upgrade => {
    if (upgrade.id === 'rapid') return fireInterval > .12;
    if (upgrade.id === 'orbit') return projectileCount < 7;
    if (upgrade.id === 'swift') return player.speed < 470;
    if (upgrade.id === 'magnet') return pickupRadius < 150;
    if (upgrade.id === 'pierce') return projectilePierce < 3;
    return true;
  });
}

function showLevelUp() {
  choosingUpgrade = true;
  levelUpLevelEl.textContent = level;
  upgradeChoicesEl.innerHTML = '';
  const choices = availableUpgrades();
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  choices.slice(0, 3).forEach(upgrade => {
    const button = document.createElement('button');
    button.className = 'upgrade-choice';
    button.type = 'button';
    const name = document.createElement('strong');
    name.textContent = upgrade.name;
    const description = document.createElement('span');
    description.textContent = upgrade.description;
    button.append(name, description);
    button.addEventListener('click', () => selectUpgrade(upgrade));
    upgradeChoicesEl.appendChild(button);
  });
  levelUpScreen.classList.remove('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'false');
  upgradeChoicesEl.querySelector('button').focus();
  statusEl.textContent = '选择一项星尘强化';
}

function selectUpgrade(upgrade) {
  switch (upgrade.id) {
    case 'power':
      damage++;
      break;
    case 'rapid':
      fireInterval = Math.max(.1, fireInterval * .86);
      break;
    case 'orbit':
      projectileCount++;
      break;
    case 'swift':
      player.speed = Math.min(470, player.speed + 30);
      break;
    case 'magnet':
      pickupRadius = Math.min(150, pickupRadius + 18);
      break;
    case 'vitality':
      player.maxHp++;
      player.hp++;
      break;
    case 'fortune':
      xpBonus++;
      break;
    case 'pierce':
      projectilePierce++;
      break;
  }

  pendingLevelUps--;
  updateHud();
  if (pendingLevelUps > 0) {
    showLevelUp();
  } else {
    choosingUpgrade = false;
    levelUpScreen.classList.add('hidden');
    levelUpScreen.setAttribute('aria-hidden', 'true');
    statusEl.textContent = `${upgrade.name}已生效 · 继续生存`;
  }
}

function burst(x, y, color, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 115 + 25;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: .65 + Math.random() * .3,
      color,
      r: Math.random() * 2.5 + 1
    });
  }
}

function spawnEnemy() {
  const side = Math.floor(Math.random() * 4);
  let x;
  let y;
  if (side === 0) { x = Math.random() * W; y = -24; }
  else if (side === 1) { x = W + 24; y = Math.random() * H; }
  else if (side === 2) { x = Math.random() * W; y = H + 24; }
  else { x = -24; y = Math.random() * H; }

  const radius = Math.random() * 5 + 12;
  enemies.push({
    x,
    y,
    r: radius,
    speed: 40 + Math.random() * 24 + Math.min(elapsed * .055, 28),
    hp: 1 + Math.floor(elapsed / 55),
    wobble: Math.random() * Math.PI * 2
  });
}

function fireAtNearestEnemy() {
  if (enemies.length === 0) return;
  let target = null;
  let nearestDistance = Infinity;
  for (const enemy of enemies) {
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const distance = dx * dx + dy * dy;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      target = enemy;
    }
  }
  if (!target) return;

  const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
  const spread = Math.min(.13 * (projectileCount - 1), .55);
  for (let i = 0; i < projectileCount; i++) {
    const offset = projectileCount === 1 ? 0 : (i / (projectileCount - 1) - .5) * spread * 2;
    const angle = baseAngle + offset;
    projectiles.push({
      x: player.x + Math.cos(angle) * 19,
      y: player.y + Math.sin(angle) * 19,
      vx: Math.cos(angle) * projectileSpeed,
      vy: Math.sin(angle) * projectileSpeed,
      r: 5,
      hitsLeft: projectilePierce + 1
    });
  }
}

function endGame() {
  running = false;
  choosingUpgrade = false;
  finalKillsEl.textContent = kills;
  finalTimeEl.textContent = formatTime(elapsed);
  gameOverScreen.classList.remove('hidden');
  statusEl.textContent = '星蚀降临 · 生存结束';
}

function update(dt) {
  if (!running || choosingUpgrade) return;
  elapsed += dt;
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  let dx = 0;
  let dy = 0;
  if (keys.ArrowLeft || keys.a) dx--;
  if (keys.ArrowRight || keys.d) dx++;
  if (keys.ArrowUp || keys.w) dy--;
  if (keys.ArrowDown || keys.s) dy++;
  const length = Math.hypot(dx, dy);
  if (length > 0) {
    player.x += dx / length * player.speed * dt;
    player.y += dy / length * player.speed * dt;
  } else if (pointerActive && pointerTarget) {
    const targetX = pointerTarget.x - player.x;
    const targetY = pointerTarget.y - player.y;
    const targetDistance = Math.hypot(targetX, targetY);
    if (targetDistance > 4) {
      const step = Math.min(targetDistance, player.speed * dt);
      player.x += targetX / targetDistance * step;
      player.y += targetY / targetDistance * step;
    }
  }
  player.x = Math.max(player.r + 4, Math.min(W - player.r - 4, player.x));
  player.y = Math.max(player.r + 8, Math.min(H - player.r - 4, player.y));

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(.34, .98 - elapsed * .0025) * (.8 + Math.random() * .4);
  }

  fireTimer -= dt;
  if (fireTimer <= 0) {
    fireAtNearestEnemy();
    fireTimer = fireInterval;
  }

  for (const enemy of enemies) {
    enemy.wobble += dt * 4;
    const enemyX = player.x - enemy.x;
    const enemyY = player.y - enemy.y;
    const distance = Math.hypot(enemyX, enemyY) || 1;
    enemy.x += enemyX / distance * enemy.speed * dt;
    enemy.y += enemyY / distance * enemy.speed * dt;

    if (player.invulnerable <= 0 && distance < player.r + enemy.r) {
      player.hp--;
      player.invulnerable = 1.05;
      enemy.x -= enemyX / distance * 28;
      enemy.y -= enemyY / distance * 28;
      burst(player.x, player.y, '#ff83ba', 14);
      statusEl.textContent = `受到撞击 · 生命 ${player.hp}/${player.maxHp}`;
      if (player.hp <= 0) {
        updateHud();
        endGame();
        return;
      }
    }
  }

  for (const projectile of projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
  }
  projectiles = projectiles.filter(projectile =>
    projectile.x > -20 && projectile.x < W + 20 && projectile.y > -20 && projectile.y < H + 20
  );

  for (let i = projectiles.length - 1; i >= 0; i--) {
    for (let j = enemies.length - 1; j >= 0; j--) {
      const shot = projectiles[i];
      const enemy = enemies[j];
      const hitX = shot.x - enemy.x;
      const hitY = shot.y - enemy.y;
      if (hitX * hitX + hitY * hitY < (shot.r + enemy.r) ** 2) {
        enemy.hp -= damage;
        shot.hitsLeft--;
        burst(shot.x, shot.y, '#ffd4ee', 4);
        if (enemy.hp <= 0) {
          enemies.splice(j, 1);
          kills++;
          orbs.push({ x: enemy.x, y: enemy.y, r: 6, value: 1 + xpBonus, phase: Math.random() * 6.28 });
          burst(enemy.x, enemy.y, '#ff75b5', 10);
        }
        if (shot.hitsLeft <= 0) {
          projectiles.splice(i, 1);
          break;
        }
      }
    }
  }

  for (let i = orbs.length - 1; i >= 0; i--) {
    const orb = orbs[i];
    orb.phase += dt * 3;
    const orbX = player.x - orb.x;
    const orbY = player.y - orb.y;
    const distance = Math.hypot(orbX, orbY) || 1;
    if (distance < pickupRadius * 2.2) {
      const pull = 85 + Math.max(0, pickupRadius * 2.2 - distance) * 2;
      orb.x += orbX / distance * pull * dt;
      orb.y += orbY / distance * pull * dt;
    }
    if (distance < player.r + pickupRadius) {
      orbs.splice(i, 1);
      burst(orb.x, orb.y, '#9defff', 7);
      addExperience(orb.value);
      if (choosingUpgrade) return;
    }
  }

  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  particles = particles.filter(particle => particle.life > 0);
  updateHud();
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.wobble * .16);
  ctx.shadowColor = '#ff5ca7';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#d84c91';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2;
    const radius = enemy.r * (i % 2 === 0 ? 1 : .68);
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe4f2';
  ctx.beginPath();
  ctx.arc(-enemy.r * .2, -enemy.r * .12, 2.2, 0, Math.PI * 2);
  ctx.arc(enemy.r * .2, -enemy.r * .12, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invulnerable > 0 && Math.floor(player.invulnerable * 14) % 2 === 0) ctx.globalAlpha = .42;
  ctx.shadowColor = '#ff8dc5';
  ctx.shadowBlur = 24;
  ctx.fillStyle = 'rgba(255, 133, 195, .2)';
  ctx.beginPath();
  ctx.arc(0, 0, player.r + 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffacd4';
  ctx.beginPath();
  ctx.arc(0, 0, player.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff2fa';
  ctx.beginPath();
  ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(4, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 239, .72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, player.r + 9, 5, elapsed * 1.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function draw() {
  ctx.fillStyle = '#0c0b21';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H / 2, 35, W / 2, H / 2, 420);
  glow.addColorStop(0, 'rgba(91, 47, 105, .22)');
  glow.addColorStop(1, 'rgba(12, 11, 33, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(169, 147, 220, .045)';
  ctx.lineWidth = 1;
  for (let x = 24; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 24; y < H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  for (const star of stars) {
    ctx.globalAlpha = star.alpha;
    ctx.fillStyle = '#e9e4ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const orb of orbs) {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.rotate(orb.phase);
    ctx.shadowColor = '#7cecff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#a4f3ff';
    ctx.beginPath();
    ctx.moveTo(0, -orb.r);
    ctx.lineTo(orb.r * .75, 0);
    ctx.lineTo(0, orb.r);
    ctx.lineTo(-orb.r * .75, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const enemy of enemies) drawEnemy(enemy);
  for (const projectile of projectiles) {
    ctx.shadowColor = '#ffd8ef';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fff0f8';
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, projectile.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  drawPlayer();

  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function loop(timestamp) {
  const dt = Math.min(.033, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function startGame() {
  resetGame();
  running = true;
  lastTime = performance.now();
  startScreen.classList.add('hidden');
  levelUpScreen.classList.add('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'true');
  gameOverScreen.classList.add('hidden');
  statusEl.textContent = '星蚀降临 · 自动施法中';
}

function movePointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointerTarget = {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H
  };
}

document.getElementById('startButton').addEventListener('click', startGame);
document.getElementById('restartButton').addEventListener('click', startGame);
window.addEventListener('keydown', event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys[key] = true;
  if (event.key.startsWith('Arrow')) event.preventDefault();
});
window.addEventListener('keyup', event => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  keys[key] = false;
});
canvas.addEventListener('pointerdown', event => {
  pointerActive = true;
  movePointer(event);
});
canvas.addEventListener('pointermove', event => {
  if (pointerActive) movePointer(event);
});
window.addEventListener('pointerup', () => {
  pointerActive = false;
});
canvas.addEventListener('pointercancel', () => {
  pointerActive = false;
});

updateHud();
draw();
requestAnimationFrame(loop);
