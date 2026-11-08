// dsh-keyboard-shortcuts — browser half (module-loader bundle)
//
// The chords the host does NOT already ship, with a Settings page for
// rebinding them (⌘ on macOS, Ctrl on Windows/Linux, except where noted):
//   Toggle plan mode              Shift + Tab
//   Select conversation model     Ctrl + M   (Control on both platforms)
//   Select workspace              Ctrl + J   (Control on both platforms)
//   Previous / next task          ⌘/Ctrl + [  /  ]
//   Mention file in chat          ⌥⌘/Alt+Ctrl + I
//
// `@deepseek-ai/dsh-client-shortcuts` + `dsh-client-ui-shortcuts` own every
// app-level command the host ships (open settings, new conversation, search,
// add workspace, open locally, both sidebars, the file area and the terminal),
// so this plugin deliberately does not re-implement any of them — a second
// copy would only shadow the host's own editing page.
//
// What remains here is the whole catalog for the commands above, the
// persistence and the settings page. Plugins whose shortcuts are inherently
// contextual (files navigator, git manager, database) contribute their
// commands at runtime through `window.__dshKeyboardShortcuts.register(...)` and
// keep matching events inside their own handlers via `match(id, event)` — see
// `apply`.

window.__ModuleLoader__.load({
  id: "dsh-keyboard-shortcuts",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;

    let React = require("react");
    if (React === null || typeof React !== "object") throw new Error("dsh-keyboard-shortcuts: react is unavailable");
    if (React.useState === undefined && React.default !== undefined && typeof React.default === "object") React = React.default;

    const KEYS_KEY = "dsh.keyboard-shortcuts.keys";
    const PLUGIN = "dsh-keyboard-shortcuts";

    // The settings table is grouped, and this is the single source of order:
    // the groups the host does not cover itself, then the ones contributed by
    // other plugins. Read it top to bottom and the page is already sorted the
    // way it renders; a group with no live command renders no heading.
    const GROUPS = [
      { id: "session", labelKey: "group.session" },
      { id: "workspace", labelKey: "group.workspace" },
      { id: "files", labelKey: "group.files" },
      { id: "editor", labelKey: "group.editor" },
      { id: "git", labelKey: "group.git" },
      { id: "database", labelKey: "group.database" }
    ];

    // Commands this plugin implements itself, in display order. Commands owned by
    // other plugins are appended at runtime (see `registerCommands`) and carry
    // their own group + default binding, so a plugin can be installed or removed
    // without this list changing.
    const BASE_COMMANDS = [
      { id: "enterPlanMode", group: "session" },
      { id: "selectModel", group: "session" },
      { id: "prevTask", group: "session" },
      { id: "nextTask", group: "session" },
      { id: "selectWorkspace", group: "workspace" },
      { id: "mentionFile", group: "workspace" }
    ];

    const chord = (mods) => ({
      ctrl: !!mods.ctrl,
      alt: !!mods.alt,
      shift: !!mods.shift,
      meta: !!mods.meta,
      code: mods.code
    });

    const WIN_DEFAULTS = {
      enterPlanMode: chord({ shift: true, code: "Tab" }),
      // Control on both platforms: ⌘M is macOS "minimize window" and never arrives.
      selectModel: chord({ ctrl: true, code: "KeyM" }),
      // Control on both platforms, same reason as Ctrl+M: a ⌘ chord is often eaten
      // by the browser before the page sees it. Ctrl+J is still Chrome's downloads
      // chord, so a browser that claims it never delivers the key — rebind then.
      selectWorkspace: chord({ ctrl: true, code: "KeyJ" }),
      prevTask: chord({ ctrl: true, code: "BracketLeft" }),
      nextTask: chord({ ctrl: true, code: "BracketRight" }),
      mentionFile: chord({ ctrl: true, alt: true, code: "KeyI" })
    };
    const MAC_DEFAULTS = {
      enterPlanMode: chord({ shift: true, code: "Tab" }),
      selectModel: chord({ ctrl: true, code: "KeyM" }),
      selectWorkspace: chord({ ctrl: true, code: "KeyJ" }),
      prevTask: chord({ meta: true, code: "BracketLeft" }),
      nextTask: chord({ meta: true, code: "BracketRight" }),
      mentionFile: chord({ meta: true, alt: true, code: "KeyI" })
    };

    const detectMac = () => {
      try {
        if (window.navigator.userAgentData !== undefined && window.navigator.userAgentData.platform === "macOS") return true;
      } catch {}
      try { return /Macintosh|Mac OS X/i.test(window.navigator.userAgent); } catch {}
      return false;
    };
    const IS_MAC = detectMac();
    const PLATFORM_DEFAULTS = IS_MAC ? MAC_DEFAULTS : WIN_DEFAULTS;

    const I18N = {
      zh: {
        nav: "快捷键",
        overlayLabel: "快捷键浮层",
        colCommand: "命令",
        colBinding: "按键绑定",
        colAction: "操作",
        "group.session": "对话与会话",
        "group.workspace": "工作区",
        "group.files": "文件导航",
        "group.editor": "代码编辑器",
        "group.git": "Git",
        "group.database": "数据库",
        groupOther: "其它插件",
        hint: "点击按键绑定以重新录制，删除后该命令不再响应快捷键。打开设置、新建对话、搜索、侧栏与终端等应用级快捷键已由 DSH 内置的「快捷键」页面接管，这里只列出其未提供的命令。",
        resetAll: "恢复全部默认",
        recording: "按下快捷键…",
        unbound: "未绑定",
        record: "点击录制快捷键",
        clearBinding: "清除快捷键",
        conflict: "与「{name}」冲突",
        recordingBare: "请加上 Ctrl/⌘/Alt 修饰键：无修饰的普通按键会吃掉打字",
        recordingReserved: "该组合被浏览器保留（如 Ctrl+W/T/N/L），请换一个",
        "label.enterPlanMode": "切换计划模式",
        "label.selectModel": "选择会话模型",
        "label.selectWorkspace": "选择工作区",
        "label.prevTask": "上一个任务",
        "label.nextTask": "下一个任务",
        "label.mentionFile": "@ 当前文件到对话",
        "toast.mentionFile": "已 @ 到输入框",
        "toast.mentionFileMissing": "没有可引用的文件",
        "toast.modelNoSession": "没有可选择模型的会话",
        "toast.modelUnavailable": "当前会话不能选择模型",
        "toast.modelFail": "打开模型选择失败：{message}",
        "toast.workspaceNoSession": "没有可选择工作区的会话",
        "toast.workspaceFail": "打开工作区选择失败：{message}",
        "workspace.defaultName": "默认工作区",
        "workspace.searchPlaceholder": "搜索工作区…",
        "workspace.searchEmpty": "没有可选择的工作区",
        "workspace.searchNoResults": "没有匹配的工作区",
        "toast.planOn": "已进入计划模式",
        "toast.planOff": "已退出计划模式",
        "toast.planQueued": "正在进入计划模式，下一步生效",
        "toast.planLeaveQueued": "正在退出计划模式，下一步生效",
        "toast.planCancelled": "已取消进入计划模式",
        "toast.planAlreadyOff": "计划模式已经关闭",
        "toast.planNoSession": "没有可切换计划模式的会话",
        "toast.planUnavailable": "当前会话不能切换计划模式",
        "toast.planFail": "切换计划模式失败：{message}",
        "toast.prevTask": "上一个任务：{title}",
        "toast.nextTask": "下一个任务：{title}",
        "toast.noSessions": "没有可切换的任务"
      },
      en: {
        nav: "Shortcuts",
        overlayLabel: "Keyboard shortcuts overlay",
        colCommand: "Command",
        colBinding: "Keybinding",
        colAction: "Action",
        "group.session": "Conversations",
        "group.workspace": "Workspace",
        "group.files": "File navigator",
        "group.editor": "Code editor",
        "group.git": "Git",
        "group.database": "Database",
        groupOther: "Other plugins",
        hint: "Click a keybinding to re-record it. Delete unbinds the command. The host's own Shortcuts page already owns the app-level chords (settings, new conversation, search, sidebars, file area, terminal), so only the commands it does not provide are listed here.",
        resetAll: "Reset all to defaults",
        recording: "Press a shortcut…",
        unbound: "Unbound",
        record: "Click to record a shortcut",
        clearBinding: "Clear shortcut",
        conflict: "Conflicts with “{name}”",
        recordingBare: "Add a Ctrl/⌘/Alt modifier: an unmodified key would swallow typing",
        recordingReserved: "That chord is reserved by the browser (Ctrl+W/T/N/L etc.); pick another",
        "label.enterPlanMode": "Toggle plan mode",
        "label.selectModel": "Select conversation model",
        "label.selectWorkspace": "Select workspace",
        "label.prevTask": "Previous task",
        "label.nextTask": "Next task",
        "label.mentionFile": "Mention file in chat",
        "toast.mentionFile": "Mentioned in the composer",
        "toast.mentionFileMissing": "No file to mention",
        "toast.modelNoSession": "No conversation to select a model for",
        "toast.modelUnavailable": "This conversation cannot select a model",
        "toast.modelFail": "Failed to open model selection: {message}",
        "toast.workspaceNoSession": "No conversation to select a workspace from",
        "toast.workspaceFail": "Failed to open workspace selection: {message}",
        "workspace.defaultName": "Default workspace",
        "workspace.searchPlaceholder": "Search workspaces…",
        "workspace.searchEmpty": "No workspaces to select",
        "workspace.searchNoResults": "No matching workspaces.",
        "toast.planOn": "Plan mode on",
        "toast.planOff": "Plan mode off",
        "toast.planQueued": "Entering plan mode; it applies on the next step",
        "toast.planLeaveQueued": "Leaving plan mode; it applies on the next step",
        "toast.planCancelled": "Plan mode entry cancelled",
        "toast.planAlreadyOff": "Plan mode is already off",
        "toast.planNoSession": "No conversation to toggle plan mode",
        "toast.planUnavailable": "This conversation cannot toggle plan mode",
        "toast.planFail": "Failed to toggle plan mode: {message}",
        "toast.prevTask": "Previous task: {title}",
        "toast.nextTask": "Next task: {title}",
        "toast.noSessions": "No tasks to switch"
      }
    };

    const CSS = [
      ".dks-table{width:100%;border-collapse:collapse;color:var(--dsw-alias-label-primary);font-size:13px}",
      ".dks-table th{font-weight:500;color:var(--dsw-alias-label-tertiary);text-align:left;padding:10px 12px;border-bottom:1px solid var(--dsw-alias-border-l4)}",
      ".dks-table td{padding:11px 12px;border-bottom:1px solid var(--dsw-alias-border-l3);vertical-align:middle}",
      ".dks-table tr:hover td{background:var(--dsw-alias-interactive-bg-hover)}",
      ".dks-table tr.dks-active td{background:var(--dsw-alias-interactive-bg-hover)}",
      ".dks-table tr.dks-group td{padding:16px 12px 6px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary);border-bottom:1px solid var(--dsw-alias-border-l4);background:transparent}",
      ".dks-table tr.dks-group:hover td{background:transparent}",
      ".dks-cmd{font-weight:500}",
      ".dks-keys{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-height:28px}",
      ".dks-cap{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 7px;border-radius:6px;background:var(--dsw-alias-bg-module-platform,#eef3f8);color:var(--dsw-alias-label-secondary);font-size:12px;font-family:ui-sans-serif,system-ui,sans-serif;line-height:1;border:1px solid transparent}",
      ".dks-bind{appearance:none;background:transparent;border:0;padding:0;cursor:pointer;display:flex;align-items:center;gap:6px;min-height:28px;color:inherit}",
      ".dks-bind:focus-visible{outline:2px solid var(--dsw-alias-link,#3d6fd9);outline-offset:2px;border-radius:6px}",
      ".dks-unbound{color:var(--dsw-alias-label-tertiary);font-size:12px}",
      ".dks-recording{color:var(--dsw-alias-link,#3d6fd9);font-size:12px}",
      ".dks-conflict{color:var(--dsw-alias-state-error-primary,#c45);font-size:11px;margin-top:4px}",
      ".dks-iconbtn{appearance:none;background:transparent;border:0;width:28px;height:28px;border-radius:6px;color:var(--dsw-alias-label-tertiary);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}",
      ".dks-iconbtn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}",
      ".dks-footer{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-top:14px}",
      ".dks-hint{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:1.5;flex:1}",
      ".dks-reset{appearance:none;border:1px solid var(--dsw-alias-border-l3);background:transparent;color:var(--dsw-alias-label-secondary);border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer}",
      ".dks-reset:hover{background:var(--dsw-alias-interactive-bg-hover)}",
      ".dks-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:80;padding:8px 14px;border-radius:10px;background:var(--dsw-alias-toast-bg,rgba(20,24,30,.92));color:var(--dsw-alias-label-primary-foreground,#fff);font-size:13px;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,.18)}",
      ".dks-toast.dks-warn{background:var(--dsw-alias-state-warn-primary,#8a5a12)}"
    ].join("\n");

    const cloneSpec = (spec) => {
      if (spec === null || spec === undefined) return null;
      return { ctrl: !!spec.ctrl, alt: !!spec.alt, shift: !!spec.shift, meta: !!spec.meta, code: spec.code };
    };
    const sameSpec = (a, b) => {
      if (a === null && b === null) return true;
      if (a === null || b === null) return false;
      return !!a.ctrl === !!b.ctrl && !!a.alt === !!b.alt && !!a.shift === !!b.shift && !!a.meta === !!b.meta && a.code === b.code;
    };

    const codeLabelOf = (code) => {
      if (code === "Comma") return ",";
      if (code === "Period") return ".";
      if (code === "Slash") return "/";
      if (code === "Backquote") return "`";
      if (code === "Minus") return "-";
      if (code === "Equal") return "=";
      if (code === "BracketLeft") return "[";
      if (code === "BracketRight") return "]";
      if (code === "Backslash" || code === "IntlBackslash") return "\\";
      if (code === "Semicolon") return ";";
      if (code === "Quote") return "'";
      if (code === "Escape") return "Esc";
      if (code === "Enter") return "Enter";
      if (code === "Space") return "Space";
      if (code === "Tab") return "Tab";
      if (code === "Backspace") return "⌫";
      if (code === "Delete") return "Del";
      if (code === "ArrowUp") return "↑";
      if (code === "ArrowDown") return "↓";
      if (code === "ArrowLeft") return "←";
      if (code === "ArrowRight") return "→";
      if (typeof code === "string" && code.indexOf("Key") === 0) return code.slice(3);
      if (typeof code === "string" && code.indexOf("Digit") === 0) return code.slice(5);
      if (typeof code === "string" && code.indexOf("Numpad") === 0) return code.slice(6);
      return code;
    };

    const specParts = (spec) => {
      if (spec === null || spec === undefined) return [];
      const parts = [];
      if (IS_MAC) {
        if (spec.ctrl) parts.push("⌃");
        if (spec.alt) parts.push("⌥");
        if (spec.shift) parts.push("⇧");
        if (spec.meta) parts.push("⌘");
      } else {
        if (spec.ctrl) parts.push("Ctrl");
        if (spec.alt) parts.push("Alt");
        if (spec.shift) parts.push("⇧");
        if (spec.meta) parts.push("Win");
      }
      if (spec.code) parts.push(codeLabelOf(spec.code));
      return parts;
    };

    const matchEvent = (spec, event) => {
      if (spec === null || spec === undefined) return false;
      if (!!spec.ctrl !== !!event.ctrlKey) return false;
      if (!!spec.alt !== !!event.altKey) return false;
      if (!!spec.shift !== !!event.shiftKey) return false;
      if (!!spec.meta !== !!event.metaKey) return false;
      return spec.code === event.code;
    };

    const isNineEvent = (event) => event.code === "Digit9" || event.code === "Numpad9" || event.key === "9";

    // ⌘9 and Ctrl+9 are the browser's "last tab" shortcut, so the page often
    // never receives that exact chord. A default Digit9 binding still accepts
    // the other of Ctrl/⌘, which is what actually arrives.
    const matchSpec = (spec, event) => {
      if (matchEvent(spec, event)) return true;
      if (spec === null || spec === undefined) return false;
      if (spec.code !== "Digit9" && spec.code !== "Numpad9") return false;
      if (spec.alt || spec.shift || event.altKey || event.shiftKey) return false;
      if (!!spec.ctrl === !!spec.meta) return false;
      if (event.metaKey === event.ctrlKey) return false;
      return isNineEvent(event);
    };

    const eventToSpec = (event) => ({
      ctrl: !!event.ctrlKey,
      alt: !!event.altKey,
      shift: !!event.shiftKey,
      meta: !!event.metaKey,
      code: event.code
    });

    // Whether a keystroke is being delivered to a surface that owns text entry.
    const isTextEntryTarget = (target) => {
      if (target === null || target === undefined) return false;
      if (target.isContentEditable === true) return true;
      const tag = typeof target.tagName === "string" ? target.tagName.toUpperCase() : "";
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return true;
      return false;
    };

    // Surfaces that already spend Shift+Tab on their own focus movement: a list
    // editor outdents, a menu goes back a pane, a dialog cycles controls.
    const FOREIGN_TAB_SURFACES = "li, [role=\"menu\"], [role=\"listbox\"], [role=\"dialog\"]";

    // Keydown targets inside the composer are often a text node, which has no
    // closest(). Climb to an Element before asking where the key landed.
    const elementOf = (target) => {
      if (target instanceof Element) return target;
      if (target !== null && target !== undefined && target.parentElement instanceof Element) return target.parentElement;
      try {
        const active = document.activeElement;
        return active instanceof Element ? active : null;
      } catch {
        return null;
      }
    };

    // Shift+Tab is also the browser's focus-move chord. The composer always owns
    // it, even when an ancestor is a list or a portaled dialog, and so does any
    // focus that is not already inside one of those surfaces or a text field.
    const claimsPlanChord = (target) => {
      const el = elementOf(target);
      if (el === null) return true;
      try {
        if (el.closest("[data-composer-input], [data-composer-card]") !== null) return true;
        if (el.closest(FOREIGN_TAB_SURFACES) !== null) return false;
        return !isTextEntryTarget(el);
      } catch {
        return false;
      }
    };

    // The default plan chord, as opposed to a user-rebound one. Only this spelling
    // has to yield to focus movement; any other binding is an ordinary app chord.
    const isBareShiftTab = (spec) => (
      spec !== null && spec !== undefined &&
      spec.code === "Tab" && !!spec.shift && !spec.ctrl && !spec.alt && !spec.meta
    );

    const isModifierCode = (code) => (
      code === "ShiftLeft" || code === "ShiftRight" ||
      code === "ControlLeft" || code === "ControlRight" ||
      code === "AltLeft" || code === "AltRight" ||
      code === "MetaLeft" || code === "MetaRight"
    );

    // Chords the browser keeps for itself (close tab, new tab / window, address
    // bar): the page either never sees them or losing them breaks the browser.
    const RESERVED_WITH_MOD = new Set(["KeyW", "KeyT", "KeyN", "KeyL"]);

    // Whether a keystroke can be recorded as a binding: it needs a modifier
    // beyond Shift (an unmodified key is ordinary typing) and must not be one
    // of the browser's reserved Ctrl/⌘ chords.
    const recordableEvent = (event) => {
      if (typeof event.key === "string" && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        return "bare";
      }
      if ((event.ctrlKey || event.metaKey) && RESERVED_WITH_MOD.has(event.code)) return "reserved";
      return "";
    };

    const makeBus = (initial) => {
      let value = initial;
      const listeners = new Set();
      return {
        getSnapshot: () => value,
        set: (next) => {
          value = next;
          for (const fn of listeners) {
            try { fn(); } catch {}
          }
        },
        subscribe: (fn) => {
          listeners.add(fn);
          return () => { listeners.delete(fn); };
        }
      };
    };

    const readBindings = (commands) => {
      const base = {};
      for (const cmd of commands) base[cmd.id] = cloneSpec(cmd.default);
      try {
        const raw = window.localStorage.getItem(KEYS_KEY);
        if (raw === null || raw === "") return base;
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return base;
        for (const cmd of commands) {
          if (!(cmd.id in parsed)) continue;
          const v = parsed[cmd.id];
          if (v === null) { base[cmd.id] = null; continue; }
          if (v !== null && typeof v === "object" && typeof v.code === "string") {
            base[cmd.id] = {
              ctrl: !!v.ctrl,
              alt: !!v.alt,
              shift: !!v.shift,
              meta: !!v.meta,
              code: v.code
            };
          }
        }
      } catch {}
      return base;
    };

    // ---------------------------------------------------------------------
    // Command store
    //
    // One ordered catalog of every rebindable chord, and one binding table over
    // it. This plugin owns both; other plugins contribute their contextual
    // commands through `register` and only *read* back the binding they were
    // given — they keep first refusal on the key inside their own handler, so a
    // chord that only means something inside one plugin's surface never fires
    // while that panel is closed.
    //
    // The store lives at module scope rather than inside `apply` so a plugin
    // that loads before or after this one finds the bridge already usable:
    // registrations are buffered until the settings page and key handler exist.
    // ---------------------------------------------------------------------
    const createStore = () => {
      const listeners = new Set();
      const providers = new Map();
      let commands = [];
      let bindings = {};

      // Rank within a group: base commands keep the order they are declared in
      // (spaced by 10 so a contributed command can slot between two of them),
      // and anything a provider contributes without an explicit `order` lands
      // after them.
      const baseCommands = () => {
        const seen = {};
        return BASE_COMMANDS.map((cmd) => {
          const rank = (seen[cmd.group] = (seen[cmd.group] === undefined ? -1 : seen[cmd.group]) + 1);
          return {
            id: cmd.id,
            group: cmd.group,
            owner: PLUGIN,
            labelKey: "label." + cmd.id,
            order: rank * 10,
            default: cloneSpec(PLATFORM_DEFAULTS[cmd.id])
          };
        });
      };

      const rebuild = () => {
        const merged = baseCommands();
        for (const provider of providers.values()) {
          for (const cmd of provider.commands) {
            if (merged.some((row) => row.id === cmd.id)) continue;
            merged.push({
              id: cmd.id,
              group: cmd.group,
              owner: cmd.owner,
              labels: cmd.labels,
              label: cmd.label,
              labelKey: cmd.labelKey,
              order: typeof cmd.order === "number" ? cmd.order : 1000,
              global: cmd.global === true,
              default: cmd.default
            });
          }
        }
        commands = merged;
        // A newly registered command starts from its own default unless the
        // user already recorded one for it in a previous session.
        const saved = readBindings(commands);
        const next = {};
        for (const cmd of commands) {
          const kept = Object.prototype.hasOwnProperty.call(bindings, cmd.id) ? bindings[cmd.id] : saved[cmd.id];
          next[cmd.id] = kept === undefined ? cloneSpec(cmd.default) : kept;
        }
        bindings = next;
      };

      const notify = () => {
        for (const fn of listeners) {
          try { fn(); } catch {}
        }
      };

      const persist = () => {
        try { window.localStorage.setItem(KEYS_KEY, JSON.stringify(bindings)); } catch {}
      };

      // Display order is group-major, then the per-group rank. A provider that
      // names an unknown group is still shown, just after every known one.
      const sortCommands = (rows) => {
        const order = GROUPS.map((g) => g.id);
        return rows.slice().sort((a, b) => {
          const ga = order.indexOf(a.group);
          const gb = order.indexOf(b.group);
          const ra = ga < 0 ? order.length : ga;
          const rb = gb < 0 ? order.length : gb;
          if (ra !== rb) return ra - rb;
          return a.order - b.order;
        });
      };

      // Seed the catalog from the base commands so bindings exist before any
      // provider registers.
      rebuild();

      return {
        commands: () => sortCommands(commands),
        groups: () => GROUPS.slice(),
        all: () => bindings,
        get: (id) => bindings[id],
        set: (id, spec) => {
          bindings = { ...bindings, [id]: spec === null ? null : cloneSpec(spec) };
          persist();
          notify();
        },
        resetAll: () => {
          const fresh = {};
          for (const cmd of commands) fresh[cmd.id] = cloneSpec(cmd.default);
          bindings = fresh;
          persist();
          notify();
        },
        register: (provider) => {
          if (provider === null || typeof provider !== "object") return () => {};
          const owner = typeof provider.owner === "string" && provider.owner !== "" ? provider.owner : "anonymous";
          const list = Array.isArray(provider.commands) ? provider.commands : [];
          const normalized = [];
          for (const cmd of list) {
            if (cmd === null || typeof cmd !== "object") continue;
            if (typeof cmd.id !== "string" || cmd.id === "") continue;
            normalized.push({
              id: cmd.id,
              group: typeof cmd.group === "string" && cmd.group !== "" ? cmd.group : "general",
              owner: owner,
              // A contributing plugin is already localized, so it hands over both
              // renderings and the table picks the active one; `labelKey` is for
              // this plugin's own commands, whose copy lives in I18N below.
              labels: cmd.labels !== null && typeof cmd.labels === "object" ? cmd.labels : null,
              labelKey: typeof cmd.labelKey === "string" ? cmd.labelKey : "",
              label: typeof cmd.label === "string" ? cmd.label : cmd.id,
              order: typeof cmd.order === "number" ? cmd.order : undefined,
              global: cmd.global === true,
              default: cmd.default === undefined ? null : cloneSpec(cmd.default)
            });
          }
          if (normalized.length === 0) return () => {};
          providers.set(owner, { owner: owner, commands: normalized });
          rebuild();
          notify();
          return () => {
            if (providers.get(owner) === undefined) return;
            providers.delete(owner);
            rebuild();
            notify();
          };
        },
        match: (id, event, codes) => {
          const spec = bindings[id];
          if (matchEvent(spec, event)) return true;
          const aliases = Array.isArray(codes) ? codes : [];
          if (aliases.length === 0 || spec === null || spec === undefined || typeof spec.code !== "string") return false;
          if (aliases.indexOf(event.code) < 0 || aliases.indexOf(spec.code) < 0) return false;
          return matchEvent({ ctrl: spec.ctrl, alt: spec.alt, shift: spec.shift, meta: spec.meta, code: event.code }, event);
        },
        binding: (id) => bindings[id],
        reset: (id) => {
          const cmd = commands.find((row) => row.id === id);
          if (cmd === undefined) return;
          bindings = { ...bindings, [id]: cloneSpec(cmd.default) };
          persist();
          notify();
        },
        subscribe: (fn) => {
          listeners.add(fn);
          return () => { listeners.delete(fn); };
        }
      };
    };

    const store = createStore();

    // Fired every time this plugin (re)installs the bridge — including after a
    // live reload, when the previous store and its registrations are gone.
    // Consumers listen for it and register again, so a reload of the shortcuts
    // plugin never silently drops another plugin's rows from the catalog.
    const READY_EVENT = "dsh-keyboard-shortcuts-ready";
    const WS_MODE_KEY = "dsh.right-workspace.mode";

    // Shared files/database/git mode bus. Created here so a late-loading navigator,
    // database or git plugin finds it, and so every consumer can ask the mode
    // without depending on which of those plugins mounted first — each of them
    // carries its own fallback, but this plugin is the one that is always in the
    // profile, so it publishes the bus first. Pause is part of the contract: an
    // overlay hides without leaving its mode, so the next toggle returns to it.
    const WS_SESSION_KEY = "dsh.right-workspace.session.";
    const installRightWorkspace = () => {
      if (window.__dshRightWorkspace && typeof window.__dshRightWorkspace.get === "function") {
        return window.__dshRightWorkspace;
      }
      // The mode is the right column's view of the Session it draws, so it is
      // keyed by Session here too: a switch must not carry one Session's
      // workspace onto the next. This plugin publishes the bus but never owns a
      // sidebar handle, so it exposes `bindSession` for the plugin that does.
      const LEGAL = ["database", "files", "git", "editor"];
      const readStored = (storageKey) => {
        try {
          const stored = window.localStorage.getItem(storageKey);
          return LEGAL.indexOf(stored) >= 0 ? stored : undefined;
        } catch { return undefined; }
      };
      let sessionId;
      let globals = readStored(WS_MODE_KEY) || "files";
      const modes = new Map();
      const paused = new Map();
      let readSession = null;
      let painted = null;
      const slot = () => (sessionId === undefined ? "" : String(sessionId));
      const modeNow = () => {
        if (sessionId === undefined) return globals;
        const key = String(sessionId);
        if (!modes.has(key)) modes.set(key, readStored(WS_SESSION_KEY + key) || "files");
        return modes.get(key);
      };
      const isPaused = () => paused.get(slot()) === true;
      const listeners = new Set();
      const notify = () => {
        const mode = modeNow();
        for (const fn of listeners) {
          try { fn(mode); } catch {}
        }
      };
      const paint = () => {
        const effective = isPaused() ? "files" : modeNow();
        try { document.documentElement.dataset.dshRightWorkspace = effective; } catch {}
        try {
          const panel = document.querySelector("[data-sidebar-right-panel]");
          if (panel) panel.dataset.dshRightWorkspace = effective;
        } catch {}
        const stamp = slot() + "|" + effective;
        if (stamp === painted) return false;
        painted = stamp;
        return true;
      };
      const api = {
        get: () => modeNow(),
        isPaused,
        setPaused: (next) => {
          const value = next === true;
          if (value === isPaused()) return;
          if (value) paused.set(slot(), true);
          else paused.delete(slot());
          paint();
          notify();
        },
        set: (next) => {
          if (LEGAL.indexOf(next) < 0) return;
          const changed = next !== modeNow() || isPaused();
          paused.delete(slot());
          if (sessionId === undefined) {
            globals = next;
            try { window.localStorage.setItem(WS_MODE_KEY, next); } catch {}
          } else {
            const key = String(sessionId);
            modes.set(key, next);
            try { window.localStorage.setItem(WS_SESSION_KEY + key, next); } catch {}
          }
          paint();
          if (!changed) return;
          notify();
          try { window.dispatchEvent(new CustomEvent("dsh-right-workspace", { detail: { mode: next } })); } catch {}
        },
        subscribe: (fn) => {
          listeners.add(fn);
          try { fn(modeNow()); } catch {}
          return () => { listeners.delete(fn); };
        },
        bindSession: (read) => {
          readSession = typeof read === "function" ? read : null;
          api.refresh();
        },
        refresh: () => {
          // Reads the Session the column draws. An unreadable handle leaves the
          // last known Session in place: repainting the legacy workspace for a
          // frame would flash the wrong overlay on the way into a switch.
          let next;
          try { next = readSession === null ? undefined : readSession(); } catch { next = undefined; }
          if (next !== undefined && next !== null && next !== "") sessionId = next;
          if (paint()) notify();
        }
      };
      paint();
      window.__dshRightWorkspace = api;
      return api;
    };

    // The bridge other plugins call. A consumer that registered against an older
    // instance re-registers against this one when READY_EVENT fires.
    const installBridge = () => {
      installRightWorkspace();
      const api = {
        owner: PLUGIN,
        register: (provider) => store.register(provider),
        commands: () => store.commands().map((cmd) => ({
          id: cmd.id,
          group: cmd.group,
          owner: cmd.owner,
          order: cmd.order,
          default: cloneSpec(cmd.default),
          labels: cmd.labels ? { zh: cmd.labels.zh, en: cmd.labels.en } : undefined,
          labelKey: cmd.labelKey || "",
          label: cmd.label
        })),
        binding: (id) => cloneSpec(store.binding(id)),
        has: (id) => store.commands().some((cmd) => cmd.id === id),
        set: (id, spec) => store.set(id, spec === null ? null : cloneSpec(spec)),
        reset: (id) => store.reset(id),
        match: (id, event, codes) => store.match(id, event, codes),
        chordLabel: (id) => {
          const spec = store.binding(id);
          if (spec === null || spec === undefined) return "";
          return specParts(spec).join(IS_MAC ? "" : "+");
        },
        subscribe: (fn) => store.subscribe(fn),
        labelOf: (id) => {
          const cmd = store.commands().find((row) => row.id === id);
          if (cmd === undefined) return id;
          return cmd.labelKey || cmd.id;
        }
      };
      window.__dshKeyboardShortcuts = api;
      try {
        window.dispatchEvent(new CustomEvent(READY_EVENT, { detail: { owner: PLUGIN } }));
      } catch {}
      return api;
    };

    function apply(ctx) {
      const slots = ctx.get("slots");
      if (slots === undefined) return;

      // Publish the bridge before anything else so a plugin mounting alongside
      // this one finds `register`/`match` no matter which loads first.
      const api = installBridge();
      ctx.effect(() => () => {
        if (window.__dshKeyboardShortcuts === api) {
          try { delete window.__dshKeyboardShortcuts; } catch { window.__dshKeyboardShortcuts = undefined; }
        }
      });

      const localeService = () => {
        try { return ctx.get("locale"); } catch { return undefined; }
      };
      const sessionsService = () => {
        try { return ctx.get("sessions"); } catch { return undefined; }
      };
      const workspacesService = () => {
        try { return ctx.get("workspaces"); } catch { return undefined; }
      };
      const uiWorkspaceService = () => {
        try { return ctx.get("uiWorkspace"); } catch { return undefined; }
      };
      const commandUiService = () => {
        try { return ctx.get("commandUi"); } catch { return undefined; }
      };
      const inputTriggersService = () => {
        try { return ctx.get("inputTriggers"); } catch { return undefined; }
      };
      // `ctx.remote` throws unless this plugin declares the inject. get() is the
      // fallback for a host that already published the service on the root.
      const remoteService = () => {
        try {
          const direct = ctx.remote;
          if (direct !== undefined && direct !== null) return direct;
        } catch {}
        try { return ctx.get("remote"); } catch { return undefined; }
      };

      const langOf = () => {
        const loc = localeService();
        try {
          const snap = loc === undefined ? undefined : loc.getSnapshot === undefined ? undefined : loc.getSnapshot();
          const id = snap === undefined ? undefined : snap.id ?? snap.locale ?? snap.language;
          if (id === "zh" || (typeof id === "string" && id.indexOf("zh") === 0)) return "zh";
          if (id === "en" || (typeof id === "string" && id.indexOf("en") === 0)) return "en";
        } catch {}
        try {
          const nav = window.navigator.language || "";
          if (nav.indexOf("zh") === 0) return "zh";
        } catch {}
        return "zh";
      };

      const langBus = makeBus(langOf());
      const keysBus = makeBus(store.all());
      const recBus = makeBus({ recording: null });
      const toastBus = makeBus({ text: "", warn: false, seq: 0 });

      const t = (key, vars) => {
        const pack = I18N[langBus.getSnapshot()] || I18N.zh;
        let s = pack[key] ?? I18N.en[key] ?? key;
        if (vars !== undefined) {
          for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(String(vars[k]));
        }
        return s;
      };
      api.labelText = (id) => {
        const cmd = store.commands().find((row) => row.id === id);
        if (cmd === undefined) return id;
        const active = langBus.getSnapshot();
        if (cmd.labels) return cmd.labels[active] || cmd.labels.en || cmd.labels.zh || cmd.id;
        if (cmd.labelKey) return t(cmd.labelKey);
        return cmd.label || cmd.id;
      };

      const loc = localeService();
      if (loc !== undefined && typeof loc.subscribe === "function") {
        ctx.effect(() => loc.subscribe(() => { langBus.set(langOf()); }));
      }

      const styleTag = document.createElement("style");
      styleTag.dataset.plugin = PLUGIN;
      styleTag.textContent = CSS;
      document.head.appendChild(styleTag);
      ctx.effect(() => () => { if (styleTag.isConnected) styleTag.remove(); });

      // The settings table renders from the store, so it follows registrations
      // that arrive after this plugin has mounted.
      ctx.effect(() => store.subscribe(() => { keysBus.set(store.all()); }));

      const setBinding = (id, spec) => {
        recBus.set({ recording: null });
        store.set(id, spec === null ? null : cloneSpec(spec));
      };
      const resetAll = () => {
        recBus.set({ recording: null });
        store.resetAll();
      };

      const conflictOf = (id, spec, all) => {
        if (spec === null) return null;
        for (const cmd of store.commands()) {
          if (cmd.id === id) continue;
          if (sameSpec(all[cmd.id], spec)) return cmd.id;
        }
        return null;
      };

      let toastTimer = 0;
      const showToast = (text, warn) => {
        toastBus.set({ text, warn: warn === true, seq: toastBus.getSnapshot().seq + 1 });
        if (toastTimer) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
          toastBus.set({ text: "", warn: false, seq: toastBus.getSnapshot().seq });
        }, 1600);
      };

      /**
       * The Session currently on the main stage, or `undefined`.
       *
       * `list.current` used to carry the selection, and the Session Controller
       * dropped that field in 0.1.6-alpha.2 — the selection now survives only as
       * the `mainView` retention count on the row. A host without `current`
       * therefore answers `undefined` for every session, which would make the
       * task ring and the model picker report an empty workspace while a session
       * sat wide open. Read both so the plugin works against either host.
       */
      const mainSessionId = (snap) => {
        if (snap === undefined || snap === null) return undefined;
        if (snap.current !== undefined && snap.current !== null) return snap.current;
        const rows = Object.values(snap.byId || {});
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          if (row !== undefined && row !== null && (row.retainedBy && row.retainedBy.mainView ? row.retainedBy.mainView : 0) > 0) return row.id;
        }
        return undefined;
      };

      const mentionFile = () => {
        const bridge = window.__dshFilesNavigator;
        if (bridge === undefined || typeof bridge.mentionFile !== "function") {
          showToast(t("toast.mentionFileMissing"), true);
          return false;
        }
        let ok = false;
        try { ok = bridge.mentionFile() === true; } catch (err) {
          console.error("dsh-keyboard-shortcuts mentionFile:", err);
        }
        if (!ok) { showToast(t("toast.mentionFileMissing"), true); return false; }
        showToast(t("toast.mentionFile"));
        return true;
      };

      const titleOf = (id, snap) => {
        const entry = snap.byId === undefined ? undefined : snap.byId[id];
        if (entry === undefined) return id;
        if (typeof entry.displayTitle === "string" && entry.displayTitle !== "") return entry.displayTitle;
        if (typeof entry.title === "string" && entry.title !== "") return entry.title;
        return id;
      };
      // Sidebar viewing state. Host membership is `workspace.sessionIds`; the
      // browser rearranges that list (manual drag, recency, the flat account)
      // in `dsh.workspace.view.v5`. `__flat_session_order__` is not a Workspace id.
      const VIEW_ORDER_KEY = "dsh.workspace.view.v5";
      const FLAT_SESSION_ORDER_KEY = "__flat_session_order__";
      const readViewState = () => {
        const empty = { groupBy: "workspace", orderBy: "updated", sessionOrderByAccount: {} };
        try {
          const raw = window.localStorage.getItem(VIEW_ORDER_KEY);
          if (raw === null || raw === "") return empty;
          const parsed = JSON.parse(raw);
          if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return empty;
          const state = parsed.state !== null && typeof parsed.state === "object" && !Array.isArray(parsed.state)
            ? parsed.state
            : parsed;
          const orders = state.sessionOrderByAccount;
          return {
            groupBy: state.groupBy === "flat" || state.groupBy === "workspace-tree" ? state.groupBy : "workspace",
            orderBy: state.orderBy === "manual" ? "manual" : "updated",
            sessionOrderByAccount: orders !== null && typeof orders === "object" && !Array.isArray(orders) ? orders : {}
          };
        } catch {
          return empty;
        }
      };
      const readViewOrder = (accountKey, view) => {
        const stored = (view || readViewState()).sessionOrderByAccount[accountKey];
        if (!Array.isArray(stored)) return undefined;
        return stored.filter((id) => typeof id === "string");
      };
      // Same recency projection the Workspace browser uses: newest first, id as
      // the tie-break. Missing summaries are already dropped by the caller.
      const orderByRecency = (sessionIds, byId) => {
        return sessionIds.map((id) => {
          const entry = byId[id];
          const rank = entry !== undefined && typeof entry.updatedAt === "number" ? entry.updatedAt : 0;
          return { id, rank };
        }).sort((a, b) => {
          if (a.rank !== b.rank) return b.rank - a.rank;
          if (a.id === b.id) return 0;
          return a.id < b.id ? -1 : 1;
        }).map((member) => member.id);
      };
      // Manual order, mirrored from the Workspace browser: keep saved relative
      // positions, front pins the save does not yet contain, append the rest by
      // recency (archives last), then move a new ordinary fork to just before
      // its source. Without the fork step a flat-list press skips that row.
      const reconcileManualOrder = (memberIds, savedOrder, byId, pinnedIds, archivedIds) => {
        const allowed = new Set(memberIds);
        const included = new Set();
        const ordered = [];
        for (const id of savedOrder || []) {
          if (!allowed.has(id) || included.has(id)) continue;
          ordered.push(id);
          included.add(id);
        }
        const archived = new Set(archivedIds);
        const pins = [];
        for (const id of pinnedIds || []) {
          if (typeof id !== "string" || !allowed.has(id) || included.has(id) || archived.has(id) || byId[id] === undefined) continue;
          pins.push(id);
          included.add(id);
        }
        const ordinary = [];
        const archives = [];
        for (const id of orderByRecency(memberIds.filter((id) => !included.has(id)), byId)) {
          if (archived.has(id)) archives.push(id);
          else ordinary.push(id);
        }
        const result = pins.concat(ordered, ordinary, archives);
        const pending = new Set(ordinary);
        const placeFork = (id) => {
          if (!pending.delete(id)) return;
          const parentId = byId[id] && byId[id].parentId;
          if (typeof parentId !== "string" || parentId === "" || parentId === id || result.indexOf(parentId) === -1) return;
          placeFork(parentId);
          result.splice(result.indexOf(id), 1);
          result.splice(result.indexOf(parentId), 0, id);
        };
        for (let i = ordinary.length - 1; i >= 0; i--) placeFork(ordinary[i]);
        return result;
      };
      const reconcileOrder = (sessionIds, stored) => {
        if (!Array.isArray(stored) || stored.length === 0) return sessionIds.slice();
        const allowed = new Set(sessionIds);
        const included = new Set();
        const ordered = [];
        for (const id of stored) {
          if (!allowed.has(id) || included.has(id)) continue;
          ordered.push(id);
          included.add(id);
        }
        for (const id of sessionIds) {
          if (included.has(id)) continue;
          ordered.push(id);
        }
        return ordered;
      };
      // Walk a subagent breadcrumb back to the top-level row the Workspace
      // browser actually lists. Switching is a sibling step among those rows.
      const topLevelSessionId = (snap, id) => {
        if (typeof id !== "string" || id === "") return undefined;
        let cur = id;
        const seen = new Set();
        while (typeof cur === "string" && cur !== "" && !seen.has(cur)) {
          seen.add(cur);
          const entry = snap.byId[cur];
          if (entry === undefined) return cur;
          if (entry.origin !== "subagent") return cur;
          if (typeof entry.parentId !== "string" || entry.parentId === "") return cur;
          cur = entry.parentId;
        }
        return id;
      };
      // Same visibility rule the Workspace browser uses for a listed row:
      // ordinary sessions, plus the selected blank; never archived or subagent.
      // Blank rows are excluded from the ring — landing on New Session is not
      // a task switch.
      const listedWorkspaceSessions = (orderedIds, snap, archived) => {
        const ids = [];
        for (const id of orderedIds) {
          const entry = snap.byId[id];
          if (entry === undefined) continue;
          if (entry.origin === "subagent") continue;
          if (archived.has(id)) continue;
          if (entry.blank === true) continue;
          ids.push(id);
        }
        return ids;
      };
      const accountedIdsOf = (snap, items) => {
        const accounted = new Set();
        for (const item of items) {
          if (!Array.isArray(item.sessionIds)) continue;
          for (const id of item.sessionIds) accounted.add(id);
        }
        return (snap.ids || []).filter((id) => snap.byId[id] !== undefined && !accounted.has(id));
      };
      // 单列表 ring: every visible top-level row, in the order FlatList draws.
      // Pins lead; recency or the flat manual account decides the rest. Archived
      // and blank rows stay out of the ring — an archived selection is cleared
      // by the host, and New Session is not a task switch.
      const flatListedSessions = (snap, pinnedIds, archivedIds, view) => {
        const byId = snap.byId || {};
        const archived = new Set(archivedIds);
        const members = [];
        for (const id of snap.ids || []) {
          const entry = byId[id];
          if (entry === undefined || entry.origin === "subagent" || entry.blank === true) continue;
          members.push(id);
        }
        const saved = view.orderBy === "manual" ? readViewOrder(FLAT_SESSION_ORDER_KEY, view) : undefined;
        const base = view.orderBy === "manual"
          ? reconcileManualOrder(members, saved, byId, pinnedIds, archivedIds)
          : orderByRecency(members, byId);
        const visible = [];
        for (const id of base) {
          if (!archived.has(id)) visible.push(id);
        }
        const leading = [];
        const rest = [];
        for (const id of visible) {
          if (pinnedIds.indexOf(id) !== -1) leading.push(id);
          else rest.push(id);
        }
        return leading.concat(rest);
      };
      const stepTask = (delta) => {
        const sessions = sessionsService();
        if (sessions === undefined || sessions.list === undefined) { showToast(t("toast.noSessions"), true); return; }
        const snap = sessions.list.getSnapshot();
        if (snap === undefined || snap === null) { showToast(t("toast.noSessions"), true); return; }
        const workspaces = workspacesService();
        const wsSnap = workspaces === undefined || workspaces.list === undefined ? undefined : workspaces.list.getSnapshot();
        const items = wsSnap !== undefined && Array.isArray(wsSnap.items) ? wsSnap.items : [];
        const archivedIds = wsSnap !== undefined && Array.isArray(wsSnap.archivedSessionIds) ? wsSnap.archivedSessionIds : [];
        const archived = new Set(archivedIds);
        const pinnedIds = wsSnap !== undefined && Array.isArray(wsSnap.pinnedSessionIds) ? wsSnap.pinnedSessionIds : [];
        const currentTop = topLevelSessionId(snap, mainSessionId(snap));
        if (currentTop === undefined) { showToast(t("toast.noSessions"), true); return; }
        const view = readViewState();
        // Grouped modes stay inside the owning Workspace. 单列表 draws every
        // Workspace in one list, so the owning-account ring skips the rows
        // that sit between two sessions of the same Workspace.
        let ids;
        if (view.groupBy === "flat") {
          ids = flatListedSessions(snap, pinnedIds, archivedIds, view);
        } else {
          const owning = items.find((item) => Array.isArray(item.sessionIds) && item.sessionIds.indexOf(currentTop) !== -1);
          let membership;
          let accountKey;
          if (owning !== undefined) {
            membership = owning.sessionIds.filter((id) => snap.byId[id] !== undefined);
            accountKey = owning.workspaceId;
          } else if (items.length > 0) {
            membership = accountedIdsOf(snap, items);
            accountKey = "";
          } else {
            const cwd = (snap.byId[currentTop] && snap.byId[currentTop].cwd) || "";
            membership = (snap.ids || []).filter((id) => {
              const entry = snap.byId[id];
              if (entry === undefined) return false;
              if (cwd === "") return true;
              return entry.cwd === cwd;
            });
            accountKey = "";
          }
          ids = listedWorkspaceSessions(reconcileOrder(membership, readViewOrder(accountKey, view)), snap, archived);
        }
        if (ids.length === 0) { showToast(t("toast.noSessions"), true); return; }
        let base = ids.indexOf(currentTop);
        if (base === -1) base = delta > 0 ? -1 : ids.length;
        const idx = ((base + delta) % ids.length + ids.length) % ids.length;
        const id = ids[idx];
        const nav = uiWorkspaceService();
        try {
          if (nav !== undefined && typeof nav.openSession === "function") nav.openSession(id);
          else sessions.open(id);
        } catch (err) {
          console.error("dsh-keyboard-shortcuts stepTask:", err);
          return;
        }
        showToast(t(delta > 0 ? "toast.nextTask" : "toast.prevTask", { title: titleOf(id, snap) }));
      };

      const errorText = (err) => {
        if (err === undefined || err === null) return "";
        if (typeof err === "string") return err;
        if (typeof err.message === "string" && err.message !== "") return err.message;
        if (err.error !== undefined && typeof err.error.message === "string") return err.error.message;
        return String(err);
      };

      // Open the same popup `/model` opens in the composer, or close it when it
      // is already up. Steps: resolve the main session, take the host's registered
      // `/model` popup spec (options + onSelect stay the host's), refuse a session
      // the host itself refuses, then hand that spec to the session's popup shell.
      // The shell is what the composer overlay renders, so this is that UI and not
      // a second picker. The token segment is an empty span: a successful pick
      // tries to consume it and the input machine rejects an empty span, so the
      // draft is never cleared the way pressing Enter on a typed `/model` would.
      const selectModel = () => {
        const sessions = sessionsService();
        if (sessions === undefined || sessions.list === undefined || typeof sessions.scope !== "function") {
          showToast(t("toast.modelFail", { message: "no session" }), true);
          return;
        }
        const sessionId = mainSessionId(sessions.list.getSnapshot());
        if (sessionId === undefined || sessionId === null) {
          showToast(t("toast.modelNoSession"), true);
          return;
        }
        const command = commandUiService();
        const contributions = command === undefined || command.live === undefined ? undefined : command.live.contributions;
        const contribution = contributions === undefined || typeof contributions.get !== "function" ? undefined : contributions.get("model");
        const ui = contribution === undefined ? undefined : contribution.ui;
        if (command === undefined || typeof command.popupFor !== "function" || ui === undefined || ui.kind !== "popupSelect") {
          showToast(t("toast.modelFail", { message: "/model" }), true);
          return;
        }
        const session = { sessionId };
        try {
          if (typeof contribution.available === "function" && contribution.available(session) !== true) {
            showToast(t("toast.modelUnavailable"), true);
            return;
          }
        } catch (err) {
          console.error("dsh-keyboard-shortcuts selectModel available:", err);
          showToast(t("toast.modelFail", { message: errorText(err) || "unavailable" }), true);
          return;
        }
        let actx;
        try { actx = sessions.scope(sessionId); } catch (err) {
          console.error("dsh-keyboard-shortcuts selectModel scope:", err);
          actx = undefined;
        }
        if (actx === undefined || actx === null) {
          showToast(t("toast.modelNoSession"), true);
          return;
        }
        let popup;
        try { popup = command.popupFor(actx); } catch (err) {
          console.error("dsh-keyboard-shortcuts selectModel popupFor:", err);
          showToast(t("toast.modelFail", { message: errorText(err) || "popup" }), true);
          return;
        }
        if (popup === undefined || typeof popup.open !== "function") {
          showToast(t("toast.modelFail", { message: "popup" }), true);
          return;
        }
        try {
          const state = popup.state !== undefined && typeof popup.state.getSnapshot === "function" ? popup.state.getSnapshot() : undefined;
          if (state !== undefined && state.open === true && state.command === "model" && typeof popup.dismiss === "function") {
            popup.dismiss({ focusComposer: true });
            return;
          }
          // A slash menu open underneath would stack on the same anchor. A failure
          // here must not block the picker — the menu is only in the way.
          try {
            const triggers = inputTriggersService();
            if (triggers !== undefined && typeof triggers.sessionOf === "function") {
              const menu = triggers.sessionOf(actx);
              if (menu !== undefined && typeof menu.dismiss === "function") menu.dismiss();
            }
          } catch (err) {
            console.error("dsh-keyboard-shortcuts selectModel dismiss menu:", err);
          }
          popup.open("model", ui, session, { via: "menu", span: { start: 0, end: 0, draftRev: -1 } });
        } catch (err) {
          console.error("dsh-keyboard-shortcuts selectModel:", err);
          showToast(t("toast.modelFail", { message: errorText(err) || "open" }), true);
        }
      };

      // Same popup shell `/model` uses, filled with the workspace list instead of
      // models. There is no host `/workspace` command, so the spec stays here and
      // is handed to the session popup directly — registering it would put a row
      // in the slash menu and could collide with a future host command. A pick
      // calls `uiWorkspace.openWorkspace`, the same navigation the hero workspace
      // chip uses: the host opens that workspace's blank session. The stored title
      // `default-workspace` is the automatic first-use name; show the localized
      // default, and keep the directory path as the row detail.
      const workspaceTitle = (item) => {
        const title = item === undefined || item === null ? "" : item.title;
        if (title === "default-workspace") return t("workspace.defaultName");
        if (typeof title === "string" && title !== "") return title;
        if (typeof item.path === "string" && item.path !== "") return item.path;
        return item.workspaceId;
      };
      const workspacePopupSpec = {
        kind: "popupSelect",
        searchMode: "fuzzy-label",
        searchLabels: () => ({
          placeholder: t("workspace.searchPlaceholder"),
          empty: t("workspace.searchEmpty"),
          noResults: t("workspace.searchNoResults")
        }),
        options: async (session) => {
          const workspaces = workspacesService();
          const snap = workspaces === undefined || workspaces.list === undefined ? undefined : workspaces.list.getSnapshot();
          const items = snap !== undefined && snap !== null && Array.isArray(snap.items) ? snap.items : [];
          const sessions = sessionsService();
          const sessionSnap = sessions === undefined || sessions.list === undefined ? undefined : sessions.list.getSnapshot();
          const asked = session !== undefined && session !== null ? session.sessionId : undefined;
          const current = sessionSnap === undefined || sessionSnap === null ? undefined : topLevelSessionId(sessionSnap, asked);
          const rows = [];
          for (const item of items) {
            if (item === undefined || item === null || typeof item.workspaceId !== "string" || item.workspaceId === "") continue;
            const active = current !== undefined && Array.isArray(item.sessionIds) && item.sessionIds.indexOf(current) !== -1;
            const path = typeof item.path === "string" ? item.path : "";
            rows.push({
              id: item.workspaceId,
              label: workspaceTitle(item),
              ...(path !== "" ? { detail: path } : {}),
              ...(active ? { active: true } : {})
            });
          }
          return rows;
        },
        onSelect: async (option) => {
          const nav = uiWorkspaceService();
          if (nav === undefined || typeof nav.openWorkspace !== "function") throw new Error("uiWorkspace");
          await nav.openWorkspace(option.id);
        }
      };

      // Open the workspace picker, or close it when it is already up. Steps match
      // selectModel: resolve the main session, refuse a missing popup shell, then
      // hand this spec to it. The empty span is rejected by the input machine, so
      // a successful pick does not clear the draft.
      const selectWorkspace = () => {
        const sessions = sessionsService();
        if (sessions === undefined || sessions.list === undefined || typeof sessions.scope !== "function") {
          showToast(t("toast.workspaceFail", { message: "no session" }), true);
          return;
        }
        const sessionId = mainSessionId(sessions.list.getSnapshot());
        if (sessionId === undefined || sessionId === null) {
          showToast(t("toast.workspaceNoSession"), true);
          return;
        }
        const command = commandUiService();
        if (command === undefined || typeof command.popupFor !== "function") {
          showToast(t("toast.workspaceFail", { message: "popup" }), true);
          return;
        }
        let actx;
        try { actx = sessions.scope(sessionId); } catch (err) {
          console.error("dsh-keyboard-shortcuts selectWorkspace scope:", err);
          actx = undefined;
        }
        if (actx === undefined || actx === null) {
          showToast(t("toast.workspaceNoSession"), true);
          return;
        }
        let popup;
        try { popup = command.popupFor(actx); } catch (err) {
          console.error("dsh-keyboard-shortcuts selectWorkspace popupFor:", err);
          showToast(t("toast.workspaceFail", { message: errorText(err) || "popup" }), true);
          return;
        }
        if (popup === undefined || typeof popup.open !== "function") {
          showToast(t("toast.workspaceFail", { message: "popup" }), true);
          return;
        }
        try {
          const state = popup.state !== undefined && typeof popup.state.getSnapshot === "function" ? popup.state.getSnapshot() : undefined;
          if (state !== undefined && state.open === true && state.command === "workspace" && typeof popup.dismiss === "function") {
            popup.dismiss({ focusComposer: true });
            return;
          }
          try {
            const triggers = inputTriggersService();
            if (triggers !== undefined && typeof triggers.sessionOf === "function") {
              const menu = triggers.sessionOf(actx);
              if (menu !== undefined && typeof menu.dismiss === "function") menu.dismiss();
            }
          } catch (err) {
            console.error("dsh-keyboard-shortcuts selectWorkspace dismiss menu:", err);
          }
          popup.open("workspace", workspacePopupSpec, { sessionId }, { via: "menu", span: { start: 0, end: 0, draftRev: -1 } });
        } catch (err) {
          console.error("dsh-keyboard-shortcuts selectWorkspace:", err);
          showToast(t("toast.workspaceFail", { message: errorText(err) || "open" }), true);
        }
      };

      // Session id -> the plan target we just asked for. The projection lags the
      // command result, so a second Shift+Tab before that frame lands must still
      // see the first press and send the opposite command.
      const planIntent = new Map();

      // A session that ends or is deleted before the projection frame lands
      // never confirms its intent entry. Prune them from the list snapshot the
      // projection already reads, so the map cannot leak one row per dead
      // session.
      const prunePlanIntent = (sessions) => {
        if (sessions === undefined || sessions.list === undefined) return;
        try {
          const snap = sessions.list.getSnapshot();
          const byId = snap === undefined || snap === null ? undefined : snap.byId;
          if (byId === undefined || byId === null) return;
          for (const sid of planIntent.keys()) {
            if (byId[sid] === undefined) planIntent.delete(sid);
          }
        } catch {}
      };

      // Same effective target the composer chip uses: pending flips the logged bit.
      const projectedPlan = (sessions, sessionId) => {
        prunePlanIntent(sessions);
        let plan;
        try {
          const binding = typeof sessions.binding === "function" ? sessions.binding(sessionId) : undefined;
          const face = binding !== undefined && binding !== null && binding.session !== undefined && binding.session.projections !== undefined && typeof binding.session.projections.faceOf === "function"
            ? binding.session.projections.faceOf("plan")
            : undefined;
          plan = face !== undefined && typeof face.getSnapshot === "function" ? face.getSnapshot() : undefined;
        } catch (err) {
          console.error("dsh-keyboard-shortcuts plan projection:", err);
        }
        if ((plan === undefined || plan === null) && sessions.list !== undefined) {
          const snap = sessions.list.getSnapshot();
          const block = snap !== undefined && snap !== null && snap.projectionsBySession !== undefined ? snap.projectionsBySession[sessionId] : undefined;
          plan = block !== undefined && block.values !== undefined ? block.values.plan : undefined;
        }
        if (plan === undefined || plan === null || typeof plan.active !== "boolean") return undefined;
        return plan.pending === true ? plan.active !== true : plan.active === true;
      };

      const planShown = (sessions, sessionId) => {
        const projected = projectedPlan(sessions, sessionId);
        const intent = planIntent.get(sessionId);
        if (typeof projected === "boolean" && intent === projected) planIntent.delete(sessionId);
        if (typeof intent === "boolean" && intent !== projected) return intent;
        return projected === true;
      };

      // Toggle plan mode the way `/plan` and `/plan off` do. Steps: resolve the
      // main session, read whether plan mode is the effective target, then run
      // the opposite host command. A turn already in flight queues the switch
      // for the next step, which is the host command's own rule.
      const enterPlanMode = () => {
        const sessions = sessionsService();
        if (sessions === undefined || sessions.list === undefined) {
          showToast(t("toast.planFail", { message: "no session" }), true);
          return;
        }
        const sessionId = mainSessionId(sessions.list.getSnapshot());
        if (sessionId === undefined || sessionId === null) {
          showToast(t("toast.planNoSession"), true);
          return;
        }
        const remote = remoteService();
        const commands = remote === undefined ? undefined : remote.commands;
        if (commands === undefined || typeof commands.execute !== "function") {
          showToast(t("toast.planFail", { message: "commands" }), true);
          return;
        }
        const next = !planShown(sessions, sessionId);
        planIntent.set(sessionId, next);
        const line = next ? "/plan" : "/plan off";
        const go = async () => {
          const result = await commands.execute(sessionId, line, []);
          if (result === undefined || result === null || result.ok !== true) {
            planIntent.delete(sessionId);
            const message = result !== undefined && result !== null && result.error !== undefined ? errorText(result.error) : "execute";
            showToast(t("toast.planFail", { message: message || "execute" }), true);
            return;
          }
          if (result.value === undefined || result.value === null) {
            planIntent.delete(sessionId);
            showToast(t("toast.planUnavailable"), true);
            return;
          }
          // The RPC value is the execution record `{ commandId, result }`, not the
          // handler result itself.
          const payload = result.value.result !== undefined && result.value.kind === undefined ? result.value.result : result.value;
          if (payload.kind === "error") {
            planIntent.delete(sessionId);
            showToast(t("toast.planFail", { message: payload.text || "error" }), true);
            return;
          }
          const text = typeof payload.text === "string" ? payload.text : "";
          if (text.indexOf("Plan mode off") === 0) showToast(t("toast.planOff"));
          else if (text.indexOf("Leaving plan mode") === 0) showToast(t("toast.planLeaveQueued"));
          else if (text.indexOf("Plan mode entry cancelled") === 0) showToast(t("toast.planCancelled"));
          else if (text.indexOf("already inactive") !== -1) showToast(t("toast.planAlreadyOff"));
          else if (text.indexOf("Entering plan mode") === 0) showToast(t("toast.planQueued"));
          else showToast(next ? t("toast.planOn") : t("toast.planOff"));
        };
        go().catch((err) => {
          planIntent.delete(sessionId);
          console.error("dsh-keyboard-shortcuts enterPlanMode:", err);
          showToast(t("toast.planFail", { message: errorText(err) || "unknown" }), true);
        });
      };

      const runAction = (id) => {
        if (id === "mentionFile") mentionFile();
        else if (id === "selectModel") selectModel();
        else if (id === "selectWorkspace") selectWorkspace();
        else if (id === "enterPlanMode") enterPlanMode();
        else if (id === "prevTask") stepTask(-1);
        else if (id === "nextTask") stepTask(1);
      };

      // The id of the global command whose keydown this plugin handled, so the
      // matching keyup can close it out. Declared before onKeydown uses it.
      let handledGlobal = "";
      const onKeydown = (event) => {
        // The editor's shortcut sheet is recording. Leave the key to that sheet.
        if (window.__dshShortcutCapture === true) return;
        // Another capture-phase handler already claimed this keystroke.
        if (event.defaultPrevented === true) return;
        if (event.isComposing === true || event.keyCode === 229) return;
        const recording = recBus.getSnapshot().recording;
        if (recording !== null) {
          if (isModifierCode(event.code)) return;
          event.preventDefault();
          event.stopPropagation();
          // Escape cancels the recording rather than being captured as a binding.
          if (event.code === "Escape") {
            recBus.set({ recording: null });
            return;
          }
          // Unmodified printable keys and browser-reserved chords are refused;
          // the recording stays on so the user can press a usable chord.
          const refused = recordableEvent(event);
          if (refused !== "") {
            showToast(t(refused === "bare" ? "recordingBare" : "recordingReserved"), true);
            return;
          }
          setBinding(recording, eventToSpec(event));
          recBus.set({ recording: null });
          return;
        }
        // Only the commands this plugin actually implements are dispatched here.
        // A command contributed by another plugin is resolved by that plugin's
        // own (context-aware) handler, which asks `match()` whether its key was
        // pressed — dispatching it here as well would run it while its panel is
        // closed.
        for (const cmd of BASE_COMMANDS) {
          const spec = store.binding(cmd.id);
          const planChord = cmd.id === "enterPlanMode" && isBareShiftTab(spec);
          if (!matchEvent(spec, event)) {
            // Shift+Tab sometimes arrives with an empty code and key "Tab".
            if (!planChord || event.key !== "Tab" || !event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) continue;
          }
          // Shift+Tab moves focus in a dialog and outdents a list editor, so the
          // default plan chord only claims the composer and non-text surfaces.
          // A rebound chord is not Shift+Tab and fires like the other commands.
          if (planChord && !claimsPlanChord(event.target)) continue;
          // A binding without Ctrl/⌘/Alt is ordinary typing while a text field
          // has focus; leave it to the field. The default Shift+Tab chord is
          // exempt — claimsPlanChord above already settles text surfaces.
          if (!planChord && !spec.ctrl && !spec.meta && !spec.alt && isTextEntryTarget(event.target)) continue;
          // 按住不放只算一次：连续触发会一路跳任务或连续刷额度面板。
          if (event.repeat === true) {
            event.preventDefault();
            event.stopPropagation();
            if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
          runAction(cmd.id);
          return;
        }
        for (const cmd of store.commands()) {
          if (cmd.global !== true) continue;
          if (BASE_COMMANDS.some((row) => row.id === cmd.id)) continue;
          const spec = store.binding(cmd.id);
          if (!matchSpec(spec, event)) continue;
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
          handledGlobal = cmd.id;
          window.dispatchEvent(new CustomEvent("dsh-shortcut", { detail: { id: cmd.id } }));
          return;
        }
      };
      const onKeyup = (event) => {
        // keyup never dispatches: a global command already fired on keydown, and
        // re-dispatching here would run it twice. Only close the handled mark.
        if (handledGlobal !== "") {
          const spec = store.binding(handledGlobal);
          if (matchSpec(spec, event)) handledGlobal = "";
        }
      };
      window.addEventListener("keydown", onKeydown, true);
      window.addEventListener("keyup", onKeyup, true);
      ctx.effect(() => () => {
        window.removeEventListener("keydown", onKeydown, true);
        window.removeEventListener("keyup", onKeyup, true);
        if (toastTimer) window.clearTimeout(toastTimer);
      });

      const useBus = (bus) => {
        const [value, setValue] = React.useState(bus.getSnapshot);
        React.useEffect(() => {
          const update = () => setValue(bus.getSnapshot());
          update();
          return bus.subscribe(update);
        }, [bus]);
        return value;
      };

      function TrashIcon() {
        return React.createElement("svg", { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" },
          React.createElement("path", { d: "M6 2.5h4M3.5 4.5h9M5 4.5l.5 8.2a1 1 0 0 0 1 .8h3a1 1 0 0 0 1-.8L11 4.5", stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" })
        );
      }

      function Keycaps({ spec }) {
        const parts = specParts(spec);
        if (parts.length === 0) return React.createElement("span", { className: "dks-unbound" }, t("unbound"));
        return React.createElement("span", { className: "dks-keys" },
          parts.map((p, i) => React.createElement("span", { key: i, className: "dks-cap" }, p))
        );
      }

      // A command's display name: this plugin's own rows keep their copy in
      // I18N, and a plugin that contributes rows hands over both renderings.
      const labelOfCommand = (cmd, lang) => {
        if (cmd.labelKey !== undefined && cmd.labelKey !== "") return t(cmd.labelKey);
        if (cmd.labels !== null && cmd.labels !== undefined) {
          return cmd.labels[lang] ?? cmd.labels.en ?? cmd.labels.zh ?? cmd.label ?? cmd.id;
        }
        return cmd.label || cmd.id;
      };

      function ShortcutsSection() {
        const all = useBus(keysBus);
        const rec = useBus(recBus);
        const lang = useBus(langBus);
        const commands = store.commands();
        // Conflict messages name the other command, so keep one id→row map for
        // the whole render instead of rescanning the catalog per row.
        const byId = new Map();
        for (const cmd of commands) byId.set(cmd.id, cmd);
        const byGroup = new Map();
        for (const cmd of commands) {
          const key = GROUPS.some((g) => g.id === cmd.group) ? cmd.group : "__other";
          if (!byGroup.has(key)) byGroup.set(key, []);
          byGroup.get(key).push(cmd);
        }
        const rows = [];
        const groupOrder = GROUPS.map((g) => g.id).concat(["__other"]);
        for (const groupId of groupOrder) {
          const list = byGroup.get(groupId);
          if (list === undefined || list.length === 0) continue;
          const heading = groupId === "__other" ? t("groupOther") : t(GROUPS.find((g) => g.id === groupId).labelKey);
          rows.push(React.createElement("tr", { key: "g:" + groupId, className: "dks-group" },
            React.createElement("td", { colSpan: 3 }, heading)
          ));
          for (const cmd of list) {
            const id = cmd.id;
            const spec = all[id];
            const recording = rec.recording === id;
            const conflict = recording ? null : conflictOf(id, spec, all);
            rows.push(React.createElement("tr", { key: id, className: recording ? "dks-active" : undefined },
              React.createElement("td", { className: "dks-cmd" }, labelOfCommand(cmd, lang)),
              React.createElement("td", null,
                React.createElement("button", {
                  type: "button",
                  className: "dks-bind",
                  title: recording ? t("recording") : t("record"),
                  "aria-label": recording ? t("recording") : t("record"),
                  onClick: () => recBus.set({ recording: id })
                }, recording
                  ? React.createElement("span", { className: "dks-recording" }, t("recording"))
                  : React.createElement(Keycaps, { spec })),
                conflict ? React.createElement("div", { className: "dks-conflict" }, t("conflict", { name: labelOfCommand(byId.get(conflict) || { id: conflict }, lang) })) : null
              ),
              React.createElement("td", null,
                React.createElement("button", {
                  type: "button",
                  className: "dks-iconbtn",
                  title: t("clearBinding"),
                  "aria-label": t("clearBinding"),
                  onClick: () => setBinding(id, null)
                }, React.createElement(TrashIcon, null))
              )
            ));
          }
        }
        return React.createElement("div", { className: "dks-page" },
          React.createElement("table", { className: "dks-table" },
            React.createElement("thead", null,
              React.createElement("tr", null,
                React.createElement("th", null, t("colCommand")),
                React.createElement("th", null, t("colBinding")),
                React.createElement("th", null, t("colAction"))
              )
            ),
            React.createElement("tbody", null, rows)
          ),
          React.createElement("div", { className: "dks-footer" },
            React.createElement("div", { className: "dks-hint" }, t("hint")),
            React.createElement("button", { type: "button", className: "dks-reset", title: t("resetAll"), onClick: resetAll }, t("resetAll"))
          )
        );
      }

      function OverlayView() {
        const toast = useBus(toastBus);
        useBus(langBus);
        if (!toast.text) return null;
        return React.createElement("div", { className: toast.warn ? "dks-toast dks-warn" : "dks-toast" }, toast.text);
      }

      slots.inject("settings.section", () => slots.register(
        { name: "settings.section", id: "keyboard-shortcuts", order: 25, label: () => t("nav") },
        ShortcutsSection
      ));
      slots.inject("shell.overlay", () => slots.register(
        { name: "shell.overlay", id: "keyboard-shortcuts-overlay", order: 5, label: () => t("overlayLabel") },
        OverlayView
      ));
    }

    exports.apply = apply;
    // Every service `apply` reads via ctx.get. The per-service try/catch above
    // still guards a host that has not published some of them yet.
    exports.inject = ["slots", "remote", "remote.commands", "sessions", "workspaces", "uiWorkspace", "commandUi", "inputTriggers", "locale"];
    return module.exports;
  }
});
