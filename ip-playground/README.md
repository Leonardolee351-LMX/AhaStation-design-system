# 拼图仔规则动画 Playground

独立的规则驱动角色实验场：同一套参数控制造型、表情、肢体动作、系统状态和音效。解压后即可在 macOS 或 Windows 上本地预览。

## 快速启动

请先安装 [Node.js](https://nodejs.org/)（18+），或把 Node 放在本目录旁的 `node/` 文件夹里。双击对应系统的启动脚本：缺少 `node_modules` 时会自动 `npm install`，然后在 **9002** 端口启动 Vite（`127.0.0.1:9002`），并打开浏览器到 [http://localhost:9002/?board=main](http://localhost:9002/?board=main)。

- Windows：双击 `start-windows.cmd`
- macOS：双击 `start-macos.command`（若被拦截，在终端执行 `chmod +x start-macos.command` 后再打开）

请不要改端口（不要占用 9000 / 9001）。

手动启动（在本目录执行）：

```bash
npm install
npx vite --host 127.0.0.1 --port 9002 --strictPort
```

然后打开：

- 主 Agent 表情：[http://localhost:9002/?board=main](http://localhost:9002/?board=main)
- 系统状态：[http://localhost:9002/?board=system](http://localhost:9002/?board=system)
- 子 Agent 组合：[http://localhost:9002/?board=ensemble](http://localhost:9002/?board=ensemble)

## 目录

- `src/rules/` 几何、五官、情绪、配色、接口/咬合、肢体动作、系统状态与统一 cue 表
- `src/components/` 主 Agent 三维形体、图形五官、职能配件、系统场景与控制面板
- `src/audio/` 与状态同步的音效（默认开声，可在页头静音）
- `public/sounds/` 音效文件（官方库 + 等待 / 庆祝 / 新消息 / 点击的原创合成）
- `scripts/synth-sfx.py` 原创音效的可复现合成脚本
- `shots/` 本次存档时的静帧
- GSAP 负责过渡、呼吸与系统状态时间线；主 Agent 的 XYZ 旋转由 Three.js 驱动
- Remotion 初版仍在 `src/remotion/`，本地可用 `npm run remotion:studio` 预览

动效会尊重 `prefers-reduced-motion`。
