(function () {
  const storagePrefix = 'starlightArcadeLeaderboard:';
  const legacyCollectorKey = 'starlightCollectorLeaderboard';
  const gameIds = new Set(['collector', 'survivor', 'orbital', 'blocks', 'station', 'tactics', 'delivery']);

  function getStorageKey(gameId) {
    if (!gameIds.has(gameId)) throw new Error(`未知游戏排行榜：${gameId}`);
    return `${storagePrefix}${gameId}`;
  }

  function parseRecords(raw, key) {
    let records;
    try {
      records = JSON.parse(raw);
    } catch (error) {
      throw new Error(`排行榜数据无法解析（${key}）：${error.message}`);
    }
    if (!Array.isArray(records) || records.some(record =>
      !record ||
      !Number.isFinite(record.score) ||
      typeof record.summary !== 'string' ||
      typeof record.date !== 'string' ||
      !Number.isFinite(record.timestamp)
    )) {
      throw new Error(`排行榜数据格式无效（${key}）`);
    }
    return records.slice(0, 5);
  }

  function read(gameId) {
    const key = getStorageKey(gameId);
    const raw = window.ArcadeCommon ? window.ArcadeCommon.Store.get(key) : localStorage.getItem(key);
    if (raw !== null) return parseRecords(raw, key);

    if (gameId !== 'collector') return [];
    const legacyRaw = window.ArcadeCommon ? window.ArcadeCommon.Store.get(legacyCollectorKey) : localStorage.getItem(legacyCollectorKey);
    if (legacyRaw === null) return [];
    let legacyRecords;
    try {
      legacyRecords = JSON.parse(legacyRaw);
    } catch (error) {
      throw new Error(`旧版收集者排行榜无法解析：${error.message}`);
    }
    if (!Array.isArray(legacyRecords) || legacyRecords.some(record =>
      !record || !Number.isFinite(record.score) || typeof record.date !== 'string'
    )) {
      throw new Error('旧版收集者排行榜数据格式无效');
    }
    return legacyRecords.slice(0, 5).map(record => ({
      score: record.score,
      summary: '历史记录',
      date: record.date,
      timestamp: 0
    }));
  }

  function write(gameId, records) {
    const key = getStorageKey(gameId);
    const value = JSON.stringify(records.slice(0, 5));
    if (window.ArcadeCommon) window.ArcadeCommon.Store.set(key, value);
    else localStorage.setItem(key, value);
  }

  function formatDate(date) {
    return `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function render(list, records) {
    list.replaceChildren();
    if (records.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'empty-record';
      empty.textContent = '暂无记录';
      list.appendChild(empty);
      return;
    }

    records.forEach((record, index) => {
      const item = document.createElement('li');
      const rank = document.createElement('span');
      rank.className = 'arcade-rank';
      rank.textContent = String(index + 1);
      const info = document.createElement('span');
      info.className = 'arcade-record-info';
      const score = document.createElement('strong');
      score.textContent = String(record.score);
      const summary = document.createElement('small');
      summary.textContent = record.summary;
      info.append(score, summary);
      const date = document.createElement('time');
      date.textContent = record.date;
      item.append(rank, info, date);
      list.appendChild(item);
    });
  }

  function get(gameId) {
    return read(gameId);
  }

  function record(gameId, score, summary) {
    if (!Number.isFinite(score) || score < 0) throw new Error('成绩必须是非负数字');
    if (typeof summary !== 'string') throw new Error('成绩说明必须是文本');
    if (score === 0) return read(gameId);
    const now = new Date();
    const records = read(gameId);
    records.push({ score: Math.floor(score), summary, date: formatDate(now), timestamp: now.getTime() });
    records.sort((a, b) => b.score - a.score || a.timestamp - b.timestamp);
    write(gameId, records);
    return records.slice(0, 5);
  }

  function clear(gameId) {
    if (window.ArcadeCommon) {
      window.ArcadeCommon.Store.remove(getStorageKey(gameId));
      if (gameId === 'collector') window.ArcadeCommon.Store.remove(legacyCollectorKey);
      return;
    }
    localStorage.removeItem(getStorageKey(gameId));
    if (gameId === 'collector') localStorage.removeItem(legacyCollectorKey);
  }

  window.ArcadeLeaderboard = Object.freeze({ get, record, render, clear });
})();
