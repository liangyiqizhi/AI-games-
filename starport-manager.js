const area = document.getElementById('gameArea');
let station = {};
let pendingEvent = null;
let ratingEl;

const actions = [
  { id: 'power', name: '启动太阳帆', detail: '消耗 10 资金 · 电力 +3', apply: () => { if (station.credits < 10) return false; station.credits -= 10; station.power += 3; return true; } },
  { id: 'oxygen', name: '循环制氧', detail: '消耗 2 电力 · 氧气 +3', apply: () => { if (station.power < 2) return false; station.power -= 2; station.oxygen += 3; return true; } },
  { id: 'repair', name: '修复外壁', detail: '消耗 20 资金 · 船体 +3', apply: () => { if (station.credits < 20) return false; station.credits -= 20; station.hull = Math.min(10, station.hull + 3); return true; } },
  { id: 'trade', name: '接待商船', detail: '资金 +24 · 氧气 -1 · 每 2 周期可用一次', apply: () => { station.credits += 24; station.oxygen--; station.tradeReadyDay = station.day + 2; return true; } }
];

function setupUI() {
  area.innerHTML = `
    <div class="station-panel">
      <div class="resource-grid">
        <div class="resource-card"><span>电力</span><strong data-resource="power"></strong></div>
        <div class="resource-card"><span>氧气</span><strong data-resource="oxygen"></strong></div>
        <div class="resource-card"><span>船体</span><strong data-resource="hull"></strong></div>
        <div class="resource-card"><span>维修资金</span><strong data-resource="credits"></strong></div>
      </div>
      <p class="station-rating" id="stationRating" aria-live="polite"></p>
      <div class="station-actions">${actions.map(action => `<button class="station-action" data-action="${action.id}"><strong>${action.name}</strong><span>${action.detail}</span></button>`).join('')}</div>
      <section id="stationEventDecision" class="station-event-decision" hidden aria-live="polite">
        <p id="stationEventText"></p>
        <button class="game-button" data-event-choice="avoid">支付 15 资金规避</button>
        <button class="game-button" data-event-choice="accept">承担损伤</button>
      </section>
      <div class="action-row"><button class="game-button" id="endShift">结束本周期</button></div>
    </div>`;
  ratingEl = document.getElementById('stationRating');
  area.addEventListener('click', event => {
    const action = event.target.closest('[data-action]');
    if (action) takeAction(action.dataset.action);
    const eventChoice = event.target.closest('[data-event-choice]');
    if (eventChoice) resolveEvent(eventChoice.dataset.eventChoice === 'avoid');
    if (event.target.closest('#endShift')) advanceDay();
  });
}

function rating() {
  const lowest = Math.min(station.power, station.oxygen, station.hull);
  if (lowest <= 2) return '危急';
  if (lowest <= 4) return '警戒';
  return '稳定';
}

function render() {
  document.getElementById('gameStats').replaceChildren(
    stat('航班', `${Math.min(station.day, 8)}/8`),
    stat('资金', station.credits),
    stat('评级', rating())
  );
  area.querySelector('[data-resource="power"]').textContent = station.power;
  area.querySelector('[data-resource="oxygen"]').textContent = station.oxygen;
  area.querySelector('[data-resource="hull"]').textContent = `${station.hull}/10`;
  area.querySelector('[data-resource="credits"]').textContent = station.credits;
  ratingEl.textContent = `本周期评级：${rating()} · 目标：完成第 8 个航班并维持三项系统高于 0`;
  for (const action of actions) {
    const button = area.querySelector(`[data-action="${action.id}"]`);
    const cooldown = action.id === 'trade' && station.day < station.tradeReadyDay;
    button.disabled = station.actionUsed || station.ended || Boolean(pendingEvent) || cooldown;
    button.title = cooldown ? `商船行动还需等待 ${station.tradeReadyDay - station.day} 个周期` : '';
  }
  document.getElementById('endShift').disabled = !station.actionUsed || station.ended || Boolean(pendingEvent);
  const decision = document.getElementById('stationEventDecision');
  decision.hidden = !pendingEvent;
  if (pendingEvent) {
    document.getElementById('stationEventText').textContent = `微陨石即将撞击外壁。可支付 15 资金规避额外损伤，或接受船体 -1。`;
    decision.querySelector('[data-event-choice="avoid"]').disabled = station.credits < 15;
  }
}

function stat(label, value) {
  const wrapper = document.createElement('div');
  wrapper.className = 'game-stat';
  const name = document.createElement('span');
  name.textContent = label;
  const strong = document.createElement('strong');
  strong.textContent = String(value);
  wrapper.append(name, strong);
  return wrapper;
}

function status(text) {
  document.getElementById('gameMessage').textContent = text;
}

function finishStation(summary) {
  const cycles = Math.min(8, Math.max(0, station.day - 1));
  const score = cycles * 150 +
    Math.max(0, station.credits) * .1 +
    Math.max(0, station.power) * 30 +
    Math.max(0, station.oxygen) * 30 +
    Math.max(0, station.hull) * 80;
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
  if (station.actionUsed || station.ended || pendingEvent || ArcadeCommon.Pause.isPaused()) return;
  const action = actions.find(item => item.id === id);
  if (!action || (id === 'trade' && station.day < station.tradeReadyDay) || !action.apply()) {
    status('当前行动尚未冷却或资源不足，试试其他行动。');
    return;
  }
  station.actionUsed = true;
  ArcadeCommon.Fx.playTone(430, .07, 'triangle');
  status(`${action.name}完成。选择“结束本周期”结算消耗。`);
  render();
}

function advanceDay() {
  if (!station.actionUsed || station.ended || pendingEvent || ArcadeCommon.Pause.isPaused()) return;
  station.power--;
  station.oxygen--;
  station.hull--;
  if (!checkStation()) return;

  const eventRoll = Math.random();
  if (eventRoll < .18 && station.credits >= 15) {
    pendingEvent = { type: 'meteor' };
    status('检测到微陨石。选择支付资金规避，或接受额外船体损伤。');
    ArcadeCommon.Fx.playTone(160, .18, 'sawtooth');
    render();
    return;
  }
  if (eventRoll < .18) {
    station.hull--;
    status('微陨石擦碰外壁，船体额外受损 1 点；资金不足，无法规避。');
  } else if (eventRoll < .48) {
    station.credits += 12;
    status('商船留下了额外补给，资金 +12。');
  } else if (eventRoll < .72) {
    station.power++;
    status('太阳帆捕获到能量脉冲，电力 +1。');
  } else {
    status('航班平稳，系统按计划运行。');
  }
  completeCycle();
}

function resolveEvent(avoid) {
  if (!pendingEvent || ArcadeCommon.Pause.isPaused()) return;
  if (avoid && station.credits >= 15) {
    station.credits -= 15;
    status('支付 15 资金，防护网拦截了微陨石。');
    ArcadeCommon.Fx.playTone(520, .12, 'triangle');
  } else {
    station.hull--;
    status('微陨石撞击外壁，船体额外受损 1 点。');
    ArcadeCommon.Fx.playTone(110, .18, 'sawtooth');
  }
  pendingEvent = null;
  completeCycle();
}

function completeCycle() {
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
  render();
}

function resetGame() {
  pendingEvent = null;
  station = {
    day: 1,
    credits: 70,
    power: 5,
    oxygen: 7,
    hull: 8,
    actionUsed: false,
    ended: false,
    tradeReadyDay: 1
  };
  status('电力、氧气与船体每周期各 -1；接待商船每两周期可用一次。');
  render();
}

setupUI();
window.restartMiniGame = resetGame;
resetGame();
