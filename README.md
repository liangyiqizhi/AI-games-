# 星海街机 · AI Games

一个纯前端的小游戏合集，收录七款以太空为主题的独立小游戏。无需安装、无需构建，打开网页即玩。

**在线试玩：** <https://liangyiqizhi.github.io/AI-games-/>

---

## 游戏一览

| # | 游戏 | 类型 | 操作方式 | 入口 |
|---|------|------|----------|------|
| 01 | 星际收集者 | 街机驾驶 · 躲避收集 | `←` `→` 或 `A` `D` 移动，`空格` 加速，`J` 发射导弹 | `collector.html` |
| 02 | 星蚀幸存者 | 弹幕生存 · 自动攻击 | 在大型星域中由镜头跟随角色移动；`W` `A` `S` `D` 或方向键移动，也可在画布上按住拖动 | `survivor.html` |
| 03 | 轨道防线 | 塔防策略 | 点击空置炮台位放置炮塔（50 能源），点击已有炮塔升级（40 能源） | `mini-game.html?game=orbital` |
| 04 | 量子方块 | 益智消除 | `←` `→` 移动，`↑` 旋转，`↓` 加速下落，`空格` 直接落下 | `mini-game.html?game=blocks` |
| 05 | 星港经营者 | 轻量经营 | 每个周期选择一项行动后结束周期，共八个航班周期，期间会触发随机事件 | `mini-game.html?game=station` |
| 06 | 虫洞棋局 | 回合战术 | 点击相邻格移动，点击相邻敌人发起近战；清空敌军即获胜 | `mini-game.html?game=tactics` |
| 07 | 深空快递 | 迷宫竞速 | 方向键或 `W` `A` `S` `D` 移动，收齐三件货物后前往出口 | `mini-game.html?game=delivery` |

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
└── leaderboard.css         排行榜组件样式
```

---

## 本地运行

项目是纯静态页面，两种方式都可以：

**方式一：直接双击 `index.html`**

代码中没有使用 `fetch` 或 ES Modules，因此 `file://` 协议下也能完整运行，不会触发浏览器的跨域限制。

**方式二：起一个本地服务器（推荐，与线上环境一致）**

```bash
cd 项目目录
python -m http.server 8080 --bind 127.0.0.1
```

然后访问 <http://localhost:8080/>。用 Node 也可以：`npx serve .`

> 部分浏览器会在 `file://` 下限制本地存储，导致排行榜无法保存；需要排行榜正常工作时请使用本地服务器方式。

---

## 排行榜

每款游戏各自维护一份前五名记录，数据保存在浏览器 `localStorage` 中，键名前缀为 `starlightArcadeLeaderboard:`（如 `starlightArcadeLeaderboard:survivor`）。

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

## 技术栈

- 原生 HTML / CSS / JavaScript，**零依赖、零构建**
- 使用 Canvas 2D 绘制游戏画面
- 全部资源本地化，不请求任何外部 CDN
- 代码规模约 3800 行，其中 `survivor.js` 最大（约 1360 行）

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
