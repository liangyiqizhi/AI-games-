# 星海街机 · AI Games

一个纯前端的小游戏合集，收录七款以太空为主题的独立小游戏。支持手机触控、暂停、离线缓存与本地排行榜。

**在线试玩：** <https://liangyiqizhi.github.io/AI-games-/>

---

## 游戏一览

| # | 游戏 | 类型 | 操作方式 | 入口 |
|---|------|------|----------|------|
| 01 | 星际收集者 | 街机驾驶 · 躲避收集 | `←` `→` 或摇杆移动，`空格`/触控加速，`J`/触控发射；星晶经验升级 | `collector.html` |
| 02 | 星蚀幸存者 | 弹幕生存 · 自动攻击 | 8 名可解锁角色、3 武器槽、武器进化、10 分钟撤离、相位闪避、首领二阶段与局外成长 | `survivor.html` |
| 03 | 轨道防线 | 塔防策略 | 双路径、三类炮塔、备战期、升级/出售/修理与目标优先级 | `mini-game.html?game=orbital` |
| 04 | 量子方块 | 益智消除 | 方向键移动，↑ 旋转，按住 ↓ 软降，空格硬降，C/Shift 暂存；有预览与幽灵落点 | `mini-game.html?game=blocks` |
| 05 | 星港经营者 | 轻量经营 | 八周期资源管理；商船行动冷却、固定船体损耗与事件规避 | `mini-game.html?game=station` |
| 06 | 虫洞棋局 | 回合战术 | 每回合 2 点行动力；随机连通地图、近战/远程敌人与冲刺 | `mini-game.html?game=tactics` |
| 07 | 深空快递 | 迷宫竞速 | 随机可达迷宫、动态时限、巡逻无人机与传送门；支持触屏方向键 | `mini-game.html?game=delivery` |

除《星际收集者》与《星蚀幸存者》各自独立成页外，其余五款共用一个容器页面 `mini-game.html`，通过 URL 参数 `?game=<id>` 加载对应的游戏脚本。

---

## 目录结构

```
.
├── index.html              游戏大厅（站点首页）
├── collector.html          星际收集者
├── survivor.html           星蚀幸存者
├── mini-game.html          通用小游戏容器（五款共用）
│
├── game.js                 星际收集者：游戏循环、飞船、陨石、导弹、强化
├── survivor.js             星蚀幸存者：大地图与跟随镜头、角色敌人立绘、武器与天赋
├── arcade-common.js        共享输入、游戏循环、暂停、音效与存储接口
├── arcade-common.css       共享暂停层、触控控件与控制按钮样式
├── mini-game-shell.js      小游戏注册表与脚本加载调度
├── arcade-leaderboard.js   排行榜的读写、排序与渲染
├── orbital-defense.js      轨道防线
├── quantum-blocks.js       量子方块
├── starport-manager.js     星港经营者
├── wormhole-tactics.js     虫洞棋局
├── deep-space-delivery.js  深空快递
│
├── arcade.css              游戏大厅样式
├── style.css               星际收集者样式
├── survivor.css            星蚀幸存者样式
├── mini-game.css           小游戏容器与通用控件样式
├── leaderboard.css         排行榜组件样式
├── manifest.webmanifest    PWA 名称、主题与安装图标
├── service-worker.js       离线资源缓存
├── pwa-register.js         Service Worker 注册
├── arcade-icon.png         PWA / iOS 图标（512×512）
├── arcade-icon.svg         PWA 图标
├── social-card.svg         分享卡片矢量源图
└── social-card.png         1200×630 分享卡片
```

---

## 本地运行

项目是纯静态页面。直接打开 `index.html` 可以游玩；若要使用排行榜、PWA 安装和离线缓存，请通过本地服务器访问：

```bash
cd 项目目录
python -m http.server 8080 --bind 127.0.0.1
```

然后访问 <http://localhost:8080/>。Service Worker 需要 HTTPS 或本机 localhost/127.0.0.1。

> 部分浏览器会在 `file://` 下限制本地存储，导致排行榜无法保存；需要排行榜正常工作时请使用本地服务器方式。

---

## 排行榜

每款游戏各自维护一份前五名记录，数据保存在浏览器 `localStorage` 中，键名前缀为 `starlightArcadeLeaderboard:`（如 `starlightArcadeLeaderboard:survivor`）。零分失败记录不写入排行榜。

排行逻辑集中在 `arcade-leaderboard.js`，对外暴露 `window.ArcadeLeaderboard`：

| 方法 | 说明 |
|------|------|
| `get(gameId)` | 读取某款游戏的记录数组 |
| `record(gameId, score, summary)` | 写入一条成绩，自动按分数降序排序并截取前五 |
| `render(listElement, records)` | 把记录渲染进指定的列表容器 |
| `clear(gameId)` | 清空该游戏的排行榜 |

记录格式为 `{ score, summary, date, timestamp }`；读取时会校验字段类型，数据损坏会抛出明确错误而不是静默失败。

排行榜只存在本地，不涉及任何后端或账号，因此换浏览器、清缓存后记录会消失。

---

## 共享体验与离线

- 页面隐藏时自动暂停，顶部按钮或 `Esc` 可手动暂停；恢复后需要显式继续。
- 《星际收集者》提供触屏摇杆与加速/发射按钮；《深空快递》提供方向键触控板。
- 《星蚀幸存者》生命不足时每 30 秒恢复 1 点生命；10 分钟后出现撤离信标，坚守 8 秒即可撤离。星币按击杀 ×1、每存活分钟 ×10、首领击破 ×50 结算，可解锁角色、永久经验增益及起始天赋，进度保存在本机浏览器。
- 《星蚀幸存者》每局最多装备 3 种武器；空格或手机端按钮可触发相位闪避。裂变体、棱甲守卫、自爆魇兽、医疗包、星尘磁铁与清屏炸弹丰富战斗变化。
- 《星蚀幸存者》活跃敌怪上限为 240，并跳过画面外敌怪的绘制，避免长局中敌怪持续累积拖慢游戏。
- 共享 WebAudio 音效可在各游戏页面静音；收藏者每日种子挑战当天一致。
- GitHub Pages 使用 `manifest.webmanifest` 与 `service-worker.js` 提供安装和离线缓存。首次访问需要联网完成缓存。
- Service Worker 缓存版本当前为 `starlight-arcade-v7`；每次发布代码更新都要递增版本号（下次为 v8），以触发 cache-first 用户安装新缓存并清理旧缓存。
- `arcade-common.js` 统一提供 `Input`、`Loop`、`Pause`、`Fx`、`Store` 与绘制辅助接口。

---

## 技术栈

- 原生 HTML / CSS / JavaScript，**零依赖、零构建**
- 使用 Canvas 2D 绘制游戏画面
- 全部资源本地化，不请求任何外部 CDN
- 游戏状态与渲染按游戏拆分；`arcade-common.js` 统一处理共享输入、暂停、循环、音效和存储

---

## 部署

站点通过 GitHub Pages 托管：

1. 仓库 **Settings → Pages**
2. Source 选择 `Deploy from a branch`
3. Branch 选 `main`，目录选 `/ (root)`

推送到 `main` 后约 30–60 秒自动重新构建，无需额外操作。

---

## 说明

本项目为个人的前端练习作品，七款小游戏均由 AI 辅助生成并迭代修改，用于探索 Canvas 游戏循环、状态管理与交互设计。代码按游戏分文件组织，各游戏之间除排行榜外互不依赖，可以单独拆出来使用。
