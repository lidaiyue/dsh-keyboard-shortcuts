// dsh-keyboard-shortcuts — browser half (module-loader bundle)
//
// Previous / next task (⌘/Ctrl + [ / ]) and ⌥⌘/Ctrl+Alt + 1…6 to open the
// Nth visible sidebar row. Neither is a host command: the sidebar stepping
// rule lives here, and the host's Web rules only admit two-modifier chords, so
// a single-primary BracketLeft/Right is rejected as `unsupported-browser`.
//
// That second rule is also why the host shortcut page cannot bind ⌘1, ⌘[ and
// friends to its own commands. `unlockWebChords` lifts that one verdict at
// mount by wrapping the live Shortcuts service, so the official page accepts
// them; see the block in `apply`. File, editor, Git and database chords belong
// to dsh-idea and dsh-database.

window.__ModuleLoader__.load({
  id: "@lidaiyue/dsh-keyboard-shortcuts",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;

    let React = require("react");
    if (React === null || typeof React !== "object") throw new Error("dsh-keyboard-shortcuts: react is unavailable");
    if (React.useState === undefined && React.default !== undefined && typeof React.default === "object") React = React.default;

    const KEYS_KEY = "dsh.keyboard-shortcuts.keys";
    const PLUGIN = "dsh-keyboard-shortcuts";

    // Settings table order. A group with no live command renders no heading.
    const GROUPS = [
      { id: "session", labelKey: "group.session" }
    ];

    // Commands this plugin implements itself, in display order. jumpTask1…6
    // are generated so the settings table, platform defaults, and keydown
    // matching all stay in lockstep. Only six digits exist: there is no
    // unbound 7–9 row to configure.
    const JUMP_DIGITS = 6;
    const BASE_COMMANDS = [
      { id: "prevTask", group: "session" },
      { id: "nextTask", group: "session" },
      { id: "nextReasoning", group: "session" }
    ];
    for (let n = 1; n <= JUMP_DIGITS; n++) BASE_COMMANDS.push({ id: "jumpTask" + n, group: "session" });

    const chord = (mods) => ({
      ctrl: !!mods.ctrl,
      alt: !!mods.alt,
      shift: !!mods.shift,
      meta: !!mods.meta,
      code: mods.code
    });

    const WIN_DEFAULTS = {
      prevTask: chord({ ctrl: true, code: "BracketLeft" }),
      nextTask: chord({ ctrl: true, code: "BracketRight" })
    };
    const MAC_DEFAULTS = {
      prevTask: chord({ meta: true, code: "BracketLeft" }),
      nextTask: chord({ meta: true, code: "BracketRight" }),
      nextReasoning: chord({ shift: true, code: "Tab" })
    };
    WIN_DEFAULTS.nextReasoning = chord({ shift: true, code: "Tab" });
    // ⌥⌘N on macOS, Ctrl+Alt+N elsewhere. Both reach the page in Chrome and
    // Safari — the browser's tab switch is the plain ⌘N / Ctrl+N chord.
    for (let n = 1; n <= JUMP_DIGITS; n++) {
      WIN_DEFAULTS["jumpTask" + n] = chord({ ctrl: true, alt: true, code: "Digit" + n });
      MAC_DEFAULTS["jumpTask" + n] = chord({ alt: true, meta: true, code: "Digit" + n });
    }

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
        hint: "点击按键绑定以重新录制，删除后该命令不再响应快捷键。",
        resetAll: "恢复全部默认",
        recording: "按下快捷键…",
        unbound: "未绑定",
        record: "点击录制快捷键",
        clearBinding: "清除快捷键",
        conflict: "与「{name}」冲突",
        recordingBare: "请加上 Ctrl/⌘/Alt 修饰键：无修饰的普通按键会吃掉打字",
        recordingReserved: "该组合被浏览器保留（如 Ctrl+W/T/N/L），请换一个",
        "label.prevTask": "上一个任务",
        "label.nextTask": "下一个任务",
        "label.nextReasoning": "切换推理强度",
        "toast.prevTask": "上一个任务：{title}",
        "toast.nextTask": "下一个任务：{title}",
        "toast.noSessions": "没有可切换的任务",
        "toast.reasoning": "推理强度：{effort}",
        "toast.noReasoning": "当前会话没有可切换的推理强度",
        "toast.reasoningFailed": "切换推理强度失败：{message}",
        "toast.jumpTask": "第 {n} 个会话：{title}",
        "toast.jumpNone": "没有可切换的会话",
        "toast.jumpOutOfRange": "会话列表只有 {count} 个会话",
        "toast.jumpOutOfRangeShown": "左侧列表当前只显示 {count} 个会话",
        "toast.jumpCollapsed": "左侧列表已收起，按会话列表顺序打开",
        "toast.searchOpen": "会话搜索中，先按 Esc 关闭搜索结果",
      },
      en: {
        nav: "Shortcuts",
        overlayLabel: "Keyboard shortcuts overlay",
        colCommand: "Command",
        colBinding: "Keybinding",
        colAction: "Action",
        "group.session": "Conversations",
        hint: "Click a keybinding to re-record it. Delete unbinds the command.",
        resetAll: "Reset all to defaults",
        recording: "Press a shortcut…",
        unbound: "Unbound",
        record: "Click to record a shortcut",
        clearBinding: "Clear shortcut",
        conflict: "Conflicts with “{name}”",
        recordingBare: "Add a Ctrl/⌘/Alt modifier: an unmodified key would swallow typing",
        recordingReserved: "That chord is reserved by the browser (Ctrl+W/T/N/L etc.); pick another",
        "label.prevTask": "Previous task",
        "label.nextTask": "Next task",
        "label.nextReasoning": "Next reasoning effort",
        "toast.prevTask": "Previous task: {title}",
        "toast.nextTask": "Next task: {title}",
        "toast.noSessions": "No tasks to switch",
        "toast.reasoning": "Reasoning effort: {effort}",
        "toast.noReasoning": "No switchable reasoning effort in this session",
        "toast.reasoningFailed": "Could not change reasoning effort: {message}",
        "toast.jumpTask": "Session {n}: {title}",
        "toast.jumpNone": "No switchable sessions",
        "toast.jumpOutOfRange": "The session list holds only {count} sessions",
        "toast.jumpOutOfRangeShown": "The sidebar currently shows only {count} sessions",
        "toast.jumpCollapsed": "Sidebar collapsed — opened in session-list order",
        "toast.searchOpen": "Session search is open; press Esc to close the results first",
      }
    };

    // jumpTask labels follow the generated command ids.
    for (let n = 1; n <= JUMP_DIGITS; n++) {
      I18N.zh["label.jumpTask" + n] = "切换到第 " + n + " 个会话";
      I18N.en["label.jumpTask" + n] = "Jump to sidebar session " + n;
    }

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

    const isComposerInputTarget = (target) => {
      if (target === null || target === undefined || typeof target.closest !== "function") return false;
      return target.closest("[data-composer-input]") !== null;
    };

    // Slash/mention trigger menus keep focus in the composer and consume
    // Shift+Tab to close; the model menu marks its open surface the same way.
    const hasOpenComposerMenu = () => {
      try {
        return document.querySelector("[data-trigger-menu], [data-model-menu]") !== null;
      } catch {
        return false;
      }
    };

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
          // A saved value is only a rebind; the defaults above are the fallback.
          // `null` (or a malformed spec) reads as "never bound", so a command
          // whose default chord was withdrawn stops answering instead of
          // inheriting the stale chord from an older install.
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

    // This plugin's own chords only. File, editor, Git and database bindings
    // live in those plugins.
    const createStore = () => {
      const listeners = new Set();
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
        commands = merged;
        // A newly registered command starts from its own default unless the
        // user already recorded one for it in a previous session. A command
        // whose default chord was withdrawn keeps a saved one only because the
        // user recorded it — nothing to migrate, nothing to guess.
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
        all: () => bindings,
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
        binding: (id) => bindings[id],
        subscribe: (fn) => {
          listeners.add(fn);
          return () => { listeners.delete(fn); };
        }
      };
    };

    const store = createStore();


    function apply(ctx) {
      const slots = ctx.get("slots");
      if (slots === undefined) return;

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
      const modelDirectoriesService = () => {
        try { return ctx.get("modelDirectories"); } catch { return undefined; }
      };

      // The host's Web rules only admit chords with two modifiers
      // (`isWebBindingAllowed`), so 设置 → 快捷键 refuses ⌘1, ⌘[ and friends with
      // `unsupported-browser` even though the browser delivers them to an
      // application window. Nothing in the published Shortcuts service can lift
      // that verdict, so the service is wrapped in place at mount: the wrapper
      // clears only that one verdict, leaves every `reserved` rejection alone,
      // and stays out of the host files (an upgrade cannot undo it). If a future
      // host renames the fields walked here, `unlockWebChords` gives up and the
      // stock behaviour returns instead of breaking the settings page.
      const WEB_ISSUE = "unsupported-browser";
      const SHORTCUT_DOCUMENT_KEY = "dsh.keybindings.v1";
      // Same key and ARIA spelling the host's `presentBinding` produces, so a
      // row this wrapper re-enables keeps the label the settings page expects.
      const ARIA_MODIFIERS = { control: "Control", alt: "Alt", shift: "Shift", meta: "Meta" };
      const ARIA_KEYS = {
        Slash: "/", Comma: ",", Period: ".", Backslash: "\\", Backquote: "`", Minus: "-", Equal: "=",
        BracketLeft: "[", BracketRight: "]", Semicolon: ";", Quote: "'", Enter: "Enter",
        Escape: "Escape", Space: "Space", Tab: "Tab", Backspace: "Backspace", Delete: "Delete",
        ArrowUp: "ArrowUp", ArrowDown: "ArrowDown", ArrowLeft: "ArrowLeft", ArrowRight: "ArrowRight"
      };
      const keyNameOf = (code) => {
        const named = ARIA_KEYS[code];
        if (named !== undefined) return named;
        return String(code).replace(/^(?:Key|Digit)/, "");
      };
      // `bindingKey` — normalized modifiers first, then the physical codes in
      // sorted order. The dispatch map is keyed exactly this way.
      const bindingKeyOf = (binding) => {
        const codes = binding.secondCode === undefined ? [binding.code] : [binding.code, binding.secondCode].slice().sort();
        return binding.modifiers.concat(codes).join("+");
      };
      const ariaOf = (binding) => {
        if (binding.secondCode !== undefined) return undefined;
        const parts = binding.modifiers.map((modifier) => ARIA_MODIFIERS[modifier] || modifier);
        parts.push(keyNameOf(binding.code));
        return parts.join("+");
      };
      const newRevision = () => {
        try {
          if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
        } catch {}
        return "rev-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
      };

      /**
       * Re-enable the rows the host marked `unsupported-browser`, and register
       * their chords in the dispatch map so the key actually fires. Runs after
       * every `refreshLabels`, which is the single place that both recomputes
       * the verdicts and clears the map.
       */
      const reseedRefusedRows = (registry) => {
        const state = registry.state;
        if (state === undefined || state === null || typeof state.getSnapshot !== "function") return;
        const commands = registry.commands;
        const bindings = registry.bindings;
        if (commands === undefined || bindings === undefined) return;
        const snapshot = state.getSnapshot();
        const catalog = snapshot === undefined || snapshot === null ? undefined : snapshot.catalog;
        if (!Array.isArray(catalog)) return;
        let changed = false;
        const next = catalog.map((row) => {
          if (row === null || row === undefined || row.issue !== WEB_ISSUE || row.binding === null) return row;
          changed = true;
          return { ...row, issue: null, aria: ariaOf(row.binding) };
        });
        for (const row of next) {
          if (row === null || row === undefined || row.issue !== null || row.binding === null) continue;
          const command = commands.get(row.id);
          if (command === undefined) continue;
          bindings.set(bindingKeyOf(row.binding), command);
        }
        if (changed) state.set({ config: snapshot.config, catalog: next });
      };

      /**
       * Write one edited document the persistence layer refused only because of
       * its Web-allowlist verdict, then let the registry republish.
       */
      const writeRefusedEdit = (shortcuts, registry, edit, revision) => {
        const snapshot = shortcuts.config === undefined ? undefined : shortcuts.config.getSnapshot();
        if (snapshot === undefined || snapshot === null) return undefined;
        if (snapshot.status === "loading") return { status: "not-ready", snapshot };
        if (revision !== snapshot.revision) return { status: "stale", snapshot };
        const document = snapshot.document;
        if (document === undefined || document === null) return undefined;
        const profile = shortcuts.runtime + ":" + shortcuts.platform;
        const previous = document.profiles[profile];
        const overrides = previous === undefined || previous === null ? {} : { ...previous };
        if (edit.type === "set") overrides[edit.id] = edit.binding;
        else if (edit.type === "reset") delete overrides[edit.id];
        else if (edit.type === "reset-all") for (const id of Object.keys(overrides)) delete overrides[id];
        else return undefined;
        const nextDocument = {
          schemaVersion: document.schemaVersion,
          profiles: { ...document.profiles, [profile]: overrides }
        };
        try {
          window.localStorage.setItem(SHORTCUT_DOCUMENT_KEY, JSON.stringify(nextDocument, null, 2) + "\n");
        } catch {
          return { status: "write-failed", snapshot };
        }
        try {
          registry.configure({
            ...snapshot,
            document: nextDocument,
            status: "ready",
            error: null,
            usingDefaults: false,
            sequence: snapshot.sequence + 1,
            revision: newRevision()
          });
        } catch (err) {
          console.error("dsh-keyboard-shortcuts writeRefusedEdit:", err);
          return { status: "write-failed", snapshot };
        }
        const accepted = shortcuts.config.getSnapshot();
        return { status: "saved", snapshot: accepted === undefined ? snapshot : accepted };
      };

      const unlockWebChords = () => {
        const shortcuts = ctx.get("shortcuts");
        if (shortcuts === undefined || shortcuts === null) return;
        // Probe only what is really there; a renamed field means the stock
        // behaviour, never a half-installed wrapper.
        if (shortcuts.__dksWebChords === true) return;
        const registry = shortcuts.registry;
        if (registry === undefined || registry === null) return;
        if (typeof registry.refreshLabels !== "function") return;
        Object.defineProperty(shortcuts, "__dksWebChords", { value: true, configurable: true });

        // 1. The editor asks this before it saves; clearing the verdict here is
        //    what stops 「该浏览器不支持该组合」 from appearing at capture time.
        if (typeof shortcuts.describeBinding === "function") {
          const describe = shortcuts.describeBinding;
          shortcuts.describeBinding = function describeBinding(binding) {
            const result = describe.call(this, binding);
            if (result === null || result === undefined || result.issue !== WEB_ISSUE) return result;
            return { ...result, issue: null };
          };
        }

        // 2. Every accepted-or-rejected publish recomputes the verdicts and
        //    rebuilds the dispatch map, so the rows are re-enabled right after.
        const refresh = registry.refreshLabels;
        registry.refreshLabels = function refreshLabels(...args) {
          const result = refresh.apply(this, args);
          try { reseedRefusedRows(this); } catch (err) { console.error("dsh-keyboard-shortcuts reseed:", err); }
          return result;
        };

        // 3. The persistence layer validates again; a save refused only by the
        //    Web allowlist is written here instead, through the same document.
        if (typeof shortcuts.edit === "function") {
          const edit = shortcuts.edit;
          shortcuts.edit = async function editShortcut(operation, revision) {
            const result = await edit.call(this, operation, revision);
            if (result === null || result === undefined) return result;
            if (result.status !== "conflict" || result.issue !== WEB_ISSUE) return result;
            const written = writeRefusedEdit(this, registry, operation, revision);
            return written === undefined ? result : written;
          };
        }

        // Rows the host already refused before this plugin mounted.
        try { registry.refreshLabels(); } catch (err) { console.error("dsh-keyboard-shortcuts unlock:", err); }
      };
      // Mounted through `ctx.inject` so the wrappers land as soon as the
      // Shortcuts service exists, whether that is before or after this plugin.
      // They are never removed: restoring the originals on unmount would leave
      // persisted bindings enabled in the dispatch map but rejected by the next
      // refresh, which is a worse state than either.
      try {
        if (typeof ctx.inject === "function") ctx.inject(["shortcuts"], () => { unlockWebChords(); });
        else unlockWebChords();
      } catch (err) {
        console.error("dsh-keyboard-shortcuts unlockWebChords:", err);
      }

      // The digit jumps read three host internals — a versioned localStorage
      // key, row attributes, and the search-state selector. A host rename makes
      // them silently wrong, so each probe reports once and the jump falls back
      // to the session list instead of acting on a stale projection.
      const warned = new Set();
      const warnOnce = (key, message) => {
        if (warned.has(key)) return;
        warned.add(key);
        try { console.warn("dsh-keyboard-shortcuts: " + message); } catch {}
        try { window.dispatchEvent(new CustomEvent("dsh-keyboard-shortcuts-host-warning", { detail: { key, message } })); } catch {}
      };

      const langOf = () => {
        // A resolved host locale wins. Falling through on anything that was
        // not `en` sent a Chinese settings page to `navigator.language`, so an
        // English browser rendered this plugin as "Shortcuts" next to the
        // rest of a Chinese settings nav.
        try {
          const loc = localeService();
          const snap = loc === undefined || loc.getSnapshot === undefined ? undefined : loc.getSnapshot();
          const raw = typeof snap === "string"
            ? snap
            : (snap === undefined ? undefined : snap.id || snap.locale || snap.language);
          const id = typeof raw === "string" ? raw : undefined;
          if (typeof id === "string" && id.indexOf("zh") === 0) return "zh";
          if (typeof id === "string" && id.indexOf("en") === 0) return "en";
        } catch {}
        try { if (String(window.navigator.language || "").indexOf("zh") === 0) return "zh"; } catch {}
        return "zh";
      };

      const langBus = makeBus(langOf());
      const keysBus = makeBus(store.all());
      const recBus = makeBus({ recording: null });
      const toastBus = makeBus({ text: "", warn: false, seq: 0 });
      // Own the shared capture flag only while this plugin is recording, so a
      // settings unmount cannot clear a flag another plugin (dsh-idea) raised.
      let ownCapture = false;
      const setRecording = (id) => {
        if (id === null || id === undefined) {
          if (ownCapture === true) {
            ownCapture = false;
            window.__dshShortcutCapture = false;
          }
          recBus.set({ recording: null });
          return;
        }
        ownCapture = true;
        window.__dshShortcutCapture = true;
        recBus.set({ recording: id });
      };

      const t = (key, vars) => {
        const pack = I18N[langBus.getSnapshot()] || I18N.zh;
        let s = pack[key] ?? I18N.en[key] ?? key;
        if (vars !== undefined) {
          for (const k of Object.keys(vars)) s = s.split("{" + k + "}").join(String(vars[k]));
        }
        return s;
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
        setRecording(null);
        store.set(id, spec === null ? null : cloneSpec(spec));
      };
      const resetAll = () => {
        setRecording(null);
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
       * task ring report an empty workspace while a session sat wide open.
       * Read both so the plugin works against either host.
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

      const titleOf = (id, snap) => {
        const entry = snap.byId === undefined ? undefined : snap.byId[id];
        if (entry === undefined) return id;
        if (typeof entry.displayTitle === "string" && entry.displayTitle !== "") return entry.displayTitle;
        if (typeof entry.title === "string" && entry.title !== "") return entry.title;
        return id;
      };

      // Shift+Tab cycles the active session model's reasoning effort in the
      // same order the composer model menu lists it.
      const applyReasoningStep = (directory, allowLoad) => {
        const state = directory.store.getSnapshot();
        if (state.status === "idle" || state.status === "loading") {
          if (!allowLoad) return false;
          let loaded;
          try { loaded = directory.load(); } catch { return false; }
          Promise.resolve(loaded)
            .then(() => { applyReasoningStep(directory, false); })
            .catch(() => {});
          return true;
        }
        if (state.status === "error" || state.current === null || state.current === undefined) return false;
        const current = state.current;
        const pending = state.pending;
        if (pending != null && (pending.provider !== current.provider || pending.model !== current.model)) return false;
        const groups = Array.isArray(state.groups) ? state.groups : [];
        const group = groups.find((candidate) => candidate && candidate.id === current.provider);
        const model = group === undefined || !Array.isArray(group.models)
          ? undefined
          : group.models.find((candidate) => candidate && candidate.id === current.model);
        const reasoning = model === undefined ? undefined : model.reasoning;
        if (reasoning === undefined || !Array.isArray(reasoning.efforts) || reasoning.efforts.length === 0) return false;
        // Same hidden `off` rule as the composer model menu.
        const hidesOff = current.provider === "deepseek-account" || current.provider === "deepseek-official";
        const offered = hidesOff
          ? reasoning.efforts.filter((level) => level.id !== "off" || level.id === reasoning.defaultEffort)
          : reasoning.efforts;
        const choices = [];
        if (reasoning.defaultEffort === undefined) choices.push(undefined);
        for (const level of offered) choices.push(level.id);
        if (choices.length <= 1) return false;
        const base = pending != null ? pending : current;
        const effective = base.reasoningEffort !== undefined ? base.reasoningEffort : reasoning.defaultEffort;
        const index = choices.findIndex((id) => id === effective);
        const next = choices[(index + 1) % choices.length];
        if (next === effective) return false;
        const selection = { provider: current.provider, model: current.model };
        if (next !== undefined) selection.reasoningEffort = next;
        const chosen = next === undefined
          ? undefined
          : (offered.find((level) => level.id === next) || reasoning.efforts.find((level) => level.id === next));
        const effortLabel = next === undefined ? "Default" : ((chosen && chosen.name) || next);
        const fail = (message) => showToast(t("toast.reasoningFailed", { message: message || "unknown error" }), true);
        try {
          Promise.resolve(directory.select(selection)).then((result) => {
            if (result !== undefined && result !== null && result.ok === false) {
              const error = result.error;
              fail(error && (error.message || error.code) ? String(error.message || error.code) : "");
              return;
            }
            showToast(t("toast.reasoning", { effort: effortLabel }));
          }, () => { fail(""); });
        } catch {
          fail("");
        }
        return true;
      };

      const cycleReasoningEffort = () => {
        const sessions = sessionsService();
        const models = modelDirectoriesService();
        if (sessions === undefined || sessions === null || sessions.list === undefined
          || models === undefined || models === null || typeof models.directoryFor !== "function") {
          showToast(t("toast.noReasoning"), true);
          return;
        }
        const sessionId = mainSessionId(sessions.list.getSnapshot());
        if (sessionId === undefined) {
          showToast(t("toast.noReasoning"), true);
          return;
        }
        let directory;
        try { directory = models.directoryFor(sessionId); } catch { directory = undefined; }
        if (directory === undefined || directory === null || directory.store === undefined) {
          showToast(t("toast.noReasoning"), true);
          return;
        }
        if (!applyReasoningStep(directory, true)) showToast(t("toast.noReasoning"), true);
      };
      // Sidebar viewing state. Host membership is `workspace.sessionIds`; the
      // browser rearranges that list (manual drag, recency, the flat account)
      // in `dsh.workspace.view.v5`. `__flat_session_order__` is not a Workspace id.
      const VIEW_ORDER_KEY = "dsh.workspace.view.v5";
      const FLAT_SESSION_ORDER_KEY = "__flat_session_order__";
      const readViewState = () => {
        const empty = { groupBy: "workspace", orderBy: "updated", sessionOrderByAccount: {}, groupExpansion: {}, archivedFilter: "default" };
        try {
          const raw = window.localStorage.getItem(VIEW_ORDER_KEY);
          if (raw === null || raw === "") {
            warnOnce("view-state", "no " + VIEW_ORDER_KEY + " in localStorage; sidebar order falls back to recency");
            return empty;
          }
          const parsed = JSON.parse(raw);
          if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return empty;
          const state = parsed.state !== null && typeof parsed.state === "object" && !Array.isArray(parsed.state)
            ? parsed.state
            : parsed;
          const orders = state.sessionOrderByAccount;
          const expansion = state.groupExpansion;
          const filter = state.archivedFilter;
          return {
            groupBy: state.groupBy === "flat" || state.groupBy === "workspace-tree" ? state.groupBy : "workspace",
            orderBy: state.orderBy === "manual" ? "manual" : "updated",
            sessionOrderByAccount: orders !== null && typeof orders === "object" && !Array.isArray(orders) ? orders : {},
            groupExpansion: expansion !== null && typeof expansion === "object" && !Array.isArray(expansion) ? expansion : {},
            archivedFilter: filter === "show" || filter === "only" ? filter : "default"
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
      // the tie-break. Members without a summary are already dropped by callers.
      const orderByRecency = (sessionIds, byId) => {
        return sessionIds.map((id) => {
          const entry = byId[id];
          return { id, rank: typeof entry.updatedAt === "number" ? entry.updatedAt : 0 };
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
      // Shared by the sidebar projection and the grouped task ring. Manual order
      // keeps pins, recency for newcomers, and fork placement; updated order is
      // recency with pins in front. `accountKey` is String(workspaceId), or "".
      const orderGroupSessions = (accountKey, memberIds, byId, pinnedIds, archivedIds, view) => {
        if (view.orderBy === "manual") {
          return reconcileManualOrder(memberIds, readViewOrder(accountKey, view), byId, pinnedIds, archivedIds);
        }
        const pins = new Set(pinnedIds || []);
        const leading = [];
        const rest = [];
        for (const id of orderByRecency(memberIds, byId)) {
          if (pins.has(id)) leading.push(id);
          else rest.push(id);
        }
        return leading.concat(rest);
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
        const base = view.orderBy === "manual"
          ? reconcileManualOrder(members, readViewOrder(FLAT_SESSION_ORDER_KEY, view), byId, pinnedIds, archivedIds)
          : orderByRecency(members, byId);
        const visible = [];
        for (const id of base) {
          if (!archived.has(id)) visible.push(id);
        }
        const pins = new Set(pinnedIds || []);
        const leading = [];
        const rest = [];
        for (const id of visible) {
          if (pins.has(id)) leading.push(id);
          else rest.push(id);
        }
        return leading.concat(rest);
      };
      const flatMemberIds = (snap) => {
        const byId = snap.byId || {};
        const members = [];
        for (const id of snap.ids || []) {
          const entry = byId[id];
          if (entry === undefined || entry.origin === "subagent" || entry.blank === true) continue;
          members.push(id);
        }
        return members;
      };
      // The rows the Workspace browser draws when it holds no search query, in
      // visual order. Every side effect of the DOM route (sidebar collapsed,
      // a group folded, a watermark overflow) leaves this projection short —
      // or, for a collapsed rail, empty — while the same rows still exist; the
      // digit jumps fall back to it instead of refusing. Without a DOM list
      // (current build) the jump uses it directly, so the two agree.
      const deriveSidebarProjection = (snap, wsSnap, view) => {
        const ids = snap.ids || [];
        const byId = snap.byId || {};
        const items = wsSnap !== undefined && Array.isArray(wsSnap.items) ? wsSnap.items : [];
        const archivedIds = wsSnap !== undefined && Array.isArray(wsSnap.archivedSessionIds) ? wsSnap.archivedSessionIds : [];
        const pinnedIds = wsSnap !== undefined && Array.isArray(wsSnap.pinnedSessionIds) ? wsSnap.pinnedSessionIds : [];
        const archived = new Set(archivedIds);
        const pins = new Set(pinnedIds);
        const archivedFilter = view.archivedFilter === "show" || view.archivedFilter === "only" ? view.archivedFilter : "default";
        const expandedOf = (key) => {
          if (view.groupExpansion === undefined) return true;
          if (Object.prototype.hasOwnProperty.call(view.groupExpansion, key)) return view.groupExpansion[key] !== false;
          // Tree mode nests un-nested groups: those start folded, others open.
          return !(view.groupBy === "workspace-tree" && key === "");
        };
        const orderOf = (key, memberIds) => orderGroupSessions(key, memberIds, byId, pinnedIds, archivedIds, view);
        // Flat browser-local account order (pins lead, then recency or the saved
        // account); the archived filter decides which of those rows show.
        const flatRows = () => {
          const leading = [];
          const rest = [];
          for (const id of orderOf(FLAT_SESSION_ORDER_KEY, flatMemberIds(snap))) {
            if (archivedFilter === "default" && archived.has(id)) continue;
            if (archivedFilter === "only" && !archived.has(id)) continue;
            if (pins.has(id)) leading.push(id);
            else rest.push(id);
          }
          return leading.concat(rest);
        };
        if (view.groupBy === "flat") return flatRows();
        const rows = [];
        const accounted = new Set();
        for (const item of items) {
          if (!Array.isArray(item.sessionIds)) continue;
          item.sessionIds.forEach((id) => { accounted.add(id); });
        }
        const strays = (snap.ids || []).filter((id) => {
          const entry = snap.byId[id];
          return entry !== undefined && !accounted.has(id) && entry.origin !== "subagent" && entry.blank !== true;
        });
        const groups = [];
        for (const item of items) {
          if (!Array.isArray(item.sessionIds)) continue;
          groups.push({ key: String(item.workspaceId), memberIds: item.sessionIds });
        }
        if (strays.length > 0) groups.push({ key: "", memberIds: strays });
        for (const group of groups) {
          if (!expandedOf(group.key)) continue;
          const shown = [];
          for (const id of group.memberIds) {
            const entry = byId[id];
            if (entry === undefined || entry.origin === "subagent" || entry.blank === true) continue;
            if (archivedFilter === "default" && archived.has(id)) continue;
            if (archivedFilter === "only" && !archived.has(id)) continue;
            shown.push(id);
          }
          if (archivedFilter === "only" && shown.length === 0) continue;
          const ordered = orderOf(group.key, shown);
          for (const id of ordered) rows.push(id);
        }
        return rows;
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
            accountKey = String(owning.workspaceId);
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
          const visible = listedWorkspaceSessions(membership, snap, archived);
          ids = orderGroupSessions(accountKey, visible, snap.byId || {}, pinnedIds, archivedIds, view);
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

      // The session rows the sidebar renders, in visual order: the Workspace
      // browser's own row keys, or — on the header/footer controls — the
      // `data-session-id` a row carries. Both are read in DOM order, the only
      // source that agrees with watermark-truncated rows; exit-animation
      // clones drop their attributes and never index.
      const sidebarSessionIds = () => {
        const ids = [];
        const seen = new Set();
        for (const row of document.querySelectorAll('[data-row-key^="session:"], [data-session-id]')) {
          const key = (row.getAttribute("data-row-key") || "").slice("session:".length);
          const id = key !== "" ? key : (row.getAttribute("data-session-id") || "");
          if (id !== "" && !seen.has(id)) {
            seen.add(id);
            ids.push(id);
          }
        }
        return ids;
      };
      // Whether the Workspace browser left its search results up. Those rows are
      // the only list that drops row keys on purpose, so the session rows around
      // them are not the sidebar's numbering.
      const sidebarSearchOpen = () => document.querySelector('[aria-label][role="tree"] [role="status"]') !== null;
      const sidebarCollapsed = () => {
        try { return document.querySelector("[data-sidebar-collapsed]") !== null; } catch { return false; }
      };
      // ⌥⌘N opens the Nth visible sidebar row; `pickable` keeps blank New Session
      // and archived rows from occupying a number. A collapsed sidebar renders
      // no rows (only the icon rail), so the digit then counts the rows the
      // browser would draw once expanded, in visual order, instead of refusing.
      const jumpTask = (n) => {
        if (!(n >= 1)) return;
        const sessions = sessionsService();
        if (sessions === undefined || sessions.list === undefined) { showToast(t("toast.noSessions"), true); return; }
        const snap = sessions.list.getSnapshot();
        if (snap === undefined || snap === null) { showToast(t("toast.noSessions"), true); return; }
        const workspaces = workspacesService();
        const wsSnap = workspaces === undefined || workspaces.list === undefined ? undefined : workspaces.list.getSnapshot();
        const archived = wsSnap !== undefined && Array.isArray(wsSnap.archivedSessionIds)
          ? new Set(wsSnap.archivedSessionIds)
          : new Set();
        const pickable = (id) => {
          const entry = snap.byId[id];
          return entry !== undefined && entry.blank !== true && !archived.has(id);
        };
        const rendered = sidebarSessionIds();
        const searchOpen = sidebarSearchOpen();
        // Rendered rows are the only exact numbering; the projection covers the
        // rail and a browser that renders no row keys at all.
        let projected = false;
        let ids = searchOpen ? [] : rendered;
        if (ids.length === 0 && !searchOpen) {
          ids = deriveSidebarProjection(snap, wsSnap, readViewState());
          projected = true;
        }
        ids = ids.filter(pickable);
        // An empty DOM list is normal when the rail is collapsed, search is
        // open, or there is nothing pickable to list. Warn only when a
        // selectable session should be on screen and none of the rows carry a key.
        if (!searchOpen && !sidebarCollapsed() && rendered.length === 0 && ids.length > 0) {
          warnOnce("row-keys", "sidebar rows carry no data-row-key/data-session-id; digit jumps use the stored session order");
        }
        if (ids.length === 0) { showToast(t(searchOpen ? "toast.searchOpen" : "toast.jumpNone"), true); return; }
        if (n > ids.length) {
          const key = rendered.length > 0 && !projected ? "toast.jumpOutOfRangeShown" : "toast.jumpOutOfRange";
          showToast(t(key, { count: ids.length }), true);
          return;
        }
        const id = ids[n - 1];
        const nav = uiWorkspaceService();
        try {
          if (nav !== undefined && typeof nav.openSession === "function") nav.openSession(id);
          else sessions.open(id);
        } catch (err) {
          console.error("dsh-keyboard-shortcuts jumpTask:", err);
          return;
        }
        const collapsed = projected && rendered.length === 0 && sidebarCollapsed();
        showToast(t(collapsed ? "toast.jumpCollapsed" : "toast.jumpTask", { n, title: titleOf(id, snap) }));
      };

      const runAction = (id) => {
        if (id === "prevTask") stepTask(-1);
        else if (id === "nextTask") stepTask(1);
        else if (id === "nextReasoning") cycleReasoningEffort();
        else if (id.indexOf("jumpTask") === 0) jumpTask(Number(id.slice("jumpTask".length)));
      };

      const onKeydown = (event) => {
        const recording = recBus.getSnapshot().recording;
        // Another plugin's shortcut sheet is recording. Our own flag is set
        // while we record, so it must not swallow the chord we are capturing.
        if (recording === null && window.__dshShortcutCapture === true) return;
        // Another capture-phase handler already claimed this keystroke.
        if (event.defaultPrevented === true) return;
        if (event.isComposing === true || event.keyCode === 229) return;
        if (recording !== null) {
          if (isModifierCode(event.code)) return;
          // An empty code is not a binding; ignore it and keep recording.
          if (!event.code) return;
          event.preventDefault();
          event.stopPropagation();
          // Escape cancels the recording rather than being captured as a binding.
          if (event.code === "Escape") {
            setRecording(null);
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
          return;
        }
        for (const cmd of BASE_COMMANDS) {
          const spec = store.binding(cmd.id);
          if (!matchEvent(spec, event)) continue;
          if (cmd.id === "nextReasoning") {
            // Composer-only so Shift+Tab still moves focus elsewhere, and an
            // open composer menu consumes Shift+Tab to close itself first.
            if (!isComposerInputTarget(event.target)) continue;
            if (event.code === "Tab" && event.shiftKey && hasOpenComposerMenu()) continue;
          } else if (spec !== null && spec !== undefined && !spec.ctrl && !spec.meta && !spec.alt && isTextEntryTarget(event.target)) {
            // A binding without Ctrl/⌘/Alt is ordinary typing while a text
            // field has focus; leave it to the field.
            continue;
          }
          // 按住不放只算一次，避免一路跳过任务。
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
      };
      window.addEventListener("keydown", onKeydown, true);
      ctx.effect(() => () => {
        window.removeEventListener("keydown", onKeydown, true);
        if (toastTimer) window.clearTimeout(toastTimer);
        setRecording(null);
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
        React.useEffect(() => () => { setRecording(null); }, []);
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
          if (!GROUPS.some((g) => g.id === cmd.group)) continue;
          if (!byGroup.has(cmd.group)) byGroup.set(cmd.group, []);
          byGroup.get(cmd.group).push(cmd);
        }
        const rows = [];
        for (const group of GROUPS) {
          const list = byGroup.get(group.id);
          if (list === undefined || list.length === 0) continue;
          const heading = t(group.labelKey);
          rows.push(React.createElement("tr", { key: "g:" + group.id, className: "dks-group" },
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
                  onClick: () => setRecording(id)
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
    // Services required before mount.
    exports.inject = ["slots", "sessions", "workspaces", "uiWorkspace", "locale"];
    return module.exports;
  }
});
