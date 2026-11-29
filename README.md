# AniCCB · 猜猜背

线下口头抢答、手机同步翻格的多人猜图游戏。前端使用 React 和 Vite，服务端使用 Express 和 Socket.IO，会话、牌组及房间写入 SQLite。

## 仓库结构

| 目录 | 内容 |
| --- | --- |
| `src/app/` | 应用入口、登录和页面切换 |
| `src/lobby/` · `src/albums/` · `src/room/` | 大厅、牌组管理、对局与回看 |
| `src/shared/` · `src/styles/` · `src/motion/` · `src/characters/` | 前端请求、全局样式、共享动效和角色素材入口 |
| `server/index.mjs` | 服务启动、路由挂载和静态资源入口 |
| `server/auth/` · `server/lobby/` · `server/albums/` · `server/game/` | 账号、房间大厅、牌组 API 和对局规则 |
| `server/storage/` · `server/media/` | 数据库初始化、默认牌组导入、图片存储与访问 |
| `art/` · `public/` · `scripts/` | 角色原稿、随站发布的角色图、素材生成与发布脚本 |
| `tests/` | 图片、动效和前端状态逻辑测试 |

源码、锁文件、`.env.example` 和角色素材随仓库维护。本地 `.env`、SQLite、私人题图、COS 凭据、依赖和 `dist/` 留在部署环境中。COS 凭据文件存放在仓库目录外。

## 启动

需要 Node.js 24 或更新版本。运行下面的命令即可启动空牌库，可登录后创建牌组并上传图片。

1. npm ci
2. npm run build
3. npm start

默认地址为 [http://127.0.0.1:4180](http://127.0.0.1:4180)。输入昵称即可进入，浏览器凭证用于保护牌的归属。退出后同一浏览器可用原昵称进入。首次绑定 `aryuu` 仅允许通过本机回环地址，生产环境需保留该账号绑定。

使用原有 A/B 牌组时，本地模式将 `decks.json` 和 84 张原图放在 `.data/seed/`。COS 模式复制 `.env.example` 为 `.env` 后填写私有桶和凭据文件路径，默认从 `deck/` 读取索引和原图，新上传写入 `aniccb/media/`。

生产环境使用 `NODE_ENV=production`，通过 HTTPS 反代并转发 WebSocket。可用 `PORT` 和 `ANICCB_HOST` 调整监听地址。

## 对局

创建或选择牌组后开房。房主担任裁判，玩家每张牌重新抽取回合顺序，点中的格子原位揭晓。每人初始分为牌数 × 10，翻格扣 1 / 3 / 5 分。线下作答，房主裁决，猜对加 10 分，结算展示原图和上传者，下一张由房主直接推进。

牌库只提供自己上传的题图。其他上传者的姓名和贡献张数可见。删除会从牌库和新房间中移除，进行中的房间仍使用开房时的牌组快照。

## 图片素材

- 相簿用 320、640、960 像素宽度的响应式缩略图。点开照片查看全尺寸版本，可左右翻阅或按原始尺寸查看。
- 新上传保留原有像素尺寸，单张传输上限 10 MB。对局整图最长边限制为 2800，格子使用同一张图的坐标裁切。已被旧版本缩小的上传无法从缩小副本找回原始像素。
- 两张透明底角色差分表保存在 `art/character-variants`。每张按 3 列 2 行排列，顺序为入场、轮到自己、思考、抢答、猜对、猜错。
- 运行 `node scripts/prepare-characters.mjs` 生成 12 张独立差分的 256 和 512 像素 WebP 及版本清单，然后重新构建并重启应用。静态角色图随项目构建发布。需要同时存放到 COS 时，可用 `node scripts/publish-characters.mjs <凭据文件> <桶名> ap-shanghai aniccb` 发布并回读校验。

## 验证

运行 `npm test`。提交前也可运行 `npm run build` 验证前端构建。
