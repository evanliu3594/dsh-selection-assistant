# 插件页「设置」标签页迁移实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 DSH 0.4.0 及以上把「划词助手」设置页显示在插件页「设置」标签页，同时在 0.2.x、0.3.0 保留系统设置入口。

**Architecture:** 浏览器半体读取 `window.__DSH_BOOT__.release.version`，0.4.0 及以上只注册 `plugins.bundle.config`（key 为包名），旧版本只注册 `settings.section`。设置页组件增加嵌入模式，去掉插件页重复的页头，保存逻辑保持不变。

**Tech Stack:** TypeScript + React（esbuild 打包为 `lib/client.js`）、Node 验证脚本。

**Spec:** `docs/superpowers/specs/2026-12-29-plugin-settings-tab-design.md`

## Global Constraints

- 只改 `src/client/**`、`scripts/verify-client-bundle.mjs` 和项目文档；宿主 `src/*.ts`、HTTP 路由、`settings.json` 格式、helper 不改。
- 0.4.0 及以上只注册 `plugins.bundle.config`，key 为 `dsh-selection-assistant`；低于 0.4 或版本字段缺失、非法时只注册 `settings.section`。
- 不新增 `@deepseek-ai/*` 运行时依赖，不改变 `apply`、`inject` 命名导出，不添加 default export。
- 保存防抖、失败重试、卸载前补写行为保持不变。
- 按项目要求使用 Node 验证脚本；改完 `src/` 运行 `node scripts/build.mjs`。

## Review Focus

- `window.__DSH_BOOT__` 存在但 `release.version` 缺失、非字符串或格式非法时，插件仍须在旧版系统设置中出现；Task 1 的测试覆盖缺失和非法值。
- 0.2.x、0.3.0 没有 `plugins.bundle.config` 槽位，插件不得调用该槽位的 `inject`；Task 1 的旧版场景断言只注入 `settings.section`。
- 插件管理页晚于本插件加载时，新路径通过 `ctx.slots.inject('plugins.bundle.config', ...)` 等待槽位声明；禁止改成启动时直接 `register` 或用 `ctx.slots.spec()` 探测；Task 1 的测试断言注入的槽位名。
- 嵌入模式在加载、加载失败和正常三种状态下都不能显示重复标题；保存状态在嵌入模式仍可见；浏览器视觉无自动测试，Task 2 与 Task 3 保留人工验收步骤。
- 切换「设置」与「概览」、离开页面时草稿和待保存补丁不能丢失；保存代码不改，Task 3 人工验收覆盖切换和离开场景。

---

### Task 1: 按版本选择设置入口槽位

**Files:**
- Modify: `src/client/index.tsx`
- Test: `scripts/verify-client-bundle.mjs`

**Interfaces:**
- Consumes: 现有 `SettingsPage`（props `{ t, api }`）、`api`、`en`/`zh` 字典、`STYLES`。
- Produces: `apply(ctx)` 只注册一个入口；新路径调用 `ctx.slots.inject('plugins.bundle.config', ...)`，注册 spec 为 `{ name: 'plugins.bundle.config', key: 'dsh-selection-assistant', locale: 'selection-assistant', inject: () => ({ t, api }) }`；旧路径保持 `{ name: 'settings.section', id: 'selection-assistant', order: 30, label: () => t('section'), locale: 'selection-assistant', inject: () => ({ t, api }) }`。

- [ ] **Step 1: 在 `scripts/verify-client-bundle.mjs` 写多版本注册测试**

把现有第 (5) 段的一次性 `apply` 断言改成可重复调用的 `applyWith(boot)`：每次新建 `windowStub`（含 `__ModuleLoader__`，传入 `boot` 时加 `__DSH_BOOT__: boot`）、`documentStub`、`ctx`、`injections`、`registrations`、`dictionaries`，用 `new Function('window', 'document', code)(windowStub, documentStub)` 载入，再调用 `exports.apply(ctx)` 并返回三个数组。保留现有的模块表与导出断言。

按下面值断言：

| 场景 | `boot` | 断言 |
|---|---|---|
| 新版本 | `{ release: { version: '0.4.0-rc.1' } }` | 注入 `plugins.bundle.config`；不注入 `settings.section`；注册 `name === 'plugins.bundle.config'`、`key === 'dsh-selection-assistant'`、`locale === 'selection-assistant'`；`component` 为函数；注册了本地化字典 |
| 旧版本 | `{ release: { version: '0.3.0' } }` | 注入 `settings.section`；不注入 `plugins.bundle.config`；注册 `name === 'settings.section'`、`id === 'selection-assistant'`、`order === 30`；`label()` 非空；`component` 为函数；注册了本地化字典 |
| 缺少版本字段 | `undefined` | 同旧版本 |
| 非法版本 | `{ release: { version: 'dev' } }` | 同旧版本 |

- [ ] **Step 2: 运行测试确认失败**

Run: `node scripts/verify-client-bundle.mjs`
Expected: FAIL。当前 `apply` 只注册 `settings.section`，新版本场景找不到 `plugins.bundle.config`。

- [ ] **Step 3: 在 `src/client/index.tsx` 实现版本判断与双路径注册**

新增两个本地函数：

```ts
function readReleaseVersion(): string | undefined
function usesBundleConfigSlot(version: string | undefined): boolean
```

`readReleaseVersion` 读取 `window.__DSH_BOOT__?.release?.version`，字段不是字符串时返回 `undefined`。`usesBundleConfigSlot` 用 `/^(\d+)\.(\d+)/` 解析主次版本，返回 `major > 0 || (major === 0 && minor >= 4)`；`undefined` 或解析失败返回 `false`。

在 `apply` 中按 `usesBundleConfigSlot(readReleaseVersion())` 二选一：新路径注入 `plugins.bundle.config` 并用接口块中的 spec 注册 `SettingsPage`；旧路径保留现有 `settings.section` 注册。样式、字典、`t` 绑定在分支前保持现状。

- [ ] **Step 4: 构建并验证**

Run: `node scripts/build.mjs`
Run: `node scripts/verify-client-bundle.mjs`
Expected: PASS，四组场景全部通过。

- [ ] **Step 5: 提交**

```bash
git add -- src/client/index.tsx scripts/verify-client-bundle.mjs lib/client.js
git commit -m "feat(client): register settings section by DSH version"
```

---

### Task 2: 嵌入模式的设置页

**Files:**
- Modify: `src/client/SettingsPage.tsx`
- Modify: `src/client/styles.ts`
- Modify: `src/client/index.tsx`
- Test: `scripts/verify-client-bundle.mjs`

**Interfaces:**
- Consumes: Task 1 的 `plugins.bundle.config` 注册，槽位 owner props 中的 `view: 'summary' | 'page'`；注入的 `t`、`api`。
- Produces: `SettingsPageProps` 新增 `embedded?: boolean`；新增命名导出 `PluginSettingsPage({ view, t, api }: { view: 'summary' | 'page'; t: Translate; api: Api })`，`view === 'page'` 时渲染 `<SettingsPage t={t} api={api} embedded />`，其余返回 `null`；新路径注册 `PluginSettingsPage`。

- [ ] **Step 1: 在 `scripts/verify-client-bundle.mjs` 增加嵌入组件断言**

在新版本场景取 `plugins.bundle.config` 注册的 `component`，用 `try/catch` 调用 `component({ view: 'summary' })`，断言结果为 `null`。在布局守卫段断言内联样式包含 `.sa-embedded-status{`。

- [ ] **Step 2: 运行测试确认失败**

Run: `node scripts/build.mjs && node scripts/verify-client-bundle.mjs`
Expected: FAIL。当前新路径注册的是 `SettingsPage`，传入 `view: 'summary'` 缺少 `t`/`api`，断言失败；样式中也没有 `.sa-embedded-status`。

- [ ] **Step 3: 在 `SettingsPage.tsx` 实现嵌入模式与包装组件**

`SettingsPage` 解构参数增加 `embedded = false`。新增局部 `renderHeader()` 返回 `ReactNode`，三种加载状态统一调用它：

- `embedded === true` 且 `savePhase === 'idle'` 时返回 `null`。
- `embedded === true` 且 `savePhase !== 'idle'` 时返回 `<div className="sa-embedded-status"><SaveStatus t={t} phase={savePhase} error={saveError} onRetry={retrySave} /></div>`。
- `embedded === false` 时保留现有 `<header className="sa-page-head">` 的标题、副标题和 `SaveStatus`。

替换错误、加载、正常三处现有页头 JSX 为 `{renderHeader()}`。导出 `PluginSettingsPage`，签名按 Interfaces 块；`view === 'summary'` 时在调用 `SettingsPage` 之前返回 `null`。

- [ ] **Step 4: 在 `styles.ts` 和 `index.tsx` 接入**

`styles.ts` 的页头样式旁添加 `.sa-embedded-status{display:flex;justify-content:flex-end}`。`index.tsx` 导入 `PluginSettingsPage`，新路径注册改用它；旧路径继续用 `SettingsPage`。

- [ ] **Step 5: 构建并验证**

Run: `node scripts/build.mjs`
Run: `node scripts/verify-client-bundle.mjs`
Expected: PASS，包括 summary 返回 `null` 与样式规则断言。

- [ ] **Step 6: 提交**

```bash
git add -- src/client/SettingsPage.tsx src/client/styles.ts src/client/index.tsx scripts/verify-client-bundle.mjs lib/client.js
git commit -m "feat(client): embed settings page in the Plugins page"
```

---

### Task 3: 文档同步与全量验收

**Files:**
- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `references/contracts.md`
- Modify: `references/install.md`

**Interfaces:**
- Consumes: Task 1、Task 2 的最终入口位置：DSH 0.4.0 及以上为 插件页（Plugins）→ 划词助手 → 设置；0.2.x、0.3.0 为 DSH 设置 → 划词助手。
- Produces: 文档中的入口说明与最终行为一致。

- [ ] **Step 1: 更新入口说明**

- `README.md`：第 19 行改为按版本写明两个入口；第 122 行架构说明写明按 DSH 版本注册 `plugins.bundle.config` 或 `settings.section`；第 47、153 行排错说明补上 0.4.0 及以上的插件页入口；第 172 行验证注释改为「注册 id / 模块表 / 设置入口槽位」。
- `AGENTS.md`：§0 目录表把 `src/client/` 的职责改为「浏览器半体：插件页设置（0.4.0+）与 DSH 设置页（0.2.x/0.3.0）」；§4 的 `verify-client-bundle.mjs` 注释写明双路径注册；§5 增加一条规则「设置入口按启动图版本选择槽位，0.4.0+ 只注册 `plugins.bundle.config`，旧版只注册 `settings.section`」；§6 当前状态补一句本次改动和验证结果。
- `references/contracts.md`：第 10 行设置页描述写明两个入口；第 18 行数据流标签改为「划词助手设置页」。
- `references/install.md`：第 168 行的「设置 → 划词助手」改为按版本的入口描述，其余安装步骤保持。

- [ ] **Step 2: 运行全量验证**

Run: `node scripts/build.mjs`
Run: `node scripts/probe.mjs`
Run: `node scripts/verify-host.mjs`
Run: `node scripts/verify-client-bundle.mjs`
Run: `node scripts/verify-helper-resolve.mjs`
Run: `node --experimental-strip-types scripts/verify-lang.mjs`
Expected: 全部 PASS。若 `verify-host.mjs` 在当前 shell 挂起，按 AGENTS.md 改为后台运行。

- [ ] **Step 3: 在 DSH 0.4.0-rc.1 上实机验收**

通过插件管理器重装本地 bundle（或按用户操作热应用），刷新页面后确认：

- 插件页 → 划词助手 → 设置标签页直接显示设置页；标题只在插件页 hero 出现一次。
- 修改任意设置后保存状态出现，刷新页面设置保留。
- 切到概览再切回设置，未保存的草稿仍在；离开页面会补写待保存修改。
- 系统设置中不再有「划词助手」入口；停用插件后插件页设置入口消失。
- 记录 0.2.x、0.3.0 仅由注册测试覆盖，未在旧版实机验证。

- [ ] **Step 4: 提交文档**

```bash
git add -- README.md AGENTS.md references/contracts.md references/install.md
git commit -m "docs: update settings entry locations for DSH 0.4"
```