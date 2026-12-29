# 构建与验证规范

本文件承接 `AGENTS.md` §4 的完整命令和平台注意事项。2026-12-29 为根总纲注入预算移入。

## 1. 命令

```bash
# 两端通用
node scripts/build.mjs                  # esbuild CLI；改完 src/ 必须重跑
node scripts/probe.mjs                  # 宿主产物：裸导入、冷上下文 apply、settings.json 生成
node scripts/verify-host.mjs            # 宿主：设置夹紧/落盘、全部路由（含权限路由）、回环 SSE、鉴权、错误帧
node scripts/verify-client-bundle.mjs   # 浏览器：注册 id、模块表、设置入口槽位、locale、行内提示换行守卫

# Windows
node scripts/verify-helper-resolve.mjs  # 助手解析：pwsh 优先、powershell.exe 兜底、双运行时探测、helper-config 字段
node --experimental-strip-types scripts/verify-lang.mjs  # 翻译语言检测与目标分流
pwsh -NoProfile -ExecutionPolicy Bypass -File helper/selftest.ps1   # 助手：mock 宿主 + 按钮点击 + 截图 + 钩子层
powershell.exe -NoProfile -ExecutionPolicy Bypass -File helper/selftest.ps1   # 5.1 自测；或 pwsh selftest 加 -PowerShellExe 指定 5.1 助手

# macOS
sh scripts/build-macos-helper.sh        # swiftc 编译 app（首次启动时宿主也会自动调用）
node scripts/verify-macos-helper.mjs    # 编译 + 自测截图 + mock 宿主 SSE + LaunchServices + 健康退出
node scripts/verify-host-macos.mjs      # 真实 HelperManager 启动 app + 预览 SSE + 停止回收
# 已授权机器给两条 verify 命令加 --skip-build，避免重建 app 改变签名而丢失 TCC 授权
```

## 2. 平台与验收边界

- 本机 shell 沙箱会拦 Node 的 piped-stdio 子进程，所以构建走 esbuild CLI + `spawnSync(stdio:'inherit')`；不要改用 esbuild JS API。
- 在 DSH shell 里跑 `verify-host.mjs` 若出现挂起（loopback 与端点交互的沙箱限制），改用后台方式执行；脚本自身以 `process.exit` 收尾。
- 浏览器半体没有浏览器内点击验证：产物注册面 + jsdom 冒烟已覆盖，视觉验收留给用户。
- Windows 全局钩子的真实注入需交互式桌面会话：`helper/selftest.ps1 -RequireRealHook`。agent 会话为低完整性令牌，普通 selftest 该项 SKIP。
- macOS 的系统授权无法由 agent 代授予（27.2 及以前为辅助功能；27.3 为系统与 App 保护覆盖 + 输入监控）：自动验证覆盖编译、窗口渲染、SSE、LaunchServices 启动与健康退出，以及 selftest 的零权限服务入口；真实授权、拖选取词与 ⌘C 需人工验收。
- 安装后的完整链路验证记录见 `references/verification.md`。