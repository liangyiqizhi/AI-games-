const area = document.getElementById('gameArea');
let station = {
  day: 1,
  credits: 70,
  power: 5,
  oxygen: 7,
  hull: 8,
  actionUsed: false,
  ended: false
};

const actions = [
  { id: 'power', name: '启动太阳帆', detail: '消耗 10 资金 · 电力 +3', apply: () => { if (station.credits < 10) return false; station.credits -= 10; station.power += 3; return true; } },
  { id: 'oxygen', name: '循环制氧', detail: '消耗 2 电力 · 氧气 +3', apply: () => { if (station.power < 2) return false; station.power -= 2; station.oxygen += 3; return true; } },
  { id: 'repair', name: '修复外壁', detail: '消耗 20 资金 · 船体 +3', apply: () => { if (station.credits < 20) return false; station.credits -= 20; station.hull = Math.min(10, station.hull + 3); return true; } },
  { id: 'trade', name: '接待商船', detail: '资金 +24 · 氧气 -1', apply: () => { station.credits += 24; station.oxygen--; return true; } }
];

function render() {
  document.getElementById('gameStats').innerHTML = `<div class="game-stat">航班<strong>${Math.min(station.day, 8)}/8</strong></div><div class="game-stat">资金<strong>${station.credits}</strong></div>`;
  area.innerHTML = `
    <div class="station-panel">
      <div class="resource-grid">
        <div class="resource-card"><span>电力</span><strong>${station.power}</strong></div>
        <div class="resource-card"><span>氧气</span><strong>${station.oxygen}</strong></div>
        <div class="resource-card"><span>船体</span><strong>${station.hull}/10</strong></div>
        <div class="resource-card"><span>维修资金</span><strong>${station.credits}</strong></div>
      </div>
      <div class="station-actions">${actions.map(action => `<button class="station-action" data-action="${action.id}" ${station.actionUsed || station.ended ? 'disabled' : ''}><strong>${action.name}</strong><span>${action.detail}</span></button>`).join('')}</div>
      <div class="action-row"><button class="game-button" id="endShift" ${station.actionUsed || station.ended ? '' : 'disabled'}>结束本周期</button></div>
    </div>`;
  area.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => takeAction(button.dataset.action)));
  const endShift = document.getElementById('endShift');
  endShift.addEventListener('click', advanceDay);
}

function status(text) {
  document.getElementById('gameMessage').textContent = text;
}

function finishStation(summary) {
  const cycles = Math.min(8, Math.max(0, station.day - 1));
  const score = cycles * 100 +
    Math.max(0, station.credits) +
    Math.max(0, station.power) * 20 +
    Math.max(0, station.oxygen) * 20 +
    Math.max(0, station.hull) * 30;
  window.recordMiniGameResult(score, summary);
}

function checkStation() {
  if (station.oxygen <= 0 || station.power <= 0 || station.hull <= 0) {
    station.ended = true;
    const summary = `运营 ${Math.max(0, station.day - 1)} 个周期 · 船体 ${Math.max(0, station.hull)}/10`;
    status('关键系统停摆，空间站无法继续运营。点击“重新开始”再试一次。');
    render();
    finishStation(summary);
    return false;
  }
  return true;
}

function takeAction(id) {
  if (station.actionUsed || station.ended) return;
  const action = actions.find(item => item.id === id);
  if (!action || !action.apply()) {
    status('当前资源不足，试试其他行动。');
    return;
  }
  station.actionUsed = true;
  status(`${action.name}完成。选择“结束本周期”结算消耗。`);
  render();
}

function advanceDay() {
  if (!station.actionUsed || station.ended) return;
  station.power--;
  station.oxygen--;
  const eventRoll = Math.random();
  let eventText = '航班平稳，系统按计划运行。';
  if (eventRoll < .28) {
    station.hull--;
    eventText = '微陨石擦碰外壁，船体受损 1 点。';
  } else if (eventRoll < .52) {
    station.credits += 12;
    eventText = '商船留下了额外补给，资金 +12。';
  } else if (eventRoll < .72) {
    station.power++;
    eventText = '太阳帆捕获到能量脉冲，电力 +1。';
  }
  station.day++;
  station.actionUsed = false;
  if (!checkStation()) return;
  if (station.day > 8) {
    station.ended = true;
    const summary = `完成 8 个航班 · 资金 ${station.credits} · 船体 ${station.hull}/10`;
    status(`空间站成功接待全部航班！剩余资金 ${station.credits}。`);
    render();
    finishStation(summary);
    return;
  }
  status(`${eventText} 下一班航船即将抵达。`);
  render();
}

function resetGame() {
  station = { day: 1, credits: 70, power: 5, oxygen: 7, hull: 8, actionUsed: false, ended: false };
  status('每个周期选择一项行动；电力和氧气每轮都会消耗。');
  render();
}

window.restartMiniGame = resetGame;
resetGame();
