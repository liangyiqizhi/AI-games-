const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const livesEl = document.getElementById('lives');
const fuelEl = document.getElementById('fuel');
const statusEl = document.getElementById('statusText');
const startScreen = document.getElementById('startScreen');
const levelUpScreen = document.getElementById('levelUpScreen');
const levelUpLevelEl = document.getElementById('levelUpLevel');
const upgradeChoicesEl = document.getElementById('upgradeChoices');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const leaderboardList = document.getElementById('leaderboardList');
const clearLeaderboardButton = document.getElementById('clearLeaderboardButton');
const experienceTrack = document.getElementById('experienceTrack');
const experienceFill = document.getElementById('experienceFill');
const bossHud = document.getElementById('bossHud');
const bossNameEl = document.getElementById('bossName');
const bossHpTextEl = document.getElementById('bossHpText');
const bossHpFill = document.getElementById('bossHpFill');

const W = canvas.width;
const H = canvas.height;
const keys = {};
const today = new Date();
const dailySeedText = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
const dailySeed = Number(dailySeedText) || 1;
let randomState = dailySeed;
function random() {
  randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
  return randomState / 4294967296;
}
let running = false;
let score = 0;
let level = 1;
let experience = 0;
let experienceNeeded = 100;
let fuel = 100;
let fuelCapacity = 100;
let fuelRegen = 22;
let boostDrain = 34;
let pendingLevelUps = 0;
let choosingUpgrade = false;
let lives = 3;
let spawnMeteor = 0;
let spawnCrystal = 0;
let invulnerable = 0;
let shake = 0;
let missileCooldown = 0;
let missileCooldownDuration = .28;
let missileCount = 1;
let crystalBonus = 0;
let pickupRadius = 0;
let meteorBonus = 0;
let collisionGraceBonus = 0;
let upgradeLevels = {};
let boss = null;
let bossShots = [];
let nextBossScore = 2000;
let flashTimer = 0;

const player = { x: W / 2, y: H - 82, w: 46, h: 54, speed: 330, tilt: 0 };
let meteors = [];
let crystals = [];
let missiles = [];
let particles = [];

const stars = Array.from({ length: 110 }, () => ({
  x: random() * W,
  y: random() * H,
  r: random() * 1.5 + .3,
  a: random() * .7 + .2,
  speed: random() * 18 + 8
}));

const upgrades = [
  { id: 'ion-engine', name: '离子超载', description: '飞船移动速度提升。', maxLevel: 5 },
  { id: 'rapid-fire', name: '急速装填', description: '导弹装填间隔缩短。', maxLevel: 5 },
  { id: 'split-shot', name: '分裂弹头', description: '每次发射额外射出一枚导弹。', maxLevel: 3 },
  { id: 'crystal-resonance', name: '星晶共鸣', description: '每颗星晶额外获得分数。', maxLevel: 5 },
  { id: 'magnetic-field', name: '引力捕手', description: '星晶收集范围扩大。', maxLevel: 5 },
  { id: 'scavenger', name: '陨石回收', description: '导弹击毁陨石额外得分。', maxLevel: 5 },
  { id: 'hull-plating', name: '强化装甲', description: '立即获得 1 点生命。', maxLevel: 3 },
  { id: 'phase-drive', name: '相位引擎', description: '受伤后的无敌时间延长。', maxLevel: 4 },
  { id: 'star-chart', name: '星图残响', description: '每颗星晶额外获得少量分数。', maxLevel: 6 },
  { id: 'field-kit', name: '应急修复', description: '立即修复 1 点生命。', maxLevel: 5 },
  { id: 'afterburner', name: '后燃储备', description: '燃料容量与回复效率小幅提升。', maxLevel: 5 }
];

function resetGame() {
  score = 0;
  level = 1;
  experience = 0;
  experienceNeeded = 100;
  fuelCapacity = 100;
  fuelRegen = 22;
  boostDrain = 34;
  fuel = fuelCapacity;
  pendingLevelUps = 0;
  choosingUpgrade = false;
  lives = 3;
  player.speed = 330;
  missileCooldownDuration = .28;
  missileCount = 1;
  crystalBonus = 0;
  pickupRadius = 0;
  meteorBonus = 0;
  collisionGraceBonus = 0;
  upgradeLevels = {};
  boss = null;
  bossShots = [];
  nextBossScore = 2000;
  flashTimer = 0;
  randomState = dailySeed;
  Object.keys(keys).forEach(key => { keys[key] = false; });
  meteors = [];
  crystals = [];
  missiles = [];
  particles = [];
  player.x = W / 2;
  invulnerable = 0;
  missileCooldown = 0;
  spawnMeteor = 0;
  spawnCrystal = 0;
  bossHud.hidden = true;
  levelUpScreen.classList.add('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'true');
  updateHud();
}

function updateHud() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  livesEl.textContent = lives;
  fuelEl.textContent = `${Math.ceil(fuel)}/${fuelCapacity}`;
  experienceTrack.setAttribute('aria-valuemax', String(experienceNeeded));
  experienceTrack.setAttribute('aria-valuenow', String(experience));
  experienceFill.style.width = `${Math.min(100, experience / experienceNeeded * 100)}%`;
}

function addScore(points) {
  score += points;
  if (!boss && score >= nextBossScore) spawnBoss();
  updateHud();
}

function addExperience(points) {
  experience += points;
  while (experience >= experienceNeeded) {
    experience -= experienceNeeded;
    level++;
    experienceNeeded = level * 100;
    pendingLevelUps++;
  }
  updateHud();
  if (pendingLevelUps > 0 && !choosingUpgrade) showLevelUp();
}

function showLevelUp() {
  choosingUpgrade = true;
  levelUpLevelEl.textContent = level;
  upgradeChoicesEl.innerHTML = '';
  const choices = upgrades.filter(upgrade => (upgradeLevels[upgrade.id] || 0) < upgrade.maxLevel);
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  choices.slice(0, 3).forEach(upgrade => {
    const button = document.createElement('button');
    button.className = 'upgrade-choice';
    button.type = 'button';
    const name = document.createElement('strong');
    name.textContent = `${upgrade.name} · Lv.${(upgradeLevels[upgrade.id] || 0) + 1}`;
    const description = document.createElement('span');
    description.textContent = upgrade.description;
    button.append(name, description);
    button.addEventListener('click', () => selectUpgrade(upgrade));
    upgradeChoicesEl.appendChild(button);
  });
  levelUpScreen.classList.remove('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'false');
  upgradeChoicesEl.querySelector('button').focus();
  statusEl.textContent = '选择一项飞船强化';
}

function selectUpgrade(upgrade) {
  const previousLevel = upgradeLevels[upgrade.id] || 0;
  const diminishing = 1 / (1 + previousLevel * .55);
  switch (upgrade.id) {
    case 'ion-engine':
      player.speed *= 1 + .12 * diminishing;
      break;
    case 'rapid-fire':
      missileCooldownDuration = Math.max(.12, missileCooldownDuration * (1 - .18 * diminishing));
      break;
    case 'split-shot':
      missileCount++;
      break;
    case 'crystal-resonance':
      crystalBonus += 5 * diminishing;
      break;
    case 'magnetic-field':
      pickupRadius += 8 * diminishing;
      break;
    case 'scavenger':
      meteorBonus += 5 * diminishing;
      break;
    case 'hull-plating':
      lives++;
      break;
    case 'phase-drive':
      collisionGraceBonus += .35 * diminishing;
      break;
    case 'star-chart':
      crystalBonus += 2 * diminishing;
      break;
    case 'field-kit':
      lives++;
      break;
    case 'afterburner':
      fuelCapacity += 10 * diminishing;
      fuelRegen += 2 * diminishing;
      fuel = Math.min(fuelCapacity, fuel + 10 * diminishing);
      break;
  }
  upgradeLevels[upgrade.id] = previousLevel + 1;

  updateHud();
  pendingLevelUps--;
  if (pendingLevelUps > 0) {
    showLevelUp();
  } else {
    choosingUpgrade = false;
    levelUpScreen.classList.add('hidden');
    levelUpScreen.setAttribute('aria-hidden', 'true');
    statusEl.textContent = `${upgrade.name}已生效 · 任务进行中`;
  }
}

function beep(frequency, duration, type = 'sine') {
  ArcadeCommon.Fx.playTone(frequency, duration, type);
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const speed = random() * 150 + 40;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color, r: random() * 3 + 1 });
  }
}

function spawnMeteorObject() {
  const r = random() * 18 + 16;
  meteors.push({ x: random() * (W - r * 2) + r, y: -r * 2, r, speed: random() * 95 + 145 + Math.min(score * 1.4, 180), spin: random() * 2 - 1 });
}

function spawnCrystalObject() {
  const r = 14;
  const scaling = 1 + Math.min(level * .018, .8);
  crystals.push({
    x: random() * (W - r * 2) + r,
    y: -30,
    r,
    speed: (random() * 45 + 115) * scaling,
    drift: random() * 70 - 35,
    phase: random() * 6.28
  });
}

function spawnBoss() {
  const side = random() < .5 ? 1 : -1;
  boss = {
    x: side > 0 ? 110 : W - 110,
    y: 112,
    r: 43,
    hp: 18 + Math.floor(score / 2000) * 4,
    maxHp: 18 + Math.floor(score / 2000) * 4,
    speed: 90 + Math.min(level * 2, 70),
    direction: side,
    shotTimer: .8,
    phase: 0
  };
  bossShots = [];
  nextBossScore += 2000;
  bossNameEl.textContent = `星际掠夺者 · 第 ${Math.floor(score / 2000)} 波`;
  bossHpTextEl.textContent = `${boss.hp} / ${boss.maxHp}`;
  bossHpFill.style.width = '100%';
  bossHud.hidden = false;
  statusEl.textContent = '首领来袭！击破掠夺者可获得丰厚奖励。';
  beep(110, .35, 'sawtooth');
}

function damagePlayer() {
  if (invulnerable > 0 || !running) return;
  lives--;
  invulnerable = 1.25 + collisionGraceBonus;
  shake = .35;
  flashTimer = .18;
  burst(player.x, player.y, '#ff89bd', 18);
  beep(90, .18, 'sawtooth');
  updateHud();
  if (lives <= 0) endGame();
}

function fireMissile() {
  if (!running || choosingUpgrade || missileCooldown > 0) return;
  for (let i = 0; i < missileCount; i++) {
    const offset = (i - (missileCount - 1) / 2) * 12;
    missiles.push({ x: player.x + offset, y: player.y - 32, r: 5, speed: 520 });
  }
  missileCooldown = missileCooldownDuration;
  beep(280, .07, 'square');
}

function rectCircleHit(rect, circle, padding = 0) {
  const cx = Math.max(rect.x - rect.w / 2 - padding, Math.min(circle.x, rect.x + rect.w / 2 + padding));
  const cy = Math.max(rect.y - rect.h / 2 - padding, Math.min(circle.y, rect.y + rect.h / 2 + padding));
  const dx = circle.x - cx;
  const dy = circle.y - cy;
  return dx * dx + dy * dy < circle.r * circle.r;
}

function update(dt) {
  if (!running || choosingUpgrade) return;
  const boosting = keys[' '] && fuel > 0;
  fuel = ArcadeCommon.Draw.clamp(fuel + (boosting ? -boostDrain : fuelRegen) * dt, 0, fuelCapacity);
  const boost = boosting ? 1.55 : 1;
  let direction = 0;
  if (keys.ArrowLeft || keys.a) direction -= 1;
  if (keys.ArrowRight || keys.d) direction += 1;
  player.x += direction * player.speed * boost * dt;
  player.x = Math.max(player.w / 2 + 12, Math.min(W - player.w / 2 - 12, player.x));
  player.tilt += (direction * .18 - player.tilt) * Math.min(1, dt * 8);

  missileCooldown -= dt;
  if (keys.j) fireMissile();

  for (const star of stars) {
    star.y += star.speed * dt * (boosting ? 1.8 : 1);
    if (star.y > H) { star.y = 0; star.x = random() * W; }
  }

  spawnMeteor -= dt;
  spawnCrystal -= dt;
  invulnerable -= dt;
  shake -= dt;
  flashTimer = Math.max(0, flashTimer - dt);

  if (spawnMeteor <= 0) {
    spawnMeteorObject();
    spawnMeteor = Math.max(.38, 1.05 - score * .004) * (.75 + random() * .5);
  }
  if (spawnCrystal <= 0) {
    spawnCrystalObject();
    spawnCrystal = 1.2 + random() * 1.3;
  }

  for (const meteor of meteors) meteor.y += meteor.speed * dt;
  meteors = meteors.filter(meteor => meteor.y < H + meteor.r * 2);

  for (const crystal of crystals) {
    crystal.y += crystal.speed * dt;
    crystal.x = ArcadeCommon.Draw.clamp(crystal.x + (crystal.drift + Math.sin(crystal.phase) * 20) * dt, crystal.r, W - crystal.r);
    crystal.phase += dt * 4;
  }
  crystals = crystals.filter(crystal => crystal.y < H + 30);

  for (const missile of missiles) missile.y -= missile.speed * dt;
  missiles = missiles.filter(missile => missile.y > -30);

  for (let i = missiles.length - 1; i >= 0; i--) {
    if (boss) {
      const dx = missiles[i].x - boss.x;
      const dy = missiles[i].y - boss.y;
      if (dx * dx + dy * dy < (missiles[i].r + boss.r) ** 2) {
        missiles.splice(i, 1);
        boss.hp--;
        burst(boss.x, boss.y, '#ff9b72', 5);
        bossHpTextEl.textContent = `${boss.hp} / ${boss.maxHp}`;
        bossHpFill.style.width = `${Math.max(0, boss.hp / boss.maxHp * 100)}%`;
        if (boss.hp <= 0) {
          burst(boss.x, boss.y, '#ffd76a', 34);
          boss = null;
          bossShots = [];
          bossHud.hidden = true;
          lives++;
          addScore(120);
          statusEl.textContent = '首领已击破！获得 1 点生命与星际悬赏。';
          beep(760, .24, 'triangle');
        }
        continue;
      }
    }
    for (let j = meteors.length - 1; j >= 0; j--) {
      const dx = missiles[i].x - meteors[j].x;
      const dy = missiles[i].y - meteors[j].y;
      if (dx * dx + dy * dy < (missiles[i].r + meteors[j].r) ** 2) {
        const hitX = meteors[j].x;
        const hitY = meteors[j].y;
        meteors.splice(j, 1);
        missiles.splice(i, 1);
        burst(hitX, hitY, '#ffd76a', 16);
        beep(150, .12, 'triangle');
        addScore(5 + meteorBonus);
        if (choosingUpgrade) return;
        break;
      }
    }
  }

  for (let i = meteors.length - 1; i >= 0; i--) {
    if (invulnerable <= 0 && rectCircleHit(player, meteors[i])) {
      meteors.splice(i, 1);
      damagePlayer();
      if (!running) return;
    }
  }

  if (boss) {
    boss.phase += dt;
    boss.x += boss.direction * boss.speed * dt;
    if (boss.x < boss.r || boss.x > W - boss.r) boss.direction *= -1;
    boss.y = 112 + Math.sin(boss.phase * 1.7) * 18;
    boss.shotTimer -= dt;
    if (boss.shotTimer <= 0) {
      const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
      bossShots.push({ x: boss.x, y: boss.y + boss.r * .6, vx: Math.cos(angle) * 190, vy: Math.sin(angle) * 190, r: 7 });
      boss.shotTimer = 1.35;
    }
  }
  for (const shot of bossShots) {
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
  }
  bossShots = bossShots.filter(shot => shot.y < H + 20 && shot.x > -20 && shot.x < W + 20);
  for (let index = bossShots.length - 1; index >= 0; index--) {
    if (invulnerable <= 0 && rectCircleHit(player, bossShots[index])) {
      bossShots.splice(index, 1);
      damagePlayer();
      if (!running) return;
    }
  }
  if (boss && invulnerable <= 0 && rectCircleHit(player, boss)) {
    damagePlayer();
    if (!running) return;
  }

  for (let i = crystals.length - 1; i >= 0; i--) {
    if (rectCircleHit(player, crystals[i], pickupRadius)) {
      const crystalX = crystals[i].x;
      const crystalY = crystals[i].y;
      crystals.splice(i, 1);
      burst(crystalX, crystalY, '#77e6ff', 14);
      addScore(10 + crystalBonus);
      addExperience(10);
      beep(620 + (score % 50) * 3, .09);
      if (choosingUpgrade) return;
    }
    updateHud();
  }

  for (const particle of particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
    particle.life -= dt * 1.8;
  }
  particles = particles.filter(particle => particle.life > 0);
}

function drawShip() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.tilt);
  if (invulnerable > 0 && Math.floor(invulnerable * 12) % 2 === 0) ctx.globalAlpha = .35;

  const flame = 18 + Math.random() * 10 + (keys[' '] && fuel > 0 ? 12 : 0);
  const gradient = ctx.createLinearGradient(0, 20, 0, 20 + flame);
  gradient.addColorStop(0, '#fff5a6');
  gradient.addColorStop(.45, '#77e6ff');
  gradient.addColorStop(1, 'rgba(119,230,255,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-8, 22); ctx.lineTo(0, 22 + flame); ctx.lineTo(8, 22); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#8ba8d8';
  ctx.beginPath(); ctx.moveTo(-20, 17); ctx.lineTo(-35, 30); ctx.lineTo(-10, 24); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(20, 17); ctx.lineTo(35, 30); ctx.lineTo(10, 24); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#eef7ff';
  ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(20, -12, 18, 18); ctx.lineTo(-18, 18); ctx.quadraticCurveTo(-20, -12, 0, -30); ctx.fill();
  ctx.fillStyle = '#77e6ff';
  ctx.beginPath(); ctx.ellipse(0, -7, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawMeteor(meteor) {
  ctx.save();
  ctx.translate(meteor.x, meteor.y);
  ctx.rotate(meteor.y * .006);
  ctx.fillStyle = '#6f7087';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2;
    const rr = meteor.r * (.82 + Math.sin(i * 5.31) * .13);
    const x = Math.cos(angle) * rr;
    const y = Math.sin(angle) * rr;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#999bad';
  ctx.beginPath(); ctx.arc(-meteor.r * .25, -meteor.r * .2, meteor.r * .22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#55566a';
  ctx.beginPath(); ctx.arc(meteor.r * .35, meteor.r * .25, meteor.r * .14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCrystal(crystal) {
  ctx.save();
  ctx.translate(crystal.x, crystal.y);
  ctx.rotate(Math.sin(crystal.phase) * .12);
  ctx.shadowColor = '#77e6ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#9af3ff';
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(13, -4); ctx.lineTo(8, 15); ctx.lineTo(-8, 15); ctx.lineTo(-13, -4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dffcff';
  ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 15); ctx.lineTo(-8, 15); ctx.lineTo(-13, -4); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawMissile(missile) {
  ctx.save();
  ctx.translate(missile.x, missile.y);
  ctx.shadowColor = '#ffb35c';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#fff3bd';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(5, 6);
  ctx.lineTo(0, 10);
  ctx.lineTo(-5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBoss() {
  if (!boss) return;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.shadowColor = '#ff5d83';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#57223f';
  ctx.beginPath();
  ctx.moveTo(-boss.r, -8); ctx.lineTo(-boss.r - 22, -boss.r * .8);
  ctx.lineTo(-boss.r * .65, -boss.r * .55); ctx.lineTo(-boss.r * .35, -boss.r);
  ctx.lineTo(0, -boss.r * .65); ctx.lineTo(boss.r * .35, -boss.r);
  ctx.lineTo(boss.r * .65, -boss.r * .55); ctx.lineTo(boss.r + 22, -boss.r * .8);
  ctx.lineTo(boss.r, -8); ctx.lineTo(boss.r * .7, boss.r * .75);
  ctx.lineTo(0, boss.r); ctx.lineTo(-boss.r * .7, boss.r * .75); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff789f';
  ctx.beginPath(); ctx.ellipse(0, 0, boss.r * .68, boss.r * .72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0bd';
  ctx.beginPath(); ctx.ellipse(-15, -5, 6, 9, -.25, 0, Math.PI * 2); ctx.ellipse(15, -5, 6, 9, .25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4c1834';
  ctx.beginPath(); ctx.arc(-15, -5, 2.5, 0, Math.PI * 2); ctx.arc(15, -5, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6f2245'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-12, 16); ctx.quadraticCurveTo(0, 27, 12, 16); ctx.stroke();
  ctx.restore();
}

function drawBossShot(shot) {
  ctx.save();
  ctx.shadowColor = '#ff6489';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffd2df';
  ctx.beginPath(); ctx.arc(shot.x, shot.y, shot.r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function draw() {
  ctx.save();
  if (shake > 0) ctx.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);

  ctx.fillStyle = '#090d27';
  ctx.fillRect(0, 0, W, H);

  for (const star of stars) {
    ctx.globalAlpha = star.a;
    ctx.fillStyle = '#d9efff';
    ctx.beginPath(); ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const meteor of meteors) drawMeteor(meteor);
  for (const crystal of crystals) drawCrystal(crystal);
  drawBoss();
  for (const shot of bossShots) drawBossShot(shot);
  drawShip();
  for (const missile of missiles) drawMissile(missile);

  for (const particle of particles) {
    ctx.globalAlpha = particle.life;
    ctx.fillStyle = particle.color;
    ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (flashTimer > 0) {
    ctx.fillStyle = `rgba(255, 242, 248, ${flashTimer / .18 * .22})`;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function startGame() {
  resetGame();
  running = true;
  startScreen.classList.add('hidden');
  levelUpScreen.classList.add('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'true');
  gameOverScreen.classList.add('hidden');
  statusEl.textContent = '任务进行中';
  beep(440, .12);
}

function endGame() {
  running = false;
  finalScoreEl.textContent = score;
  gameOverScreen.classList.remove('hidden');
  statusEl.textContent = '任务结束';
  recordScore(score);
  draw();
}

function renderLeaderboard(records) {
  if (records) {
    ArcadeLeaderboard.render(leaderboardList, records);
    return;
  }
  try {
    ArcadeLeaderboard.render(leaderboardList, ArcadeLeaderboard.get('collector'));
  } catch (error) {
    leaderboardList.replaceChildren();
    statusEl.textContent = `排行榜读取失败：${error.message}`;
  }
}

function recordScore(finalScore) {
  try {
    const records = ArcadeLeaderboard.record('collector', finalScore, `飞船等级 ${level}`);
    renderLeaderboard(records);
  } catch (error) {
    statusEl.textContent = `排行榜保存失败：${error.message}`;
  }
}

document.getElementById('startButton').addEventListener('click', startGame);
document.getElementById('restartButton').addEventListener('click', startGame);
clearLeaderboardButton.addEventListener('click', () => {
  try {
    ArcadeLeaderboard.clear('collector');
    renderLeaderboard();
  } catch (error) {
    statusEl.textContent = `排行榜清理失败：${error.message}`;
  }
});

window.addEventListener('keydown', event => {
  const key = event.key === ' ' ? ' ' : (event.key.length === 1 ? event.key.toLowerCase() : event.key);
  if (ArcadeCommon.Pause.isPaused()) return;
  keys[key] = true;
  if (key.toLowerCase() === 'j' && !event.repeat) fireMissile();
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
});
window.addEventListener('keyup', event => {
  const key = event.key === ' ' ? ' ' : (event.key.length === 1 ? event.key.toLowerCase() : event.key);
  keys[key] = false;
});

let pointerActive = false;
canvas.addEventListener('pointerdown', event => { pointerActive = true; movePointer(event); });
canvas.addEventListener('pointermove', event => { if (pointerActive) movePointer(event); });
window.addEventListener('pointerup', () => { pointerActive = false; });
function movePointer(event) {
  if (!running) return;
  const rect = canvas.getBoundingClientRect();
  player.x = (event.clientX - rect.left) / rect.width * W;
}

renderLeaderboard();
draw();
document.getElementById('dailySeed').textContent = dailySeedText;
ArcadeCommon.Input.createTouchControls(
  document.getElementById('collectorTouchControls'),
  'joystick',
  [
    { key: ' ', label: '冲刺', className: 'touch-action-boost' },
    { key: 'j', label: '发射', className: 'touch-action-fire' }
  ]
);
ArcadeCommon.Loop.start(update, draw);
