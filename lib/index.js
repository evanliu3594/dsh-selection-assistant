// src/index.ts
import { homedir } from "node:os";
import { join as join4 } from "node:path";

// src/settings.ts
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// src/lang.ts
var LANGUAGES = [
  { code: "zh", labelZh: "\u7B80\u4F53\u4E2D\u6587", labelEn: "Simplified Chinese" },
  { code: "en", labelZh: "English", labelEn: "English" },
  { code: "ja", labelZh: "\u65E5\u672C\u8A9E", labelEn: "Japanese" },
  { code: "ko", labelZh: "\uD55C\uAD6D\uC5B4", labelEn: "Korean" },
  { code: "ru", labelZh: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439", labelEn: "Russian" },
  { code: "fr", labelZh: "Fran\xE7ais", labelEn: "French" },
  { code: "de", labelZh: "Deutsch", labelEn: "German" },
  { code: "es", labelZh: "Espa\xF1ol", labelEn: "Spanish" },
  { code: "pt", labelZh: "Portugu\xEAs", labelEn: "Portuguese" },
  { code: "it", labelZh: "Italiano", labelEn: "Italian" },
  { code: "nl", labelZh: "Nederlands", labelEn: "Dutch" },
  { code: "pl", labelZh: "Polski", labelEn: "Polish" },
  { code: "tr", labelZh: "T\xFCrk\xE7e", labelEn: "Turkish" },
  { code: "vi", labelZh: "Ti\u1EBFng Vi\u1EC7t", labelEn: "Vietnamese" },
  { code: "id", labelZh: "Bahasa Indonesia", labelEn: "Indonesian" },
  { code: "ar", labelZh: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", labelEn: "Arabic" },
  { code: "th", labelZh: "\u0E44\u0E17\u0E22", labelEn: "Thai" },
  { code: "hi", labelZh: "\u0939\u093F\u0928\u094D\u0926\u0940", labelEn: "Hindi" },
  { code: "el", labelZh: "\u0395\u03BB\u03BB\u03B7\u03BD\u03B9\u03BA\u03AC", labelEn: "Greek" },
  { code: "he", labelZh: "\u05E2\u05D1\u05E8\u05D9\u05EA", labelEn: "Hebrew" }
];
var LANGUAGE_CODES = new Set(LANGUAGES.map((language) => language.code));
var LANGUAGE_ALIASES = /* @__PURE__ */ new Map(
  [
    ["zh-cn", "zh"],
    ["zh-hans", "zh"],
    ["zh-hant", "zh"],
    ["zh-tw", "zh"],
    ["\u4E2D\u6587", "zh"],
    ["\u6C49\u8BED", "zh"],
    ["\u82F1\u6587", "en"],
    ["\u82F1\u8BED", "en"]
  ]
);
var LANGUAGE_NAMES = new Map(
  LANGUAGES.flatMap((language) => [
    [language.code, language.code],
    [language.labelZh.toLowerCase(), language.code],
    [language.labelEn.toLowerCase(), language.code]
  ])
);
function languageLabel(code, ui) {
  const language = LANGUAGES.find((entry) => entry.code === code);
  if (language === void 0) return code;
  return ui === "en" ? language.labelEn : language.labelZh;
}
function systemDefaultLanguage() {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    const primary = locale.toLowerCase().split("-")[0] ?? "";
    if (LANGUAGE_CODES.has(primary)) return primary;
  } catch {
  }
  return "zh";
}
function normalizeLanguageCode(value, fallback) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (trimmed === "") return fallback;
  const lower = trimmed.toLowerCase();
  if (LANGUAGE_CODES.has(lower)) return lower;
  const primary = lower.split(/[-_]/)[0] ?? "";
  if (LANGUAGE_CODES.has(primary)) return primary;
  const byName = LANGUAGE_NAMES.get(lower) ?? LANGUAGE_ALIASES.get(lower);
  if (byName !== void 0) return byName;
  return fallback;
}
var SCRIPT_RANGES = [
  ["han", 13312, 19903],
  ["han", 19968, 40959],
  ["han", 63744, 64255],
  ["hiragana", 12352, 12447],
  ["katakana", 12448, 12543],
  ["hangul", 4352, 4607],
  ["hangul", 44032, 55215],
  ["cyrillic", 1024, 1279],
  ["arabic", 1536, 1791],
  ["arabic", 1872, 1919],
  ["greek", 880, 1023],
  ["hebrew", 1424, 1535],
  ["thai", 3584, 3711],
  ["devanagari", 2304, 2431],
  ["latin", 65, 90],
  ["latin", 97, 122],
  ["latin", 192, 591],
  ["latin", 7680, 7935]
];
var LATIN_STOPWORDS = {
  en: "the and of to in is that for it as with be this are or from at an by not you we they he she has have was were will would can could should there their".split(" "),
  fr: "le la les de des du un une et est que qui dans pour pas sur avec ce cette il elle nous vous ils sont \xEAtre avoir plus mais ou o\xF9".split(" "),
  de: "der die das und ist nicht mit f\xFCr auf dem den des ein eine zu von sich im in es als auch wird werden hat haben oder aber bei aus nach".split(" "),
  es: "el la los las de del que y en un una es por para con no se su al lo como m\xE1s pero sus le ya o este esta".split(" "),
  pt: "o a os as de do da dos das que e em um uma para com n\xE3o por se na no mais como mas foi ser".split(" "),
  it: "il lo la i gli le di del della che e in un una per con non si al come pi\xF9 ma questo questa sono essere".split(" "),
  nl: "de het een en van in is dat op te voor met niet zijn er aan om ook als maar bij uit heeft".split(" "),
  pl: "i w na z do \u017Ce nie jest si\u0119 to jak ale po dla od za przez jako tak oraz".split(" "),
  tr: "ve bir bu i\xE7in ile olan da de \xE7ok daha gibi ne var yok ama her \u015Fu".split(" "),
  id: "yang dan di ke dari untuk dengan ini itu tidak ada dalam akan pada juga karena bisa saya mereka".split(" ")
};
var VIETNAMESE_CHARS = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/u;
function scriptOf(codePoint) {
  for (const [script, start, end] of SCRIPT_RANGES) {
    if (codePoint >= start && codePoint <= end) return script;
  }
  return void 0;
}
function countScripts(text2) {
  const counts = {};
  for (const char of text2) {
    const script = scriptOf(char.codePointAt(0) ?? 0);
    if (script !== void 0) counts[script] = (counts[script] ?? 0) + 1;
  }
  return counts;
}
function detectLatin(text2) {
  if (VIETNAMESE_CHARS.test(text2.toLowerCase())) return "vi";
  const tokens = text2.toLowerCase().replace(/[^\p{L}\s'-]/gu, " ").split(/\s+/).filter((token) => token.length > 0);
  if (tokens.length < 2) return "unknown";
  const scores = {};
  for (const [code, words] of Object.entries(LATIN_STOPWORDS)) {
    const set = new Set(words);
    scores[code] = tokens.reduce((score, token) => score + (set.has(token) ? 1 : 0), 0);
  }
  const ranked = Object.entries(scores).sort((left, right) => right[1] - left[1]);
  const [bestCode, bestScore] = ranked[0] ?? ["unknown", 0];
  const secondScore = ranked[1]?.[1] ?? 0;
  if (bestScore < 2) return "unknown";
  if (bestScore - secondScore < 2 && bestScore < tokens.length * 0.3) return "unknown";
  return bestCode;
}
function detectLanguage(text2) {
  const counts = countScripts(text2);
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  if (total === 0) return { language: "unknown", script: "none", ambiguous: true };
  const cjk = (counts.han ?? 0) + (counts.hiragana ?? 0) + (counts.katakana ?? 0);
  if (cjk / total >= 0.7) {
    const kana = (counts.hiragana ?? 0) + (counts.katakana ?? 0);
    return kana > 0 ? { language: "ja", script: "cjk", ambiguous: false } : { language: "zh", script: "cjk", ambiguous: false };
  }
  const sorted = Object.entries(counts).sort((left, right) => right[1] - left[1]);
  const [script, count] = sorted[0] ?? ["none", 0];
  const ratio = count / total;
  if (ratio < 0.7) return { language: "unknown", script, ambiguous: true };
  if (script === "han") {
    const kana = (counts.hiragana ?? 0) + (counts.katakana ?? 0);
    return kana > 0 ? { language: "ja", script, ambiguous: false } : { language: "zh", script, ambiguous: false };
  }
  if (script === "hiragana" || script === "katakana") return { language: "ja", script, ambiguous: false };
  if (script === "hangul") return { language: "ko", script, ambiguous: false };
  if (script === "cyrillic") return { language: "ru", script, ambiguous: false };
  if (script === "arabic") return { language: "ar", script, ambiguous: false };
  if (script === "greek") return { language: "el", script, ambiguous: false };
  if (script === "hebrew") return { language: "he", script, ambiguous: false };
  if (script === "thai") return { language: "th", script, ambiguous: false };
  if (script === "devanagari") return { language: "hi", script, ambiguous: false };
  if (script === "latin") {
    const language = detectLatin(text2);
    return language === "unknown" ? { language: "unknown", script, ambiguous: true } : { language, script, ambiguous: false };
  }
  return { language: "unknown", script, ambiguous: true };
}
function resolveTranslationTarget(text2, target, fallback) {
  const source = detectLanguage(text2);
  if (source.language !== "unknown" && source.language === target) {
    if (target === fallback) return { target: fallback, overlap: true, source };
    return { target: fallback, overlap: false, source };
  }
  return { target, overlap: false, source };
}
var LanguageOverlapError = class extends Error {
  /** Machine code surfaced through the SSE error frame. */
  code = "language-overlap";
  constructor(message = "\u76EE\u6807\u8BED\u8A00\u4E0E\u6E90\u8BED\u8A00\u91CD\u53E0") {
    super(message);
    this.name = "LanguageOverlapError";
  }
};

// src/contract.ts
var LIMITS = {
  longPressMs: { min: 200, max: 1500 },
  captureDelayMs: { min: 50, max: 500 },
  maxVisibleActions: { min: 1, max: 8 },
  scale: { min: 0.85, max: 1.25 },
  opacity: { min: 0.2, max: 1 },
  resultWidth: { min: 300, max: 900 },
  resultHeight: { min: 200, max: 900 },
  maxActions: 20
};
var ACTION_ICONS = [
  "translate",
  "explain",
  "summarize",
  "search",
  "copy",
  "optimize",
  "sparkle"
];
var ROUTE_PREFIX = "/selection-assistant";
var PREVIEW_TEXT = "DeepSeek Harness \u662F\u4E00\u4E2A\u672C\u5730 AI \u667A\u80FD\u4F53\u8FD0\u884C\u73AF\u5883\u3002\u9009\u4E2D\u8FD9\u6BB5\u6587\u5B57\u5E76\u957F\u6309 Ctrl\uFF0C\u5C31\u80FD\u770B\u5230\u5212\u8BCD\u52A9\u624B\u3002";
var SYSTEM_PROMPTS = {
  translate: "\u4F60\u662F\u4E25\u8C28\u7684\u7FFB\u8BD1\u5F15\u64CE\uFF0C\u53EA\u8F93\u51FA\u8BD1\u6587\uFF0C\u4E0D\u89E3\u91CA\u3001\u4E0D\u52A0\u5F15\u53F7\u3001\u4E0D\u6DFB\u52A0\u539F\u6587\u6CA1\u6709\u7684\u5185\u5BB9\u3002",
  explain: "",
  summarize: "",
  optimize: "",
  custom: ""
};
var SYSTEM_PROMPTS_EN = {
  translate: "You are a precise translation engine. Output the translation only: no explanation, no quotation marks, no added content.",
  explain: "",
  summarize: "",
  optimize: "",
  custom: ""
};
function defaultPrompt(preset, language, target, fallback) {
  if (language === "en") {
    switch (preset) {
      case "translate":
        return `Translate the following text into ${target}. If it is already in ${target}, translate it into ${fallback}. Preserve paragraphs and list structure.

{{text}}`;
      case "explain":
        return `Explain the following text in plain language: what it means, the context, and the key concepts. Define terms before using them. Keep it under 300 words.

{{text}}`;
      case "summarize":
        return `Summarize the following text in one paragraph of at most 150 words. Keep the key points only.

{{text}}`;
      case "optimize":
        return `Rewrite the following text to be clearer, more accurate and more professional, preserving the original meaning. Output only the rewritten text.

{{text}}`;
      default:
        return "{{text}}";
    }
  }
  switch (preset) {
    case "translate":
      return `\u628A\u4E0B\u9762\u7684\u6587\u672C\u7FFB\u8BD1\u6210${target}\u3002\u5982\u679C\u5B83\u5DF2\u7ECF\u662F${target}\uFF0C\u5C31\u7FFB\u8BD1\u6210${fallback}\u3002\u4FDD\u7559\u6BB5\u843D\u4E0E\u5217\u8868\u7ED3\u6784\u3002\u53EA\u8F93\u51FA\u8BD1\u6587\u3002

{{text}}`;
    case "explain":
      return `\u7528\u901A\u4FD7\u7684\u8BED\u8A00\u89E3\u91CA\u4E0B\u9762\u8FD9\u6BB5\u6587\u5B57\uFF1A\u5B83\u662F\u4EC0\u4E48\u610F\u601D\u3001\u80CC\u666F\u662F\u4EC0\u4E48\u3001\u5173\u952E\u6982\u5FF5\u6709\u54EA\u4E9B\u3002\u672F\u8BED\u5148\u7ED9\u4E00\u53E5\u5B9A\u4E49\u3002\u4E0D\u8D85\u8FC7 300 \u5B57\u3002

{{text}}`;
    case "summarize":
      return `\u7528\u4E00\u6BB5\u8BDD\u6982\u62EC\u4E0B\u9762\u6587\u5B57\u7684\u6838\u5FC3\u5185\u5BB9\uFF0C\u4E0D\u8D85\u8FC7 150 \u5B57\uFF0C\u53EA\u4FDD\u7559\u8981\u70B9\uFF0C\u4E0D\u590D\u8FF0\u539F\u6587\u3002

{{text}}`;
    case "optimize":
      return `\u6DA6\u8272\u4E0B\u9762\u7684\u6587\u5B57\uFF1A\u66F4\u901A\u987A\u3001\u66F4\u51C6\u786E\u3001\u66F4\u4E13\u4E1A\uFF0C\u4FDD\u7559\u539F\u610F\u4E0E\u4FE1\u606F\u91CF\u3002\u53EA\u8F93\u51FA\u6DA6\u8272\u540E\u7684\u6587\u5B57\u3002

{{text}}`;
    default:
      return "{{text}}";
  }
}
function createDefaultSettings() {
  const zh = "zh";
  return {
    version: 1,
    enabled: true,
    trigger: { mode: "ctrl", longPressMs: 500, shortcut: "Ctrl+Alt+Q", captureDelayMs: 120 },
    toolbar: { compact: false, maxVisibleActions: 6, scale: 1 },
    result: {
      followToolbar: true,
      rememberSize: true,
      autoClose: true,
      alwaysOnTop: true,
      opacity: 0.96,
      width: 500,
      height: 400
    },
    model: { provider: "", model: "", reasoningEffort: "", temperature: null },
    language: { ui: zh, target: systemDefaultLanguage(), fallback: "en" },
    appFilter: { mode: "off", processes: [] },
    actions: [
      {
        id: "translate",
        kind: "llm",
        preset: "translate",
        labelZh: "\u7FFB\u8BD1",
        labelEn: "Translate",
        icon: "translate",
        enabled: true,
        order: 10,
        systemPrompt: "",
        prompt: "",
        searchUrl: "",
        model: { provider: "", model: "" }
      },
      {
        id: "explain",
        kind: "llm",
        preset: "explain",
        labelZh: "\u89E3\u91CA",
        labelEn: "Explain",
        icon: "explain",
        enabled: true,
        order: 20,
        systemPrompt: "",
        prompt: "",
        searchUrl: "",
        model: { provider: "", model: "" }
      },
      {
        id: "summarize",
        kind: "llm",
        preset: "summarize",
        labelZh: "\u603B\u7ED3",
        labelEn: "Summarize",
        icon: "summarize",
        enabled: true,
        order: 30,
        systemPrompt: "",
        prompt: "",
        searchUrl: "",
        model: { provider: "", model: "" }
      },
      {
        id: "search",
        kind: "search",
        preset: "custom",
        labelZh: "\u641C\u7D22",
        labelEn: "Search",
        icon: "search",
        enabled: true,
        order: 40,
        systemPrompt: "",
        prompt: "",
        searchUrl: "",
        model: { provider: "", model: "" }
      },
      {
        id: "copy",
        kind: "copy",
        preset: "custom",
        labelZh: "\u590D\u5236",
        labelEn: "Copy",
        icon: "copy",
        enabled: true,
        order: 50,
        systemPrompt: "",
        prompt: "",
        searchUrl: "",
        model: { provider: "", model: "" }
      },
      {
        id: "optimize",
        kind: "llm",
        preset: "optimize",
        labelZh: "\u6DA6\u8272",
        labelEn: "Optimize",
        icon: "optimize",
        enabled: false,
        order: 60,
        systemPrompt: "",
        prompt: "",
        searchUrl: "",
        model: { provider: "", model: "" }
      }
    ],
    advanced: { helperPath: "", logLevel: "info" }
  };
}

// src/settings.ts
var SETTINGS_VERSION = 1;
var SETTINGS_FILE = "settings.json";
function clampNumber(value, fallback, min, max) {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}
function oneOf(value, allowed, fallback) {
  return typeof value === "string" && allowed.includes(value) ? value : fallback;
}
function text(value, fallback, maxLength = 2e3) {
  if (typeof value !== "string") return fallback;
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}
function textList(value, fallback) {
  if (!Array.isArray(value)) return fallback;
  return value.filter((entry) => typeof entry === "string" && entry.trim() !== "").map((entry) => entry.trim());
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function mergePatch(base, patch) {
  if (!isRecord(base) || !isRecord(patch)) return patch === void 0 ? base : patch;
  const next = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === void 0) continue;
    const current = next[key];
    next[key] = isRecord(current) && isRecord(value) ? mergePatch(current, value) : value;
  }
  return next;
}
var ICONS = ACTION_ICONS;
var PRESETS = ["translate", "explain", "summarize", "optimize", "custom"];
var KINDS = ["llm", "search", "copy"];
function sanitizeAction(raw, index) {
  if (!isRecord(raw)) return void 0;
  const id = text(raw.id, "", 64);
  if (id === "" || !/^[A-Za-z0-9_-]+$/.test(id)) return void 0;
  const kind = oneOf(raw.kind, KINDS, "llm");
  const preset = oneOf(raw.preset, PRESETS, "custom");
  const icon = oneOf(raw.icon, ICONS, "sparkle");
  const model = isRecord(raw.model) ? raw.model : {};
  return {
    id,
    kind,
    preset,
    labelZh: text(raw.labelZh, id, 40),
    labelEn: text(raw.labelEn, id, 40),
    icon,
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
    order: clampNumber(raw.order, (index + 1) * 10, 0, 1e4),
    systemPrompt: text(raw.systemPrompt, "", 8e3),
    prompt: text(raw.prompt, "", 8e3),
    searchUrl: text(raw.searchUrl, "", 2e3),
    model: {
      provider: text(model.provider, "", 120),
      model: text(model.model, "", 120)
    }
  };
}
function sanitizeActions(value) {
  const list = Array.isArray(value) ? value : [];
  const seen = /* @__PURE__ */ new Set();
  const actions = [];
  for (const [index, entry] of list.entries()) {
    if (actions.length >= LIMITS.maxActions) break;
    const action = sanitizeAction(entry, index);
    if (action === void 0 || seen.has(action.id)) continue;
    seen.add(action.id);
    actions.push(action);
  }
  if (actions.length === 0) return createDefaultSettings().actions;
  return actions.sort((left, right) => left.order - right.order);
}
function sanitizeSettings(raw) {
  const defaults = createDefaultSettings();
  const value = isRecord(raw) ? raw : {};
  const trigger = isRecord(value.trigger) ? value.trigger : {};
  const toolbar = isRecord(value.toolbar) ? value.toolbar : {};
  const result = isRecord(value.result) ? value.result : {};
  const model = isRecord(value.model) ? value.model : {};
  const language = isRecord(value.language) ? value.language : {};
  const appFilter = isRecord(value.appFilter) ? value.appFilter : {};
  const advanced = isRecord(value.advanced) ? value.advanced : {};
  const helperPathRaw = "helperPath" in advanced ? advanced.helperPath : advanced.pwshPath;
  return {
    version: SETTINGS_VERSION,
    enabled: typeof value.enabled === "boolean" ? value.enabled : defaults.enabled,
    trigger: {
      mode: oneOf(trigger.mode, ["selection", "ctrl", "shortcut"], defaults.trigger.mode),
      longPressMs: clampNumber(trigger.longPressMs, defaults.trigger.longPressMs, LIMITS.longPressMs.min, LIMITS.longPressMs.max),
      shortcut: text(trigger.shortcut, defaults.trigger.shortcut, 60),
      captureDelayMs: clampNumber(
        trigger.captureDelayMs,
        defaults.trigger.captureDelayMs,
        LIMITS.captureDelayMs.min,
        LIMITS.captureDelayMs.max
      )
    },
    toolbar: {
      compact: typeof toolbar.compact === "boolean" ? toolbar.compact : defaults.toolbar.compact,
      maxVisibleActions: clampNumber(
        toolbar.maxVisibleActions,
        defaults.toolbar.maxVisibleActions,
        LIMITS.maxVisibleActions.min,
        LIMITS.maxVisibleActions.max
      ),
      scale: clampNumber(toolbar.scale, defaults.toolbar.scale, LIMITS.scale.min, LIMITS.scale.max)
    },
    result: {
      followToolbar: typeof result.followToolbar === "boolean" ? result.followToolbar : defaults.result.followToolbar,
      rememberSize: typeof result.rememberSize === "boolean" ? result.rememberSize : defaults.result.rememberSize,
      autoClose: typeof result.autoClose === "boolean" ? result.autoClose : defaults.result.autoClose,
      alwaysOnTop: typeof result.alwaysOnTop === "boolean" ? result.alwaysOnTop : defaults.result.alwaysOnTop,
      opacity: clampNumber(result.opacity, defaults.result.opacity, LIMITS.opacity.min, LIMITS.opacity.max),
      width: clampNumber(result.width, defaults.result.width, LIMITS.resultWidth.min, LIMITS.resultWidth.max),
      height: clampNumber(result.height, defaults.result.height, LIMITS.resultHeight.min, LIMITS.resultHeight.max)
    },
    model: {
      provider: text(model.provider, defaults.model.provider, 120),
      model: text(model.model, defaults.model.model, 120),
      reasoningEffort: text(model.reasoningEffort, defaults.model.reasoningEffort, 60),
      temperature: model.temperature === null || model.temperature === void 0 ? null : clampNumber(model.temperature, 1, 0, 2)
    },
    language: {
      ui: oneOf(language.ui, ["zh", "en"], defaults.language.ui),
      // 0.2.3 stores language codes; pre-0.2.3 documents held display names
      // ("简体中文", "English"), so migrate them and fall back to the defaults.
      target: normalizeLanguageCode(language.target, defaults.language.target),
      fallback: normalizeLanguageCode(language.fallback, defaults.language.fallback)
    },
    appFilter: {
      mode: oneOf(appFilter.mode, ["off", "blacklist", "whitelist"], defaults.appFilter.mode),
      processes: textList(appFilter.processes, defaults.appFilter.processes).slice(0, 100)
    },
    actions: sanitizeActions(value.actions),
    advanced: {
      helperPath: text(helperPathRaw, defaults.advanced.helperPath, 500),
      logLevel: oneOf(advanced.logLevel, ["error", "warn", "info", "debug"], defaults.advanced.logLevel)
    }
  };
}
var SettingsStore = class {
  /**
   * @param dataDir - plugin data directory; created when missing.
   */
  constructor(dataDir) {
    this.dataDir = dataDir;
    mkdirSync(dataDir, { recursive: true });
    this.file = join(dataDir, SETTINGS_FILE);
    this.settings = this.read();
  }
  dataDir;
  file;
  settings;
  listeners = /* @__PURE__ */ new Set();
  /** Settings file path. */
  get path() {
    return this.file;
  }
  /** Current settings snapshot (treat as immutable). */
  get() {
    return this.settings;
  }
  /** Read the file, falling back to defaults; a corrupt file is preserved as `.bak`. */
  read() {
    if (!existsSync(this.file)) {
      const defaults = createDefaultSettings();
      this.write(defaults);
      return defaults;
    }
    try {
      const raw = JSON.parse(readFileSync(this.file, "utf8"));
      return sanitizeSettings(raw);
    } catch {
      try {
        copyFileSync(this.file, `${this.file}.bak`);
      } catch {
      }
      const defaults = createDefaultSettings();
      this.write(defaults);
      return defaults;
    }
  }
  /** Atomic write of one full document. */
  write(settings) {
    const temporary = `${this.file}.tmp`;
    writeFileSync(temporary, `${JSON.stringify(settings, null, 2)}
`, "utf8");
    renameSync(temporary, this.file);
  }
  /** Replace the whole document (used by tests and resets). */
  replace(settings) {
    this.settings = sanitizeSettings(settings);
    this.write(this.settings);
    for (const listener of this.listeners) listener(this.settings);
    return this.settings;
  }
  /** Apply a deep-merged patch, sanitize, persist, and notify listeners. */
  patch(patch) {
    const merged = mergePatch(this.settings, patch);
    const next = sanitizeSettings(merged);
    this.settings = next;
    this.write(next);
    for (const listener of this.listeners) listener(next);
    return next;
  }
  /** Subscribe to saved documents; the disposer detaches. */
  onChange(listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
};

// src/llm.ts
var LlmError = class extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
    this.name = "LlmError";
  }
  code;
};
var MAX_OUTPUT_TOKENS = 4096;
var PROVIDER_CACHE_MS = 6e4;
function replaceAll(haystack, needle, value) {
  return haystack.split(needle).join(value);
}
function overlapHint(locale, targetLabel) {
  if (locale === "en") {
    return `If the text is already in ${targetLabel}, output only: \u76EE\u6807\u8BED\u8A00\u4E0E\u6E90\u8BED\u8A00\u91CD\u53E0`;
  }
  return `\u5982\u679C\u539F\u6587\u5DF2\u7ECF\u662F${targetLabel}\uFF0C\u53EA\u8F93\u51FA\uFF1A\u76EE\u6807\u8BED\u8A00\u4E0E\u6E90\u8BED\u8A00\u91CD\u53E0`;
}
function directTranslatePrompt(locale, targetLabel) {
  if (locale === "en") {
    return `Translate the following text into ${targetLabel}. Preserve paragraphs and list structure. Output only the translation.

{{text}}`;
  }
  return `\u628A\u4E0B\u9762\u7684\u6587\u672C\u7FFB\u8BD1\u6210${targetLabel}\u3002\u4FDD\u7559\u6BB5\u843D\u4E0E\u5217\u8868\u7ED3\u6784\u3002\u53EA\u8F93\u51FA\u8BD1\u6587\u3002

{{text}}`;
}
function buildActionPrompt(action, settings, text2) {
  const locale = settings.language.ui;
  const preset = action.preset;
  const systemDefaults = locale === "en" ? SYSTEM_PROMPTS_EN : SYSTEM_PROMPTS;
  const system = action.systemPrompt.trim() !== "" ? action.systemPrompt : systemDefaults[preset];
  const configuredTarget = settings.language.target;
  const fallbackLabel = languageLabel(settings.language.fallback, locale);
  let targetLabel = languageLabel(configuredTarget, locale);
  let needsOverlapHint = false;
  let knownSource = false;
  if (preset === "translate") {
    const resolution = resolveTranslationTarget(text2, configuredTarget, settings.language.fallback);
    if (resolution.overlap) throw new LanguageOverlapError("\u76EE\u6807\u8BED\u8A00\u4E0E\u6E90\u8BED\u8A00\u91CD\u53E0");
    targetLabel = languageLabel(resolution.target, locale);
    knownSource = resolution.source.language !== "unknown";
    needsOverlapHint = resolution.source.ambiguous && resolution.target === settings.language.fallback;
  }
  const customPrompt = action.prompt.trim() !== "";
  let template = customPrompt ? action.prompt : knownSource ? directTranslatePrompt(locale, targetLabel) : defaultPrompt(preset, locale, targetLabel, fallbackLabel);
  if (!customPrompt && needsOverlapHint) template = `${template}

${overlapHint(locale, targetLabel)}`;
  let user = template;
  user = replaceAll(user, "{{target}}", targetLabel);
  user = replaceAll(user, "{{fallback}}", fallbackLabel);
  user = replaceAll(user, "{{text}}", text2);
  if (!template.includes("{{text}}")) user = `${template.trimEnd()}

${text2}`;
  return { system, user };
}
function interpretChunk(chunk) {
  if (typeof chunk !== "object" || chunk === null) return void 0;
  const value = chunk;
  if (value.type === "text-delta" && typeof value.text === "string") return { type: "delta", text: value.text };
  if (value.type === "finish") {
    const kind = value.reason?.kind;
    if (kind === "stop" || kind === "max-tokens" || kind === "aborted" || kind === "tool-calls") {
      return { type: "done", reason: kind };
    }
    if (kind === "error") {
      const failure = value.reason.failure;
      throw new LlmError(
        typeof failure?.code === "string" ? failure.code : "llm-failed",
        typeof failure?.message === "string" ? failure.message : "\u6A21\u578B\u8C03\u7528\u5931\u8D25\u3002"
      );
    }
    return { type: "done", reason: "stop" };
  }
  return void 0;
}
var LlmBridge = class {
  /**
   * @param getService - returns the live `ctx.llm` service or undefined.
   * @param getDefaultModel - returns the live `ctx.agentDefaultModel` service or undefined.
   */
  constructor(getService, getDefaultModel) {
    this.getService = getService;
    this.getDefaultModel = getDefaultModel;
  }
  getService;
  getDefaultModel;
  providersCache;
  /** The host default route, or empty strings when no service reports one. */
  defaults() {
    try {
      const selection = this.getDefaultModel()?.currentSelection();
      if (selection !== void 0 && selection.provider !== "") {
        return {
          provider: selection.provider,
          model: selection.model,
          reasoningEffort: selection.reasoningEffort ?? ""
        };
      }
    } catch {
    }
    return { provider: "", model: "", reasoningEffort: "" };
  }
  /** Resolve the route for one action: action override, then global, then host default. */
  resolveRoute(action, settings) {
    const defaults = this.defaults();
    const provider = action.model.provider || settings.model.provider || defaults.provider;
    const model = action.model.model || settings.model.model || defaults.model;
    const reasoningEffort = settings.model.reasoningEffort || (provider === defaults.provider && model === defaults.model ? defaults.reasoningEffort : "");
    if (provider === "" || model === "") {
      throw new LlmError("no-model", "\u6CA1\u6709\u53EF\u7528\u7684\u6A21\u578B\uFF1A\u8BF7\u5728\u8BBE\u7F6E\u91CC\u9009\u62E9\u670D\u52A1\u4E0E\u6A21\u578B\uFF0C\u6216\u5148\u5728 DSH \u4E2D\u914D\u7F6E\u9ED8\u8BA4\u6A21\u578B\u3002");
    }
    return { provider, model, reasoningEffort };
  }
  /**
   * Run one action and stream its chunks.
   * @param action - configured action.
   * @param text - captured selection.
   * @param settings - current settings.
   * @param signal - cancellation from the closed result window.
   */
  async *runAction(action, text2, settings, signal) {
    const service = this.getService();
    if (service === void 0) {
      throw new LlmError("no-llm-service", "\u5F53\u524D profile \u6CA1\u6709 LLM \u670D\u52A1\uFF0C\u65E0\u6CD5\u8C03\u7528 DeepSeek\u3002");
    }
    const route = this.resolveRoute(action, settings);
    const { system, user } = buildActionPrompt(action, settings, text2);
    const request = {
      role: "user",
      content: [{ type: "text", text: user }]
    };
    const callConfig = {
      provider: route.provider,
      model: route.model,
      maxTokens: MAX_OUTPUT_TOKENS,
      ...route.reasoningEffort !== "" ? { reasoningEffort: route.reasoningEffort } : {},
      ...settings.model.temperature === null ? {} : { temperature: settings.model.temperature }
    };
    yield { type: "meta", provider: route.provider, model: route.model };
    signal.throwIfAborted();
    let call;
    try {
      call = service.prepareCall === void 0 ? { config: callConfig, stream: (options2) => service.stream(options2) } : await service.prepareCall(callConfig, signal);
    } catch (error) {
      throw toLlmError(error);
    }
    const options = {
      ...call.config,
      messages: [request],
      signal,
      ...system.trim() !== "" ? { system } : {}
    };
    try {
      for await (const chunk of call.stream(options)) {
        const interpreted = interpretChunk(chunk);
        if (interpreted === void 0) continue;
        yield interpreted;
        if (interpreted.type === "done") return;
      }
    } catch (error) {
      if (signal.aborted) {
        yield { type: "done", reason: "aborted" };
        return;
      }
      throw toLlmError(error);
    }
    yield { type: "done", reason: "stop" };
  }
  /** Collect one non-streaming completion (settings page "测试" button). */
  async complete(text2, settings, provider, model, signal) {
    const action = settings.actions.find((entry) => entry.id === "translate") ?? settings.actions[0];
    if (action === void 0) throw new LlmError("no-action", "\u6CA1\u6709\u53EF\u7528\u7684\u52A8\u4F5C\u3002");
    const effective = sanitizeRouteOverride(settings, action, provider, model);
    let output = "";
    for await (const chunk of this.runAction(effective, text2, settings, signal)) {
      if (chunk.type === "delta") output += chunk.text;
    }
    return output;
  }
  /** List providers and models with reasoning metadata, cached briefly. */
  async providers() {
    const cached = this.providersCache;
    if (cached !== void 0 && Date.now() - cached.at < PROVIDER_CACHE_MS) return cached.value;
    const service = this.getService();
    if (service === void 0) return [];
    let providers = [];
    try {
      providers = service.listProviders();
    } catch {
      return [];
    }
    const result = [];
    for (const provider of providers) {
      const models = [];
      try {
        const listed = await service.listModels(provider.id);
        for (const model of listed.slice(0, 60)) {
          let reasoningEfforts = [];
          let defaultReasoningEffort = "";
          if (service.resolveModelInfo !== void 0) {
            try {
              const resolved = await service.resolveModelInfo(provider.id, model.id, AbortSignal.timeout(4e3));
              reasoningEfforts = (resolved.reasoning?.efforts ?? []).map((effort) => ({
                id: effort.id,
                name: effort.name ?? effort.id
              }));
              defaultReasoningEffort = resolved.reasoning?.defaultEffort ?? "";
            } catch {
            }
          }
          models.push({
            id: model.id,
            name: model.name ?? model.id,
            reasoningEfforts,
            defaultReasoningEffort
          });
        }
      } catch {
      }
      result.push({ provider: provider.id, name: provider.name ?? provider.id, models });
    }
    result.sort((left, right) => {
      const leftDeepSeek = left.provider.includes("deepseek") ? 0 : 1;
      const rightDeepSeek = right.provider.includes("deepseek") ? 0 : 1;
      return leftDeepSeek - rightDeepSeek || left.provider.localeCompare(right.provider);
    });
    this.providersCache = { at: Date.now(), value: result };
    return result;
  }
  /** Drop the cached provider catalog (after settings that might change routes). */
  invalidate() {
    this.providersCache = void 0;
  }
};
function sanitizeRouteOverride(settings, action, provider, model) {
  if (provider === "" && model === "") return action;
  return {
    ...action,
    model: {
      provider: provider !== "" ? provider : action.model.provider,
      model: model !== "" ? model : action.model.model
    }
  };
}
function toLlmError(error) {
  if (error instanceof LlmError) return error;
  const value = error;
  const code = typeof value?.code === "string" ? value.code : "llm-failed";
  const message = typeof value?.message === "string" && value.message !== "" ? value.message : "\u6A21\u578B\u8C03\u7528\u5931\u8D25\u3002";
  const friendly = {
    MODEL_UNSUPPORTED: "\u6240\u9009\u6A21\u578B\u4E0D\u53D7\u8BE5\u670D\u52A1\u652F\u6301\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u6A21\u578B\u3002",
    MISSING_CREDENTIAL: "DeepSeek \u51ED\u636E\u7F3A\u5931\uFF0C\u8BF7\u5148\u5728 DSH \u4E2D\u767B\u5F55\u6216\u914D\u7F6E API Key\u3002",
    INVALID_CREDENTIAL: "DeepSeek \u51ED\u636E\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u6216\u66F4\u65B0 API Key\u3002",
    AUTH: "\u6A21\u578B\u670D\u52A1\u62D2\u7EDD\u9274\u6743\uFF0C\u8BF7\u68C0\u67E5 DSH \u7684\u6A21\u578B\u914D\u7F6E\u3002",
    CLIENT_UPGRADE_REQUIRED: "\u5F53\u524D\u5BA2\u6237\u7AEF\u7248\u672C\u4E0D\u652F\u6301\u6240\u9009\u6A21\u578B\uFF0C\u8BF7\u5347\u7EA7 DSH\u3002"
  };
  return new LlmError(code, friendly[code] ?? `\u6A21\u578B\u8C03\u7528\u5931\u8D25\uFF1A${message}`);
}

// src/helper.ts
import { spawn } from "node:child_process";
import { existsSync as existsSync2, mkdirSync as mkdirSync2, readdirSync, readFileSync as readFileSync2, renameSync as renameSync2, statSync, writeFileSync as writeFileSync2 } from "node:fs";
import { basename, dirname, join as join2, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
var PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
var HELPER_WIN_SCRIPT = join2(PACKAGE_ROOT, "helper", "SelectionAssistant.ps1");
var HELPER_MAC_SOURCES = join2(PACKAGE_ROOT, "helper", "macos", "Sources");
var HELPER_MAC_APP = join2(PACKAGE_ROOT, "helper", "macos", "bin", "SelectionAssistant.app");
var HELPER_MAC_BIN = join2(HELPER_MAC_APP, "Contents", "MacOS", "SelectionAssistant");
var MAC_HELPER_BUNDLE_ID = "com.evanliu3594.dsh-selection-assistant.helper";
var MAC_BUILD_SCRIPT = join2(PACKAGE_ROOT, "scripts", "build-macos-helper.sh");
var MAX_AUTO_RESTARTS = 5;
var RESTART_BASE_MS = 1200;
var READY_TIMEOUT_MS = 15e3;
var MAC_BUILD_TIMEOUT_MS = 24e4;
function readVersion() {
  try {
    const raw = JSON.parse(readFileSync2(join2(PACKAGE_ROOT, "package.json"), "utf8"));
    const version = raw.version;
    return typeof version === "string" ? version : "0.2.7";
  } catch {
    return "0.2.7";
  }
}
var BUNDLE_VERSION = readVersion();
function helperKindForPlatform(platform = process.platform) {
  if (platform === "win32") return "powershell";
  if (platform === "darwin") return "swift";
  return "none";
}
function findPwshOnDisk(explicit) {
  const candidates = [];
  if (explicit.trim() !== "") candidates.push(explicit.trim());
  const pathValue = process.env.PATH ?? "";
  for (const directory of pathValue.split(";")) {
    if (directory.trim() === "") continue;
    candidates.push(join2(directory.trim(), "pwsh.exe"));
  }
  const localAppData = process.env.LOCALAPPDATA ?? "";
  if (localAppData !== "") candidates.push(join2(localAppData, "Microsoft", "WindowsApps", "pwsh.exe"));
  const userProfile = process.env.USERPROFILE ?? "";
  if (userProfile !== "") candidates.push(join2(userProfile, "AppData", "Local", "Microsoft", "WindowsApps", "pwsh.exe"));
  if (process.env.ProgramFiles !== void 0) candidates.push(join2(process.env.ProgramFiles, "PowerShell", "7", "pwsh.exe"));
  if (process.env.ProgramFiles !== void 0) candidates.push(join2(process.env.ProgramFiles, "PowerShell", "7-preview", "pwsh.exe"));
  if (process.env.ProgramData !== void 0) candidates.push(join2(process.env.ProgramData, "chocolatey", "bin", "pwsh.exe"));
  let windowsAppsGuess;
  for (const candidate of candidates) {
    try {
      if (existsSync2(candidate)) return candidate;
    } catch {
    }
    if (windowsAppsGuess === void 0 && /WindowsApps[\\/](?:[^\\/]+[\\/])?pwsh\.exe$/i.test(candidate)) {
      windowsAppsGuess = candidate;
    }
  }
  return windowsAppsGuess;
}
function legacyPowerShellPath() {
  const windir = process.env.SystemRoot ?? process.env.WINDIR ?? "C:\\Windows";
  return join2(windir, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
}
function findWindowsPowerShellOnDisk(explicit) {
  const candidates = [];
  if (explicit.trim() !== "") candidates.push(explicit.trim());
  candidates.push(legacyPowerShellPath());
  for (const directory of (process.env.PATH ?? "").split(";")) {
    if (directory.trim() !== "") candidates.push(join2(directory.trim(), "powershell.exe"));
  }
  for (const candidate of candidates) {
    try {
      if (existsSync2(candidate)) return candidate;
    } catch {
    }
  }
  return legacyPowerShellPath();
}
function runtimeLabelFor(path) {
  return basename(path).toLowerCase() === "powershell.exe" ? "Windows PowerShell 5.1" : "PowerShell 7";
}
function delay(ms) {
  return new Promise((resolveDelay) => {
    setTimeout(resolveDelay, ms);
  });
}
function newestMtime(directory) {
  let newest = 0;
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return 0;
  }
  for (const entry of entries) {
    const path = join2(directory, entry.name);
    if (entry.isDirectory()) {
      newest = Math.max(newest, newestMtime(path));
      continue;
    }
    try {
      newest = Math.max(newest, statSync(path).mtimeMs);
    } catch {
    }
  }
  return newest;
}
async function openPrivacyPane(anchor) {
  await new Promise((resolveOpen, rejectOpen) => {
    const child = spawn("open", [`x-apple.systempreferences:com.apple.preference.security?${anchor}`], {
      stdio: "ignore"
    });
    child.once("error", (error) => {
      rejectOpen(new Error(`\u65E0\u6CD5\u6253\u5F00\u7CFB\u7EDF\u8BBE\u7F6E\uFF1A${error.message}`));
    });
    child.once("exit", (code) => {
      if (code === 0) resolveOpen();
      else rejectOpen(new Error(`\u6253\u5F00\u7CFB\u7EDF\u8BBE\u7F6E\u5931\u8D25\uFF08code=${String(code ?? "null")}\uFF09\u3002`));
    });
  });
}
async function openAccessibilitySettings() {
  if (process.platform !== "darwin") throw new Error("\u53EA\u6709 macOS \u9700\u8981\u8F85\u52A9\u529F\u80FD\u6743\u9650\u3002");
  await openPrivacyPane("Privacy_Accessibility");
}
async function openInputMonitoringSettings() {
  if (process.platform !== "darwin") throw new Error("\u53EA\u6709 macOS \u9700\u8981\u8F93\u5165\u76D1\u63A7\u6743\u9650\u3002");
  await openPrivacyPane("Privacy_ListenEvent");
}
var HelperManager = class {
  options;
  stateFile;
  configFile;
  commandFile;
  child;
  status = { status: "stopped", restarts: 0 };
  permissionsState = { accessibility: "unknown" };
  intentionalStop = false;
  restartTimer;
  updateTimer;
  readyTimer;
  disposed = false;
  resolvedExecutable = "";
  macBuild;
  macMonitorTimer;
  macLaunchAt = 0;
  constructor(options) {
    this.options = options;
    mkdirSync2(options.dataDir, { recursive: true });
    this.stateFile = join2(options.dataDir, "helper-state.json");
    this.configFile = join2(options.dataDir, "helper-config.json");
    this.commandFile = join2(options.dataDir, "command.json");
  }
  /** Native runtime this platform uses. */
  get kind() {
    return helperKindForPlatform();
  }
  /** Current status snapshot. */
  getStatus() {
    return this.status;
  }
  /** Last Accessibility permission reported by the helper (macOS only). */
  getPermissions() {
    return { ...this.permissionsState };
  }
  /** Record the Accessibility permission from a helper status frame. */
  setAccessibility(granted) {
    this.permissionsState = { ...this.permissionsState, accessibility: granted ? "granted" : "denied" };
  }
  /** Record the macOS 27.3+ Input Monitoring permission from a status frame. */
  setInputMonitoring(granted) {
    this.permissionsState = { ...this.permissionsState, inputMonitoring: granted ? "granted" : "denied" };
  }
  /** Record the macOS 27.3+ System & App Protection Override scope. */
  setPermissionScope(scope) {
    this.permissionsState = { ...this.permissionsState, scope };
  }
  /** Absolute path of the native helper entry point, kept for diagnostics. */
  get scriptPath() {
    return this.kind === "swift" ? HELPER_MAC_APP : HELPER_WIN_SCRIPT;
  }
  /** Whether the helper entry point ships with the package. */
  get scriptPresent() {
    if (this.kind === "swift") return existsSync2(HELPER_MAC_SOURCES);
    return existsSync2(HELPER_WIN_SCRIPT);
  }
  /** Whether the macOS Swift sources ship with the package. */
  get sourcePresent() {
    return existsSync2(HELPER_MAC_SOURCES);
  }
  /** Whether the compiled macOS app bundle exists right now. */
  get binaryPresent() {
    return existsSync2(HELPER_MAC_APP);
  }
  /** Resolved (or best-known) helper executable path. */
  get executablePath() {
    if (this.resolvedExecutable !== "") return this.resolvedExecutable;
    const configured = this.options.getSettings().advanced.helperPath.trim();
    if (configured !== "") return configured;
    if (this.kind === "powershell") return findPwshOnDisk("") ?? findWindowsPowerShellOnDisk("") ?? "pwsh";
    if (this.kind === "swift") return HELPER_MAC_APP;
    return "";
  }
  /** Backward-compatible alias used by the Windows verification script. */
  get pwshPath() {
    return this.executablePath;
  }
  /** Publish a status change to listeners. */
  publish(patch) {
    this.status = { ...this.status, ...patch };
    this.options.onStatusChange?.(this.status);
  }
  /** Resolve helper candidates in priority order. */
  async resolveCandidates() {
    if (this.kind === "none") return [];
    const settings = this.options.getSettings();
    const configured = settings.advanced.helperPath.trim();
    if (this.kind === "swift") {
      if (configured !== "") return [configured];
      return [HELPER_MAC_APP];
    }
    const candidates = [];
    const push = (candidate) => {
      const trimmed = candidate.trim();
      if (trimmed === "" || candidates.includes(trimmed)) return;
      candidates.push(trimmed);
    };
    const override = (this.options.helperPathOverride ?? "").trim();
    for (const explicit of [configured, override]) {
      if (explicit === "") continue;
      try {
        const resolved = await this.options.getSubprocess()?.resolveExecutable?.(explicit);
        if (resolved !== void 0 && resolved !== "") push(resolved);
      } catch {
      }
      push(explicit);
    }
    try {
      const resolved = await this.options.getSubprocess()?.resolveExecutable?.("pwsh");
      if (resolved !== void 0 && resolved !== "") push(resolved);
    } catch {
    }
    const found = findPwshOnDisk("");
    if (found !== void 0) push(found);
    push("pwsh");
    push(findWindowsPowerShellOnDisk(""));
    push("powershell.exe");
    return candidates;
  }
  /** First candidate path, for diagnostics and the settings page. */
  async resolveExecutable() {
    return (await this.resolveCandidates())[0];
  }
  /** Backward-compatible alias for the Windows verification script. */
  async resolvePwshCandidates() {
    return this.resolveCandidates();
  }
  /** Backward-compatible alias for the Windows verification script. */
  async resolvePwsh() {
    return this.resolveExecutable();
  }
  /** Write the helper config file atomically. */
  writeConfig(endpoint, executable) {
    const settings = this.options.getSettings();
    const config = {
      version: 1,
      endpoint: endpoint.url,
      token: endpoint.token,
      dataDir: this.options.dataDir,
      logPath: this.options.logPath,
      locale: settings.language.ui,
      trigger: { ...settings.trigger },
      toolbar: { ...settings.toolbar },
      result: this.rememberedResult(settings),
      appFilter: { ...settings.appFilter },
      actions: settings.actions.filter((action) => action.enabled).sort((left, right) => left.order - right.order).map((action) => ({
        id: action.id,
        kind: action.kind,
        label: settings.language.ui === "en" ? action.labelEn || action.labelZh : action.labelZh || action.labelEn,
        icon: action.icon,
        enabled: action.enabled,
        order: action.order,
        searchUrl: action.searchUrl
      })),
      debug: settings.advanced.logLevel === "debug"
    };
    const temporary = `${this.configFile}.tmp`;
    writeFileSync2(temporary, `${JSON.stringify(config, null, 2)}
`, "utf8");
    renameSync2(temporary, this.configFile);
    this.options.logger.info(
      `helper config written (${String(config.actions.length)} action(s), helper=${executable})`
    );
    return config;
  }
  /** Remembered result size overrides the configured default when enabled. */
  rememberedResult(settings) {
    if (!settings.result.rememberSize) return { ...settings.result };
    try {
      const raw = JSON.parse(readFileSync2(this.stateFile, "utf8"));
      const state = raw;
      const width = typeof state.resultWidth === "number" ? state.resultWidth : settings.result.width;
      const height = typeof state.resultHeight === "number" ? state.resultHeight : settings.result.height;
      return { ...settings.result, width, height };
    } catch {
      return { ...settings.result };
    }
  }
  /** Append helper stdout/stderr lines to the helper log. */
  wireOutput(stream, label) {
    if (stream === null) return;
    stream.setEncoding("utf8");
    let buffer = "";
    stream.on("data", (chunk) => {
      buffer += chunk;
      if (buffer.length > 8e3) buffer = buffer.slice(-8e3);
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.trim() !== "") this.options.logger.info(`[helper:${label}] ${line}`);
      }
    });
    stream.on("error", () => {
    });
  }
  /** Wire one spawned child: output capture, exit handling, and the ready watchdog. */
  attachChild(child, executable) {
    this.child = child;
    this.resolvedExecutable = executable;
    this.wireOutput(child.stdout, "out");
    this.wireOutput(child.stderr, "err");
    child.once("error", (error) => {
      this.options.logger.error(`helper process error: ${error.message}`);
    });
    child.once("exit", (code, signal) => {
      this.clearReadyTimer();
      this.child = void 0;
      if (this.disposed || this.intentionalStop) {
        this.publish({ status: "stopped", pid: void 0 });
        return;
      }
      const detail = signal !== null ? `signal=${signal}` : `code=${String(code ?? "null")}`;
      this.options.logger.error(`helper exited unexpectedly (${detail})`);
      this.publish({ status: "error", lastError: `\u52A9\u624B\u8FDB\u7A0B\u610F\u5916\u9000\u51FA\uFF08${detail}\uFF09\u3002`, pid: void 0 });
      this.scheduleRestart();
    });
    const runtime = this.kind === "powershell" ? runtimeLabelFor(executable) : void 0;
    this.publish({
      status: "starting",
      pid: child.pid,
      startedAt: Date.now(),
      ...runtime !== void 0 ? { runtime } : {}
    });
    this.armReadyTimer();
    this.options.logger.info(`helper launched with ${executable} (pid=${String(child.pid ?? "")})`);
  }
  /** Spawn one executable and resolve once the OS reports success. */
  spawnProcess(executable, args) {
    return new Promise((resolveSpawn, rejectSpawn) => {
      let child;
      try {
        child = spawn(executable, args, {
          cwd: this.options.dataDir,
          windowsHide: true,
          stdio: ["pipe", "pipe", "pipe"],
          env: { ...process.env, DSH_SELECTION_ASSISTANT_DATA: this.options.dataDir }
        });
      } catch (error) {
        rejectSpawn(error);
        return;
      }
      const onSpawn = () => {
        child.off("error", onError);
        resolveSpawn(child);
      };
      const onError = (error) => {
        child.off("spawn", onSpawn);
        rejectSpawn(error);
      };
      child.once("spawn", onSpawn);
      child.once("error", onError);
    });
  }
  /** Spawn one PowerShell candidate; the config file is written first. */
  spawnPowerShell(executable, endpoint) {
    const args = [
      "-NoProfile",
      "-NonInteractive",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      HELPER_WIN_SCRIPT,
      "-ConfigPath",
      this.configFile
    ];
    this.writeConfig(endpoint, executable);
    return this.spawnProcess(executable, args);
  }
  /**
   * Launch the macOS app bundle through LaunchServices. This is what makes the
   * bundle, instead of the DSH host, the TCC "responsible process" that owns the
   * Accessibility grant. stdin is not available on this path, so the helper
   * watches /v1/health and exits when the host disappears.
   */
  async launchMacApp(appPath) {
    await this.writeMacPreference("HelperConfigPath", this.configFile);
    await new Promise((resolveLaunch, rejectLaunch) => {
      const child = spawn("/usr/bin/open", ["-n", "-a", appPath], {
        cwd: this.options.dataDir,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env }
      });
      let stderr = "";
      child.stderr?.setEncoding("utf8");
      child.stderr?.on("data", (chunk) => {
        stderr += chunk;
      });
      child.once("error", rejectLaunch);
      child.once("exit", (code) => {
        if (code === 0) resolveLaunch();
        else rejectLaunch(new Error(stderr.trim() !== "" ? stderr.trim() : `open \u9000\u51FA\u7801 ${String(code ?? "null")}`));
      });
    });
  }
  /** Write one launch preference the macOS app reads from UserDefaults. */
  writeMacPreference(key, value) {
    return new Promise((resolveWrite, rejectWrite) => {
      const child = spawn("/usr/bin/defaults", ["write", MAC_HELPER_BUNDLE_ID, key, "-string", value], {
        stdio: ["ignore", "ignore", "pipe"]
      });
      let stderr = "";
      child.stderr?.setEncoding("utf8");
      child.stderr?.on("data", (chunk) => {
        stderr += chunk;
      });
      child.once("error", rejectWrite);
      child.once("exit", (code) => {
        if (code === 0) resolveWrite();
        else rejectWrite(new Error(stderr.trim() !== "" ? stderr.trim() : `defaults \u9000\u51FA\u7801 ${String(code ?? "null")}`));
      });
    });
  }
  /** Read the pid the helper wrote into helper-state.json. */
  readStatePid() {
    try {
      const raw = JSON.parse(readFileSync2(this.stateFile, "utf8"));
      const pid = raw.pid;
      return typeof pid === "number" && Number.isInteger(pid) && pid > 0 ? pid : void 0;
    } catch {
      return void 0;
    }
  }
  /** Whether a pid is alive; EPERM still means the process exists. */
  isPidAlive(pid) {
    try {
      process.kill(pid, 0);
      return true;
    } catch (error) {
      return error.code === "EPERM";
    }
  }
  /** Terminate one helper pid gracefully, then forcefully after 2.5s. */
  async terminatePid(pid) {
    if (!this.isPidAlive(pid)) return;
    try {
      process.kill(pid, "SIGTERM");
    } catch {
    }
    const started = Date.now();
    while (Date.now() - started < 2500) {
      await delay(100);
      if (!this.isPidAlive(pid)) return;
    }
    try {
      process.kill(pid, "SIGKILL");
    } catch {
    }
    await delay(100);
  }
  /** True when a helper process is alive for the current platform. */
  isHelperAlive() {
    if (this.kind === "swift") {
      const pid = this.status.pid ?? this.readStatePid();
      return pid !== void 0 && this.isPidAlive(pid);
    }
    return this.child !== void 0;
  }
  /** Stop a leftover macOS helper without publishing a final stopped state. */
  async stopMacProcess() {
    const pid = this.status.pid ?? this.readStatePid();
    if (pid !== void 0) await this.terminatePid(pid);
    this.publish({ pid: void 0 });
  }
  /** Clear the macOS liveness monitor. */
  clearMacMonitor() {
    if (this.macMonitorTimer !== void 0) {
      clearInterval(this.macMonitorTimer);
      this.macMonitorTimer = void 0;
    }
  }
  /**
   * Watch the macOS helper pid after launch. The helper is a LaunchServices
   * child, so the host has no exit event; poll the pid that helper-state.json
   * reports and restart once when it disappears.
   */
  startMacMonitor() {
    this.clearMacMonitor();
    this.macLaunchAt = Date.now();
    this.macMonitorTimer = setInterval(() => {
      if (this.disposed || this.intentionalStop) return;
      if (Date.now() - this.macLaunchAt < 8e3) return;
      const pid = this.status.pid ?? this.readStatePid();
      if (pid !== void 0) {
        if (this.status.pid !== pid) this.publish({ pid });
        if (this.isPidAlive(pid)) return;
      }
      if (this.status.status === "stopped") return;
      this.clearMacMonitor();
      this.options.logger.error("macOS helper process disappeared");
      if (this.status.status !== "error") {
        this.publish({ status: "error", pid: void 0, lastError: "\u52A9\u624B\u8FDB\u7A0B\u5DF2\u9000\u51FA\u3002" });
      }
      this.scheduleRestart();
    }, 5e3);
    this.macMonitorTimer.unref?.();
  }
  /** Arm the watchdog that reports a helper which never announces readiness. */
  armReadyTimer() {
    this.clearReadyTimer();
    this.readyTimer = setTimeout(() => {
      if (this.status.status === "starting") {
        this.options.logger.warn("helper did not report ready within 15s");
        this.publish({ status: "error", lastError: "\u52A9\u624B\u8FDB\u7A0B\u542F\u52A8\u540E 15 \u79D2\u5185\u6CA1\u6709\u62A5\u544A\u5C31\u7EEA\uFF0C\u8BF7\u67E5\u770B\u65E5\u5FD7\u3002" });
      }
    }, READY_TIMEOUT_MS);
    this.readyTimer.unref?.();
  }
  /** Whether the Swift helper must be compiled (missing binary or newer sources). */
  macHelperNeedsBuild() {
    try {
      if (!existsSync2(HELPER_MAC_APP)) return true;
      const binaryMtime = statSync(HELPER_MAC_BIN).mtimeMs;
      const sourceMtime = Math.max(newestMtime(HELPER_MAC_SOURCES), statSync(MAC_BUILD_SCRIPT).mtimeMs);
      return sourceMtime > binaryMtime;
    } catch {
      return true;
    }
  }
  /** Compile the Swift helper once per plugin lifetime when needed. */
  async ensureMacHelper() {
    const configured = this.options.getSettings().advanced.helperPath.trim();
    if (configured !== "") {
      if (!existsSync2(configured)) throw new Error(`\u8BBE\u7F6E\u7684\u52A9\u624B\u8DEF\u5F84\u4E0D\u5B58\u5728\uFF1A${configured}`);
      return;
    }
    if (!this.macHelperNeedsBuild()) return;
    if (this.macBuild !== void 0) return this.macBuild;
    await this.stopMacProcess();
    this.macBuild = this.buildMacHelper();
    try {
      await this.macBuild;
    } finally {
      this.macBuild = void 0;
    }
  }
  /** Run the swiftc build script; logs every line and fails with an actionable message. */
  buildMacHelper() {
    if (!existsSync2(MAC_BUILD_SCRIPT)) {
      return Promise.reject(new Error(`\u627E\u4E0D\u5230 macOS \u6784\u5EFA\u811A\u672C\uFF1A${MAC_BUILD_SCRIPT}`));
    }
    this.options.logger.info("building macOS helper with swiftc");
    this.publish({ status: "starting", lastError: "" });
    return new Promise((resolveBuild, rejectBuild) => {
      const child = spawn("/bin/sh", [MAC_BUILD_SCRIPT], {
        cwd: PACKAGE_ROOT,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env }
      });
      const tail = [];
      const collect = (stream) => {
        if (stream === null) return;
        stream.setEncoding("utf8");
        let buffer = "";
        stream.on("data", (chunk) => {
          buffer += chunk;
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (line.trim() === "") continue;
            tail.push(line);
            if (tail.length > 12) tail.shift();
            this.options.logger.info(`[helper:build] ${line}`);
          }
        });
      };
      collect(child.stdout);
      collect(child.stderr);
      const timer = setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {
        }
        rejectBuild(new Error("\u7F16\u8BD1\u8D85\u8FC7 4 \u5206\u949F\uFF0C\u5DF2\u7EC8\u6B62\u3002\u8BF7\u68C0\u67E5 Xcode Command Line Tools\u3002"));
      }, MAC_BUILD_TIMEOUT_MS);
      child.once("error", (error) => {
        clearTimeout(timer);
        rejectBuild(error);
      });
      child.once("exit", (code) => {
        clearTimeout(timer);
        if (code === 0) {
          this.options.logger.info("macOS helper built");
          resolveBuild();
          return;
        }
        const detail = tail.length > 0 ? tail.join(" / ") : "\u6CA1\u6709\u6784\u5EFA\u8F93\u51FA";
        rejectBuild(new Error(`swiftc \u9000\u51FA\u7801 ${String(code ?? "null")}\uFF1A${detail}`));
      });
    });
  }
  /** Start the helper when the feature is enabled and the platform supports it. */
  async start() {
    if (this.disposed) return;
    const settings = this.options.getSettings();
    if (!settings.enabled) {
      this.publish({ status: "stopped", lastError: "" });
      return;
    }
    if (this.kind === "none") {
      this.publish({ status: "error", lastError: "\u5212\u8BCD\u52A9\u624B\u652F\u6301 Windows 10/11 \u4E0E macOS 13.1 \u53CA\u4EE5\u4E0A\u3002" });
      return;
    }
    if (!this.scriptPresent) {
      const missing = this.kind === "swift" ? HELPER_MAC_SOURCES : HELPER_WIN_SCRIPT;
      this.publish({ status: "error", lastError: `\u627E\u4E0D\u5230\u52A9\u624B\u6587\u4EF6\uFF1A${missing}` });
      return;
    }
    const endpoint = this.options.getEndpoint();
    if (endpoint === void 0) {
      this.publish({ status: "error", lastError: "\u52A9\u624B\u901A\u4FE1\u7AEF\u53E3\u5C1A\u672A\u5C31\u7EEA\u3002" });
      return;
    }
    this.intentionalStop = false;
    this.publish({ status: "starting", lastError: "" });
    if (this.kind === "swift") {
      try {
        await this.ensureMacHelper();
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.options.logger.error(`macOS helper build failed: ${message}`);
        this.publish({
          status: "error",
          lastError: `\u65E0\u6CD5\u6784\u5EFA macOS \u52A9\u624B\uFF1A${message}\u3002\u8BF7\u5B89\u88C5 Xcode Command Line Tools\uFF08xcode-select --install\uFF09\u540E\u91CD\u542F\u63D2\u4EF6\u3002`
        });
        return;
      }
      if (this.disposed || this.intentionalStop) return;
      const configured = settings.advanced.helperPath.trim();
      const target = configured !== "" ? configured : HELPER_MAC_APP;
      try {
        await this.stopMacProcess();
        this.writeConfig(endpoint, target);
        this.resolvedExecutable = target;
        if (target.endsWith(".app")) {
          await this.launchMacApp(target);
          this.publish({ status: "starting", pid: void 0, startedAt: Date.now(), lastError: "" });
          this.startMacMonitor();
          this.armReadyTimer();
        } else {
          const child = await this.spawnProcess(target, ["--config", this.configFile]);
          this.attachChild(child, target);
        }
        this.options.logger.info(`macOS helper launched (${target})`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.options.logger.error(`macOS helper launch failed: ${message}`);
        this.publish({
          status: "error",
          lastError: `\u65E0\u6CD5\u542F\u52A8\u52A9\u624B\u8FDB\u7A0B\uFF08${target}\uFF09\uFF1A${message}\u3002\u8BF7\u5728\u8BBE\u7F6E \u2192 \u9AD8\u7EA7 \u2192 \u52A9\u624B\u8DEF\u5F84\u91CC\u586B\u5199 SelectionAssistant.app \u7684\u5B8C\u6574\u8DEF\u5F84\u3002`
        });
      }
      return;
    }
    const candidates = await this.resolveCandidates();
    const failures = [];
    for (const pwsh of candidates) {
      try {
        const child = await this.spawnPowerShell(pwsh, endpoint);
        this.attachChild(child, pwsh);
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(`${pwsh}: ${message}`);
        this.options.logger.warn(`helper spawn candidate failed (${pwsh}): ${message}`);
      }
    }
    this.publish({
      status: "error",
      lastError: `\u65E0\u6CD5\u542F\u52A8\u52A9\u624B\u8FDB\u7A0B\u3002\u5DF2\u5C1D\u8BD5\uFF1A${failures.join("\uFF1B")}\u3002\u8BF7\u5728\u8BBE\u7F6E \u2192 \u9AD8\u7EA7 \u2192 \u52A9\u624B\u8DEF\u5F84\u91CC\u586B\u5199 pwsh.exe\uFF08\u6216 Windows PowerShell 5.1 \u7684 powershell.exe\uFF09\u7684\u5B8C\u6574\u8DEF\u5F84\u3002`
    });
  }
  /** The helper announced readiness. */
  markReady() {
    this.clearReadyTimer();
    const pid = this.status.pid ?? this.readStatePid();
    this.publish({ status: "running", lastError: "", pid, startedAt: this.status.startedAt ?? Date.now() });
    if (this.kind === "swift") this.startMacMonitor();
    this.options.logger.info(`helper ready (pid=${String(pid ?? "")})`);
  }
  /** The helper reported a fatal error. */
  markError(message) {
    this.clearReadyTimer();
    const pid = this.status.pid ?? this.readStatePid();
    this.publish({ status: "error", lastError: message, pid });
    if (this.kind === "swift") this.startMacMonitor();
  }
  /** One automatic restart after an unexpected exit, bounded by MAX_AUTO_RESTARTS. */
  scheduleRestart() {
    if (this.disposed) return;
    if (this.status.restarts >= MAX_AUTO_RESTARTS) {
      this.options.logger.error("helper restart budget exhausted; waiting for a manual restart");
      return;
    }
    const attempt = this.status.restarts + 1;
    this.publish({ status: "starting", restarts: attempt });
    this.restartTimer = setTimeout(() => {
      void this.start();
    }, RESTART_BASE_MS * attempt);
    this.restartTimer.unref?.();
  }
  /** Stop the helper; the next start is clean. */
  async stop() {
    this.intentionalStop = true;
    this.clearReadyTimer();
    this.clearMacMonitor();
    if (this.restartTimer !== void 0) {
      clearTimeout(this.restartTimer);
      this.restartTimer = void 0;
    }
    if (this.kind === "swift") {
      let pid = this.status.pid ?? this.readStatePid();
      for (let attempt = 0; pid === void 0 && attempt < 10; attempt += 1) {
        await delay(100);
        pid = this.readStatePid();
      }
      if (pid !== void 0) await this.terminatePid(pid);
      this.child = void 0;
      this.publish({ status: "stopped", pid: void 0, lastError: "" });
      return;
    }
    const child = this.child;
    this.child = void 0;
    if (child === void 0) {
      this.publish({ status: "stopped", pid: void 0 });
      return;
    }
    try {
      child.stdin?.end();
    } catch {
    }
    await new Promise((resolveStop) => {
      const timer = setTimeout(() => {
        try {
          child.kill();
        } catch {
        }
        resolveStop();
      }, 2500);
      timer.unref?.();
      child.once("exit", () => {
        clearTimeout(timer);
        resolveStop();
      });
    });
    this.publish({ status: "stopped", pid: void 0, lastError: "" });
  }
  /** Restart on demand (settings button or settings change). */
  async restart() {
    await this.stop();
    this.publish({ status: "starting", restarts: 0, lastError: "" });
    await this.start();
  }
  /** Apply new settings: rewrite config and restart when the helper is live. */
  applySettings() {
    if (this.updateTimer !== void 0) clearTimeout(this.updateTimer);
    this.updateTimer = setTimeout(() => {
      this.updateTimer = void 0;
      const settings = this.options.getSettings();
      if (!settings.enabled) {
        void this.stop();
        return;
      }
      const endpoint = this.options.getEndpoint();
      if (endpoint === void 0) return;
      if (this.isHelperAlive()) {
        void this.restart();
      } else {
        void this.start();
      }
    }, 350);
    this.updateTimer.unref?.();
  }
  /** Ask the helper to show a preview toolbar and result window. */
  preview(text2) {
    if (!this.isHelperAlive()) throw new Error("\u52A9\u624B\u8FDB\u7A0B\u672A\u5728\u8FD0\u884C\uFF0C\u8BF7\u5148\u542F\u52A8\u3002");
    this.writeCommand({ id: randomUUID(), type: "preview", text: text2 });
    this.options.logger.info("preview command written");
  }
  /**
   * Ask the macOS helper to clear a stale Accessibility grant and prompt again.
   * Ad-hoc helpers are trusted by cdhash. Rebuilding after an npm install or
   * update leaves a record that still looks granted but no longer matches, so
   * `tccutil reset` is required before macOS will accept a new grant.
   */
  requestAccessibility() {
    if (this.kind !== "swift") throw new Error("\u53EA\u6709 macOS \u9700\u8981\u8F85\u52A9\u529F\u80FD\u6388\u6743\u3002");
    if (!this.isHelperAlive()) throw new Error("\u52A9\u624B\u8FDB\u7A0B\u672A\u5728\u8FD0\u884C\uFF0C\u8BF7\u5148\u91CD\u542F\u52A9\u624B\u3002");
    this.writeCommand({ id: randomUUID(), type: "request-accessibility" });
    this.options.logger.info("accessibility request command written");
  }
  /** Atomically replace the helper's command file. */
  writeCommand(command) {
    const temporary = `${this.commandFile}.tmp`;
    writeFileSync2(temporary, `${JSON.stringify(command, null, 2)}
`, "utf8");
    renameSync2(temporary, this.commandFile);
  }
  /** Kill the helper and clear every timer; safe to call twice. */
  async dispose() {
    this.disposed = true;
    if (this.updateTimer !== void 0) clearTimeout(this.updateTimer);
    this.updateTimer = void 0;
    this.clearMacMonitor();
    await this.stop();
  }
  /** Clear the readiness watchdog timer. */
  clearReadyTimer() {
    if (this.readyTimer !== void 0) {
      clearTimeout(this.readyTimer);
      this.readyTimer = void 0;
    }
  }
};

// src/server.ts
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync as existsSync3, readFileSync as readFileSync3 } from "node:fs";
import { once } from "node:events";
var MAX_BODY_BYTES = 1024 * 1024;
var MAX_SELECTION_CHARS = 2e4;
function sendJson(res, status, body) {
  if (res.headersSent) return;
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(body));
}
function fail(res, status, code, message) {
  const body = { ok: false, error: { code, message } };
  sendJson(res, status, body);
}
async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
    total += buffer.length;
    if (total > MAX_BODY_BYTES) throw new Error("\u8BF7\u6C42\u4F53\u8D85\u8FC7 1 MB \u4E0A\u9650\u3002");
    chunks.push(buffer);
  }
  if (chunks.length === 0) return void 0;
  const text2 = Buffer.concat(chunks).toString("utf8").trim();
  if (text2 === "") return void 0;
  return JSON.parse(text2);
}
function tokenMatches(header, token) {
  if (header === void 0) return false;
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;
  const provided = Buffer.from(header.slice(prefix.length), "utf8");
  const expected = Buffer.from(token, "utf8");
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
async function writeEvent(res, event, data) {
  const frame = `event: ${event}
data: ${JSON.stringify(data)}

`;
  if (!res.write(frame)) await once(res, "drain");
}
function buildState(deps) {
  const settings = deps.settings.get();
  const helper = deps.helper.getStatus();
  const defaults = deps.llm.defaults();
  return {
    settings,
    helper,
    platform: {
      os: process.platform,
      arch: process.arch,
      helper: deps.helperPath(),
      helperKind: deps.helperKind(),
      supported: deps.platformSupported(),
      reason: deps.platformReason(),
      permissions: deps.helper.getPermissions()
    },
    defaults,
    paths: { dataDir: deps.dataDir, log: deps.logPath },
    version: deps.version
  };
}
function tailFile(path, maxLines) {
  try {
    if (!existsSync3(path)) return "";
    const text2 = readFileSync3(path, "utf8");
    const lines = text2.split(/\r?\n/);
    return lines.slice(Math.max(0, lines.length - maxLines)).join("\n");
  } catch {
    return "";
  }
}
function createSettingsHandler(deps) {
  return async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const path = url.pathname;
    const method = req.method ?? "GET";
    try {
      if (path === `${ROUTE_PREFIX}/state`) {
        if (method !== "GET") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 GET\u3002");
        return sendJson(res, 200, { ok: true, state: buildState(deps) });
      }
      if (path === `${ROUTE_PREFIX}/models`) {
        if (method !== "GET") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 GET\u3002");
        const providers = await deps.llm.providers();
        return sendJson(res, 200, { ok: true, providers, defaults: deps.llm.defaults() });
      }
      if (path === `${ROUTE_PREFIX}/settings`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        const body = await readJsonBody(req);
        const patch = body?.patch;
        if (typeof patch !== "object" || patch === null || Array.isArray(patch)) {
          return fail(res, 400, "bad-request", '\u8BF7\u6C42\u4F53\u5FC5\u987B\u662F { "patch": { ... } }\u3002');
        }
        const next = deps.settings.patch(patch);
        deps.onSettingsSaved(next);
        deps.logger.info("settings saved from the settings page");
        return sendJson(res, 200, { ok: true, state: buildState(deps) });
      }
      if (path === `${ROUTE_PREFIX}/test`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        const body = await readJsonBody(req);
        const provider = typeof body?.provider === "string" ? body.provider : "";
        const model = typeof body?.model === "string" ? body.model : "";
        const sample = typeof body?.text === "string" && body.text.trim() !== "" ? body.text : PREVIEW_TEXT;
        const settings = deps.settings.get();
        const controller = new AbortController();
        res.on("close", () => controller.abort());
        const timeout = setTimeout(() => controller.abort(), 9e4);
        timeout.unref?.();
        try {
          const text2 = await deps.llm.complete(sample, settings, provider, model, controller.signal);
          return sendJson(res, 200, { ok: true, text: text2, provider: provider || settings.model.provider, model: model || settings.model.model });
        } finally {
          clearTimeout(timeout);
        }
      }
      if (path === `${ROUTE_PREFIX}/helper/restart`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        await deps.helper.restart();
        return sendJson(res, 200, { ok: true, state: buildState(deps) });
      }
      if (path === `${ROUTE_PREFIX}/helper/open-permissions`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        try {
          await deps.openPermissions();
        } catch (error) {
          return fail(res, 409, "open-permissions-failed", error instanceof Error ? error.message : "\u65E0\u6CD5\u6253\u5F00\u7CFB\u7EDF\u8BBE\u7F6E\u3002");
        }
        return sendJson(res, 200, { ok: true });
      }
      if (path === `${ROUTE_PREFIX}/helper/open-input-monitoring`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        try {
          await deps.openInputMonitoring();
        } catch (error) {
          return fail(res, 409, "open-input-monitoring-failed", error instanceof Error ? error.message : "\u65E0\u6CD5\u6253\u5F00\u8F93\u5165\u76D1\u63A7\u8BBE\u7F6E\u3002");
        }
        return sendJson(res, 200, { ok: true });
      }
      if (path === `${ROUTE_PREFIX}/helper/request-accessibility`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        try {
          deps.helper.requestAccessibility();
        } catch (error) {
          return fail(res, 409, "request-accessibility-failed", error instanceof Error ? error.message : "\u65E0\u6CD5\u8BF7\u6C42\u8F85\u52A9\u529F\u80FD\u6388\u6743\u3002");
        }
        return sendJson(res, 200, { ok: true });
      }
      if (path === `${ROUTE_PREFIX}/helper/preview`) {
        if (method !== "POST") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 POST\u3002");
        const body = await readJsonBody(req);
        const sample = typeof body?.text === "string" && body.text.trim() !== "" ? body.text : PREVIEW_TEXT;
        try {
          deps.helper.preview(sample);
        } catch (error) {
          return fail(res, 409, "helper-not-running", error instanceof Error ? error.message : "\u52A9\u624B\u8FDB\u7A0B\u672A\u5728\u8FD0\u884C\u3002");
        }
        return sendJson(res, 200, { ok: true });
      }
      if (path === `${ROUTE_PREFIX}/logs`) {
        if (method !== "GET") return fail(res, 405, "method-not-allowed", "\u8BE5\u8DEF\u7531\u53EA\u652F\u6301 GET\u3002");
        const requested = Number(url.searchParams.get("lines") ?? "200");
        const lines = Number.isFinite(requested) ? Math.min(1e3, Math.max(20, Math.trunc(requested))) : 200;
        const helperText = tailFile(deps.logPath, lines);
        const pluginText = tailFile(deps.pluginLogPath, Math.max(20, Math.trunc(lines / 2)));
        const text2 = `===== plugin.log =====
${pluginText}

===== helper.log =====
${helperText}`;
        return sendJson(res, 200, { ok: true, path: deps.logPath, text: text2 });
      }
      return fail(res, 404, "unknown-route", `\u672A\u77E5\u8DEF\u7531 ${path}`);
    } catch (error) {
      deps.logger.error(`settings route failed: ${path}: ${error instanceof Error ? error.message : String(error)}`);
      if (!res.headersSent) return fail(res, 500, "internal", error instanceof Error ? error.message : "\u5185\u90E8\u9519\u8BEF\u3002");
    }
  };
}
var ActionServer = class {
  /**
   * @param deps - plugin instance state.
   */
  constructor(deps) {
    this.deps = deps;
  }
  deps;
  /** Random bearer token regenerated on every plugin start. */
  token = randomBytes(32).toString("hex");
  server;
  port = 0;
  closed = false;
  /** Endpoint descriptor for the helper config, once listening. */
  get endpoint() {
    if (this.server === void 0 || this.port === 0) return void 0;
    return { url: `http://127.0.0.1:${String(this.port)}`, token: this.token };
  }
  /** Bind an ephemeral loopback port. */
  async start() {
    if (this.server !== void 0 || this.closed) return;
    const server = createServer((req, res) => {
      void this.handle(req, res);
    });
    server.on("error", (error) => {
      this.deps.logger.error(`action server error: ${error.message}`);
    });
    await new Promise((resolveListen, rejectListen) => {
      server.once("error", rejectListen);
      server.listen(0, "127.0.0.1", () => {
        server.off("error", rejectListen);
        resolveListen();
      });
    });
    const address = server.address();
    this.port = typeof address === "object" && address !== null ? address.port : 0;
    this.server = server;
    this.deps.logger.info(`action server listening on 127.0.0.1:${String(this.port)}`);
    if (this.closed) await this.close();
  }
  /** Close the server and drop every in-flight request. */
  async close() {
    this.closed = true;
    const server = this.server;
    this.server = void 0;
    this.port = 0;
    if (server === void 0) return;
    await new Promise((resolveClose) => {
      server.close(() => {
        resolveClose();
      });
      server.closeAllConnections();
    });
  }
  /** Route one helper request. */
  async handle(req, res) {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    try {
      if (url.pathname === "/v1/health" && req.method === "GET") {
        return sendJson(res, 200, { ok: true });
      }
      if (!tokenMatches(req.headers.authorization, this.token)) {
        return fail(res, 401, "unauthorized", "\u52A9\u624B token \u65E0\u6548\u3002");
      }
      if (url.pathname === "/v1/status" && req.method === "POST") {
        const body = await readJsonBody(req);
        const permissions = body?.permissions;
        const accessibility = permissions?.accessibility;
        if (typeof accessibility === "boolean") this.deps.helper.setAccessibility(accessibility);
        if (typeof permissions?.inputMonitoring === "boolean") {
          this.deps.helper.setInputMonitoring(permissions.inputMonitoring);
        }
        if (permissions?.scope === "none" || permissions?.scope === "some" || permissions?.scope === "all") {
          this.deps.helper.setPermissionScope(permissions.scope);
        }
        if (body?.state === "ready" && process.platform === "darwin" && typeof accessibility !== "boolean") {
          this.deps.helper.setAccessibility(true);
        }
        if (body?.state === "ready") this.deps.helper.markReady();
        else if (body?.state === "error") this.deps.helper.markError(typeof body.message === "string" ? body.message : "\u52A9\u624B\u62A5\u544A\u9519\u8BEF\u3002");
        return sendJson(res, 200, { ok: true });
      }
      if (url.pathname === "/v1/log" && req.method === "POST") {
        const body = await readJsonBody(req);
        const level = body?.level === "error" || body?.level === "warn" || body?.level === "debug" ? body.level : "info";
        this.deps.logger.log(level, `[helper] ${typeof body?.message === "string" ? body.message : ""}`);
        return sendJson(res, 200, { ok: true });
      }
      if (url.pathname === "/v1/action" && req.method === "POST") {
        return await this.streamAction(req, res);
      }
      return fail(res, 404, "unknown-route", `\u672A\u77E5\u8DEF\u7531 ${url.pathname}`);
    } catch (error) {
      this.deps.logger.error(`action server request failed: ${error instanceof Error ? error.message : String(error)}`);
      if (!res.headersSent) fail(res, 500, "internal", error instanceof Error ? error.message : "\u5185\u90E8\u9519\u8BEF\u3002");
      else res.end();
    }
  }
  /** Stream one action's model output as server-sent events. */
  async streamAction(req, res) {
    const body = await readJsonBody(req);
    const actionId = typeof body?.actionId === "string" ? body.actionId : "";
    const text2 = typeof body?.text === "string" ? body.text : "";
    if (actionId === "" || text2.trim() === "") {
      return fail(res, 400, "bad-request", "\u7F3A\u5C11 actionId \u6216 text\u3002");
    }
    if (text2.length > MAX_SELECTION_CHARS) {
      return fail(res, 413, "too-long", `\u9009\u4E2D\u6587\u672C\u8D85\u8FC7 ${String(MAX_SELECTION_CHARS)} \u5B57\u4E0A\u9650\u3002`);
    }
    const settings = this.deps.settings.get();
    const action = settings.actions.find((entry) => entry.id === actionId);
    if (action === void 0) {
      return fail(res, 404, "unknown-action", `\u52A8\u4F5C ${actionId} \u4E0D\u5B58\u5728\u3002`);
    }
    if (action.kind !== "llm") {
      return fail(res, 400, "local-action", `\u52A8\u4F5C ${actionId} \u5728\u52A9\u624B\u7AEF\u672C\u5730\u6267\u884C\uFF0C\u4E0D\u9700\u8981\u6A21\u578B\u3002`);
    }
    const controller = new AbortController();
    const abort = () => controller.abort();
    res.on("close", abort);
    req.on("close", abort);
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      Connection: "keep-alive"
    });
    res.flushHeaders?.();
    try {
      const label = settings.language.ui === "en" ? action.labelEn || action.labelZh : action.labelZh || action.labelEn;
      await writeEvent(res, "meta", {
        provider: "",
        model: "",
        label,
        requestId: typeof body?.requestId === "string" ? body.requestId : ""
      });
      let provider = "";
      let model = "";
      for await (const chunk of this.deps.llm.runAction(action, text2, settings, controller.signal)) {
        if (controller.signal.aborted) break;
        if (chunk.type === "meta") {
          provider = chunk.provider;
          model = chunk.model;
          await writeEvent(res, "meta", { provider, model, label });
          continue;
        }
        if (chunk.type === "delta") {
          await writeEvent(res, "delta", { text: chunk.text });
          continue;
        }
        await writeEvent(res, "done", { reason: chunk.reason });
        res.end();
        return;
      }
      if (!res.writableEnded) {
        await writeEvent(res, "done", { reason: "aborted" });
        res.end();
      }
    } catch (error) {
      const code = error.code;
      const message = error instanceof Error ? error.message : "\u6A21\u578B\u8C03\u7528\u5931\u8D25\u3002";
      this.deps.logger.error(`action ${actionId} failed: ${message}`);
      if (!res.writableEnded) {
        try {
          await writeEvent(res, "error", { code: typeof code === "string" ? code : "llm-failed", message });
        } catch {
        }
        res.end();
      }
    }
  }
};
function settingsRoutePaths() {
  return [
    `${ROUTE_PREFIX}/state`,
    `${ROUTE_PREFIX}/settings`,
    `${ROUTE_PREFIX}/models`,
    `${ROUTE_PREFIX}/test`,
    `${ROUTE_PREFIX}/helper/restart`,
    `${ROUTE_PREFIX}/helper/open-permissions`,
    `${ROUTE_PREFIX}/helper/open-input-monitoring`,
    `${ROUTE_PREFIX}/helper/request-accessibility`,
    `${ROUTE_PREFIX}/helper/preview`,
    `${ROUTE_PREFIX}/logs`
  ];
}

// src/log.ts
import { appendFileSync, existsSync as existsSync4, mkdirSync as mkdirSync3, renameSync as renameSync3, statSync as statSync2 } from "node:fs";
import { join as join3 } from "node:path";
var MAX_BYTES = 1024 * 1024;
var LEVELS = ["error", "warn", "info", "debug"];
var PluginLogger = class {
  file;
  level;
  host;
  /**
   * @param dataDir - plugin data directory; created when missing.
   * @param level - minimum level to write.
   * @param host - optional DSH host logger to mirror into.
   */
  constructor(dataDir, level = "info", host) {
    mkdirSync3(dataDir, { recursive: true });
    this.file = join3(dataDir, "plugin.log");
    this.level = level;
    this.host = host;
  }
  /** Change the minimum level at runtime (settings edits apply immediately). */
  setLevel(level) {
    this.level = level;
  }
  /** Absolute path of the log file. */
  get path() {
    return this.file;
  }
  /** Write one line. Never throws: logging failure must not break the feature. */
  log(level, message) {
    if (LEVELS.indexOf(level) > LEVELS.indexOf(this.level)) return;
    const line = `${(/* @__PURE__ */ new Date()).toISOString()} [${level}] ${message}
`;
    try {
      if (existsSync4(this.file) && statSync2(this.file).size > MAX_BYTES) renameSync3(this.file, `${this.file}.1`);
      appendFileSync(this.file, line, "utf8");
    } catch {
    }
    try {
      const mirror = this.host;
      if (mirror !== void 0) {
        if (level === "error") mirror.error(message);
        else if (level === "warn") mirror.warn(message);
        else if (level === "debug") mirror.debug(message);
        else mirror.info(message);
      }
    } catch {
    }
  }
  error(message) {
    this.log("error", message);
  }
  warn(message) {
    this.log("warn", message);
  }
  info(message) {
    this.log("info", message);
  }
  debug(message) {
    this.log("debug", message);
  }
};

// src/index.ts
var name = "selection-assistant";
var inject = [];
function resolveDshHome() {
  const fromEnv = process.env.DSH_HOME?.trim();
  if (fromEnv !== void 0 && fromEnv !== "") return fromEnv;
  return join4(homedir(), ".dsh");
}
function readService(ctx, key) {
  try {
    return ctx.get?.(key);
  } catch {
    return void 0;
  }
}
function apply(rawCtx, config = {}) {
  const ctx = rawCtx ?? {};
  const dataDir = config.dataDir?.trim() ?? "";
  const resolvedDataDir = dataDir !== "" ? dataDir : join4(resolveDshHome(), "selection-assistant");
  let hostLogger;
  try {
    hostLogger = ctx.logger?.("selection-assistant");
  } catch {
    hostLogger = void 0;
  }
  const settings = new SettingsStore(resolvedDataDir);
  const logger = new PluginLogger(resolvedDataDir, settings.get().advanced.logLevel, hostLogger);
  logger.info(`selection-assistant ${BUNDLE_VERSION} loading (dataDir=${resolvedDataDir}, platform=${process.platform})`);
  const llm = new LlmBridge(
    () => readService(ctx, "llm"),
    () => readService(ctx, "agentDefaultModel")
  );
  let actionServer;
  let helperManager;
  const deps = {
    dataDir: resolvedDataDir,
    logPath: join4(resolvedDataDir, "helper.log"),
    pluginLogPath: logger.path,
    version: BUNDLE_VERSION,
    settings,
    llm,
    helper: void 0,
    logger,
    helperPath: () => helperManager?.executablePath ?? "",
    helperKind: () => helperManager?.kind ?? "none",
    platformSupported: () => helperManager?.kind !== "none" && (helperManager?.scriptPresent ?? false),
    platformReason: () => {
      if (helperManager?.kind === "powershell") {
        if (helperManager.scriptPresent !== true) return "\u63D2\u4EF6\u5305\u5185\u7F3A\u5C11 helper/SelectionAssistant.ps1\u3002";
        return "";
      }
      if (helperManager?.kind === "swift") {
        if (helperManager.scriptPresent !== true) return "\u63D2\u4EF6\u5305\u5185\u7F3A\u5C11 helper/macos/Sources\u3002";
        return "";
      }
      return "\u5212\u8BCD\u52A9\u624B\u652F\u6301 Windows 10/11 \u4E0E macOS 13.1 \u53CA\u4EE5\u4E0A\u3002";
    },
    openPermissions: () => openAccessibilitySettings(),
    openInputMonitoring: () => openInputMonitoringSettings(),
    onSettingsSaved: (next) => {
      logger.setLevel(next.advanced.logLevel);
      llm.invalidate();
      helperManager?.applySettings();
    }
  };
  actionServer = new ActionServer(deps);
  helperManager = new HelperManager({
    dataDir: resolvedDataDir,
    logPath: deps.logPath,
    logger,
    getSettings: () => settings.get(),
    getSubprocess: () => readService(ctx, "subprocess"),
    getEndpoint: () => actionServer?.endpoint,
    helperPathOverride: config.helperPath ?? config.pwshPath,
    onStatusChange: (status) => {
      if (status.status === "error" && status.lastError !== void 0) logger.warn(`helper status error: ${status.lastError}`);
    }
  });
  deps.helper = helperManager;
  let disposed = false;
  const start = async () => {
    try {
      await actionServer?.start();
    } catch (error) {
      logger.error(`action server failed to start: ${error instanceof Error ? error.message : String(error)}`);
    }
    if (disposed) return;
    try {
      await helperManager?.start();
    } catch (error) {
      logger.error(`helper failed to start: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  try {
    ctx.inject?.(["webServer"], (scoped) => {
      const webServer = readService(scoped, "webServer") ?? scoped.webServer;
      if (webServer === void 0) {
        logger.warn("webServer service is unavailable: the settings page cannot reach the host");
        return;
      }
      const handler = createSettingsHandler(deps);
      const register = () => webServer.register({ kind: "prefix", path: ROUTE_PREFIX, handler });
      const effect = scoped.effect ?? ctx.effect;
      if (effect !== void 0) effect(register, "selection-assistant: settings routes");
      else register();
    });
  } catch (error) {
    logger.error(`cannot register settings routes: ${error instanceof Error ? error.message : String(error)}`);
  }
  const lifecycle = () => {
    void start();
    return () => {
      disposed = true;
      void helperManager?.dispose();
      void actionServer?.close();
      logger.info("selection-assistant unloaded");
    };
  };
  if (ctx.effect !== void 0) ctx.effect(lifecycle, "selection-assistant: helper lifecycle");
  else lifecycle();
}
export {
  ActionServer,
  BUNDLE_VERSION,
  HelperManager,
  LlmBridge,
  PREVIEW_TEXT,
  PluginLogger,
  ROUTE_PREFIX,
  SettingsStore,
  apply,
  buildActionPrompt,
  buildState,
  createDefaultSettings,
  createSettingsHandler,
  helperKindForPlatform,
  inject,
  interpretChunk,
  mergePatch,
  name,
  openAccessibilitySettings,
  openInputMonitoringSettings,
  sanitizeSettings,
  settingsRoutePaths,
  toLlmError
};
//# sourceMappingURL=index.js.map
