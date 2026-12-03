const miniGames = {
  orbital: {
    title: '轨道防线',
    description: '在两条 S 形航道间布局不同炮塔，守住能源核心并迎战首领波次。',
    controls: '选择穿刺/散射/引力炮塔后点击炮位；可升级、出售、修理并切换目标优先级。',
    script: 'orbital-defense.js'
  },
  blocks: {
    title: '量子方块',
    description: '旋转、暂存并排列方块，利用落点预览、连击与 T-Spin 冲击更高分数。',
    controls: '方向键移动，↑ 旋转，按住 ↓ 软降，空格硬降，C/Shift 暂存。',
    script: 'quantum-blocks.js'
  },
  station: {
    title: '星港经营者',
    description: '管理资源并应对每周期的船体损耗、商船冷却和可规避的微陨石事件。',
    controls: '每周期选择一项行动，然后结束周期；危险事件可支付资金规避。',
    script: 'starport-manager.js'
  },
  tactics: {
    title: '虫洞棋局',
    description: '在随机连通战场上对抗远程与近战敌人，用行动点规划移动、攻击和冲刺。',
    controls: '点击相邻格移动或攻击；每回合 2 点行动力，也可冲刺或防御。',
    script: 'wormhole-tactics.js'
  },
  delivery: {
    title: '深空快递',
    description: '在随机生成且保证可达的星站迷宫收集货物，避开巡逻无人机并利用传送门。',
    controls: '方向键/WASD 或触屏方向键移动；收集全部货物后前往出口。',
    script: 'deep-space-delivery.js'
  }
};

const gameId = new URLSearchParams(window.location.search).get('game');
const game = Object.prototype.hasOwnProperty.call(miniGames, gameId) ? miniGames[gameId] : null;
const miniResult = document.getElementById('miniResult');
const miniResultSummary = document.getElementById('miniResultSummary');
const miniLeaderboardList = document.getElementById('miniLeaderboardList');
let resultRecorded = false;

window.addEventListener('error', event => {
  const message = event.message || '未知错误';
  const location = event.lineno ? `（第 ${event.lineno} 行）` : '';
  document.getElementById('gameMessage').textContent = `游戏启动异常：${message}${location}`;
});

if (game) {
  document.title = `${game.title} · 星海街机`;
  document.getElementById('gameTitle').textContent = game.title;
  document.getElementById('gameDescription').textContent = game.description;
  document.getElementById('controlsHint').textContent = game.controls;
  document.getElementById('restartButton').addEventListener('click', () => {
    resultRecorded = false;
    miniResult.hidden = true;
    if (typeof window.restartMiniGame === 'function') window.restartMiniGame();
  });
  window.recordMiniGameResult = (score, summary) => {
    if (resultRecorded) return;
    resultRecorded = true;
    miniResultSummary.textContent = summary;
    miniResult.hidden = false;
    try {
      const records = ArcadeLeaderboard.record(gameId, score, summary);
      ArcadeLeaderboard.render(miniLeaderboardList, records);
    } catch (error) {
      miniLeaderboardList.replaceChildren();
      document.getElementById('gameMessage').textContent = `排行榜保存失败：${error.message}`;
    }
  };
  const script = document.createElement('script');
  script.src = game.script;
  script.onerror = () => {
    document.getElementById('gameMessage').textContent = '游戏加载失败，请返回大厅重试。';
  };
  if (gameId === 'delivery') {
    ArcadeCommon.Input.createTouchControls(
      document.getElementById('miniTouchControls'),
      'dpad'
    );
  }
  document.body.appendChild(script);
} else {
  document.title = '选择小游戏 · 星海街机';
  document.getElementById('gameTitle').textContent = '请选择一款小游戏';
  document.getElementById('gameDescription').textContent = '从游戏大厅选择轨道防线、量子方块、星港经营者、虫洞棋局或深空快递。';
  document.getElementById('gameArea').innerHTML = '<a class="game-button" href="index.html">返回游戏大厅</a>';
  document.getElementById('restartButton').hidden = true;
}
