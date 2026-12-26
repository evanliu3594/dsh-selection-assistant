# helper/macos — macOS 划词助手进程

Swift + AppKit 实现的独立助手进程，功能对齐 Windows 版 `helper/SelectionAssistant.ps1`。源码在 `helper/macos/Sources/`，构建产物是 `helper/macos/bin/SelectionAssistant.app`（gitignored）。

接口以 `references/contracts.md` 为准；本目录只实现，不定义接口。

## 构建

```bash
sh scripts/build-macos-helper.sh              # 当前架构
sh scripts/build-macos-helper.sh --universal  # arm64 + x86_64
```

要求 Xcode Command Line Tools（`xcode-select --install`）。脚本调用 `xcrun --find swiftc`，并导出 `xcrun --show-sdk-path` 的 `SDKROOT`。swiftc 的 module cache 与 `TMPDIR` 放在每次构建独立的 `.build/build.XXXXXX` 目录，避免并发构建互相破坏。

产物结构：

```text
SelectionAssistant.app/
  Contents/
    Info.plist                     LSUIElement=true, NSServices, bundle id com.evanliu3594.dsh-selection-assistant.helper, minimum macOS 13.1
    MacOS/SelectionAssistant      ad-hoc signed binary
    Resources/{en,zh-Hans}.lproj/ServicesMenu.strings   服务菜单项标题
```

## 宿主启动约定

宿主用 LaunchServices 启动 app，使 TCC 授权归属于助手自己（27.2 及以前为辅助功能；27.3 起为系统与 App 保护覆盖）：

```bash
/usr/bin/defaults write com.evanliu3594.dsh-selection-assistant.helper HelperConfigPath -string <helper-config.json>
/usr/bin/open -n -a <helper/macos/bin/SelectionAssistant.app>
```

macOS 27 的 `open --args` 不传参数，因此配置路径走 UserDefaults。helper 取配置的顺序：

1. 命令行 `--config`
2. UserDefaults `HelperConfigPath`
3. `~/.dsh/selection-assistant/helper-config.json`

## 命令行与 UserDefaults

直跑内层二进制时可用：

```
--config <path>              指定 helper-config.json
--selftest                   不装事件 tap、不连宿主，渲染窗口 + 截图 + pin/缩放断言
--screenshot-dir <dir>       自测或预览截图目录
--no-permission-prompt       关闭 27.2 及以前新 cdhash 的自动授权请求（验证用）；仍上报 error 并继续复查
```

通过 `open` 启动时改用 UserDefaults：

| 键 | 类型 | 含义 |
|---|---|---|
| `HelperConfigPath` | String | 配置文件绝对路径 |
| `SuppressPermissionPrompt` | Bool | 等价 `--no-permission-prompt` |
| `ScreenshotDir` | String | 等价 `--screenshot-dir` |

## 生命周期

- 宿主写 `command.json`，helper 每 400ms 轮询：`{id,type:"preview",text}` 触发预览，`{id,type:"request-accessibility"}` 清旧授权记录并再次请求系统授权。
- helper 启动后尽早把 `pid` 写入 `helper-state.json`。宿主停止时按 pid 发 SIGTERM；helper 保存状态、关闭窗口、退出 0。
- helper 每 2 秒 `GET /v1/health`（不带 token）；连续 3 次失败后退出 0。宿主退出或崩溃后约 6 秒清理。
- 同一 dataDir 只允许一个实例；新实例读到存活 pid 后直接退出 0。
- 权限检查每 1.5 秒复查，进程保持运行。未授权时上报 `error`；可用后安装 CGEventTap 并上报 `ready`。macOS 27.2 及以前只看 `AXIsProcessTrustedWithOptions(prompt: false)`；27.3 起看 `Permissions.modernSnapshot()`：`scope` 由新 API `kAXTrustedCheckTargetAllApplications` 与 `AXIsProcessTrusted()` 算出（all / some / none），另报告 `inputMonitoring = CGPreflightListenEventAccess()`。`some` 必须同时有输入监控才装 tap；`all` 沿用旧的全量路径。
- macOS 27.2 及以前的授权按 ad-hoc cdhash 记录。`helper-state.json` 的 `accessibilityPromptedCdhash` 与当前 cdhash 不同且未授权时，helper 执行一次 `tccutil reset Accessibility com.evanliu3594.dsh-selection-assistant.helper`，再调用带 prompt 的 `AXIsProcessTrustedWithOptions` 请求授权，并记下 cdhash；同一 cdhash 之后不再自动弹窗。`--no-permission-prompt` / `SuppressPermissionPrompt` 关闭自动请求。
- macOS 27.3 起，普通 App 不能主动弹这个授权框，授权由用户在「系统与 App 保护覆盖」里添加 App 并选「选取 App」或「覆盖系统保护」。helper 不再自动 reset 或 prompt；在 27.3 上调用 `request-accessibility` 只记日志并返回。
- 设置页会显示 27.3 的 `scope` / `inputMonitoring` 和对应系统设置入口：`scope=none` 时提示添加 SelectionAssistant；`scope=some` 且缺输入监控时显示「打开输入监控设置」。27.2 及以前仍显示「重新授权」与「打开辅助功能设置」。
- 事件 tap 使用 `CGEventTap`（listenOnly），运行在独立线程；只忽略助手自己合成的、带 magic user-data 的事件，外部注入的键鼠事件按用户输入处理。
- 远程工具只发 Control `keyDown/keyUp` 而不发 `flagsChanged` 时，助手将前者归一化为状态事件；鼠标事件带 Control 标志时也能启动长按。
- 取词发送 ⌘C，若 Control 物理按下会先释放再恢复；剪贴板取不到文字时回退读取前台元素的 `kAXSelectedTextAttribute`。27.3 的 `scope=some` 下改用该 App 的 `AXUIElementCreateApplication(pid)` 读 `kAXSelectedTextAttribute`，再用 `CGEvent.postToPid` 发 ⌘C（全系统 `CGEventPost` 在部分授权下被丢弃）。`scope=all` 保持旧路径。

## 服务菜单（零权限）

- 构建脚本把 `NSServices` 写进 Info.plist：`NSMessage=handleSelectionService`、`NSPortName=SelectionAssistant`、`NSSendTypes=public.utf8-plain-text`；英文/简体中文菜单标题放在 `Resources/*.lproj/ServicesMenu.strings`。
- `AppController.start()` 调用 `installServices()`：设置 `NSApp.servicesProvider = SelectionServicesProvider` 并调用 `NSUpdateDynamicServices()`。`SelectionServicesProvider.handleSelectionService(_:userData:error:)` 把 pasteboard 交给 `handleServicePasteboard`。
- `handleServicePasteboard` 读取 `public.utf8-plain-text`，调用 `triggerServiceSelection`：按应用过滤、记录 `触发 [service] app=… chars=…`，在鼠标处显示工具栏。系统直接传入文字，所以这条路径不读其他 App、不模拟 ⌘C、也不安装事件 tap。
- 自测在 step 0 用独立 NSPasteboard 调用 `handleServicePasteboard`，并断言 `serviceOk`。2026-12-26 另用 `NSPerformService("用划词助手处理所选文字…")` 对真实 helper 做过端到端验证：helper.log 出现 `触发 [service] app=划词助手 chars=13`。

## 结果窗几何与多窗口

- 所有模型结果窗共享一套几何。拖动标题栏结束写 `resultX/resultY`，缩放结束写 `resultWidth/resultHeight`。
- 新结果窗创建前先取当前窗口 frame 与 pin 状态，再关闭所有未 pin 结果窗。
- 当前窗未 pin：新窗在原位、同尺寸。
- 当前窗已 pin：旧窗保留，新窗同尺寸并向左下偏移 24 点（AppKit 原点 `x-24, y-24`），钳制到工作区。
- 每个结果窗是独立 `ResultSession`，拥有自己的 SSE/本地流、pin、关闭与重新生成；多个 pin 窗可同时存在。
- 详细口径见 [references/result-window-geometry.md](../../references/result-window-geometry.md)。

## 文件职责

| 文件 | 职责 |
|---|---|
| `Sources/main.swift` | 入口、参数/UserDefaults、单实例、AppDelegate |
| `Sources/AppController.swift` | 触发状态机、取词、动作分发、SSE、command.json、权限/健康检查、SIGTERM |
| `Sources/Config.swift` | helper-config 解析与夹紧、默认动作、快捷键解析 |
| `Sources/Log.swift` | 本地日志 + `/v1/log` |
| `Sources/Http.swift` | POST/GET、SSE 客户端 |
| `Sources/Clipboard.swift` | 剪贴板保存/清空/读取/还原 |
| `Sources/SelectionMonitor.swift` | CGEventTap、事件队列、⌘C 注入 |
| `Sources/Theme.swift` | 深浅色板、字体、图标、屏幕坐标、双语文案 |
| `Sources/OverlayViews.swift` | NSPanel、卡片、悬停按钮、拖动柄、缩放柄、Tooltip、截图 |
| `Sources/ToolbarWindow.swift` | 工具栏、紧凑模式、溢出弹层 |
| `Sources/ResultWindow.swift` | 结果窗、流式 Markdown、pin、Esc/R/C、缩放重排 |
| `Sources/Markdown.swift` | 粗体、行内代码、代码块、列表 |
| `Sources/Toast.swift` | 复制 Toast |
| `Sources/State.swift` | helper-state.json |
| `Sources/SelfTest.swift` | 离屏截图自测 |

## 自测

```bash
sh scripts/build-macos-helper.sh
helper/macos/bin/SelectionAssistant.app/Contents/MacOS/SelectionAssistant \
  --config <config.json> --selftest --screenshot-dir <dir>
```

通过时最后一行是 `SELFTEST: PASS`，退出码 0。`selftest-result.json` 字段：`serviceOk`、`ok`、`clicked`、`pinToggled`、`resizeOk`、`stackOk`、`sessionCount`、`done`、`error`、`toolbarShot`、`resultShot`、`toolbarSize`、`resultSize`、`durationMs`、`pid`。

宿主级自动验证：

```bash
node scripts/verify-macos-helper.mjs   # 构建 + 自测 + mock 宿主 SSE + LaunchServices + 健康退出
node scripts/verify-host-macos.mjs     # 真实 HelperManager 启动 app + 预览 SSE + SIGTERM 回收
```

已授予对应权限的机器上（27.2 及以前为辅助功能；27.3 为系统与 App 保护覆盖 + 输入监控），给两条命令加 `--skip-build`，验证不会重建 app、不会改变 ad-hoc 签名，TCC 授权保持有效：

```bash
node scripts/verify-macos-helper.mjs --skip-build
node scripts/verify-host-macos.mjs --skip-build
```

## 已知限制

- 系统授权无法由脚本代授予；27.3 的「选取 App」「输入监控」授权、真实拖选、长按 Control、⌘C 取词需人工验收。System Settings 列表里可能显示为“划词助手”。
- 重新编译会改变 ad-hoc 签名，旧授权在 System Settings 里可能仍显示已勾选但不生效。27.2 及以前：0.2.6 起新 cdhash 首次启动会自动 `tccutil reset` 并发一次授权请求，状态卡可点「重新授权」；27.3：0.2.7 起不自动 reset，也不弹框，用户要在「系统与 App 保护覆盖」里移除旧项再添加。
- 自动化验证的 config/data 目录放在系统临时目录。LaunchServices 启动的 app 读取仓库/桌面下的配置会触发 macOS「桌面文件夹」TCC，自动验证不要使用 Desktop 路径。
- 深色主题、溢出菜单视觉、多屏混合 DPI 尚未逐项截图验收。
- 取词优先使用剪贴板；部分沙箱应用可能忽略模拟的 ⌘C，此时尝试辅助功能选区，若应用不暴露选区则仍取不到文字。27.3 的「选取 App」授权下先读该 App 的 AX 选区，再向该 App 的 pid 发 ⌘C。
- `advanced.helperPath` 指向自定义路径时，应填 `.app`；填内层二进制会绕过 LaunchServices，权限归属会算到 DSH。
