const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const killsEl = document.getElementById('kills');
const levelEl = document.getElementById('level');
const characterNameEl = document.getElementById('characterName');
const healthEl = document.getElementById('health');
const timerEl = document.getElementById('timer');
const xpBar = document.getElementById('xpBar');
const bossHud = document.getElementById('bossHud');
const bossNameEl = document.getElementById('bossName');
const bossHpTextEl = document.getElementById('bossHpText');
const bossHpTrack = document.getElementById('bossHpTrack');
const bossHpFill = document.getElementById('bossHpFill');
const loadoutBar = document.getElementById('loadoutBar');
const statusEl = document.getElementById('statusText');
const startScreen = document.getElementById('startScreen');
const characterChoicesEl = document.getElementById('characterChoices');
const levelUpScreen = document.getElementById('levelUpScreen');
const levelUpLevelEl = document.getElementById('levelUpLevel');
const upgradeChoicesEl = document.getElementById('upgradeChoices');
const gameOverScreen = document.getElementById('gameOverScreen');
const finalScoreEl = document.getElementById('finalScore');
const finalKillsEl = document.getElementById('finalKills');
const finalTimeEl = document.getElementById('finalTime');
const leaderboardList = document.getElementById('leaderboardList');

const W = canvas.width;
const H = canvas.height;
const WORLD_W = 2880;
const WORLD_H = 1920;
const GRID_SIZE = 80;
const keys = {};
const player = { x: WORLD_W / 2, y: WORLD_H / 2, r: 14, speed: 245, hp: 5, maxHp: 5, invulnerable: 0, facing: -Math.PI / 2 };
const camera = { x: 0, y: 0 };
const stars = Array.from({ length: 420 }, () => ({
  x: Math.random() * WORLD_W,
  y: Math.random() * WORLD_H,
  r: Math.random() * 1.4 + .3,
  alpha: Math.random() * .5 + .18
}));

const mapRegions = [
  { x: 1440, y: 960, radius: 400, color: 'rgba(86, 128, 198, .15)', name: '星海中继站' },
  { x: 420, y: 420, radius: 360, color: 'rgba(63, 117, 184, .16)', name: '霜环星云' },
  { x: 1390, y: 370, radius: 390, color: 'rgba(164, 73, 151, .15)', name: '赤辉裂谷' },
  { x: 2440, y: 450, radius: 400, color: 'rgba(90, 71, 174, .16)', name: '虚空回廊' },
  { x: 510, y: 1480, radius: 420, color: 'rgba(70, 155, 125, .15)', name: '翡翠漂流带' },
  { x: 1540, y: 1430, radius: 420, color: 'rgba(169, 112, 62, .13)', name: '远古残骸区' },
  { x: 2480, y: 1480, radius: 390, color: 'rgba(77, 146, 177, .14)', name: '寂静冰海' }
];

const mapLandmarks = [
  { x: 1440, y: 960, type: 'sanctum', name: '星海中继站' },
  { x: 420, y: 420, type: 'planet', name: '霜环星' },
  { x: 1390, y: 370, type: 'rift', name: '赤辉裂谷' },
  { x: 2440, y: 450, type: 'gate', name: '先民星门' },
  { x: 510, y: 1480, type: 'grove', name: '翡翠漂流带' },
  { x: 1540, y: 1430, type: 'ruins', name: '远古观测站' },
  { x: 2480, y: 1480, type: 'planet', name: '寂静冰海' }
];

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
let orbitAngle = 0;
let pickupRadius = 38;
let enemies = [];
let projectiles = [];
let hostileProjectiles = [];
let orbs = [];
let particles = [];
let thornZones = [];
let lightningArcs = [];
let shockwaves = [];
let nextBossAt = 45;
let bossSequence = 0;
let pointerTarget = null;
let pointerActive = false;

const characters = {
  astral: {
    name: '炽星学徒',
    shortName: '炽星',
    weapon: 'lance',
    signatureTalent: 'astralEcho',
    description: '星辉长矛 · 起始法术伤害 +1',
    damageBonus: 1,
    speedBonus: 0,
    maxHpBonus: 0
  },
  blade: {
    name: '环刃行者',
    shortName: '环刃',
    weapon: 'blades',
    signatureTalent: 'bladeTempo',
    description: '轨道环刃 · 移动速度 +35',
    damageBonus: 0,
    speedBonus: 35,
    maxHpBonus: 0
  },
  medic: {
    name: '虚空医师',
    shortName: '医师',
    weapon: 'nova',
    signatureTalent: 'novaMastery',
    description: '新星脉冲 · 最大生命 +1',
    damageBonus: 0,
    speedBonus: 0,
    maxHpBonus: 1
  },
  frost: {
    name: '冰霜守望者',
    shortName: '冰霜',
    weapon: 'frost',
    signatureTalent: 'frostMastery',
    description: '寒晶飞刃 · 冰霜减速时间延长',
    damageBonus: 0,
    speedBonus: 0,
    maxHpBonus: 0,
    frostDurationBonus: .8
  },
  storm: {
    name: '雷鸣先知',
    shortName: '雷鸣',
    weapon: 'lightning',
    signatureTalent: 'stormChain',
    description: '跃迁闪电 · 闪电额外弹跳一次',
    damageBonus: 0,
    speedBonus: 0,
    maxHpBonus: 0,
    chainBonus: 1
  },
  grove: {
    name: '森罗使者',
    shortName: '森罗',
    weapon: 'seed',
    signatureTalent: 'rootEcho',
    description: '荆棘秘种 · 荆棘区域持续更久',
    damageBonus: 0,
    speedBonus: 0,
    maxHpBonus: 0,
    zoneDurationBonus: .7
  }
};

const weaponDefinitions = {
  lance: { name: '星辉长矛', icon: '✦', color: '#bdf7ff' },
  blades: { name: '轨道环刃', icon: '◈', color: '#ffacd4' },
  nova: { name: '新星脉冲', icon: '✧', color: '#c6a9ff' },
  frost: { name: '寒晶飞刃', icon: '❄', color: '#9defff' },
  lightning: { name: '跃迁闪电', icon: 'ϟ', color: '#ffe28c' },
  seed: { name: '荆棘秘种', icon: '❋', color: '#9af0c1' }
};

const talentDefinitions = [
  { id: 'fleetfoot', name: '风行步伐', description: '移动速度提升 24。', maxLevel: 5 },
  { id: 'vitality', name: '星裔血脉', description: '最大生命 +1，并恢复 1 点生命。', maxLevel: 5 },
  { id: 'magnet', name: '引力感知', description: '星尘吸取范围扩大 18。', maxLevel: 5 },
  { id: 'stardust', name: '星尘亲和', description: '每颗星尘额外提供 1 点经验。', maxLevel: 5 },
  { id: 'focus', name: '法术专注', description: '所有武器伤害提升 12%。', maxLevel: 5 }
];

const signatureTalents = {
  astralEcho: { name: '星辉共鸣', description: '星辉长矛伤害 +1。', maxLevel: 5 },
  bladeTempo: { name: '疾刃之舞', description: '轨道环刃旋转速度提升 20%。', maxLevel: 5 },
  novaMastery: { name: '脉冲协调', description: '新星脉冲范围扩大 14。', maxLevel: 5 },
  frostMastery: { name: '霜息共鸣', description: '寒晶飞刃的减速效果延长 0.5 秒。', maxLevel: 5 },
  stormChain: { name: '雷链回响', description: '跃迁闪电额外弹跳一个目标。', maxLevel: 5 },
  rootEcho: { name: '根须回响', description: '荆棘区域持续时间延长 0.45 秒。', maxLevel: 5 }
};

const bossDefinitions = [
  { id: 'colossus', name: '蚀月巨像', skill: '地脉震击', color: '#ff647f' },
  { id: 'weaver', name: '虚空织主', skill: '裂隙弹幕', color: '#bd8bff' },
  { id: 'hunter', name: '星骸猎手', skill: '彗星突袭', color: '#ffc15e' }
];

let selectedCharacterId = 'astral';
let character = characters[selectedCharacterId];
let weaponLevels = {};
let weaponCooldowns = {};
let talentRanks = {};

function updateCamera() {
  camera.x = Math.max(0, Math.min(WORLD_W - W, player.x - W / 2));
  camera.y = Math.max(0, Math.min(WORLD_H - H, player.y - H / 2));
}

function resetGame() {
  character = characters[selectedCharacterId];
  elapsed = 0;
  kills = 0;
  level = 1;
  xp = 0;
  xpNeeded = 9;
  pendingLevelUps = 0;
  spawnTimer = .7;
  nextBossAt = 45;
  bossSequence = 0;
  orbitAngle = 0;
  pickupRadius = 38;
  weaponLevels = { [character.weapon]: 1 };
  weaponCooldowns = { lance: .2, blades: .2, nova: .2, frost: .2, lightning: .2, seed: .2 };
  talentRanks = {};
  player.x = WORLD_W / 2;
  player.y = WORLD_H / 2;
  player.facing = -Math.PI / 2;
  player.speed = 245 + character.speedBonus;
  player.maxHp = 5 + character.maxHpBonus;
  player.hp = player.maxHp;
  player.invulnerable = 0;
  updateCamera();
  enemies = [];
  projectiles = [];
  hostileProjectiles = [];
  orbs = [];
  particles = [];
  thornZones = [];
  lightningArcs = [];
  shockwaves = [];
  pointerTarget = null;
  choosingUpgrade = false;
  levelUpScreen.classList.add('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'true');
  bossHud.classList.add('hidden');
  bossHud.setAttribute('aria-hidden', 'true');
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
  characterNameEl.textContent = character.shortName;
  healthEl.textContent = `${player.hp}/${player.maxHp}`;
  timerEl.textContent = formatTime(elapsed);
  xpBar.style.width = `${Math.min(100, xp / xpNeeded * 100)}%`;
  updateLoadout();
  updateBossHud();
}

function updateBossHud() {
  const boss = enemies.find(enemy => enemy.isBoss);
  if (!boss) {
    bossHud.classList.add('hidden');
    bossHud.setAttribute('aria-hidden', 'true');
    return;
  }
  const ratio = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
  bossNameEl.textContent = `${boss.name} · ${boss.skillName}`;
  bossHpTextEl.textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
  bossHpFill.style.width = `${ratio * 100}%`;
  bossHpFill.style.background = `linear-gradient(90deg, ${boss.color}, #ffb18f)`;
  bossHpTrack.setAttribute('aria-valuemax', String(boss.maxHp));
  bossHpTrack.setAttribute('aria-valuenow', String(Math.max(0, Math.ceil(boss.hp))));
  bossHud.classList.remove('hidden');
  bossHud.setAttribute('aria-hidden', 'false');
}

function updateLoadout() {
  const chips = Object.entries(weaponLevels)
    .filter(([, weaponLevel]) => weaponLevel > 0)
    .map(([id, weaponLevel]) => `<span class="loadout-chip weapon-chip">${weaponDefinitions[id].icon} ${weaponDefinitions[id].name} Lv.${weaponLevel}</span>`);
  const talentCount = Object.values(talentRanks).reduce((sum, rank) => sum + rank, 0);
  if (talentCount > 0) {
    chips.push(`<span class="loadout-chip talent-chip">天赋 ${talentCount} 阶</span>`);
  }
  const signature = `${selectedCharacterId}|${chips.join('|')}`;
  if (loadoutBar.dataset.signature !== signature) {
    loadoutBar.dataset.signature = signature;
    loadoutBar.innerHTML = chips.join('');
  }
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

function weaponUpgradeChoice(id) {
  const currentLevel = weaponLevels[id] || 0;
  const nextLevel = currentLevel + 1;
  const descriptions = {
    lance: currentLevel === 0
      ? '解锁自动追踪敌人的远程星弹。'
      : `星弹升至 ${nextLevel} 级：提升伤害、射速或弹体数量。`,
    blades: currentLevel === 0
      ? '解锁环绕角色旋转并自动切割敌人的环刃。'
      : `环刃升至 ${nextLevel} 级：增加环刃数量或切割伤害。`,
    nova: currentLevel === 0
      ? '解锁周期释放、伤害附近敌人的新星爆发。'
      : `新星脉冲升至 ${nextLevel} 级：扩大爆炸半径并提升伤害。`,
    frost: currentLevel === 0
      ? '解锁自动追踪并能减缓敌人的寒晶飞刃。'
      : `寒晶飞刃升至 ${nextLevel} 级：增加飞刃数量、伤害与减速时间。`,
    lightning: currentLevel === 0
      ? '解锁在敌人之间跃迁、连续打击的闪电。'
      : `跃迁闪电升至 ${nextLevel} 级：增加弹跳次数与伤害。`,
    seed: currentLevel === 0
      ? '解锁在敌群中生成荆棘区域、持续伤害敌人的秘种。'
      : `荆棘秘种升至 ${nextLevel} 级：扩大区域并延长持续时间。`
  };
  return {
    type: 'weapon',
    id,
    name: `${weaponDefinitions[id].name}${currentLevel === 0 ? ' · 解锁' : ` · 升级 ${nextLevel}`}`,
    description: descriptions[id]
  };
}

function availableUpgrades() {
  const weapons = Object.keys(weaponDefinitions)
    .filter(id => (weaponLevels[id] || 0) < 5)
    .map(weaponUpgradeChoice);
  const talents = talentDefinitions
    .filter(talent => (talentRanks[talent.id] || 0) < talent.maxLevel)
    .map(talent => ({
      type: 'talent',
      id: talent.id,
      name: `${talent.name} · 天赋 ${((talentRanks[talent.id] || 0) + 1)}`,
      description: talent.description
    }));
  const signature = signatureTalents[character.signatureTalent];
  if ((talentRanks[character.signatureTalent] || 0) < signature.maxLevel) {
    talents.push({
      type: 'talent',
      id: character.signatureTalent,
      name: `${signature.name} · 天赋 ${(talentRanks[character.signatureTalent] || 0) + 1}`,
      description: signature.description
    });
  }
  return { weapons, talents };
}

function shuffled(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function showLevelUp() {
  choosingUpgrade = true;
  levelUpLevelEl.textContent = level;
  upgradeChoicesEl.innerHTML = '';
  const available = availableUpgrades();
  const weapons = shuffled(available.weapons);
  const talents = shuffled(available.talents);
  const choices = [];
  const signature = talents.find(talent => talent.id === character.signatureTalent);
  const otherTalents = talents.filter(talent => talent.id !== character.signatureTalent);
  if (weapons.length && signature) {
    choices.push(weapons.shift(), signature);
  } else if (weapons.length && otherTalents.length) {
    choices.push(weapons.shift(), otherTalents.shift());
  }
  choices.push(...shuffled(weapons.concat(otherTalents)).slice(0, 3 - choices.length));
  shuffled(choices).forEach(upgrade => {
    const button = document.createElement('button');
    button.className = `upgrade-choice ${upgrade.type === 'talent' ? 'talent-upgrade' : 'weapon-upgrade'}`;
    button.type = 'button';
    button.dataset.upgradeType = upgrade.type;
    button.dataset.upgradeId = upgrade.id;
    const category = document.createElement('small');
    category.textContent = upgrade.type === 'weapon' ? '武器强化' : '角色天赋';
    const name = document.createElement('strong');
    name.textContent = upgrade.name;
    const description = document.createElement('span');
    description.textContent = upgrade.description;
    button.append(category, name, description);
    button.addEventListener('click', () => selectUpgrade(upgrade));
    upgradeChoicesEl.appendChild(button);
  });
  levelUpScreen.classList.remove('hidden');
  levelUpScreen.setAttribute('aria-hidden', 'false');
  upgradeChoicesEl.querySelector('button').focus();
  statusEl.textContent = '选择一项星尘强化';
}

function selectUpgrade(upgrade) {
  if (upgrade.type === 'weapon') {
    weaponLevels[upgrade.id] = (weaponLevels[upgrade.id] || 0) + 1;
    weaponCooldowns[upgrade.id] = 0;
  } else {
    talentRanks[upgrade.id] = (talentRanks[upgrade.id] || 0) + 1;
    switch (upgrade.id) {
      case 'fleetfoot':
        player.speed = Math.min(470, player.speed + 24);
        break;
      case 'vitality':
        player.maxHp++;
        player.hp = Math.min(player.maxHp, player.hp + 1);
        break;
      case 'magnet':
        pickupRadius = Math.min(150, pickupRadius + 18);
        break;
    }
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

function defeatEnemy(enemy) {
  const index = enemies.indexOf(enemy);
  if (index < 0) return;
  enemies.splice(index, 1);
  kills++;
  const reward = enemy.isBoss ? 12 : enemy.isElite ? 3 : 1;
  orbs.push({ x: enemy.x, y: enemy.y, r: enemy.isBoss ? 9 : 6, value: reward + (talentRanks.stardust || 0), phase: Math.random() * 6.28 });
  burst(enemy.x, enemy.y, enemy.color || '#ff75b5', enemy.isBoss ? 28 : 10);
  if (enemy.isBoss) {
    hostileProjectiles = [];
    statusEl.textContent = `${enemy.name}已被击破 · 获得大量星尘`;
  }
}

function randomSpawnPoint() {
  const angle = Math.random() * Math.PI * 2;
  const distance = Math.max(W, H) * .72 + Math.random() * 180;
  return {
    x: Math.max(28, Math.min(WORLD_W - 28, player.x + Math.cos(angle) * distance)),
    y: Math.max(28, Math.min(WORLD_H - 28, player.y + Math.sin(angle) * distance))
  };
}

function spawnEnemy() {
  const eliteChance = elapsed < 22 ? 0 : Math.min(.07 + (elapsed - 22) * .001, .14);
  const isElite = Math.random() < eliteChance;
  const roll = Math.random();
  let kind = 'crawler';
  if (roll < .24) kind = 'wisp';
  else if (roll < .43) kind = 'brute';
  else if (roll < .64 && elapsed > 12) kind = 'spitter';

  const profiles = {
    crawler: { name: '蚀星爪兽', radius: 14, speed: 54, hp: 1, color: '#d84c91', shape: 'spike' },
    wisp: { name: '幽蓝游灵', radius: 10, speed: 83, hp: 1, color: '#7bd5e8', shape: 'wisp' },
    brute: { name: '裂隙重兽', radius: 19, speed: 31, hp: 5, color: '#d87957', shape: 'brute' },
    spitter: { name: '虚空喷吐者', radius: 14, speed: 34, hp: 2, color: '#a27ade', shape: 'spitter' }
  };
  const profile = profiles[kind];
  const point = randomSpawnPoint();
  const scale = isElite ? 1.25 : 1;
  const maxHp = Math.ceil((profile.hp + Math.floor(elapsed / 70)) * (isElite ? 5 : 1));
  enemies.push({
    ...point,
    kind,
    name: isElite ? `精英${kind === 'brute' ? '重装体' : kind === 'spitter' ? '裂隙射手' : '蚀星兽'}` : profile.name,
    r: profile.radius * scale,
    speed: profile.speed + Math.min(elapsed * .04, 22),
    hp: maxHp,
    maxHp,
    color: isElite ? '#ffc45e' : profile.color,
    shape: profile.shape,
    isElite,
    isBoss: false,
    attackCooldown: 1.2 + Math.random() * 1.8,
    wobble: Math.random() * Math.PI * 2,
    slowTimer: 0,
    slowFactor: 1
  });
}

function spawnBoss() {
  const definition = bossDefinitions[bossSequence % bossDefinitions.length];
  const point = randomSpawnPoint();
  bossSequence++;
  const maxHp = 125 + Math.floor(elapsed * .6) + (bossSequence - 1) * 35;
  enemies.push({
    ...point,
    kind: definition.id,
    name: definition.name,
    skillName: definition.skill,
    r: 32,
    speed: 26 + Math.min(elapsed * .025, 12),
    hp: maxHp,
    maxHp,
    color: definition.color,
    shape: definition.id,
    isElite: false,
    isBoss: true,
    attackCooldown: 1,
    skillCooldown: 1.4,
    skillState: null,
    wobble: 0,
    slowTimer: 0,
    slowFactor: 1
  });
  nextBossAt = elapsed + 68;
  statusEl.textContent = `首领来袭：${definition.name} · ${definition.skill}`;
  updateBossHud();
}

function damagePlayer(amount, source) {
  if (!running || player.invulnerable > 0) return false;
  player.hp = Math.max(0, player.hp - amount);
  player.invulnerable = 1.05;
  burst(player.x, player.y, '#ff83ba', 14);
  statusEl.textContent = `${source} · 生命 ${player.hp}/${player.maxHp}`;
  updateHud();
  if (player.hp <= 0) {
    endGame();
    return true;
  }
  return false;
}

function moveEnemyTowardPlayer(enemy, dt, speedScale = 1) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy) || 1;
  const slowScale = enemy.slowTimer > 0 ? enemy.slowFactor : 1;
  enemy.x += dx / distance * enemy.speed * speedScale * slowScale * dt;
  enemy.y += dy / distance * enemy.speed * speedScale * slowScale * dt;
  enemy.wobble += dt * 3;
}

function fireHostileVolley(enemy, count = 1, spread = 0) {
  const baseAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : (i / (count - 1) - .5) * spread;
    const angle = baseAngle + offset;
    hostileProjectiles.push({
      x: enemy.x + Math.cos(angle) * (enemy.r + 4),
      y: enemy.y + Math.sin(angle) * (enemy.r + 4),
      vx: Math.cos(angle) * 210,
      vy: Math.sin(angle) * 210,
      r: enemy.isBoss ? 7 : 5,
      damage: 1,
      life: 4,
      color: enemy.isBoss ? enemy.color : '#b99bff',
      source: enemy.name
    });
  }
}

function updateSpitter(enemy, dt) {
  enemy.attackCooldown -= dt;
  const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
  if (distance > 245) {
    moveEnemyTowardPlayer(enemy, dt);
  } else if (distance < 165) {
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    const slowScale = enemy.slowTimer > 0 ? enemy.slowFactor : 1;
    enemy.x += dx / length * enemy.speed * slowScale * dt;
    enemy.y += dy / length * enemy.speed * slowScale * dt;
  }
  if (enemy.attackCooldown <= 0) {
    fireHostileVolley(enemy, enemy.isElite ? 3 : 1, enemy.isElite ? .34 : 0);
    enemy.attackCooldown = enemy.isElite ? 2.1 : 3.2;
  }
}

function startBossAttack(enemy) {
  if (enemy.kind === 'colossus') {
    enemy.skillState = { phase: 'warning', timer: .95, x: player.x, y: player.y, radius: 132 };
  } else if (enemy.kind === 'weaver') {
    enemy.skillState = { phase: 'warning', timer: .8, x: player.x, y: player.y };
  } else {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const length = Math.hypot(dx, dy) || 1;
    enemy.skillState = { phase: 'warning', timer: .72, dirX: dx / length, dirY: dy / length };
  }
}

function updateBoss(enemy, dt) {
  enemy.wobble += dt * 1.5;
  const action = enemy.skillState;
  if (!action) {
    enemy.skillCooldown -= dt;
    moveEnemyTowardPlayer(enemy, dt, 1);
    if (enemy.skillCooldown <= 0) startBossAttack(enemy);
    return;
  }

  if (action.phase === 'warning') {
    action.timer -= dt;
    moveEnemyTowardPlayer(enemy, dt, .28);
    if (action.timer > 0) return;

    if (enemy.kind === 'colossus') {
      shockwaves.push({ x: action.x, y: action.y, radius: action.radius, life: .45, color: enemy.color });
      if (Math.hypot(player.x - action.x, player.y - action.y) < action.radius) {
        damagePlayer(1, '蚀月巨像·地脉震击');
      }
      enemy.skillCooldown = 4.8;
      enemy.skillState = null;
    } else if (enemy.kind === 'weaver') {
      fireHostileVolley(enemy, 3, .46);
      enemy.skillCooldown = 3.6;
      enemy.skillState = null;
    } else {
      action.phase = 'dash';
      action.timer = .48;
    }
    return;
  }

  enemy.x += action.dirX * 520 * dt;
  enemy.y += action.dirY * 520 * dt;
  action.timer -= dt;
  if (action.timer <= 0) {
    enemy.skillCooldown = 4.2;
    enemy.skillState = null;
  }
}

function updateHostileProjectiles(dt) {
  for (let i = hostileProjectiles.length - 1; i >= 0; i--) {
    const shot = hostileProjectiles[i];
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    shot.life -= dt;
    if (shot.life <= 0 || shot.x < -24 || shot.x > W + 24 || shot.y < -24 || shot.y > H + 24) {
      hostileProjectiles.splice(i, 1);
      continue;
    }
    if (Math.hypot(shot.x - player.x, shot.y - player.y) >= shot.r + player.r) continue;
    hostileProjectiles.splice(i, 1);
    if (damagePlayer(shot.damage, `${shot.source}·弹幕`)) return true;
  }
  return false;
}

function nearestEnemy() {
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
  return target;
}

function weaponDamage(baseDamage, weaponId) {
  const focusBonus = (talentRanks.focus || 0) * .12;
  const signatureBonus = character.signatureTalent === 'astralEcho' && weaponId === 'lance'
    ? talentRanks.astralEcho || 0
    : 0;
  return (baseDamage + character.damageBonus + signatureBonus) * (1 + focusBonus);
}

function fireStarLance(weaponLevel) {
  const target = nearestEnemy();
  if (!target) return;

  const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
  const count = 1 + Math.floor((weaponLevel - 1) / 2);
  const spread = Math.min(.13 * (count - 1), .55);
  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : (i / (count - 1) - .5) * spread * 2;
    const angle = baseAngle + offset;
    projectiles.push({
      x: player.x + Math.cos(angle) * 19,
      y: player.y + Math.sin(angle) * 19,
      vx: Math.cos(angle) * (470 + weaponLevel * 12),
      vy: Math.sin(angle) * (470 + weaponLevel * 12),
      r: 5,
      damage: weaponDamage(1 + Math.floor((weaponLevel - 1) / 2), 'lance'),
      hitsLeft: 1 + Math.floor((weaponLevel - 1) / 2)
    });
  }
}

function fireFrostShard(weaponLevel) {
  const target = nearestEnemy();
  if (!target) return;
  const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
  const count = 1 + Math.floor((weaponLevel - 1) / 3);
  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : (i / (count - 1) - .5) * .3;
    const angle = baseAngle + offset;
    projectiles.push({
      x: player.x + Math.cos(angle) * 19,
      y: player.y + Math.sin(angle) * 19,
      vx: Math.cos(angle) * (390 + weaponLevel * 15),
      vy: Math.sin(angle) * (390 + weaponLevel * 15),
      r: 6,
      damage: weaponDamage(1 + Math.floor((weaponLevel - 1) / 3), 'frost'),
      hitsLeft: 1,
      kind: 'frost',
      slowDuration: 1.4 + weaponLevel * .12 + (character.frostDurationBonus || 0) + (talentRanks.frostMastery || 0) * .5
    });
  }
}

function castChainLightning(weaponLevel) {
  let target = nearestEnemy();
  if (!target) return;
  const maxTargets = 1 + Math.floor((weaponLevel - 1) / 2) + (character.chainBonus || 0) + (talentRanks.stormChain || 0);
  const hitTargets = new Set();
  let fromX = player.x;
  let fromY = player.y;
  const baseDamage = weaponDamage(1 + Math.floor((weaponLevel - 1) / 2), 'lightning');

  for (let i = 0; i < maxTargets && target; i++) {
    hitTargets.add(target);
    lightningArcs.push({ x1: fromX, y1: fromY, x2: target.x, y2: target.y, life: .22 });
    target.hp -= baseDamage * Math.max(.55, 1 - i * .12);
    burst(target.x, target.y, '#ffe28c', 5);
    if (target.hp <= 0) defeatEnemy(target);
    fromX = target.x;
    fromY = target.y;

    let nextTarget = null;
    let nearestDistance = (145 + weaponLevel * 8) ** 2;
    for (const enemy of enemies) {
      if (hitTargets.has(enemy)) continue;
      const distance = (enemy.x - fromX) ** 2 + (enemy.y - fromY) ** 2;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nextTarget = enemy;
      }
    }
    target = nextTarget;
  }
}

function plantThornZone(weaponLevel) {
  const target = nearestEnemy();
  if (!target) return;
  const duration = 2.2 + weaponLevel * .25 + (character.zoneDurationBonus || 0) + (talentRanks.rootEcho || 0) * .45;
  thornZones.push({
    x: target.x,
    y: target.y,
    radius: 34 + weaponLevel * 7,
    life: duration,
    duration,
    tick: .12,
    damage: weaponDamage(1 + Math.floor((weaponLevel - 1) / 3), 'seed')
  });
  burst(target.x, target.y, '#9af0c1', 7);
}

function updateThornZones(dt) {
  for (const zone of thornZones) {
    zone.life -= dt;
    zone.tick -= dt;
    if (zone.life <= 0) continue;
    if (zone.tick > 0) continue;
    zone.tick = .45;
    for (const enemy of enemies.slice()) {
      if (Math.hypot(enemy.x - zone.x, enemy.y - zone.y) > zone.radius + enemy.r) continue;
      enemy.hp -= zone.damage;
      burst(enemy.x, enemy.y, '#9af0c1', 3);
      if (enemy.hp <= 0) defeatEnemy(enemy);
    }
  }
  thornZones = thornZones.filter(zone => zone.life > 0);
  lightningArcs = lightningArcs.filter(arc => {
    arc.life -= dt;
    return arc.life > 0;
  });
}

function castNovaPulse(weaponLevel) {
  const radius = 88 + weaponLevel * 15 + (character.signatureTalent === 'novaMastery' ? (talentRanks.novaMastery || 0) * 14 : 0);
  const damage = weaponDamage(1 + Math.floor(weaponLevel / 2), 'nova');
  let hits = 0;
  for (const enemy of enemies.slice()) {
    if (Math.hypot(enemy.x - player.x, enemy.y - player.y) > radius + enemy.r) continue;
    enemy.hp -= damage;
    hits++;
    burst(enemy.x, enemy.y, '#c6a9ff', 5);
    if (enemy.hp <= 0) defeatEnemy(enemy);
  }
  burst(player.x, player.y, '#c6a9ff', 20 + weaponLevel * 3);
  if (hits > 0) statusEl.textContent = `新星脉冲命中 ${hits} 个目标`;
}

function updateOrbitBlades(dt, weaponLevel) {
  const tempoBonus = character.signatureTalent === 'bladeTempo' ? (talentRanks.bladeTempo || 0) * .2 : 0;
  orbitAngle += dt * (1.7 + weaponLevel * .2 + tempoBonus);
  const bladeCount = weaponLevel;
  const orbitRadius = 42 + Math.min(weaponLevel, 4) * 4;
  const defeatedEnemies = [];
  for (const enemy of enemies) {
    enemy.bladeCooldown = Math.max(0, (enemy.bladeCooldown || 0) - dt);
    if (enemy.bladeCooldown > 0) continue;
    for (let i = 0; i < bladeCount; i++) {
      const angle = orbitAngle + i / bladeCount * Math.PI * 2;
      const bladeX = player.x + Math.cos(angle) * orbitRadius;
      const bladeY = player.y + Math.sin(angle) * orbitRadius;
      if (Math.hypot(bladeX - enemy.x, bladeY - enemy.y) < enemy.r + 9) {
        enemy.hp -= weaponDamage(1 + Math.floor((weaponLevel - 1) / 3), 'blades');
        enemy.bladeCooldown = .58;
        burst(enemy.x, enemy.y, '#ffacd4', 6);
        if (enemy.hp <= 0) defeatedEnemies.push(enemy);
        break;
      }
    }
  }
  defeatedEnemies.forEach(defeatEnemy);
}

function updateWeapons(dt) {
  for (const [id, level] of Object.entries(weaponLevels)) {
    if (level <= 0) continue;
    if (id === 'blades') {
      updateOrbitBlades(dt, level);
      continue;
    }
    weaponCooldowns[id] = Math.max(0, (weaponCooldowns[id] || 0) - dt);
    if (weaponCooldowns[id] > 0) continue;
    if ((id === 'frost' || id === 'lightning' || id === 'seed') && !nearestEnemy()) continue;

    if (id === 'lance') {
      fireStarLance(level);
      weaponCooldowns[id] = Math.max(.2, .76 - level * .09);
    } else if (id === 'nova') {
      castNovaPulse(level);
      weaponCooldowns[id] = Math.max(1.25, 4.5 - level * .55);
    } else if (id === 'frost') {
      fireFrostShard(level);
      weaponCooldowns[id] = Math.max(.28, .95 - level * .08);
    } else if (id === 'lightning') {
      castChainLightning(level);
      weaponCooldowns[id] = Math.max(.65, 2.4 - level * .22);
    } else if (id === 'seed') {
      plantThornZone(level);
      weaponCooldowns[id] = Math.max(1.1, 4.1 - level * .42);
    }
  }
}

function endGame() {
  running = false;
  choosingUpgrade = false;
  const score = kills * 100 + Math.floor(elapsed);
  finalScoreEl.textContent = score;
  finalKillsEl.textContent = kills;
  finalTimeEl.textContent = formatTime(elapsed);
  gameOverScreen.classList.remove('hidden');
  statusEl.textContent = '星蚀降临 · 生存结束';
  try {
    const records = ArcadeLeaderboard.record('survivor', score, `击破 ${kills} · ${formatTime(elapsed)} · Lv.${level}`);
    ArcadeLeaderboard.render(leaderboardList, records);
  } catch (error) {
    leaderboardList.replaceChildren();
    statusEl.textContent = `排行榜保存失败：${error.message}`;
  }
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
    player.facing = Math.atan2(dy, dx);
    player.x += dx / length * player.speed * dt;
    player.y += dy / length * player.speed * dt;
  } else if (pointerActive && pointerTarget) {
    const targetX = pointerTarget.x - player.x;
    const targetY = pointerTarget.y - player.y;
    const targetDistance = Math.hypot(targetX, targetY);
    if (targetDistance > 4) {
      player.facing = Math.atan2(targetY, targetX);
      const step = Math.min(targetDistance, player.speed * dt);
      player.x += targetX / targetDistance * step;
      player.y += targetY / targetDistance * step;
    }
  }
  player.x = Math.max(player.r + 4, Math.min(WORLD_W - player.r - 4, player.x));
  player.y = Math.max(player.r + 8, Math.min(WORLD_H - player.r - 4, player.y));
  updateCamera();

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(.34, .98 - elapsed * .0025) * (.8 + Math.random() * .4);
  }
  if (elapsed >= nextBossAt && !enemies.some(enemy => enemy.isBoss)) spawnBoss();

  for (const enemy of enemies) {
    enemy.slowTimer = Math.max(0, enemy.slowTimer - dt);
    if (enemy.isBoss) updateBoss(enemy, dt);
    else if (enemy.kind === 'spitter') updateSpitter(enemy, dt);
    else moveEnemyTowardPlayer(enemy, dt);
    if (!running) return;

    const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
    if (player.invulnerable <= 0 && distance < player.r + enemy.r) {
      damagePlayer(1, enemy.isBoss ? enemy.name : enemy.isElite ? enemy.name : '受到撞击');
      if (enemy.isBoss || enemy.isElite) {
        const pushX = enemy.x - player.x;
        const pushY = enemy.y - player.y;
        const pushLength = Math.hypot(pushX, pushY) || 1;
        enemy.x += pushX / pushLength * 24;
        enemy.y += pushY / pushLength * 24;
      } else {
        const pushX = player.x - enemy.x;
        const pushY = player.y - enemy.y;
        const pushLength = Math.hypot(pushX, pushY) || 1;
        enemy.x -= pushX / pushLength * 28;
        enemy.y -= pushY / pushLength * 28;
      }
      if (!running) return;
    }
  }

  if (updateHostileProjectiles(dt)) return;
  shockwaves = shockwaves.filter(wave => {
    wave.life -= dt;
    return wave.life > 0;
  });

  updateWeapons(dt);

  for (const projectile of projectiles) {
    projectile.x += projectile.vx * dt;
    projectile.y += projectile.vy * dt;
  }
  projectiles = projectiles.filter(projectile =>
    projectile.x > -20 && projectile.x < WORLD_W + 20 && projectile.y > -20 && projectile.y < WORLD_H + 20
  );

  for (let i = projectiles.length - 1; i >= 0; i--) {
    for (let j = enemies.length - 1; j >= 0; j--) {
      const shot = projectiles[i];
      const enemy = enemies[j];
      const hitX = shot.x - enemy.x;
      const hitY = shot.y - enemy.y;
      if (hitX * hitX + hitY * hitY < (shot.r + enemy.r) ** 2) {
        enemy.hp -= shot.damage;
        shot.hitsLeft--;
        const hitColor = shot.kind === 'frost' ? '#9defff' : '#ffd4ee';
        burst(shot.x, shot.y, hitColor, 4);
        if (shot.kind === 'frost') {
          enemy.slowTimer = Math.max(enemy.slowTimer || 0, shot.slowDuration);
          enemy.slowFactor = Math.min(enemy.slowFactor || 1, .58);
        }
        if (enemy.hp <= 0) defeatEnemy(enemy);
        if (shot.hitsLeft <= 0) {
          projectiles.splice(i, 1);
          break;
        }
      }
    }
  }

  updateThornZones(dt);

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
  ctx.rotate(enemy.wobble * (enemy.isBoss ? .06 : .16));
  ctx.scale(enemy.r / 16, enemy.r / 16);
  const slowed = enemy.slowTimer > 0;
  const color = slowed ? '#648eb2' : enemy.color;
  ctx.shadowColor = slowed ? '#9defff' : color;
  ctx.shadowBlur = enemy.isBoss ? 20 : enemy.isElite ? 14 : 9;
  ctx.lineJoin = 'round';

  if (enemy.kind === 'crawler') {
    ctx.strokeStyle = '#54213f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const angle = i / 6 * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
      ctx.lineTo(Math.cos(angle) * 18, Math.sin(angle) * 18);
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(9, -9); ctx.lineTo(15, 0);
    ctx.lineTo(8, 12); ctx.lineTo(0, 15); ctx.lineTo(-8, 12);
    ctx.lineTo(-15, 0); ctx.lineTo(-9, -9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe4f2';
    ctx.beginPath();
    ctx.arc(-5, -2, 2, 0, Math.PI * 2);
    ctx.arc(5, -2, 2, 0, Math.PI * 2);
    ctx.arc(0, 5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.kind === 'wisp') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -17); ctx.bezierCurveTo(16, -12, 14, 3, 10, 10);
    ctx.lineTo(14, 18); ctx.lineTo(4, 14); ctx.lineTo(0, 20);
    ctx.lineTo(-5, 13); ctx.lineTo(-14, 17); ctx.lineTo(-10, 8);
    ctx.bezierCurveTo(-17, -2, -13, -14, 0, -17); ctx.fill();
    ctx.fillStyle = '#e6ffff';
    ctx.beginPath();
    ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#76f3ff';
    ctx.beginPath(); ctx.arc(0, 5, 3, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.kind === 'brute') {
    ctx.fillStyle = '#48242d';
    ctx.beginPath();
    ctx.moveTo(-18, -7); ctx.lineTo(-23, -15); ctx.lineTo(-9, -13);
    ctx.lineTo(0, -18); ctx.lineTo(10, -13); ctx.lineTo(23, -15);
    ctx.lineTo(18, -4); ctx.lineTo(20, 10); ctx.lineTo(9, 17);
    ctx.lineTo(-9, 17); ctx.lineTo(-20, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-14, -9); ctx.lineTo(-7, -15); ctx.lineTo(8, -14);
    ctx.lineTo(15, -7); ctx.lineTo(13, 9); ctx.lineTo(0, 15);
    ctx.lineTo(-13, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd8b5';
    ctx.fillRect(-11, -2, 7, 4); ctx.fillRect(4, -2, 7, 4);
    ctx.strokeStyle = 'rgba(255, 232, 205, .58)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(0, 9); ctx.lineTo(7, 5); ctx.stroke();
  } else if (enemy.kind === 'spitter') {
    ctx.strokeStyle = '#472c5d'; ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 7, 3); ctx.lineTo(side * 16, 8); ctx.lineTo(side * 18, 14);
      ctx.moveTo(side * 8, -4); ctx.lineTo(side * 15, -10); ctx.lineTo(side * 17, -15);
      ctx.stroke();
    }
    ctx.fillStyle = '#4d376c';
    ctx.beginPath(); ctx.ellipse(0, 2, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(0, -10, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8ff9d';
    ctx.beginPath(); ctx.arc(0, -10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3d9ff';
    ctx.beginPath();
    ctx.arc(-5, 2, 2, 0, Math.PI * 2); ctx.arc(5, 2, 2, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.kind === 'colossus') {
    ctx.fillStyle = '#4d1f36';
    ctx.beginPath();
    ctx.moveTo(-20, 17); ctx.lineTo(-17, -7); ctx.lineTo(-25, -19);
    ctx.lineTo(-9, -15); ctx.lineTo(0, -23); ctx.lineTo(9, -15);
    ctx.lineTo(25, -19); ctx.lineTo(17, -7); ctx.lineTo(20, 17); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-14, 13); ctx.lineTo(-11, -7); ctx.lineTo(0, -15);
    ctx.lineTo(11, -7); ctx.lineTo(14, 13); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb17e';
    ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(0, -9); ctx.lineTo(7, -3); ctx.lineTo(0, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffbd7c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-7, 10); ctx.lineTo(0, 5); ctx.lineTo(7, 11); ctx.stroke();
  } else if (enemy.kind === 'weaver') {
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      const bend = angle + (i % 2 === 0 ? .24 : -.24);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
      ctx.lineTo(Math.cos(bend) * 22, Math.sin(bend) * 22);
      ctx.lineTo(Math.cos(angle) * 29, Math.sin(angle) * 29);
      ctx.stroke();
      ctx.fillStyle = '#efd7ff';
      ctx.beginPath(); ctx.arc(Math.cos(angle) * 29, Math.sin(angle) * 29, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#39224f';
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(15, -5); ctx.lineTo(12, 14);
    ctx.lineTo(0, 20); ctx.lineTo(-12, 14); ctx.lineTo(-15, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, -3); ctx.lineTo(0, 10); ctx.lineTo(-9, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff2ff';
    ctx.beginPath(); ctx.arc(0, -2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (enemy.kind === 'hunter') {
    ctx.fillStyle = '#5b3b22';
    ctx.beginPath();
    ctx.moveTo(-22, -9); ctx.lineTo(-34, -18); ctx.lineTo(-29, -4);
    ctx.lineTo(-20, 2); ctx.lineTo(-31, 16); ctx.lineTo(-10, 10);
    ctx.lineTo(0, 22); ctx.lineTo(10, 10); ctx.lineTo(31, 16);
    ctx.lineTo(20, 2); ctx.lineTo(29, -4); ctx.lineTo(34, -18);
    ctx.lineTo(22, -9); ctx.lineTo(0, -22); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-16, -8); ctx.lineTo(0, -19); ctx.lineTo(16, -8);
    ctx.lineTo(12, 10); ctx.lineTo(0, 19); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0bd';
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(7, -1); ctx.lineTo(0, 8); ctx.lineTo(-7, -1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff0bd'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(0, 17); ctx.lineTo(9, 12); ctx.stroke();
  }

  ctx.shadowBlur = 0;
  if (enemy.isElite || enemy.isBoss) {
    ctx.strokeStyle = enemy.isBoss ? '#fff0bd' : '#ffe19b';
    ctx.lineWidth = enemy.isBoss ? 2 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (slowed) {
    ctx.strokeStyle = 'rgba(157, 239, 255, .85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  if (enemy.isElite) {
    const width = enemy.r * 2.2;
    const x = enemy.x - width / 2;
    const y = enemy.y - enemy.r - 10;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#ffe19b';
    ctx.fillText(enemy.name, enemy.x, y - 4);
    ctx.fillStyle = 'rgba(25, 13, 30, .88)';
    ctx.fillRect(x, y, width, 4);
    ctx.fillStyle = '#ffc45e';
    ctx.fillRect(x, y, width * Math.max(0, enemy.hp / enemy.maxHp), 4);
    ctx.restore();
  }
}

function drawBossTelegraphs() {
  for (const enemy of enemies) {
    const action = enemy.skillState;
    if (!enemy.isBoss || !action || action.phase !== 'warning') continue;
    ctx.save();
    const warningColor = enemy.color;
    ctx.strokeStyle = warningColor;
    ctx.fillStyle = warningColor;
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 7]);
    if (enemy.kind === 'colossus') {
      ctx.globalAlpha = .2 + .35 * Math.sin(elapsed * 18);
      ctx.beginPath();
      ctx.arc(action.x, action.y, action.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = .9;
      ctx.beginPath();
      ctx.arc(action.x, action.y, action.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (enemy.kind === 'weaver') {
      ctx.globalAlpha = .8;
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(action.x, action.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(action.x, action.y, 26, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalAlpha = .75;
      ctx.beginPath();
      ctx.moveTo(enemy.x, enemy.y);
      ctx.lineTo(enemy.x + action.dirX * 190, enemy.y + action.dirY * 190);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPlayer() {
  const palettes = {
    astral: { robe: '#a83268', trim: '#ffd084', hair: '#ff9ebf', glow: '#ff8dbd' },
    blade: { robe: '#392346', trim: '#ff9fca', hair: '#e5c4ff', glow: '#ff8bd0' },
    medic: { robe: '#725ba8', trim: '#f1e7ff', hair: '#d9c9ff', glow: '#c6a9ff' },
    frost: { robe: '#397ca5', trim: '#d8f8ff', hair: '#b8f5ff', glow: '#83e7ff' },
    storm: { robe: '#65552c', trim: '#ffe28c', hair: '#fff0b0', glow: '#ffe28c' },
    grove: { robe: '#326f53', trim: '#b9f4a2', hair: '#c9f39d', glow: '#9af0c1' }
  };
  const palette = palettes[selectedCharacterId] || palettes.astral;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.facing + Math.PI / 2);
  ctx.scale(1.2, 1.2);
  if (player.invulnerable > 0 && Math.floor(player.invulnerable * 14) % 2 === 0) ctx.globalAlpha = .42;
  ctx.shadowColor = palette.glow;
  ctx.shadowBlur = 20;
  ctx.fillStyle = `${palette.glow}33`;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 6;
  ctx.fillStyle = selectedCharacterId === 'blade' ? '#241b36' : palette.robe;
  ctx.beginPath();
  ctx.moveTo(-11, -5);
  ctx.lineTo(-9, 7);
  ctx.lineTo(-15, 16);
  ctx.lineTo(-8, 13);
  ctx.lineTo(0, 18);
  ctx.lineTo(8, 13);
  ctx.lineTo(15, 16);
  ctx.lineTo(9, 7);
  ctx.lineTo(11, -5);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(0, 10);
  ctx.lineTo(8, -3);
  ctx.stroke();

  ctx.fillStyle = '#f3c9b2';
  ctx.beginPath();
  ctx.ellipse(0, -9, 6.5, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.hair;
  ctx.beginPath();
  ctx.arc(0, -12, 7, Math.PI, Math.PI * 2);
  ctx.lineTo(7, -8);
  ctx.lineTo(3, -10);
  ctx.lineTo(-1, -7);
  ctx.lineTo(-6, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33223c';
  ctx.beginPath();
  ctx.arc(-2.2, -9, .8, 0, Math.PI * 2);
  ctx.arc(2.2, -9, .8, 0, Math.PI * 2);
  ctx.fill();

  if (selectedCharacterId === 'astral') {
    ctx.strokeStyle = '#d8f7ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, 7);
    ctx.lineTo(-18, -12);
    ctx.stroke();
    ctx.fillStyle = '#fff1aa';
    ctx.beginPath();
    ctx.moveTo(-18, -18);
    ctx.lineTo(-15, -13);
    ctx.lineTo(-18, -8);
    ctx.lineTo(-21, -13);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb7d4';
    ctx.beginPath();
    ctx.moveTo(9, -1);
    ctx.lineTo(19, 2);
    ctx.lineTo(9, 5);
    ctx.closePath();
    ctx.fill();
  } else if (selectedCharacterId === 'blade') {
    ctx.strokeStyle = '#ffb5df';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-16, -1, 4, 10, -.45, 0, Math.PI * 2);
    ctx.ellipse(16, -1, 4, 10, .45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#30223f';
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(0, -18);
    ctx.lineTo(7, -14);
    ctx.lineTo(5, -8);
    ctx.lineTo(-5, -8);
    ctx.closePath();
    ctx.fill();
  } else if (selectedCharacterId === 'medic') {
    ctx.fillStyle = '#eee4ff';
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-20, -8);
    ctx.lineTo(-15, 5);
    ctx.lineTo(-8, 8);
    ctx.moveTo(10, -2);
    ctx.lineTo(20, -8);
    ctx.lineTo(15, 5);
    ctx.lineTo(8, 8);
    ctx.fill();
    ctx.fillStyle = '#fff7ff';
    ctx.fillRect(-2, -1, 4, 10);
    ctx.fillRect(-5, 2, 10, 4);
    ctx.fillStyle = '#b7a4ff';
    ctx.beginPath();
    ctx.arc(0, 1, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (selectedCharacterId === 'frost') {
    ctx.fillStyle = '#bff8ff';
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(-9, -21);
    ctx.lineTo(-3, -17);
    ctx.lineTo(0, -24);
    ctx.lineTo(3, -17);
    ctx.lineTo(9, -21);
    ctx.lineTo(7, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9defff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(18, -13);
    ctx.lineTo(21, -18);
    ctx.moveTo(18, -13);
    ctx.lineTo(14, -17);
    ctx.moveTo(18, -13);
    ctx.lineTo(22, -12);
    ctx.stroke();
    ctx.fillStyle = '#dfffff';
    ctx.beginPath();
    ctx.arc(18, -13, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (selectedCharacterId === 'storm') {
    ctx.strokeStyle = '#ffe28c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-15, 9);
    ctx.lineTo(-19, -13);
    ctx.lineTo(-22, -18);
    ctx.stroke();
    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(5, 2);
    ctx.lineTo(1, 2);
    ctx.lineTo(4, 7);
    ctx.lineTo(-3, 1);
    ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f7d879';
    ctx.beginPath();
    ctx.moveTo(-6, -17);
    ctx.lineTo(0, -21);
    ctx.lineTo(6, -17);
    ctx.stroke();
  } else if (selectedCharacterId === 'grove') {
    ctx.strokeStyle = '#b9f4a2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-10, -21);
    ctx.lineTo(-15, -23);
    ctx.moveTo(5, -14);
    ctx.lineTo(10, -21);
    ctx.lineTo(15, -23);
    ctx.stroke();
    for (const [x, y] of [[-15, -23], [-10, -21], [10, -21], [15, -23], [-12, 4], [12, 4]]) {
      ctx.fillStyle = '#a8ef8f';
      ctx.beginPath();
      ctx.ellipse(x, y, 3, 5, x < 0 ? -.7 : .7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#c9f5a9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, 6);
    ctx.quadraticCurveTo(18, -3, 15, -13);
    ctx.stroke();
    ctx.fillStyle = '#9af0c1';
    ctx.beginPath();
    ctx.arc(15, -13, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255, 255, 255, .68)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 6, elapsed * 1.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOrbitBlades() {
  const bladeLevel = weaponLevels.blades || 0;
  if (bladeLevel === 0) return;
  const count = bladeLevel;
  const radius = 42 + Math.min(bladeLevel, 4) * 4;
  ctx.save();
  ctx.shadowColor = '#ffacd4';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffc2e0';
  for (let i = 0; i < count; i++) {
    const angle = orbitAngle + i / count * Math.PI * 2;
    const x = player.x + Math.cos(angle) * radius;
    const y = player.y + Math.sin(angle) * radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawMapLandmark(landmark) {
  ctx.save();
  ctx.translate(landmark.x, landmark.y);
  ctx.globalAlpha = .86;

  if (landmark.type === 'planet') {
    ctx.strokeStyle = 'rgba(177, 229, 255, .36)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 112, 31, -.28, 0, Math.PI * 2);
    ctx.stroke();
    const planet = ctx.createRadialGradient(-26, -32, 8, 0, 0, 79);
    planet.addColorStop(0, '#9defff');
    planet.addColorStop(.52, landmark.name === '霜环星' ? '#3d77a5' : '#406d90');
    planet.addColorStop(1, '#172943');
    ctx.fillStyle = planet;
    ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(210, 248, 255, .14)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(-35 + i * 19, -22 + i * 13, 30, 7, -.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(192, 236, 255, .46)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 112, 31, -.28, Math.PI * .05, Math.PI * .9); ctx.stroke();
  } else if (landmark.type === 'sanctum') {
    ctx.strokeStyle = 'rgba(141, 222, 255, .3)';
    ctx.lineWidth = 2;
    for (const radius of [56, 88, 124]) {
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(185, 231, 255, .7)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, 106, 44, -.45, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 106, 44, .45, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#385e87';
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      ctx.save();
      ctx.translate(Math.cos(angle) * 80, Math.sin(angle) * 80);
      ctx.rotate(angle);
      ctx.fillRect(-10, -6, 20, 12);
      ctx.fillStyle = '#9defff';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#385e87';
    }
    const core = ctx.createRadialGradient(0, 0, 3, 0, 0, 34);
    core.addColorStop(0, '#f4fdff');
    core.addColorStop(.28, '#9defff');
    core.addColorStop(1, 'rgba(87, 190, 255, .08)');
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  } else if (landmark.type === 'rift') {
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = `rgba(255, ${91 + i * 13}, ${133 + i * 12}, ${.42 - i * .045})`;
      ctx.lineWidth = 7 - i * .6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 105 - i * 12, 42 - i * 4, -.35 + i * .12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 130, 157, .14)';
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
  } else if (landmark.type === 'gate') {
    ctx.strokeStyle = 'rgba(161, 130, 255, .22)';
    ctx.lineWidth = 18;
    ctx.beginPath(); ctx.arc(0, 0, 95, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#9b8cff';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 88, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#786ee0';
    ctx.fillRect(-101, -5, 18, 83);
    ctx.fillRect(83, -5, 18, 83);
    ctx.fillStyle = 'rgba(154, 140, 255, .2)';
    ctx.beginPath(); ctx.ellipse(0, 28, 64, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d7d0ff';
    for (const x of [-92, 0, 92]) {
      ctx.beginPath(); ctx.arc(x, x === 0 ? -87 : 23, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (landmark.type === 'grove') {
    ctx.strokeStyle = 'rgba(121, 227, 159, .25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * Math.PI * 2;
      const length = 35 + (i % 3) * 13;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.cos(angle) * 38, Math.sin(angle) * 38, Math.cos(angle) * length, Math.sin(angle) * length);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? 'rgba(153, 241, 161, .55)' : 'rgba(103, 210, 162, .5)';
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * length, Math.sin(angle) * length, 11, 5, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(112, 238, 175, .18)';
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#aaf6bf';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  } else if (landmark.type === 'ruins') {
    ctx.strokeStyle = 'rgba(255, 202, 135, .23)';
    ctx.lineWidth = 2;
    for (const radius of [48, 76, 104]) {
      ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(159, 119, 90, .64)';
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      const x = Math.cos(angle) * 78;
      const y = Math.sin(angle) * 78;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(angle);
      ctx.fillRect(-7, -16, 14, 32);
      ctx.fillRect(-11, -18, 22, 5);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255, 204, 129, .16)';
    ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd68f';
    ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(13, 0); ctx.lineTo(0, 16); ctx.lineTo(-13, 0); ctx.closePath(); ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(215, 224, 255, .78)';
  ctx.font = '12px Microsoft YaHei, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(landmark.name, 0, 132);
  ctx.restore();
}

function drawWorldMap() {
  for (const region of mapRegions) {
    const glow = ctx.createRadialGradient(region.x, region.y, 20, region.x, region.y, region.radius);
    glow.addColorStop(0, region.color);
    glow.addColorStop(1, 'rgba(12, 11, 33, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(region.x - region.radius, region.y - region.radius, region.radius * 2, region.radius * 2);
    ctx.strokeStyle = 'rgba(174, 192, 255, .07)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(region.x, region.y, region.radius * .76, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(119, 211, 255, .12)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 16]);
  ctx.beginPath();
  ctx.moveTo(420, 420); ctx.lineTo(900, 260); ctx.lineTo(1390, 370);
  ctx.lineTo(1900, 240); ctx.lineTo(2440, 450);
  ctx.moveTo(420, 420); ctx.lineTo(280, 930); ctx.lineTo(510, 1480);
  ctx.lineTo(1000, 1600); ctx.lineTo(1540, 1430); ctx.lineTo(1980, 1690); ctx.lineTo(2480, 1480);
  ctx.moveTo(1390, 370); ctx.lineTo(1540, 900); ctx.lineTo(1540, 1430);
  ctx.stroke();
  ctx.restore();

  for (const landmark of mapLandmarks) drawMapLandmark(landmark);

  ctx.strokeStyle = 'rgba(151, 185, 255, .2)';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, WORLD_W - 4, WORLD_H - 4);
  ctx.fillStyle = 'rgba(175, 192, 232, .34)';
  ctx.font = '11px Microsoft YaHei, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('星蚀边界 · 未测绘区域', 24, 28);
}

function draw() {
  ctx.fillStyle = '#0c0b21';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = '#0c0b21';
  ctx.fillRect(camera.x, camera.y, W, H);
  const glow = ctx.createRadialGradient(camera.x + W / 2, camera.y + H / 2, 35, camera.x + W / 2, camera.y + H / 2, 420);
  glow.addColorStop(0, 'rgba(91, 47, 105, .22)');
  glow.addColorStop(1, 'rgba(12, 11, 33, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(camera.x, camera.y, W, H);

  drawWorldMap();
  ctx.strokeStyle = 'rgba(169, 147, 220, .045)';
  ctx.lineWidth = 1;
  const firstGridX = Math.floor(camera.x / GRID_SIZE) * GRID_SIZE;
  const firstGridY = Math.floor(camera.y / GRID_SIZE) * GRID_SIZE;
  for (let x = firstGridX; x <= camera.x + W; x += GRID_SIZE) {
    ctx.beginPath();
    ctx.moveTo(x, camera.y);
    ctx.lineTo(x, camera.y + H);
    ctx.stroke();
  }
  for (let y = firstGridY; y <= camera.y + H; y += GRID_SIZE) {
    ctx.beginPath();
    ctx.moveTo(camera.x, y);
    ctx.lineTo(camera.x + W, y);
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

  for (const zone of thornZones) {
    ctx.save();
    ctx.globalAlpha = .2 + .12 * Math.sin(elapsed * 8);
    ctx.fillStyle = '#70e3a7';
    ctx.strokeStyle = '#9af0c1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = .75;
    ctx.beginPath();
    ctx.arc(zone.x, zone.y, zone.radius * (.82 + .08 * Math.sin(elapsed * 6)), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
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
  for (const wave of shockwaves) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, wave.life / .2);
    ctx.strokeStyle = wave.color;
    ctx.shadowColor = wave.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(wave.x, wave.y, wave.radius * (1 - wave.life / .45), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawBossTelegraphs();
  for (const enemy of enemies) drawEnemy(enemy);
  for (const shot of hostileProjectiles) {
    ctx.save();
    ctx.shadowColor = shot.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = shot.color;
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, shot.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const arc of lightningArcs) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, arc.life / .12);
    ctx.strokeStyle = '#ffe28c';
    ctx.shadowColor = '#fff2b8';
    ctx.shadowBlur = 13;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(arc.x1, arc.y1);
    ctx.lineTo((arc.x1 + arc.x2) / 2 + 5, (arc.y1 + arc.y2) / 2 - 7);
    ctx.lineTo(arc.x2, arc.y2);
    ctx.stroke();
    ctx.restore();
  }
  for (const projectile of projectiles) {
    const color = projectile.kind === 'frost' ? '#9defff' : '#ffd8ef';
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = projectile.kind === 'frost' ? '#e5fcff' : '#fff0f8';
    ctx.beginPath();
    ctx.arc(projectile.x, projectile.y, projectile.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  drawPlayer();
  drawOrbitBlades();

  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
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
  statusEl.textContent = `${character.name}加入战斗 · ${weaponDefinitions[character.weapon].name}已装备`;
}

function movePointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointerTarget = {
    x: camera.x + (event.clientX - rect.left) / rect.width * W,
    y: camera.y + (event.clientY - rect.top) / rect.height * H
  };
}

document.getElementById('startButton').addEventListener('click', startGame);
document.getElementById('restartButton').addEventListener('click', startGame);
characterChoicesEl.addEventListener('click', event => {
  const choice = event.target.closest('[data-character]');
  if (!choice || !characters[choice.dataset.character]) return;
  selectedCharacterId = choice.dataset.character;
  characterChoicesEl.querySelectorAll('.character-choice').forEach(button => {
    const selected = button === choice;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  character = characters[selectedCharacterId];
  weaponLevels = { [character.weapon]: 1 };
  talentRanks = {};
  player.speed = 245 + character.speedBonus;
  player.maxHp = 5 + character.maxHpBonus;
  player.hp = player.maxHp;
  updateHud();
});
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

resetGame();
draw();
requestAnimationFrame(loop);
