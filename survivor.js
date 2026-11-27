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
  player.x = W / 2;
  player.y = H / 2;
  player.speed = 245 + character.speedBonus;
  player.maxHp = 5 + character.maxHpBonus;
  player.hp = player.maxHp;
  player.invulnerable = 0;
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
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: Math.random() * W, y: -30 };
  if (side === 1) return { x: W + 30, y: Math.random() * H };
  if (side === 2) return { x: Math.random() * W, y: H + 30 };
  return { x: -30, y: Math.random() * H };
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
    projectile.x > -20 && projectile.x < W + 20 && projectile.y > -20 && projectile.y < H + 20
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
  const slowed = enemy.slowTimer > 0;
  ctx.shadowColor = slowed ? '#9defff' : enemy.color;
  ctx.shadowBlur = enemy.isBoss ? 26 : enemy.isElite ? 20 : 14;
  ctx.fillStyle = slowed ? '#648eb2' : enemy.color;
  ctx.beginPath();
  const points = enemy.kind === 'hunter' ? 6 : enemy.kind === 'weaver' ? 12 : enemy.shape === 'wisp' ? 10 : 8;
  for (let i = 0; i < points; i++) {
    const angle = i / points * Math.PI * 2;
    const radius = enemy.r * (i % 2 === 0 ? 1 : enemy.isBoss ? .78 : enemy.shape === 'wisp' ? .86 : .68);
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  if (enemy.kind === 'weaver') {
    ctx.strokeStyle = enemy.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const angle = i / 8 * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * enemy.r * .6, Math.sin(angle) * enemy.r * .6);
      ctx.lineTo(Math.cos(angle) * enemy.r * 1.5, Math.sin(angle) * enemy.r * 1.5);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffe4f2';
  ctx.beginPath();
  const eyeSize = enemy.isBoss ? 4 : enemy.isElite ? 3 : 2.2;
  ctx.arc(-enemy.r * .2, -enemy.r * .12, eyeSize, 0, Math.PI * 2);
  ctx.arc(enemy.r * .2, -enemy.r * .12, eyeSize, 0, Math.PI * 2);
  ctx.fill();
  if (enemy.isElite || enemy.isBoss) {
    ctx.strokeStyle = enemy.isBoss ? '#fff0bd' : '#ffe19b';
    ctx.lineWidth = enemy.isBoss ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (slowed) {
    ctx.strokeStyle = 'rgba(157, 239, 255, .85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, enemy.r + 4, 0, Math.PI * 2);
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
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H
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
