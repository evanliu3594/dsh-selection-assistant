# 插件页「设置」标签页接入设计

日期：2026-12-29
状态：已确认（范围调整：系统设置入口保留；仅 DSH 0.4.0 及以上新增插件页入口）

## 结论

在 DSH 0.4.0 及以上版本，保留 DSH 设置 → 划词助手入口，同时新增插件页（Plugins → 划词助手 → 设置标签页）入口，两处显示同一设置页。DSH 0.2.x 与 0.3.0 保持仅系统设置入口。浏览器半体读取 DSH 启动图中的发布版本，仅在 0.4.0 及以上追加注册 `plugins.bundle.config`。宿主、HTTP 路由、设置文件和助手进程都不改动。

## 背景

- 已安装的 DSH 0.4.0-rc.1 在插件详情页为已安装组合包显示「设置」和「概览」标签页。「设置」标签页依次渲染 `plugins.bundle.config`、被组合包或组件行认领的 `settings.section`、`plugins.bundle.settings`、包含的组件列表。
- 本插件当前只在 `src/client/index.tsx` 注册 `settings.section`（id 为 `selection-assistant`，order 为 30）。0.4.0 插件页的「设置」标签页没有本插件的设置内容，用户看到空标签页。
- 用户要求暂时保留系统设置入口。0.4.0 插件页只渲染显式注册的槽位，所以新增插件页入口需要额外注册 `plugins.bundle.config`，同时继续注册 `settings.section`。系统设置继续列出本插件，这是预期行为。
- 同一组合包注册 `plugins.bundle.config` 后，插件页「设置」标签页渲染该配置；`settings.section` 仍显示在系统设置。
- 0.2.x 与 0.3.0 没有 `plugins.bundle.config` 槽位，只保留系统设置入口。

## 目标

1. DSH 0.4.0 及以上的插件页「设置」标签页直接显示完整设置页，保存状态可见，保存行为保持不变。
2. 所有版本（含 DSH 0.4.0 及以上）保留现有系统设置入口和页面行为。
3. DSH 0.2.x、0.3.0 不新增插件页入口，继续使用系统设置入口。
4. 宿主接口、设置文件、助手进程不改动，不提高最低 DSH 版本。

## 非目标

- 不新增设置项，不改变保存协议、HTTP 路由、契约字段。
- 不移除或隐藏系统设置入口。
- 不把设置页挂到其他插件的页面，不改插件页其他标签的行为。
- 不修改 DSH 本体或其 profile 配置。
- 不在本设计中发布新版本或调整 CHANGELOG 的版本号。

## 约束

- 浏览器半体不新增 `@deepseek-ai/*` 运行时依赖，槽位注册保持结构化类型。
- 可见文案沿用现有 `selection-assistant` 本地化命名空间。
- Windows 与 macOS 共用同一个浏览器半体。
- 修改 `src/` 后运行 `node scripts/build.mjs`，更新 `lib/client.js`。
- 浏览器入口保持 `apply`、`inject` 命名导出，不添加 default export。
- 保留保存防抖、失败重试、卸载前补写、焦点和草稿行为。

## 方案比较

### A. 保留 `settings.section`，0.4.0 及以上追加 `plugins.bundle.config`（采用）

所有版本继续注册 `settings.section`；版本判断为 0.4.0 及以上时，额外注册 `plugins.bundle.config`，key 用包名 `dsh-selection-assistant`。插件页「设置」标签页在组件列表之前显示同一设置页，系统设置入口保持不变。

优点：满足保留系统设置入口的要求；插件管理页按包名直接渲染这个槽位；不需要判断 subject；与现有 `SettingsPage` 的注入方式最接近。

### B. 0.4.0 及以上改用 `plugins.bundle.config`，删除 `settings.section`

会移除 0.4.0 及以上的系统设置入口，与当前要求冲突。旧版本需要的回退逻辑也更多。

### C. 追加 `plugins.bundle.settings` 列表槽

组件需要检查 `subject.pkg.name === 'dsh-selection-assistant'`，对无关组合包返回 null。槽位语义是“补充设置”，本插件没有其他 bundle 表单，代码比 A 多一层过滤。

### D. 用 `ctx.slots.spec()` 探测槽位或由宿主返回版本

插件管理页和本插件的客户端加载顺序没有保证，启动时探测槽位可能得到假阴性。宿主返回版本需要新增字段或请求，注册变成异步。两者都不采用。

## 设计细节

### 1. 版本判断

浏览器读取 `window.__DSH_BOOT__?.release?.version`。DSH 0.4.0-rc.1 的 `dsh-client-modules` 在启动图中发布该字段，值为 `dsh-client-modules` 的版本号，当前为 `0.4.0-rc.1`。

解析规则：

| 输入 | 行为 |
|---|---|
| `0.4.0-rc.1` | 注册 `settings.section`，并追加 `plugins.bundle.config` |
| `0.4.0` | 注册 `settings.section`，并追加 `plugins.bundle.config` |
| `0.3.0` | 仅注册 `settings.section` |
| `0.2.5` | 仅注册 `settings.section` |
| 字段缺失、非字符串或格式不匹配 | 仅注册 `settings.section` |

判断条件：主版本大于 0，或主版本为 0 且次版本大于等于 4。字段缺失或解析失败时不追加插件页入口，系统设置入口始终保留。

### 2. 槽位注册

所有版本保留现有注册：

```ts
ctx.slots.inject('settings.section', () => ctx.slots.register({
  name: 'settings.section',
  id: 'selection-assistant',
  order: 30,
  label: () => t('section'),
  locale: 'selection-assistant',
  inject: () => ({ t, api }),
}, SettingsPage))
```

版本判断为真时追加：

```ts
ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
  name: 'plugins.bundle.config',
  key: 'dsh-selection-assistant',
  locale: 'selection-assistant',
  inject: () => ({ t, api }),
}, PluginSettingsPage))
```

样式和本地化字典只注册一次，两条槽位注册共用同一个 `t` 与 `api`。

### 3. 页面嵌入

新增 `PluginSettingsPage` 组件，接收槽位提供的 `view` 和注入的 `t`、`api`。`view === 'summary'` 时返回 null；`view === 'page'` 时渲染 `<SettingsPage t={t} api={api} embedded />`。

`SettingsPage` 增加可选的 `embedded` 属性：

- 非嵌入模式保持现有页头：标题、副标题和保存状态，用于系统设置入口。
- 嵌入模式省略标题和副标题。保存状态阶段不为 idle 时，在页面顶部右对齐显示。
- 加载、加载失败、正常三种状态共用同一个页头渲染函数，嵌入模式在三种状态下都不显示重复标题。
- 页面宽度沿用 `sa-root` 的 760px 上限。新增 `.sa-embedded-status` 只负责保存状态的右对齐布局。
- 保存逻辑不变。插件页「设置」和「概览」切换时面板以 `hidden` 保留挂载，草稿不会因为切换标签丢失。

### 4. 兼容矩阵

| DSH 版本 | 注册槽位 | 用户可见位置 | 系统设置入口 |
|---|---|---|---|
| 0.4.0 及以上 | `settings.section` + `plugins.bundle.config`（key 为包名） | DSH 设置 → 划词助手；插件页 → 划词助手 → 设置 | 显示 |
| 0.2.x、0.3.0 | `settings.section` | DSH 设置 → 划词助手 | 显示 |

## 验证

- `scripts/verify-client-bundle.mjs` 分别用 `0.4.0-rc.1`、`0.3.0`、缺少 `release` 字段和非法版本字符串的启动图运行 `apply`：新版本场景断言同时注册 `settings.section` 与 `plugins.bundle.config`；旧版本、缺失和非法场景只注册 `settings.section`。
- 新路径组件以 `view: 'summary'` 调用时返回 null。
- 全量命令：`node scripts/build.mjs`、`node scripts/probe.mjs`、`node scripts/verify-host.mjs`、`node scripts/verify-client-bundle.mjs`、`node scripts/verify-helper-resolve.mjs`、`node --experimental-strip-types scripts/verify-lang.mjs`。
- 实机验收（DSH 0.4.0-rc.1 Desktop）：插件页 → 划词助手 → 设置标签页显示设置页；系统设置仍有划词助手入口；修改设置能保存；切到概览再返回草稿保留；停用插件后两处入口消失。
- 旧版本实机验证在当前机器无法完成，由注册分支测试覆盖。
- 视觉验收由用户完成，符合项目现有的浏览器半体验收规则。

## 风险与边界

- 版本判断依赖启动图字段。字段缺失或格式变化时只保留系统设置入口，插件页入口不出现。
- 未来 DSH 如果改名或移除 `plugins.bundle.config`，插件页将不再显示设置页，需要更新槽位注册。注册测试会锁定当前约定的槽位名。
- 本机只有 DSH 0.4.0-rc.1。旧版本只验证注册分支，真实旧版页面的视觉行为沿用现有代码。
- 保留 `settings.section` 后，插件页组件行如果出现「配置」控件，属于 DSH 对 `settings.section` 的既有认领行为，本次不处理。

## 实现者需知

具体文件、组件签名、测试步骤和提交拆分见 `docs/superpowers/plans/2026-12-29-plugin-settings-tab.md`。