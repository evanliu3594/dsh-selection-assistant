# AGENTS.md — dsh-selection-assistant（项目总纲）

> 本文件只留目标、已拍板决策与铁律；会话进展写 `handoff/`，文件清单见 `README.md`，构建与验证细节见 `references/development.md`，历史验证记录见 `references/verification.md`。

## 0. 目录结构

| 目录 / 文件 | 职责 | 明细 |
|---|---|---|
| `src/`、`src/client/` | 宿主半体与浏览器半体（0.4.0+ 插件页设置与系统设置） | `references/contracts.md` |
| `helper/`、`helper/macos/` | Windows 与 macOS 助手进程 | `helper/README.md`、`helper/macos/README.md` |
| `scripts/`、`lib/` | 构建与验证脚本、生成产物 | `references/development.md` |
| `references/` | 接口契约、开发规范、验证记录与安装配方 | `contracts.md` 是接口唯一出处 |
| `diagnosis/`、`handoff/` | 一次性排查归档、会话交接 | gitignored；最新交接 = 当前状态入口 |
| `locale/`、`icon.svg`、`package.json`、`cordis.patch.yml` | 插件元数据与安装层 | — |

## 1. 目标

让用户在**任意 Windows 或 macOS 软件**里选中文字后长按 Ctrl（macOS 为 Control），弹出划词工具栏，一键调用 DSH 当前配置的 DeepSeek 模型完成翻译、解释、总结、搜索、复制等动作。形态、动作集合与设置方式参考 Cherry Studio 的 selection-assistant；模型服务默认来自 DeepSeek（通过 DSH 的 `ctx.llm`，不另存 API Key）。

## 2. 架构（已拍板）

| # | 决策 | 理由 |
|---|---|---|
| ① | 宿主半体运行在 DSH Host 的 Node 子进程，**不碰 Electron** | 实测 `dsh-desktop-host` 用 fork 启动运行时，插件拿不到 `BrowserWindow` |
| ② | 悬浮工具栏/结果窗由独立 helper 进程提供 | 只有独立进程能跨应用置顶；Windows 用 PowerShell 7（未安装时 Windows PowerShell 5.1）+ WPF，macOS 用 Swift + AppKit |
| ③ | 取词以剪贴板路径为主：保存 → 复制快捷键 → 读 → 还原；macOS 复制失败时用 AX 读选区；服务菜单入口由系统直接传文字 | 不截屏；Windows 为 Ctrl+C，macOS 为 ⌘C；27.3 部分授权下用 postToPid |
| ④ | 模型调用走 `ctx.llm.prepareCall()/stream()`，默认跟随 `agentDefaultModel` | 复用 DSH 的 DeepSeek 账号与模型路由，零凭据 |
| ⑤ | 设置存 `<DSH_HOME>/selection-assistant/settings.json`，不走 plugin row config | 保存设置不应触发插件重启；row config 只留 dataDir/helperPath 两个引导项（旧 pwshPath 兼容） |
| ⑥ | helper ↔ 宿主用回环 HTTP + 每次启动随机 token；SSE 流式 | helper 不依赖 DSH 鉴权，宿主不依赖 helper 内部结构 |
| ⑦ | 每个动作一次独立模型调用，temperature 全局 | 与 Cherry 一致；暂不做多轮会话 |
| ⑧ | 双平台：Windows 10/11 + macOS 13.1+ | 两个平台各有原生助手；其他系统插件不崩，设置页显示原因。macOS 27.3 起可零权限用服务菜单，或按 App 授权；27.2 及以前需要辅助功能授权 |
| ⑨ | 不做「引用到 DSH 会话」与「Ask Agent」 | 需要 DSH 会话写入通道，超出本次范围；README 已写明 |
| ⑩ | 系统设置入口保留；DSH 0.4.0+ 追加注册 `plugins.bundle.config`（key 为包名），在插件页「设置」标签页显示同一设置页 | 设置页暂时保留；插件页入口按启动图版本判断；实施计划见 `docs/superpowers/plans/2026-12-29-plugin-settings-tab.md` |

## 3. 接口与文件归属

- `src/contract.ts` 是共享类型（Settings、ActionSettings、HelperConfig、StateDto、路由前缀、默认动作与默认提示词），宿主与浏览器半体都从它导入；helper 只看 `references/contracts.md` 的 JSON 形态。
- `src/lang.ts` 是翻译语言模块：语言表、系统默认语言、本地检测、目标分流与 `LanguageOverlapError`。设置字段 `language.target` / `language.fallback` 存语言代码。
- 翻译规则：源语言已知且不是 target → target；等于 target → fallback；target == fallback 且源语言是 target → 报错「目标语言与源语言重叠」，不调用模型；unknown 交给模型。
- 新增/修改任何跨进程字段：先改 `references/contracts.md`，再改 `src/contract.ts`，最后改两端实现。
- 默认动作（6 个）：translate / explain / summarize / search / copy 启用，optimize 关闭；自定义动作上限 20，工具栏直显上限 8。

## 4. 构建与验证

改完 `src/` 先运行 `node scripts/build.mjs`。通用门：`probe`、`verify-host`、`verify-client-bundle`；Windows 再跑 `verify-helper-resolve`、`verify-lang`、`helper/selftest.ps1`；macOS 跑 `verify-macos-helper`、`verify-host-macos`。双平台缺一有盲区。

完整命令、平台注意事项与人工验收边界见 `references/development.md`；安装后的验证记录见 `references/verification.md`。

## 5. 规则

- 代码 ESM、无 `@deepseek-ai/*` 运行时依赖（宿主与浏览器都不 import DSH 包）；需要 DSH 服务时用 `ctx.get(...)` 的结构化类型。
- 面向用户的文案中文（或按 UI locale 双语）；日志写文件，不写凭据与剪贴板内容。
- 不修改 DSH 本体的 profile `package.json` / `cordis.patch.yml`，安装走 `plugin_manager install_bundle` 或 `dsh plugin add`。
- helper 进程只由宿主拉起与回收；stdin 关闭 = 宿主退出，helper 必须退出。
- Windows 助手双运行时：`SelectionHook.cs` 保持 C# 5（Windows PowerShell 5.1 的 Add-Type 上限）；三个 `.ps1` 保存为 UTF-8 with BOM；时钟用 `Clock.NowMs`/`Get-NowMs`，不使用 `Environment.TickCount64`。
- Windows 钩子只忽略助手自身的 `SendInput`（`dwExtraInfo` 标记）；ToDesk、远程桌面等外部注入输入按用户输入处理；取词兜底顺序为 `SendInput Ctrl+C` → `WM_COPY` → `PostMessage Ctrl+C`。
- macOS 助手打包为 `helper/macos/bin/SelectionAssistant.app`，宿主用 LaunchServices（`open`）启动；直接 spawn 内层二进制的授权会算到 DSH 头上，不要改成 spawn。源码改动会让宿主在下次启动时重新编译；产物不提交。重新编译会改变 ad-hoc 签名，授权可能需要重新添加。27.2 及以前沿用 0.2.6：新 cdhash 首次未授权时自动 `tccutil reset Accessibility <bundleId>` 并 `AXIsProcessTrustedWithOptions(prompt: true)` 一次，`accessibilityPromptedCdhash` 记录已请求的 cdhash。27.3 起不自动 reset 或弹框，用户在系统设置手动添加。
- macOS 27.3 权限：helper 上报 `permissions.scope` 与 `permissions.inputMonitoring`；`scope=some` 需输入监控且只对选取 App 触发，先用 app 级 AX 选区再 `postToPid`；`scope=all` 保持旧路径。零权限入口是 `NSServices`（系统通过 pasteboard 传选中文字），不装事件 tap、不模拟 ⌘C。详见 `helper/macos/README.md` 与 `references/verification.md` §19。
- macOS 没有 stdin 管道：助手每 2 秒请求宿主 `/v1/health`，连续 3 次失败即退出；宿主按 `helper-state.json` 的 pid 发 SIGTERM 停止。Windows 仍用 stdin EOF。
- 文档语言直白、先结论后证据；不出现「不是……而是……」句式。
- 未知字段、越界数值一律在宿主侧夹紧，不信任 settings.json 与请求体。
- 公开仓库包含源码、构建产物、验证脚本、用户文档、设计文档（`references/`）与 `AGENTS.md`；`handoff/`、`diagnosis/`、`helper/preview/` 由 `.gitignore` 排除，不进入 git tree。发布前在临时副本里 `git init` + `git add -A` 核对 tracked 集合与泄漏。

## 6. 当前状态

0.2.7（2026-12-26）适配 macOS 27.3 权限拆分并新增零权限服务入口；0.2.6 修复 npm 安装后 macOS 辅助功能授权失效。

0.2.8（2026-12-29）：DSH 0.4.0 及以上新增插件页「设置」标签页入口，系统设置入口保留；desktop profile 本地 link 安装验证通过，用户已确认入口、参数修改与停用再启用后恢复。验证记录见 `references/verification.md` §21。

## 7. 参考

- 接口契约：`references/contracts.md`
- 构建与验证规范：`references/development.md`
- 验证记录：`references/verification.md`
- 结果窗几何规则：`references/result-window-geometry.md`
- 本地安装、卸载与重装：`references/install.md`
- Windows 助手：`helper/README.md`
- macOS 助手：`helper/macos/README.md`
- Cherry Studio 对照研究：`references/cherry-studio-selection-assistant.md`
- 设置页迁移设计与计划：`docs/superpowers/specs/2026-12-29-plugin-settings-tab-design.md`、`docs/superpowers/plans/2026-12-29-plugin-settings-tab.md`
- DSH 插件开发：skill `cordis-plugin-development`。