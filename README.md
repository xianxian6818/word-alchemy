# 词语炼金 Word Alchemy

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xianxian6818/word-alchemy/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xianxian6818/word-alchemy/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

一款原创小文字游戏：**不是猜词，是炼词**。桌面 Chrome 打开就能玩，离线，无需安装，不联网。

## 玩法

- 屏幕上有 6 块词牌，每块是一个英文单词的一部分，下面有中文意思。
- 点两块词牌放进坩埚，点「🔥 炼！」。如果它们拼成一个真正的英文复合词，就炼成了、得分。
  - 例：SUN（太阳）+ FLOWER（花）= **SUNFLOWER（向日葵）**
  - 例：RAIN + BOW = **RAINBOW（彩虹）**，BUTTER + FLY = **BUTTERFLY（蝴蝶）**
- 炼错扣一颗心，3 次炼错坩埚就凉了，游戏结束。
- 连续炼成有连炼加分（最高 x2.0）。每炼成 3–4 个词进入下一关：晨露 → 正午 → 月夜，词越来越长。
- 150 秒内炼成 10 个词、拿到 1500 分，成为炼金大师；获胜时剩余时间每秒 +2 分。
- 💡 提示（3 次）会闪出一对能炼成的词；🔀 洗牌免费；📖 玩法随时可以重看。

## 操作

- 鼠标点词牌选牌，再点一次拿回来；键盘 1–6 选牌，Enter 炼词，H 提示，S 洗牌。
- 开始界面点「🔥 开始炼词」，结束界面点「↺ 再炼一局」。

## 试玩

```bash
node serve.ts
# 打开 http://localhost:8080
```

也可以直接用任意静态服务器 serve `game/` 目录后打开 `game/index.html`。

## 截图

`screenshots/` 里是 3 张实机截图（`?shot=start|play|end` 渲染）：

1. `1-start.jpg` — 玩法说明（主界面 + 弹出的玩法介绍）/ 开始界面
2. `2-play.jpg` — 对局进行中：坩埚里两块牌、已炼成的词、分数与连炼
3. `3-end.jpg` — 胜利结算：得分、目标达成、炼成的词

## 提交说明（给提交者）

- 仓库根目录的 `main.ts`（Node 22 标准库）把 `game/` 和 `screenshots/` 复制到输出目录并生成 `dossier.json`：
  ```bash
  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
  ```
- 参赛：make.fun 悬赏「Build a Word Game People Want to Play」，奖金 $100（10 个名额，第 1 名 $30），免费参赛，截止 2026-12-07 04:00（北京时间），第 1 轮 2026-12-04 11:46 截止。
- 仓库需在比赛开始（2026-12-02）之后创建、公开、带 MIT 许可证（根目录已有 `LICENSE`）；提交时需附上构建本作品的 AI 对话记录（transcripts）。

## 文件

- `game/index.html` — 页面结构
- `game/style.css` — 样式
- `game/src/config.js` — 129 个复合词词库与三关配置
- `game/src/words.js` — 发牌、补牌与炼成判定
- `game/src/state.js` — 分数、生命、计时、连炼与胜负
- `game/src/render.js` — 把状态画到页面上
- `game/src/input.js` — 鼠标与键盘操作
- `game/src/sound.js` — WebAudio 合成音效（无音频文件）
- `game/src/shots.js` — 截图用的固定局面（`?shot=`）
- `game/src/main.js` — 启动、倒计时与重开
- `main.ts`、`vendor/makefun-game.ts`（原样引用）、`serve.ts`、`shots.json`

## License

MIT（见 `LICENSE`）。
