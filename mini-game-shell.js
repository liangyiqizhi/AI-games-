const miniGames = {
  orbital: {
    title: '轨道防线',
    description: '在防线两侧布置炮塔，守住能源核心并迎战不断增强的敌潮。',
    controls: '点击空置炮台位放置炮塔（50 能源），升级炮塔（40 能源）。',
    script: 'orbital-defense.js'
  },
  blocks: {
    title: '量子方块',
    description: '旋转、排列方块并填满整行，连续消除可获得更高分数。',
    controls: '方向键移动，↑ 旋转，↓ 加速下落，空格直接落下。',
    script: 'quantum-blocks.js'
  },
  station: {
    title: '星港经营者',
    description: '管理能源、氧气、船体与资金，在八个航班周期内维持空间站运转。',
    controls: '每个周期选择一项行动，然后结束周期；留意随机事件。',
    script: 'starport-manager.js'
  },
  tactics: {
    title: '虫洞棋局',
    description: '在网格战场上与巡逻敌军交锋，善用移动与近战清理威胁。',
    controls: '点击相邻格移动；点击相邻敌人攻击。消灭全部敌军获胜。',
    script: 'wormhole-tactics.js'
  },
  delivery: {
    title: '深空快递',
    description: '在迷宫星站收齐三件货物，再赶到出口完成限时配送。',
    controls: '使用方向键或 WASD 移动，收集全部货物后前往出口。',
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
  document.body.appendChild(script);
} else {
  document.title = '选择小游戏 · 星海街机';
  document.getElementById('gameTitle').textContent = '请选择一款小游戏';
  document.getElementById('gameDescription').textContent = '从游戏大厅选择轨道防线、量子方块、星港经营者、虫洞棋局或深空快递。';
  document.getElementById('gameArea').innerHTML = '<a class="game-button" href="index.html">返回游戏大厅</a>';
  document.getElementById('restartButton').hidden = true;
}
