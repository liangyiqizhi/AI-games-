const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const livesEl = document.getElementById('lives');
const statusEl = document.getElementById('statusText');
const startScreen = document.getElementById('startScreen');
const levelUpScreen = document.getElementById('levelUpScreen');
const levelUpLevelEl = document.getElementById('levelUpLevel');
const upgradeChoicesEl = document.getElementById('upgradeChoices');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const soundButton = document.getElementById('soundButton');
const leaderboardList = document.getElementById('leaderboardList');
const clearLeaderboardButton = document.getElementById('clearLeaderboardButton');

const W = canvas.width;
const H = canvas.height;
const keys = {};
let running = false;
let muted = false;
let score = 0;
let level = 1;
let pendingLevelUps = 0;
let choosingUpgrade = false;
let lives = 3;
let lastTime = 0;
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

const player = { x: W / 2, y: H - 82, w: 46, h: 54, speed: 330, tilt: 0 };
let meteors = [];
let crystals = [];
let missiles = [];
let particles = [];

const stars = Array.from({ length: 110 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  r: Math.random() * 1.5 + .3,
  a: Math.random() * .7 + .2,
  speed: Math.random() * 18 + 8
}));

const leaderboardKey = 'starlightCollectorLeaderboard';

const upgrades = [
  { id: 'ion-engine', name: '离子超载', description: '飞船移动速度提升 12%。' },
  { id: 'rapid-fire', name: '急速装填', description: '导弹发射间隔缩短 18%。' },
  { id: 'split-shot', name: '分裂弹头', description: '每次发射额外射出一枚导弹。' },
  { id: 'crystal-resonance', name: '星晶共鸣', description: '每颗星晶额外获得 5 分。' },
  { id: 'magnetic-field', name: '引力捕手', description: '星晶收集范围扩大 8 像素。' },
  { id: 'scavenger', name: '陨石回收', description: '导弹击毁陨石额外获得 5 分。' },
  { id: 'hull-plating', name: '强化装甲', description: '立即获得 1 点生命。' },
  { id: 'phase-drive', name: '相位引擎', description: '受伤后的无敌时间延长 0.35 秒。' }
];

function resetGame() {
  score = 0;
  level = 1;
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
  meteors = [];
  crystals = [];
  missiles = [];
  particles = [];
  player.x = W / 2;
  invulnerable = 0;
  missileCooldown = 0;
  spawnMeteor = 0;
  spawnCrystal = 0;
  levelUpScreen.classList.add('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'true');
  updateHud();
}

function updateHud() {
  scoreEl.textContent = score;
  levelEl.textContent = level;
  livesEl.textContent = lives;
}

function addScore(points) {
  score += points;
  while (score >= level * 100) {
    level++;
    pendingLevelUps++;
  }
  updateHud();
  if (pendingLevelUps > 0 && !choosingUpgrade) showLevelUp();
}

function showLevelUp() {
  choosingUpgrade = true;
  levelUpLevelEl.textContent = level;
  upgradeChoicesEl.innerHTML = '';
  const choices = upgrades.slice();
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
  statusEl.textContent = '选择一项飞船强化';
}

function selectUpgrade(upgrade) {
  switch (upgrade.id) {
    case 'ion-engine':
      player.speed *= 1.12;
      break;
    case 'rapid-fire':
      missileCooldownDuration *= .82;
      break;
    case 'split-shot':
      missileCount++;
      break;
    case 'crystal-resonance':
      crystalBonus += 5;
      break;
    case 'magnetic-field':
      pickupRadius += 8;
      break;
    case 'scavenger':
      meteorBonus += 5;
      break;
    case 'hull-plating':
      lives++;
      break;
    case 'phase-drive':
      collisionGraceBonus += .35;
      break;
  }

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
  if (muted) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const audio = new AudioCtx();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.07, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

function burst(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 150 + 40;
    particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color, r: Math.random() * 3 + 1 });
  }
}

function spawnMeteorObject() {
  const r = Math.random() * 18 + 16;
  meteors.push({ x: Math.random() * (W - r * 2) + r, y: -r * 2, r, speed: Math.random() * 95 + 145 + Math.min(score * 1.4, 180), spin: Math.random() * 2 - 1 });
}

function spawnCrystalObject() {
  const r = 14;
  crystals.push({ x: Math.random() * (W - r * 2) + r, y: -30, r, speed: Math.random() * 45 + 115, phase: Math.random() * 6.28 });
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
  if (choosingUpgrade) return;
  const boost = keys[' '] ? 1.55 : 1;
  let direction = 0;
  if (keys.ArrowLeft || keys.a) direction -= 1;
  if (keys.ArrowRight || keys.d) direction += 1;
  player.x += direction * player.speed * boost * dt;
  player.x = Math.max(player.w / 2 + 12, Math.min(W - player.w / 2 - 12, player.x));
  player.tilt += (direction * .18 - player.tilt) * Math.min(1, dt * 8);

  missileCooldown -= dt;
  if (keys.j) fireMissile();

  for (const star of stars) {
    star.y += star.speed * dt * (keys[' '] ? 1.8 : 1);
    if (star.y > H) { star.y = 0; star.x = Math.random() * W; }
  }

  spawnMeteor -= dt;
  spawnCrystal -= dt;
  invulnerable -= dt;
  shake -= dt;

  if (spawnMeteor <= 0) {
    spawnMeteorObject();
    spawnMeteor = Math.max(.38, 1.05 - score * .004) * (.75 + Math.random() * .5);
  }
  if (spawnCrystal <= 0) {
    spawnCrystalObject();
    spawnCrystal = 1.2 + Math.random() * 1.3;
  }

  for (const meteor of meteors) meteor.y += meteor.speed * dt;
  meteors = meteors.filter(meteor => meteor.y < H + meteor.r * 2);

  for (const crystal of crystals) {
    crystal.y += crystal.speed * dt;
    crystal.phase += dt * 4;
  }
  crystals = crystals.filter(crystal => crystal.y < H + 30);

  for (const missile of missiles) missile.y -= missile.speed * dt;
  missiles = missiles.filter(missile => missile.y > -30);

  for (let i = missiles.length - 1; i >= 0; i--) {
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
      lives--;
      invulnerable = 1.25 + collisionGraceBonus;
      shake = .35;
      burst(player.x, player.y, '#ff89bd', 18);
      beep(90, .18, 'sawtooth');
      updateHud();
      if (lives <= 0) endGame();
    }
  }

  for (let i = crystals.length - 1; i >= 0; i--) {
    if (rectCircleHit(player, crystals[i], pickupRadius)) {
      const crystalX = crystals[i].x;
      const crystalY = crystals[i].y;
      crystals.splice(i, 1);
      burst(crystalX, crystalY, '#77e6ff', 14);
      addScore(10 + crystalBonus);
      beep(620 + (score % 50) * 3, .09);
      if (choosingUpgrade) return;
    }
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

  const flame = 18 + Math.random() * 10 + (keys[' '] ? 12 : 0);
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
  drawShip();
  for (const missile of missiles) drawMissile(missile);

  for (const particle of particles) {
    ctx.globalAlpha = particle.life;
    ctx.fillStyle = particle.color;
    ctx.beginPath(); ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function loop(timestamp) {
  const dt = Math.min(.033, (timestamp - lastTime) / 1000 || 0);
  lastTime = timestamp;
  if (running) {
    update(dt);
    draw();
  }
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
  statusEl.textContent = '任务进行中';
  beep(440, .12);
}

function endGame() {
  running = false;
  finalScoreEl.textContent = score;
  recordScore(score);
  gameOverScreen.classList.remove('hidden');
  statusEl.textContent = '任务结束';
  draw();
}

function loadLeaderboard() {
  try {
    const records = JSON.parse(localStorage.getItem(leaderboardKey));
    return Array.isArray(records) ? records : [];
  } catch (_) {
    return [];
  }
}

function saveLeaderboard(records) {
  localStorage.setItem(leaderboardKey, JSON.stringify(records.slice(0, 5)));
}

function renderLeaderboard() {
  const records = loadLeaderboard();
  leaderboardList.innerHTML = '';
  if (records.length === 0) {
    leaderboardList.innerHTML = '<li class="empty-record"><span>暂无记录</span></li>';
    return;
  }
  records.forEach((record, index) => {
    const item = document.createElement('li');
    item.innerHTML = `<span class="rank">${index + 1}</span><strong>${record.score}</strong><time>${record.date}</time>`;
    leaderboardList.appendChild(item);
  });
}

function recordScore(score) {
  const now = new Date();
  const date = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const records = loadLeaderboard();
  records.push({ score, date });
  records.sort((a, b) => b.score - a.score);
  saveLeaderboard(records);
  renderLeaderboard();
}

document.getElementById('startButton').addEventListener('click', startGame);
document.getElementById('restartButton').addEventListener('click', startGame);
soundButton.addEventListener('click', () => {
  muted = !muted;
  soundButton.textContent = muted ? '🔇' : '🔊';
});
clearLeaderboardButton.addEventListener('click', () => {
  localStorage.removeItem(leaderboardKey);
  renderLeaderboard();
});

renderLeaderboard();

window.addEventListener('keydown', event => {
  const key = event.key === ' ' ? ' ' : (event.key.length === 1 ? event.key.toLowerCase() : event.key);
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
requestAnimationFrame(loop);
