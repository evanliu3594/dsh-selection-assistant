<p align="center">
  <img src="https://raw.githubusercontent.com/evanliu3594/dsh-selection-assistant/main/icon.svg" width="96" height="96" alt="dsh-selection-assistant icon">
</p>

# dsh-selection-assistant

deepseek-harness 的划词工具插件：在任意软件里选中文字，默认长按 Ctrl/Control 唤起工具栏，点一下就交给 DSH 当前配置的 DeepSeek 模型翻译、解释、总结、搜索或复制。目前仅支持 Win/Mac。形态、动作与设置项参考 [Cherry Studio 的划词助手](https://github.com/CherryHQ/cherry-studio)。

[![GitHub](https://img.shields.io/badge/GitHub-evanliu3594-181717?logo=github)](https://github.com/evanliu3594/dsh-selection-assistant) ![平台](https://img.shields.io/badge/platform-Windows%20%7C%20macOS-blue) ![类型](https://img.shields.io/badge/type-DSH%20bundle-green)

## 它做什么

- 在浏览器、Word、PDF 阅读器、聊天软件等任意应用里选中文字。
- 按住 Ctrl（macOS 为 Control）约 0.5 秒（可调 200–1500ms），鼠标旁弹出浮动工具栏。
- 工具栏上的每个动作都是一次模型调用：默认启用翻译、解释、总结、搜索、复制，润色默认关闭。
- 翻译动作按「目标语言 / 备选语言」自动分流：本地先判断选中文字的语言，非目标语言译成目标语言，已经是目标语言则译成备选语言；两者相同时，目标语言原文直接报错「目标语言与源语言重叠」，不调用模型。判断不了的语言交给模型处理。
- 结果窗流式显示 DeepSeek 输出，可复制、重新生成、调整大小、钉在最前；跟随工具栏、置顶、失焦可自动关闭。
- 模型默认跟随 DSH 的默认模型（桌面版即 DeepSeek 账号模型），也可在设置里单独指定服务与模型。
- 设置页在 DSH 设置 → 划词助手，两个平台共用；DSH 0.4.0 及以上还在 插件（Plugins）→ 划词助手 → 设置标签页显示同一设置页。

## 依赖

| 依赖 | Windows | macOS |
|---|---|---|
| 系统 | Windows 10/11 | macOS 13.1 及以上 |
| 原生助手 | Windows PowerShell 5.1 / PowerShell 7+ | Swift + AppKit，打包为 `SelectionAssistant.app` |
| 构建工具 | 无 | Xcode Command Line Tools（`xcode-select --install`） |
| 系统权限 | 无 | macOS 27.3 起可零权限用服务菜单；长按 Control 需要「系统与 App 保护覆盖（选取 App）」+「输入监控」（27.2 及以前为「辅助功能」） |
| DSH | 0.2.x 桌面版，需要 `llm` 服务 | 同左 |

不需要额外 API Key、不需要管理员权限

macOS 27.3 更新后请先看 [macOS 27.3 权限说明](#macos-273-权限说明)：最省权限的做法是服务菜单入口，不需要任何系统权限。

## 安装

在 DSH 里安装本 bundle（三选一）：

```text
# 方式一：让 Agent 用 plugin_manager install_bundle 安装本仓库
target: https://github.com/evanliu3594/dsh-selection-assistant

# 方式二：npm 包名
target: dsh-selection-assistant

# 方式三：命令行
dsh plugin --profile desktop add https://github.com/evanliu3594/dsh-selection-assistant
```

本地开发时也可以先克隆仓库，再把克隆目录交给 `install_bundle` 或 `dsh plugin add`，用 `link:` 安装便于改代码。本地卸载、重装与踩坑见 [references/install.md](references/install.md)。

插件管理器通常热应用安装和卸载，返回 `application: applied` 即生效。设置页没有「划词助手」入口时，完整重启 DeepSeek Harness；只刷新页面不够。DSH 0.4.0 及以上也可在 插件（Plugins）→ 划词助手 → 设置标签页确认入口。首次加载时插件会：

1. 在 `%USERPROFILE%\.dsh\selection-assistant\`（Windows）或 `~/.dsh/selection-assistant/`（macOS）创建设置与日志；
2. 在 `127.0.0.1` 随机端口启动助手通信服务；
3. Windows 拉起 `helper/SelectionAssistant.ps1`（优先 PowerShell 7，未安装时用 Windows PowerShell 5.1；WPF 界面）；
4. macOS 检查 `helper/macos/bin/SelectionAssistant.app`，缺失或源码更新时运行 `sh scripts/build-macos-helper.sh` 编译，然后通过 LaunchServices 启动这个 app。

打开 设置 → 划词助手，确认状态卡显示「运行中」。

### macOS 27.2 及以前：辅助功能授权

macOS 27.2 及以前需要「辅助功能」权限才能监听全局事件并发送 ⌘C。helper 启动时做静默检查；只有首次安装、或 helper 重新编译后 cdhash 变化时，才自动清理旧授权记录并发一次系统授权请求（同一个 cdhash 只请求一次）。macOS 27.3 及以后请看下一节。

1. 首次安装或更新后，在系统弹窗里点「打开系统设置」；
2. 在 系统设置 → 隐私与安全性 → 辅助功能 中打开 `SelectionAssistant` 的开关（列表里可能显示为“划词助手”）；
3. 回到 DSH，状态卡在数秒内变为「运行中」。

没有弹窗或先关掉了：点状态卡的「重新授权」。它会清理旧记录并再次发起系统授权请求。也可以点「打开辅助功能设置」，用 `+` 选择 `helper/macos/bin/SelectionAssistant.app`；不要选 app 里的内层二进制。

## macOS 27.3 权限说明

macOS 27.3 把原来的「设备控制与数据访问」拆成两项设置：「系统与 App 保护覆盖」和「无障碍」。普通 App 不能再自己弹出授权框；「无障碍」只列出 Apple 指定的辅助技术。原来在「辅助功能」里添加 App 的授权，现在归到「系统与 App 保护覆盖」。

本项目在 macOS 27.3 上有三种用法。按需要选一种，不需要全部都开。

| 用法 | 需要的系统权限 | 适合 |
|---|---|---|
| 服务菜单（零权限） | 无 | 想用尽量少的权限，偶尔划词翻译 |
| 选取 App | 系统与 App 保护覆盖 → 选取 App；输入监控 | 想保留长按 Control，只在自己常用的 App 里用 |
| 覆盖系统保护 | 系统与 App 保护覆盖 → 覆盖系统保护 | 要在所有 App 里用长按 Control，权限范围最大 |

「系统与 App 保护覆盖」是 macOS 27.3 放置辅助功能 API 的位置，系统会把它描述为能控制其他 App、访问所有数据。helper 用这个权限读取当前选区，并在需要时向目标 App 发送 ⌘C；它不扫描文件，也不读屏幕内容。

### 零权限：服务菜单

1. 在任意 App 里选中文字，点右键 → 服务 → 「用划词助手处理所选文字…」。工具栏会出现。
2. 可以给它设一个快捷键：系统设置 → 键盘 → 键盘快捷键… → 服务 → 文本 → 找到「用划词助手处理所选文字…」，点右侧添加快捷键。以后选中文字后按这个快捷键。
3. 这条路径由系统把选中的文字交给助手。它不需要 TCC 授权，不模拟 ⌘C，也不安装事件 tap。

服务菜单的名称随系统语言变化。中文系统显示「用划词助手处理所选文字…」，英文系统显示「Process Selection with Selection Assistant…」。

### 按 App 授权：保留长按 Control

1. 打开 系统设置 → 隐私与安全性 → 系统与 App 保护覆盖（英文界面：System & App Protection Override），点 +，选 `SelectionAssistant`，再选「选取 App」（Choose Apps）。
2. 在「选取 App」里只勾选需要划词的应用，例如 Safari、Microsoft Edge、Word。每个 App 的权限选「始终」（At Any Time）；选「先请求许可」（Ask First）时，第一次读取选区的 App 会单独询问，允许后再划一次词。
3. 打开 系统设置 → 隐私与安全性 → 输入监控（Input Monitoring），点 +，选 `SelectionAssistant`，打开开关。
4. 回到 DSH → 设置 → 划词助手，点「重启助手」。状态卡应显示「运行中」和「已允许“选取 App”」。
5. 只在这个列表里的 App 中长按 Control 才会触发。助手用该 App 自己的辅助功能元素读取选区；读不到时用 `CGEvent.postToPid` 只向这个 App 发送 ⌘C。

### 覆盖系统保护：旧体验

只有在所有 App 里都需要长按 Control 时才选「覆盖系统保护」（Override System Protections）。系统会连续确认 5 项风险。27.2 及以前授予的权限在升级后仍然有效。若长按 Control 没有反应，再确认「输入监控」里已允许 `SelectionAssistant`。

### 更新或重新构建后

helper 使用 ad-hoc 签名。重新构建会改变它的 cdhash，旧授权在系统设置里可能仍显示为已勾选，实际已经失效。

0.2.7 起，macOS 27.3 下不再自动执行 `tccutil reset`，也不再主动弹授权框。系统不允许普通 App 自己弹这个框。请到「系统与 App 保护覆盖」里移除旧的 SelectionAssistant 项，再按上面的步骤重新添加。需要手动清理时，在终端运行：

```bash
tccutil reset Accessibility com.evanliu3594.dsh-selection-assistant.helper
tccutil reset ListenEvent com.evanliu3594.dsh-selection-assistant.helper
```

本项目不申请屏幕录制、完全磁盘访问或 Apple Events 权限。服务菜单路径不安装全局事件监听。

## 使用

1. 在任意应用里用鼠标选中一段文字。
2. 按住 Ctrl（macOS 为 Control）约 0.5 秒，直到工具栏出现（默认触发方式）。
3. 点动作按钮：翻译 / 解释 / 总结 / 搜索 / 复制（润色需在设置里启用）。
4. 结果窗出现在工具栏下方；Esc 关闭，R 重新生成，C 复制。
5. 点结果窗标题栏的 pin 按钮可钉住窗口：钉住后窗口保持最前，点击其他应用不关闭；再点一次取消钉住，恢复设置里的置顶与失焦关闭行为。
6. 手动拖动或缩放结果窗后，几何会固定。下一次划词时，未 pin 的旧窗会被原位同尺寸替换；旧窗已 pin 时旧窗保留，新窗同尺寸并向左下偏移 24 像素（macOS 为 24 点），可继续堆叠。

触发方式可以改成「选中即出现」或「快捷键」，见设置页。

## 设置项

| 分区 | 内容 |
|---|---|
| 状态 | 启用开关、助手进程状态、macOS 权限状态（27.3 显示授权范围与输入监控）、重启 |
| 触发方式 | 选中文字 / 长按触发键 / 快捷键；长按时长；快捷键 |
| 翻译语言 | 目标语言（默认取本机显示语言）、备选语言（默认 English）；本地判断源语言后分流 |
| 工具栏 | 紧凑模式（只显示图标）、最多直显动作数、缩放 |
| 功能窗口 | 跟随工具栏、记住大小、失焦自动关闭、置顶、透明度；手动调整后固定位置/尺寸 |
| 功能 | 动作启用与排序、编辑提示词、自定义动作、每动作模型覆盖、搜索引擎 |
| 模型 | 服务、模型、推理强度、温度（留空跟随 DSH 默认） |
| 高级 | 助手路径（Windows 为 pwsh 或 powershell）、日志级别、预览工具栏、查看日志 |

设置保存到 `<数据目录>\settings.json`，保存后只重启助手进程，不重启 DSH。

## 数据结构

```text
Windows: %USERPROFILE%\.dsh\selection-assistant\
macOS:   ~/.dsh/selection-assistant/
  settings.json        设置（唯一真源）
  helper-config.json   每次启动助手时写入的运行配置
  helper-state.json    助手记住的结果窗位置/尺寸、工具栏位置等
  command.json         设置页「预览工具栏」的一次性命令
  helper.log           助手日志
  plugin.log           宿主插件日志
```

## 架构

```text
任意应用 ──选中文字──▶ 助手进程
                          Windows: PowerShell 7 或 Windows PowerShell 5.1 + WPF
                          macOS:   Swift + AppKit
                          │  全局钩子 / 长按触发 / 复制取词
                          ▼
                    本机回环 HTTP（随机端口 + 每次启动随机 token）
                          ▼
                    DSH Host 插件（Node，ctx.llm）
                          ▼
                    DeepSeek（或 DSH 里配置的任意模型路由）
```

- 宿主半体（`src/`，构建到 `lib/index.js`）：设置持久化、模型调用、助手进程生命周期、两个 HTTP 面。按 `process.platform` 选择 PowerShell 或 Swift 助手。
- 助手进程（`helper/`）：唯一碰操作系统的一层。Windows 优先用 PowerShell 7；未安装时回退 Windows 自带的 PowerShell 5.1，两者共用同一套 WPF 界面。macOS 用 Swift + AppKit，源码在 `helper/macos/Sources/`，由 `swiftc` 编译成 `SelectionAssistant.app`，宿主用 LaunchServices 启动它，保证辅助功能授权算在助手自己头上。
- 设置页（`src/client/`，构建到 `lib/client.js`）：所有版本注册在 DSH 设置里的 React 页面；DSH 0.4.0 及以上额外注册插件页「设置」标签页，两处显示同一页面，两平台共用。

为什么不把悬浮窗做成 DSH 自己的窗口：DSH 插件宿主运行在独立 Node 子进程里，拿不到 Electron 的 `BrowserWindow`；跨应用置顶窗口只能由独立原生进程提供。

## 安全边界

- 回环服务只绑 `127.0.0.1`，每次启动生成新 token，请求必须带 `Authorization: Bearer`。
- 取词走「保存剪贴板 → 复制快捷键 → 读剪贴板 → 还原剪贴板」；macOS 复制失败时读取当前选区。服务菜单路径由系统直接传入所选文字。只读当前选取的文字，不截屏。
- 插件不落任何凭据；模型调用复用 DSH 自己的账号/密钥与模型路由。
- 设置页路由只挂在 DSH 自己的 web 服务上，同源、无 CORS 头。
- 助手进程从插件目录运行，日志不含剪贴板内容。
- macOS 不申请屏幕录制、全盘访问或 Apple Events。服务菜单入口不需要 TCC 权限；长按 Control 在 27.3 上使用「系统与 App 保护覆盖（选取 App）」和「输入监控」，27.2 及以前只使用「辅助功能」。

## 已知限制

- 支持 Windows 10/11 与 macOS 13.1+；Linux 不支持。
- 取词优先使用剪贴板；macOS 在模拟 ⌘C 失败时会回退读取辅助功能选区。macOS 27.3 的「选取 App」授权下先读该 App 的 AX 选区，再用 `postToPid` 发送 ⌘C。远程控制软件注入的输入已按用户输入处理；剪贴板被占用或应用不暴露选区时可能取不到文本。
- 应用过滤在 Windows 按进程名匹配，在 macOS 按应用名、Bundle ID 或可执行文件名匹配。
- macOS 从 App Store 或部分沙箱应用取词时，系统可能忽略模拟的 ⌘C。
- macOS helper 是 ad-hoc 签名，每次重新编译会改变 cdhash 并让旧授权失效。0.2.7 起，macOS 27.3 不再自动 reset 或弹授权框：请在「系统与 App 保护覆盖」中移除旧项后重新添加。27.2 及以前仍沿用 0.2.6 的自动 reset 与授权请求。
- macOS 27.3 的「选取 App」只对列表中勾选的应用生效；未勾选的应用不会触发长按 Control。所有应用都可用时选「覆盖系统保护」，或改用零权限的服务菜单。
- 高级区「预览工具栏」需要助手进程正在运行。
- macOS 宿主退出后，助手通过 `/v1/health` 检测到宿主消失并在约 6 秒内退出。
- 不支持 Cherry Studio 的「Ask Agent / 引用到对话」动作；本插件的结果窗不回到 DSH 会话里。
- Windows 优先使用 PowerShell 7；未安装时自动回退 Windows PowerShell 5.1，功能一致，无需额外安装。
- 翻译语言的本地判断是启发式：拉丁语系短句、专有名词可能判断不出来，这类文本交给模型决定；纯汉字日文会按中文处理。
- macOS 需要 Xcode Command Line Tools；没有 `swiftc` 时状态卡会给出安装命令。

## 排错

| 现象 | 处理 |
|---|---|
| 设置里没有「划词助手」入口 | 完整重启 DSH；设置页由启动时装配的浏览器产物提供，刷新页面不够。DSH 0.4.0 及以上可同时检查 插件（Plugins）→ 划词助手 → 设置标签页 |
| 停用组件行后再启用插件，设置页或接口返回 404 | 组件行停用会在 profile `cordis.patch.yml` 留下 `disabled: true`，重新启用 bundle 不会清除。打开插件详情页的组件行开关，或用 `plugin_manager action=set_plugin target=include:selection-assistant enabled=true` |
| Windows 状态卡提示找不到 PowerShell | 设置 → 高级 → 助手路径，填 `(Get-Command pwsh).Source` 的输出；没有 PowerShell 7 时填 `C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe` |
| macOS 27.3 状态卡提示未授权 | 打开「系统与 App 保护覆盖」，添加 `SelectionAssistant` 并选「选取 App」，只勾选需要的 App；再到「输入监控」允许它，点「重启助手」。0.2.7 起不再自动弹授权框 |
| macOS 27.3 长按 Control 没反应 | 在「系统与 App 保护覆盖 → 选取 App」里加入当前 App；再确认「输入监控」里已允许 `SelectionAssistant`，然后点「重启助手」。也可以改用服务菜单入口 |
| macOS 27.2 及以前提示「需要辅助功能权限」 | 点「重新授权」，按系统弹窗打开系统设置并打开 SelectionAssistant 开关；仍失败时点「打开辅助功能设置」手动添加 app，或重启助手 |
| 每次启动 DSH 都弹辅助功能提示（27.2 及以前） | 0.2.6 起每个新 cdhash 只自动请求一次（授权前）；授权后不应再弹。反复弹时确认 helper app 已是 0.2.6 |
| macOS 状态卡提示无法构建助手 | 运行 `xcode-select --install`，装完点「重启助手」；或手动运行 `sh scripts/build-macos-helper.sh` 看编译错误 |
| 状态卡为「错误」，助手 15 秒未就绪 | 设置 → 高级 → 查看日志；读数据目录下的 `helper.log` |
| 长按没有反应 | 确认 DSH 正在运行、助手状态为「运行中」；Windows 管理员窗口需要同等权限；macOS 27.3 确认当前 App 已加入「选取 App」并允许输入监控，27.2 及以前确认辅助功能已授权 |
| 远程控制下长按 Ctrl 没有反应 | 0.2.4 起支持 ToDesk 等工具注入的键鼠输入；先确认助手运行且日志没有「未取到文本」；仍失败时在远程工具里关闭剪贴板同步，或查看 `helper.log` |
| 工具栏出现但没取到词 | 该应用不支持复制快捷键（或剪贴板被占用）；换到浏览器/记事本验证 |
| 窗口无法拖动，或按住拖动总是选中文字 | 检查 ToDesk、远程桌面、屏幕控制类工具；关闭窗口不算退出，要在托盘菜单退出并结束远程会话。主程序退出后 `ToDesk_Service` 仍可能驻留，需停服务或卸载后重试；和划词助手无关 |
| 模型报错（凭据/模型不支持） | 到 DSH 设置 → 模型，确认默认模型可用；或在划词助手设置里单独指定模型 |

## 开发与验证

```bash
# 两端通用
node scripts/build.mjs                  # 构建宿主 + 浏览器半体
node scripts/probe.mjs                  # 宿主产物：裸导入 + 冷上下文 apply
node scripts/verify-host.mjs            # 宿主：设置、路由、回环 SSE、鉴权
node scripts/verify-client-bundle.mjs   # 浏览器产物：注册 id / 模块表 / 设置入口槽位

# Windows
node scripts/verify-helper-resolve.mjs  # 助手：pwsh / powershell 解析 + helper-config
node --experimental-strip-types scripts/verify-lang.mjs  # 翻译语言检测与目标分流
pwsh -NoProfile -ExecutionPolicy Bypass -File helper/selftest.ps1  # 助手自测（mock 宿主 + 按钮点击 + 截图）
powershell.exe -NoProfile -ExecutionPolicy Bypass -File helper/selftest.ps1  # Windows PowerShell 5.1 自测

# macOS
sh scripts/build-macos-helper.sh        # 编译 Swift 助手 app（宿主首次启动也会自动调用）
sh scripts/build-macos-helper.sh --universal  # arm64 + x86_64 通用包
node scripts/verify-macos-helper.mjs    # 编译 + 窗口自测截图 + mock 宿主 SSE + LaunchServices + 健康退出
node scripts/verify-host-macos.mjs      # 真实 HelperManager 启动 app + 预览 SSE + SIGTERM 回收
# 已授权机器加 --skip-build，避免重建 app 改变 ad-hoc 签名导致 TCC 授权失效
```

本机开发前需要 esbuild CLI：执行 `npm install --no-save esbuild`，或用 `ESBUILD_BINARY` 指向已有二进制。

macOS 自动验证覆盖编译、selftest（含零权限服务入口）、窗口渲染、SSE、LaunchServices 启动与健康退出。真实系统授权、长按 Control 取词与 ⌘C 仍需在已授权机器人工验收。

本地卸载、重装和踩坑见 [references/install.md](references/install.md)。接口契约见 [references/contracts.md](references/contracts.md)，结果窗几何规则见 [references/result-window-geometry.md](references/result-window-geometry.md)，验证记录见 [references/verification.md](references/verification.md)，Cherry Studio 对照研究见 [references/cherry-studio-selection-assistant.md](references/cherry-studio-selection-assistant.md)。

## 许可

MIT
