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
    const h = React.createElement;

    const KEYS_KEY = "dsh.keyboard-shortcuts.keys";
    const PLUGIN = "dsh-keyboard-shortcuts";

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
    BASE_COMMANDS.push(
      { id: "files.searchContent", group: "files" },
      { id: "mentionFile", group: "files" }
    );

    const chord = (mods) => ({
      ctrl: !!mods.ctrl,
      alt: !!mods.alt,
      shift: !!mods.shift,
      meta: !!mods.meta,
      code: mods.code
    });

    const WIN_DEFAULTS = {
      prevTask: chord({ ctrl: true, code: "BracketLeft" }),
      nextTask: chord({ ctrl: true, code: "BracketRight" }),
      nextReasoning: chord({ shift: true, code: "Tab" }),
      "files.searchContent": chord({ ctrl: true, shift: true, code: "KeyF" }),
      mentionFile: chord({ ctrl: true, alt: true, code: "KeyI" })
    };
    const MAC_DEFAULTS = {
      prevTask: chord({ meta: true, code: "BracketLeft" }),
      nextTask: chord({ meta: true, code: "BracketRight" }),
      nextReasoning: chord({ shift: true, code: "Tab" }),
      "files.searchContent": chord({ meta: true, shift: true, code: "KeyF" }),
      mentionFile: chord({ meta: true, alt: true, code: "KeyI" })
    };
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
        "group.files": "文件与搜索",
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
        "label.files.searchContent": "搜索文件内容（Find in Files）",
        "label.mentionFile": "@ 当前文件到对话",
        "toast.mentionMissing": "没有可引用的文件",
        "palette.overlay": "文件与内容搜索",
        "palette.placeholder": "搜索文件名或文件内容",
        "palette.empty": "没有匹配的文件或内容",
        "palette.emptyQuery": "输入要搜索的文件名或内容；用 .* 等正则请打开「正则」",
        "palette.emptyRegex": "输入正则表达式",
        "palette.searching": "正在搜索文件与内容…",
        "palette.invalidPattern": "正则表达式无效",
        "palette.searchFail": "搜索失败",
        "palette.indexFail": "读取工作区文件失败",
        "palette.truncated": "结果已截断，试试更精确的关键字",
        "palette.noWorkspace": "当前会话没有工作区",
        "palette.remoteUnsupported": "远程 SSH 主机暂不支持本地文件/内容搜索",
        "palette.noSession": "没有打开的会话",
        "palette.unauthorized": "页面未通过鉴权，请用 dsh web 打印的地址重新打开",
        "palette.filesGroup": "文件",
        "palette.hint": "↑↓ 选择    ⏎ 打开    右侧开关：正则 / 区分大小写    Esc 关闭",
        "palette.regex": "正则",
        "palette.caseSensitive": "区分大小写",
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
        "group.files": "Files and search",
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
        "label.files.searchContent": "Search file contents (Find in Files)",
        "label.mentionFile": "Mention current file in chat",
        "toast.mentionMissing": "No file to mention",
        "palette.overlay": "File and content search",
        "palette.placeholder": "Search file names or contents",
        "palette.empty": "No matching files or content",
        "palette.emptyQuery": "Type a filename or text to find inside files; turn on Regex for .* and friends",
        "palette.emptyRegex": "Type a regular expression",
        "palette.searching": "Searching files and contents…",
        "palette.invalidPattern": "Invalid regular expression",
        "palette.searchFail": "Search failed",
        "palette.indexFail": "Could not list workspace files",
        "palette.truncated": "Results truncated — try a more specific query",
        "palette.noWorkspace": "This session has no workspace",
        "palette.remoteUnsupported": "Local file/content search is unavailable on remote SSH hosts",
        "palette.noSession": "No session is open",
        "palette.unauthorized": "Not authenticated — reopen the URL printed by dsh web",
        "palette.filesGroup": "Files",
        "palette.hint": "↑↓ Select    ⏎ Open    Toggle Regex / Case on the right    Esc Close",
        "palette.regex": "Regex",
        "palette.caseSensitive": "Case sensitive",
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
      ".dks-toast.dks-warn{background:var(--dsw-alias-state-warn-primary,#8a5a12)}",
      ".dks-cover{position:fixed;inset:0;z-index:240;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;background:rgba(16,18,22,.28);pointer-events:auto}",
      ".dks-card{width:min(640px,100%);max-height:min(72vh,640px);display:flex;flex-direction:column;border-radius:14px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary);box-shadow:0 18px 60px rgba(0,0,0,.22);border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.08));overflow:hidden}",
      ".dks-cardhead{display:flex;align-items:center;gap:8px;padding:10px 12px 8px;border-bottom:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.06))}",
      ".dks-input{flex:1;min-width:0;height:32px;border:0;outline:none;background:transparent;color:inherit;font:inherit;font-size:14px}",
      ".dks-input::placeholder{color:var(--dsw-alias-label-tertiary)}",
      ".dks-opts{flex:none;display:flex;gap:2px}",
      ".dks-opt{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11px;font-weight:500;padding:3px 7px;border-radius:999px;cursor:pointer;white-space:nowrap}",
      ".dks-opt:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}",
      ".dks-opt[data-on=true]{background:var(--dsw-alias-bg-multi-select,rgba(61,111,217,.16));color:var(--dsw-alias-link,#3d6fd9)}",
      ".dks-palist{flex:1;min-height:0;overflow:auto;padding:6px}",
      ".dks-pagroup{padding:2px 0 4px}",
      ".dks-pagroup+.dks-pagroup{margin-top:4px;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.06))}",
      ".dks-paghead{display:flex;align-items:center;gap:8px;padding:4px 10px 3px;min-width:0}",
      ".dks-pagname{flex:none;max-width:45%;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".dks-pagpath{min-width:0;flex:1;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".dks-paglyph{flex:none;width:22px;height:22px;border-radius:6px;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-module-platform,#eef3f8);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:600}",
      ".dks-parow{width:100%;display:flex;align-items:baseline;gap:10px;text-align:left;border:0;background:transparent;color:inherit;font:inherit;border-radius:10px;padding:4px 10px;cursor:pointer}",
      ".dks-parow:hover,.dks-parow.dks-paactive{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}",
      ".dks-pafrow{width:100%;display:flex;align-items:center;gap:10px;text-align:left;border:0;background:transparent;color:inherit;font:inherit;border-radius:10px;padding:6px 10px;cursor:pointer;min-width:0}",
      ".dks-pafrow:hover,.dks-pafrow.dks-paactive{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}",
      ".dks-pafname{flex:none;max-width:50%;font-size:12.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-primary)}",
      ".dks-pafpath{flex:1;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".dks-palineno{flex:none;min-width:2.75em;text-align:right;font-variant-numeric:tabular-nums;font-size:11px;color:var(--dsw-alias-label-tertiary);line-height:1.5}",
      ".dks-pacode{flex:1;min-width:0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.5;white-space:pre;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-primary)}",
      ".dks-pastatus{padding:28px 16px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px}",
      ".dks-pawarn{color:var(--dsw-alias-state-error-primary,#c45)}",
      ".dks-pamark{background:var(--dsw-alias-bg-multi-select,rgba(61,111,217,.16));color:inherit;border-radius:3px;padding:0 1px}",
      ".dks-pafoot{padding:8px 12px 10px;border-top:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.06));color:var(--dsw-alias-label-tertiary);font-size:11px;letter-spacing:.01em}"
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

    const CODE_LABELS = {
      Comma: ",", Period: ".", Slash: "/", Backquote: "`", Minus: "-", Equal: "=",
      BracketLeft: "[", BracketRight: "]", Backslash: "\\", IntlBackslash: "\\",
      Semicolon: ";", Quote: "'", Escape: "Esc", Enter: "Enter", Space: "Space", Tab: "Tab",
      Backspace: "⌫", Delete: "Del", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→"
    };
    const codeLabelOf = (code) => {
      if (typeof code !== "string") return code;
      if (Object.hasOwn(CODE_LABELS, code)) return CODE_LABELS[code];
      const match = /^(?:Key|Digit|Numpad)(.*)$/.exec(code);
      return match ? match[1] : code;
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

    const eventToSpec = (event) => cloneSpec({
      ctrl: event.ctrlKey,
      alt: event.altKey,
      shift: event.shiftKey,
      meta: event.metaKey,
      code: event.code
    });
    const matchEvent = (spec, event) => sameSpec(cloneSpec(spec), eventToSpec(event));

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

    const BARE_NAV_CODES = new Set([
      "Enter", "NumpadEnter", "Backspace", "Delete", "Tab",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"
    ]);

    // Whether a keystroke can be recorded as a binding: it needs a modifier
    // beyond Shift (an unmodified key is ordinary typing) and must not be one
    // of the browser's reserved Ctrl/⌘ chords.
    const recordableEvent = (event) => {
      const hasPrimaryMod = !!(event.ctrlKey || event.metaKey || event.altKey);
      if (!hasPrimaryMod) {
        if (typeof event.key === "string" && event.key.length === 1) return "bare";
        if (!event.shiftKey) {
          const code = typeof event.code === "string" ? event.code : "";
          const key = typeof event.key === "string" ? event.key : "";
          if (BARE_NAV_CODES.has(code) || BARE_NAV_CODES.has(key) || code.startsWith("Arrow") || key.startsWith("Arrow")) {
            return "bare";
          }
        }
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
            base[cmd.id] = cloneSpec(v);
          }
        }
      } catch {}
      return base;
    };

    // This plugin's own chords only: task/session navigation plus the
    // file/content search and current-file mention actions moved out of
    // dsh-idea. Editor, Git and database bindings live in those plugins.
    const COMMANDS = BASE_COMMANDS.map((cmd) => ({
      id: cmd.id,
      group: cmd.group || "session",
      default: cloneSpec(PLATFORM_DEFAULTS[cmd.id])
    }));

    const createStore = () => {
      const listeners = new Set();
      let bindings = readBindings(COMMANDS);
      const notify = () => {
        for (const fn of listeners) {
          try { fn(); } catch {}
        }
      };
      const persist = () => {
        try { window.localStorage.setItem(KEYS_KEY, JSON.stringify(bindings)); } catch {}
      };
      const defaults = () => Object.fromEntries(COMMANDS.map((cmd) => [cmd.id, cloneSpec(cmd.default)]));

      return {
        commands: () => COMMANDS,
        all: () => bindings,
        set: (id, spec) => {
          bindings = { ...bindings, [id]: cloneSpec(spec) };
          persist();
          notify();
        },
        resetAll: () => {
          bindings = defaults();
          persist();
          notify();
        },
        reload: () => {
          bindings = readBindings(COMMANDS);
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

      const service = (name) => {
        try { return ctx.get(name); } catch { return undefined; }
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
        let prevRaw = null;
        try { prevRaw = window.localStorage.getItem(SHORTCUT_DOCUMENT_KEY); } catch {}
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
          try {
            if (prevRaw === null) window.localStorage.removeItem(SHORTCUT_DOCUMENT_KEY);
            else window.localStorage.setItem(SHORTCUT_DOCUMENT_KEY, prevRaw);
          } catch {}
          console.error("dsh-keyboard-shortcuts writeRefusedEdit:", err);
          return { status: "write-failed", snapshot };
        }
        const accepted = shortcuts.config.getSnapshot();
        return { status: "saved", snapshot: accepted === undefined ? snapshot : accepted };
      };

      let disposed = false;
      ctx.effect(() => () => { disposed = true; });

      const unlockWebChords = () => {
        if (disposed) return;
        const shortcuts = ctx.get("shortcuts");
        if (shortcuts === undefined || shortcuts === null) return;
        // Probe only what is really there; a renamed field means the stock
        // behaviour, never a half-installed wrapper.
        if (shortcuts.__dksWebChords === true) return;
        const registry = shortcuts.registry;
        if (registry === undefined || registry === null) return;
        if (typeof registry.refreshLabels !== "function") return;
        Object.defineProperty(shortcuts, "__dksWebChords", { value: true, configurable: true });

        let wrappedDescribe = null;
        let origDescribe = null;
        // 1. The editor asks this before it saves; clearing the verdict here is
        //    what stops 「该浏览器不支持该组合」 from appearing at capture time.
        if (typeof shortcuts.describeBinding === "function") {
          origDescribe = shortcuts.describeBinding;
          wrappedDescribe = function describeBinding(binding) {
            if (disposed) return origDescribe.call(this, binding);
            const result = origDescribe.call(this, binding);
            if (result === null || result === undefined || result.issue !== WEB_ISSUE) return result;
            return { ...result, issue: null };
          };
          shortcuts.describeBinding = wrappedDescribe;
        }

        // 2. Every accepted-or-rejected publish recomputes the verdicts and
        //    rebuilds the dispatch map, so the rows are re-enabled right after.
        const origRefresh = registry.refreshLabels;
        const wrappedRefresh = function refreshLabels(...args) {
          const result = origRefresh.apply(this, args);
          if (!disposed) {
            try { reseedRefusedRows(this); } catch (err) { console.error("dsh-keyboard-shortcuts reseed:", err); }
          }
          return result;
        };
        registry.refreshLabels = wrappedRefresh;

        let wrappedEdit = null;
        let origEdit = null;
        // 3. The persistence layer validates again; a save refused only by the
        //    Web allowlist is written here instead, through the same document.
        if (typeof shortcuts.edit === "function") {
          origEdit = shortcuts.edit;
          wrappedEdit = async function editShortcut(operation, revision) {
            if (disposed) return origEdit.call(this, operation, revision);
            const result = await origEdit.call(this, operation, revision);
            if (disposed || result === null || result === undefined) return result;
            if (result.status !== "conflict" || result.issue !== WEB_ISSUE) return result;
            const written = writeRefusedEdit(this, registry, operation, revision);
            return written === undefined ? result : written;
          };
          shortcuts.edit = wrappedEdit;
        }

        let wrappedDispatch = null;
        let origDispatch = null;
        // 4. ⌘1/Ctrl+1 is the host's workspace.files chord. Its second press
        //    focuses the host's file search instead of collapsing the sidebar.
        //    Wrap dispatch — the single path every keydown takes — and collapse
        //    here when a file tab is showing. Every other state is passed to the
        //    host, so the first press still opens the files page and no duplicate
        //    ⌘1 row appears in the settings table.
        if (typeof registry.dispatch === "function") {
          origDispatch = registry.dispatch;
          wrappedDispatch = function dispatchShortcut(gesture, context, consume) {
            if (disposed) return origDispatch.call(this, gesture, context, consume);
            // Ignore `gesture.defaultPrevented`: a fixed listener (the file
            // search box) consumes ⌘1 before dispatch, which is exactly the
            // second-press case we must take over.
            const primaryMod = gesture !== null && gesture !== undefined && (IS_MAC ? (gesture.meta && !gesture.control) : (gesture.control && !gesture.meta));
            if (gesture !== null && gesture !== undefined && gesture.code === "Digit1"
              && !gesture.repeat && !gesture.composing
              && primaryMod && !gesture.alt && !gesture.shift) {
              const sidebar = service("sidebarRight");
              if (sidebar !== null && sidebar !== undefined && typeof sidebar.isExpanded === "function"
                && typeof sidebar.toggleExpanded === "function" && typeof sidebar.active === "function") {
                let expanded = false;
                let active;
                try { expanded = sidebar.isExpanded() === true; } catch {}
                try { active = sidebar.active(); } catch {}
                // The active tab is file-related when it is the files page
                // (`sidebar://files`, kind "files") or an opened file preview
                // (`dsh-resource://file/...`, kind "text"). After opening a
                // preview the kind flips from "files" to "text", so checking
                // only "files" misses the second press — the reported bug.
                const kind = active !== null && active !== undefined ? active.kind : "";
                const contentId = active !== null && active !== undefined && typeof active.contentId === "string" ? active.contentId : "";
                const fileTab = kind === "files" || kind === "text"
                  || contentId === "sidebar://files" || contentId.indexOf("dsh-resource://file/") === 0;
                if (expanded && fileTab) {
                  consume();
                  try { sidebar.toggleExpanded(); } catch {}
                  return { status: "handled", commandId: "workspace.files" };
                }
              }
            }
            return origDispatch.call(this, gesture, context, consume);
          };
          registry.dispatch = wrappedDispatch;
        }

        ctx.effect(() => () => {
          if (wrappedDescribe && shortcuts.describeBinding === wrappedDescribe) shortcuts.describeBinding = origDescribe;
          if (registry.refreshLabels === wrappedRefresh) registry.refreshLabels = origRefresh;
          if (wrappedEdit && shortcuts.edit === wrappedEdit) shortcuts.edit = origEdit;
          if (wrappedDispatch && registry.dispatch === wrappedDispatch) registry.dispatch = origDispatch;
          try { delete shortcuts.__dksWebChords; } catch {}
        });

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
          const loc = service("locale");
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
      const loc = service("locale");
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

      // ── file/content search and current-file mention ────────────────────
      // One palette searches both workspace file names and file contents.
      // File names use a cached index walk; contents keep the ripgrep-backed
      // route that used to live in dsh-idea's navigator.
      const CONTENT_SEARCH_PATH = "/plugins/dsh-keyboard-shortcuts/content-search";
      const FILE_INDEX_PATH = "/plugins/dsh-keyboard-shortcuts/file-index";
      const CONTENT_OPTIONS_KEY = "dsh.files-navigator.content";
      const FILE_PREFIX = "dsh-resource://file/";
      const CONTENT_DEBOUNCE_MS = 220;
      const FILE_INDEX_TTL_MS = 30000;
      const FILE_RESULTS_MAX = 80;
      const NO_MATCH = -Infinity;

      const readContentOptions = () => {
        const out = { regex: false, caseSensitive: false };
        try {
          const raw = window.localStorage.getItem(CONTENT_OPTIONS_KEY);
          if (raw === null || raw === "") return out;
          const parsed = JSON.parse(raw);
          if (parsed === null || typeof parsed !== "object") return out;
          out.regex = parsed.regex === true;
          out.caseSensitive = parsed.caseSensitive === true;
        } catch {}
        return out;
      };
      const writeContentOptions = (opts) => {
        try {
          window.localStorage.setItem(CONTENT_OPTIONS_KEY, JSON.stringify({
            regex: opts.regex === true,
            caseSensitive: opts.caseSensitive === true
          }));
        } catch {}
      };

      const encodeSegment = (segment) => encodeURIComponent(segment).replace(/%3A/gi, ":");
      const encodePath = (path) => path.split("/").map(encodeSegment).join("/");
      const isAbsWorkspacePath = (p) => p.startsWith("/") || /^[A-Za-z]:[/\\]/.test(p) || p.startsWith("\\\\");
      const resolveWorkspacePath = (cwd, p) => {
        const normalized = String(p || "").replace(/\\/g, "/");
        if (isAbsWorkspacePath(normalized)) return normalized;
        const root = cwd === undefined || cwd === null || cwd === "" ? "" : String(cwd).replace(/\\/g, "/").replace(/\/+$/, "");
        const clean = normalized.replace(/^(?:\.\/)+/, "");
        if (root === "") return clean;
        if (clean === "") return root;
        return root + "/" + clean;
      };
      const relativizeToCwd = (p, cwd) => {
        const normalized = String(p || "").replace(/\\/g, "/");
        const root = cwd === undefined || cwd === null || cwd === "" ? "" : String(cwd).replace(/\\/g, "/").replace(/\/+$/, "");
        if (root === "") return normalized;
        const prefix = root + "/";
        const caseless = /^[A-Za-z]:\//.test(prefix) || prefix.startsWith("//");
        const head = normalized.slice(0, prefix.length);
        const match = caseless ? head.toLowerCase() === prefix.toLowerCase() : head === prefix;
        return match ? normalized.slice(prefix.length) : normalized;
      };
      const fileAddressFor = (sessionId, cwd, path, hostId) => {
        const resolved = resolveWorkspacePath(cwd, path).replace(/^(?:\.\/)+/, "");
        const query = typeof hostId === "string" && hostId !== "" ? "?host=" + encodeURIComponent(hostId) : "";
        return FILE_PREFIX + "session/" + encodeSegment(sessionId) + "/" + encodePath(resolved) + query;
      };
      const sessionHostOf = (sessions, sessionId) => {
        if (!sessions || typeof sessions.get !== "function" || typeof sessionId !== "string" || sessionId === "") return undefined;
        try {
          const live = sessions.get(sessionId);
          const face = live && live.projections && typeof live.projections.faceOf === "function"
            ? live.projections.faceOf("workingDirectoryHost")
            : undefined;
          const host = face && typeof face.getSnapshot === "function" ? face.getSnapshot() : undefined;
          if (host && typeof host === "object" && typeof host.id === "string" && host.id !== "") {
            return { id: host.id, cwd: typeof host.cwd === "string" ? host.cwd : undefined };
          }
        } catch {}
        return undefined;
      };
      const workspaceDirsFor = (session) => {
        if (session === null || session === undefined) return [];
        const dirs = [];
        const seen = new Set();
        const add = (p) => {
          if (typeof p !== "string" || p === "") return;
          const key = p.replace(/\\/g, "/").replace(/\/+$/, "");
          if (key === "" || seen.has(key)) return;
          seen.add(key);
          dirs.push(p);
        };
        add(session.cwd);
        try {
          const workspaces = service("workspaces");
          const wsSnap = workspaces && workspaces.list && typeof workspaces.list.getSnapshot === "function"
            ? workspaces.list.getSnapshot()
            : undefined;
          const envSource = workspaces && workspaces.environments;
          const envs = envSource && typeof envSource.getSnapshot === "function" ? envSource.getSnapshot() : undefined;
          const items = wsSnap && Array.isArray(wsSnap.items) ? wsSnap.items : [];
          if (Array.isArray(envs) && items.length > 0) {
            const owner = items.find((item) => item && Array.isArray(item.sessionIds) && item.sessionIds.indexOf(session.id) !== -1);
            if (owner && typeof owner.defaultEnvironmentId === "string" && owner.defaultEnvironmentId !== "") {
              const env = envs.find((e) => e && e.environmentId === owner.defaultEnvironmentId);
              if (env && Array.isArray(env.resources)) {
                for (const res of env.resources) {
                  if (res && res.kind === "dir" && typeof res.path === "string") add(res.path);
                }
              }
            }
          }
        } catch {}
        return dirs;
      };
      const parseFileAddress = (address) => {
        if (typeof address !== "string" || address.indexOf(FILE_PREFIX + "session/") !== 0) return null;
        const end = address.search(/[?#]/);
        const stripped = end < 0 ? address : address.slice(0, end);
        const rest = stripped.slice((FILE_PREFIX + "session/").length);
        const slash = rest.indexOf("/");
        if (slash < 0) {
          let sessionId = rest;
          try { sessionId = decodeURIComponent(sessionId); } catch {}
          return { sessionId, rel: "", path: "" };
        }
        let sessionId = rest.slice(0, slash);
        let decodedPath = rest.slice(slash + 1);
        try { sessionId = decodeURIComponent(sessionId); } catch {}
        try {
          decodedPath = decodedPath.split("/").map((part) => {
            try { return decodeURIComponent(part); } catch { return part; }
          }).join("/");
        } catch {}
        return { sessionId, rel: decodedPath, path: decodedPath };
      };
      const basenameOf = (path) => {
        const trimmed = String(path || "").replace(/[/\\]+$/, "");
        const cut = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
        return cut < 0 ? trimmed : trimmed.slice(cut + 1);
      };
      const extGlyph = (name) => {
        const dot = String(name || "").lastIndexOf(".");
        if (dot <= 0 || dot === name.length - 1) return "•";
        const ext = name.slice(dot + 1).toLowerCase();
        return ext.length <= 3 ? ext : ext.slice(0, 2);
      };
      // Fuzzy file-name matching: exact > prefix > substring > subsequence,
      // scored against the basename and the workspace-relative path.
      const fuzzyMatch = (query, text) => {
        if (!query) return 1;
        if (!text) return NO_MATCH;
        const q = query.toLowerCase();
        const raw = String(text);
        const t = raw.toLowerCase();
        if (t === q) return 100000;
        if (t.startsWith(q)) return 80000 - t.length;
        const idx = t.indexOf(q);
        if (idx >= 0) return 60000 - idx * 25 - t.length;
        let qi = 0;
        let score = 0;
        let last = -2;
        for (let i = 0; i < t.length && qi < q.length; i++) {
          if (t[i] !== q[qi]) continue;
          let add = 8;
          if (i === last + 1) add += 18;
          if (i === 0) add += 14;
          else {
            const prev = raw[i - 1];
            if (prev === "/" || prev === "-" || prev === "_" || prev === ".") add += 14;
            else if (prev >= "a" && prev <= "z" && raw[i] >= "A" && raw[i] <= "Z") add += 12;
          }
          score += add;
          last = i;
          qi += 1;
        }
        if (qi < q.length) return NO_MATCH;
        return score - (t.length - q.length);
      };
      const scoreFile = (query, file) => {
        const tokens = String(query || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (tokens.length === 0) return 1;
        const name = file.name || "";
        const rel = file.rel || "";
        const stem = name.replace(/\.[^.]+$/, "");
        let total = 0;
        for (let i = 0; i < tokens.length; i++) {
          const tok = tokens[i];
          const ns = Math.max(fuzzyMatch(tok, name), fuzzyMatch(tok, stem));
          const rs = fuzzyMatch(tok, rel);
          const best = Math.max(ns, rs === NO_MATCH ? NO_MATCH : Math.floor(rs * 0.55));
          if (best === NO_MATCH) return NO_MATCH;
          total += best;
        }
        return total;
      };
      const filterFiles = (files, query) => {
        const q = query.trim();
        if (q === "") return [];
        const scored = [];
        for (let i = 0; i < files.length; i++) {
          const s = scoreFile(q, files[i]);
          if (s === NO_MATCH) continue;
          scored.push({ file: files[i], s });
        }
        scored.sort((a, b) => (b.s - a.s) || a.file.rel.length - b.file.rel.length || a.file.name.localeCompare(b.file.name));
        const best = scored.length <= FILE_RESULTS_MAX ? scored : scored.slice(0, FILE_RESULTS_MAX);
        return best.map((row) => row.file);
      };
      const highlightQuery = (text, query) => {
        const body = String(text == null ? "" : text);
        const tok = String(query || "").trim().split(/\s+/)[0] || "";
        if (body === "" || tok === "") return body;
        const at = body.toLowerCase().indexOf(tok.toLowerCase());
        if (at < 0) return body;
        return h(React.Fragment, null,
          body.slice(0, at),
          h("mark", { className: "dks-pamark" }, body.slice(at, at + tok.length)),
          body.slice(at + tok.length)
        );
      };
      const originOf = () => {
        try {
          const o = window.location.origin;
          return o !== undefined && o !== "null" ? o : "http://dsh.internal";
        } catch { return "http://dsh.internal"; }
      };
      const postJson = async (path, body, signal) => {
        const response = await fetch(new URL(path, originOf()), {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
          ...(signal ? { signal } : {})
        });
        let data = null;
        try { data = await response.json(); } catch {}
        if (!response.ok) {
          const err = new Error((data && data.error) ? String(data.error) : ("HTTP " + response.status));
          err.status = response.status;
          throw err;
        }
        return data;
      };

      const uiSessionId = () => {
        try {
          const ui = service("uiSession");
          const source = ui === undefined || ui.adapter === undefined ? undefined : ui.adapter.current;
          if (source === undefined || typeof source.getSnapshot !== "function") return undefined;
          const key = source.getSnapshot()?.key;
          return key === undefined || key === null || key === "" ? undefined : key;
        } catch { return undefined; }
      };
      const currentSession = () => {
        const sessions = service("sessions");
        const snap = sessions === undefined || sessions === null || sessions.list === undefined
          ? undefined
          : sessions.list.getSnapshot();
        if (snap === undefined || snap === null) return null;
        const id = uiSessionId() ?? mainSessionId(snap);
        if (id === undefined || id === null) return null;
        const entry = snap.byId === undefined ? undefined : snap.byId[id];
        const host = sessionHostOf(sessions, id);
        const cwd = entry !== undefined && typeof entry.cwd === "string" ? entry.cwd : "";
        return { id, cwd, hostId: host ? host.id : undefined };
      };

      // Official document previews start with the workspace navigator hidden
      // (`open === undefined`). When a specific workspace file is shown, open
      // that preview's file tree by default once per pane; a later toggle or
      // Escape choice is left to the reader.
      const MAX_AUTO_OPENED_PANES = 64;
      const autoOpenedPreviewPanes = new Set();
      const previewObserverOptions = {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["aria-expanded", "data-sidebar-right-open", "data-dockkit-content", "data-sidebar-right-tab", "data-dockkit-pane-active"]
      };
      const findPreviewObserverRoot = () => (
        document.querySelector("[data-sidebar-right-panel]")
        || document.querySelector("[data-slot='sidebar-right']")
      );
      let previewTreeObserver = null;
      let previewObservedRoot = null;
      const syncPreviewObserverScope = () => {
        if (disposed || previewTreeObserver === null) return;
        const stableRoot = document.body || document.documentElement;
        if (stableRoot !== null && (previewObservedRoot === null || !previewObservedRoot.isConnected || previewObservedRoot !== stableRoot)) {
          previewTreeObserver.disconnect();
          previewObservedRoot = stableRoot;
          previewTreeObserver.observe(previewObservedRoot, previewObserverOptions);
        }
      };
      const ensureDefaultPreviewTree = () => {
        if (disposed) return;
        syncPreviewObserverScope();
        const scope = findPreviewObserverRoot() || document;
        const toggles = scope.querySelectorAll("[data-files-navigator-toggle]");
        for (let i = 0; i < toggles.length; i++) {
          const toggle = toggles[i];
          if (toggle.getAttribute("aria-expanded") !== "false") continue;
          if (typeof toggle.getClientRects === "function" && toggle.getClientRects().length === 0) continue;
          const pane = typeof toggle.closest === "function" ? toggle.closest("[data-dockkit-pane]") : null;
          if (pane === null) continue;
          const panel = typeof toggle.closest === "function" ? toggle.closest("[data-sidebar-right-panel]") : null;
          if (panel !== null && !panel.hasAttribute("data-sidebar-right-open")) continue;
          const paneId = pane.getAttribute("data-dockkit-pane") || "";
          const sessionId = panel !== null ? (panel.getAttribute("data-sidebar-right-session") || "") : "";
          const key = sessionId + ":" + paneId;
          if (autoOpenedPreviewPanes.has(key)) continue;
          if (autoOpenedPreviewPanes.size >= MAX_AUTO_OPENED_PANES) {
            autoOpenedPreviewPanes.delete(autoOpenedPreviewPanes.values().next().value);
          }
          autoOpenedPreviewPanes.add(key);
          try { toggle.click(); } catch {}
        }
      };
      let previewTreeTimer = 0;
      const scheduleDefaultPreviewTree = () => {
        if (disposed || previewTreeTimer !== 0) return;
        previewTreeTimer = window.setTimeout(() => {
          previewTreeTimer = 0;
          ensureDefaultPreviewTree();
        }, 120);
      };
      if (typeof MutationObserver === "function") {
        previewTreeObserver = new MutationObserver(scheduleDefaultPreviewTree);
        previewObservedRoot = document.body || document.documentElement;
        if (previewObservedRoot !== null) {
          previewTreeObserver.observe(previewObservedRoot, previewObserverOptions);
        }
        ctx.effect(() => () => {
          previewTreeObserver.disconnect();
          previewObservedRoot = null;
          autoOpenedPreviewPanes.clear();
          if (previewTreeTimer !== 0) { window.clearTimeout(previewTreeTimer); previewTreeTimer = 0; }
        });
        scheduleDefaultPreviewTree();
      }

      const fileIndexCache = { key: "", at: 0, files: [], truncated: false, inflightKey: "", inflight: null, generation: 0 };
      const readFileIndex = async (session) => {
        if (session === null) return { files: [], truncated: false, error: "palette.noSession" };
        if (session.hostId) return { files: [], truncated: false, error: "palette.remoteUnsupported" };
        const dirs = workspaceDirsFor(session);
        if (dirs.length === 0) return { files: [], truncated: false, error: "palette.noWorkspace" };
        const multi = dirs.length > 1;
        const key = session.id + "\0" + dirs.join("\0");
        const now = Date.now();
        if (fileIndexCache.inflight !== null && fileIndexCache.inflightKey === key) return fileIndexCache.inflight;
        if (fileIndexCache.key === key && now - fileIndexCache.at < FILE_INDEX_TTL_MS) {
          return { files: fileIndexCache.files, truncated: fileIndexCache.truncated, error: "" };
        }
        const generation = ++fileIndexCache.generation;
        const superseded = () => fileIndexCache.generation !== generation;
        const work = (async () => {
          const signal = typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
            ? AbortSignal.timeout(15_000)
            : undefined;
          const settled = await Promise.allSettled(dirs.map(async (dir) => {
            const data = await postJson(FILE_INDEX_PATH, { cwd: dir }, signal);
            const rows = data !== null && typeof data === "object" && Array.isArray(data.files) ? data.files : [];
            const prefix = multi ? basenameOf(dir) + "/" : "";
            return {
              truncated: data !== null && typeof data === "object" && data.truncated === true,
              files: rows
                .filter((row) => row !== null && typeof row === "object" && typeof row.path === "string" && typeof row.name === "string")
                .map((row) => {
                  const baseRel = typeof row.rel === "string" && row.rel !== "" ? row.rel : row.path;
                  return {
                    path: row.path,
                    rel: prefix + baseRel,
                    name: row.name
                  };
                })
            };
          }));
          const files = [];
          const seenPaths = new Set();
          let truncated = false;
          let okCount = 0;
          let firstErr = null;
          for (const entry of settled) {
            if (entry.status !== "fulfilled") {
              if (firstErr === null) firstErr = entry.reason;
              continue;
            }
            okCount += 1;
            if (entry.value.truncated) truncated = true;
            for (const f of entry.value.files) {
              if (seenPaths.has(f.path)) continue;
              seenPaths.add(f.path);
              files.push(f);
            }
          }
          if (okCount === 0) {
            if (!superseded()) {
              fileIndexCache.inflight = null;
              fileIndexCache.inflightKey = "";
            }
            return {
              files: [],
              truncated: false,
              error: firstErr && firstErr.status === 401 ? "palette.unauthorized" : "palette.indexFail"
            };
          }
          if (!superseded()) {
            fileIndexCache.key = key;
            fileIndexCache.at = Date.now();
            fileIndexCache.files = files;
            fileIndexCache.truncated = truncated;
            fileIndexCache.inflight = null;
            fileIndexCache.inflightKey = "";
          }
          return { files, truncated, error: "" };
        })();
        fileIndexCache.inflightKey = key;
        fileIndexCache.inflight = work;
        return work;
      };

      // The chip ref is a bare path — no `:line` suffix — so the host can
      // open it on click. The line range is carried separately as plain text.
      const formatFileMention = (rel) => {
        const path = String(rel || "").replace(/\\/g, "/").replace(/^(?:\.\/)+/, "");
        if (path === "") return "";
        if (/[\u0000-\u001f\u007f-\u009f"]/.test(path)) return "";
        if (/\s/.test(path)) return '@"' + path + '"';
        return "@" + path;
      };
      const lineNoteOf = (lines) => {
        if (lines === null || lines === undefined || lines.start <= 0) return "";
        const n = lines.start === lines.end ? String(lines.start) : (lines.start + "-" + lines.end);
        return "L" + n;
      };

      // A reference chip's `ref` must be a bare file path: the host's
      // openReference treats the entire ref as a path, so a `:start-end`
      // suffix would make the chip open a nonexistent file. The line range is
      // inserted as ordinary text right after the chip so the model still
      // receives it in the prompt, without breaking click-to-open.
      const insertMention = (mention, label, lineNote) => {
        if (mention === "") return false;
        const session = currentSession();
        if (session === null) return false;
        const conversation = service("conversation");
        const input = conversation === undefined ? undefined : conversation.input;
        if (input === undefined || typeof input.shell !== "function") return false;
        let shell;
        try { shell = input.shell(session.id); } catch (err) {
          console.warn("dsh-keyboard-shortcuts input.shell:", err);
          return false;
        }
        if (shell === null || shell === undefined || typeof shell.insertReference !== "function") return false;
        if (shell.state === undefined || typeof shell.state.getSnapshot !== "function") return false;
        try {
          const spanAt = () => {
            const snap = shell.state.getSnapshot();
            let start = typeof snap.draft === "string" ? snap.draft.length : 0;
            let end = start;
            if (typeof shell.caretSpan === "function") {
              const caret = shell.caretSpan();
              if (caret !== null && caret !== undefined && typeof caret.start === "number") {
                start = caret.start;
                end = typeof caret.end === "number" ? caret.end : caret.start;
              }
            }
            return { start, end, draftRev: snap.draftRev };
          };
          const ok = shell.insertReference({
            source: "reference",
            ref: mention,
            label: label || basenameOf(mention),
            appearance: "file",
            clipboardText: mention
          }, spanAt());
          if (ok !== true) return false;
          if (lineNote !== undefined && lineNote !== "" && typeof shell.insertText === "function") {
            // The chip insertion bumps the revision, so take a fresh span.
            shell.insertText(" " + lineNote, spanAt());
          }
          if (typeof shell.focus === "function") shell.focus();
          return true;
        } catch (err) {
          console.warn("dsh-keyboard-shortcuts insertReference:", err);
          return false;
        }
      };

      const cmLineNumberOfNode = (el) => {
        const cmLine = el.closest(".cm-line");
        if (cmLine === null) return 0;
        const editor = cmLine.closest(".cm-editor");
        if (editor === null) return 0;
        try {
          const lineBox = cmLine.getBoundingClientRect();
          if (lineBox.height <= 0) return 0;
          const lineMid = (lineBox.top + lineBox.bottom) / 2;
          const gutters = editor.querySelectorAll(".cm-lineNumbers .cm-gutterElement");
          let best = 0;
          let bestDist = Infinity;
          for (let i = 0; i < gutters.length; i++) {
            const g = gutters[i];
            const n = Number(String(g.textContent || "").trim());
            if (!Number.isInteger(n) || n <= 0) continue;
            const gb = g.getBoundingClientRect();
            if (gb.height <= 0) continue;
            const mid = (gb.top + gb.bottom) / 2;
            const dist = Math.abs(mid - lineMid);
            if (dist < bestDist) {
              bestDist = dist;
              best = n;
            }
          }
          if (best > 0 && bestDist <= Math.max(lineBox.height, 24)) return best;
        } catch {}
        return 0;
      };
      const lineNumberOfNode = (node) => {
        let el = node;
        if (el !== null && el !== undefined && el.nodeType !== 1) el = el.parentElement;
        if (el === null || el === undefined || typeof el.closest !== "function") return 0;
        const marked = el.closest("[data-textpreview-line]");
        if (marked !== null) {
          const n = Number(marked.getAttribute("data-textpreview-line"));
          return n > 0 ? n : 0;
        }
        const cmNum = cmLineNumberOfNode(el);
        if (cmNum > 0) return cmNum;
        // Highlighted code files render as `<pre><span class="line">…</span></pre>`
        // with line numbers drawn by CSS, so DOM order is the 1-based line number.
        const codeLine = el.closest("pre .line");
        if (codeLine !== null) {
          const pre = codeLine.closest("pre");
          if (pre !== null) {
            const rows = pre.querySelectorAll(".line");
            for (let i = 0; i < rows.length; i++) if (rows[i] === codeLine) return i + 1;
          }
        }
        return 0;
      };
      const cmLinesInRange = (root, range) => {
        const cmContent = root.querySelector(".cm-editor .cm-content");
        if (cmContent === null) return null;
        if (typeof cmContent.contains === "function" && !cmContent.contains(range.commonAncestorContainer)) return null;
        const view = cmContent.cmView && cmContent.cmView.view;
        const doc = view && view.state && view.state.doc;
        if (!doc || typeof doc.lineAt !== "function") return null;
        try {
          let startPos;
          let endPos;
          if (typeof view.posAtDOM === "function") {
            startPos = view.posAtDOM(range.startContainer, range.startOffset);
            endPos = view.posAtDOM(range.endContainer, range.endOffset);
          } else if (view.state.selection && view.state.selection.main) {
            startPos = view.state.selection.main.from;
            endPos = view.state.selection.main.to;
          } else {
            return null;
          }
          if (!Number.isFinite(startPos) || !Number.isFinite(endPos)) return null;
          if (endPos < startPos) { const tmp = startPos; startPos = endPos; endPos = tmp; }
          const startLine = doc.lineAt(startPos).number;
          let endLine = doc.lineAt(endPos).number;
          if (endPos > startPos && endPos === doc.lineAt(endPos).from && endLine > startLine) {
            endLine -= 1;
          }
          return { start: startLine, end: Math.max(startLine, endLine), root };
        } catch {
          return null;
        }
      };
      const previewRootOfNode = (node) => {
        let el = node;
        if (el !== null && el !== undefined && el.nodeType !== 1) el = el.parentElement;
        if (el === null || el === undefined || typeof el.closest !== "function") return null;
        return el.closest("[data-textpreview-state=text]");
      };
      const linesInPreview = () => {
        const sel = window.getSelection();
        if (sel === null || sel.rangeCount === 0 || sel.isCollapsed) return null;
        const range = sel.getRangeAt(0);
        const root = previewRootOfNode(range.commonAncestorContainer);
        if (root === null) return null;
        const cmLines = cmLinesInRange(root, range);
        if (cmLines !== null) return cmLines;
        let startLine = lineNumberOfNode(range.startContainer);
        let endLine = lineNumberOfNode(range.endContainer);
        if (startLine <= 0 && endLine <= 0) return null;
        if (startLine <= 0) startLine = endLine;
        if (endLine <= 0) endLine = startLine;
        if (endLine < startLine) { const tmp = startLine; startLine = endLine; endLine = tmp; }
        if (range.endOffset === 0 && endLine > startLine) endLine -= 1;
        if (endLine < startLine) endLine = startLine;
        return { start: startLine, end: endLine, root };
      };
      const previewIsVisible = (el) => {
        try {
          const box = el.getBoundingClientRect();
          return box.width >= 1 && box.height >= 1;
        } catch { return false; }
      };
      const activePreviewRoot = () => {
        const previews = document.querySelectorAll("[data-textpreview-state=text]");
        for (let i = previews.length - 1; i >= 0; i--) {
          if (previewIsVisible(previews[i])) return previews[i];
        }
        return previews.length > 0 ? previews[previews.length - 1] : null;
      };
      // Workspace-relative path of the visible file preview, or null.
      const relOfPreview = (root) => {
        const address = root.getAttribute("data-textpreview-url") || "";
        const parsed = parseFileAddress(address);
        if (parsed === null || parsed.rel === "") return null;
        const session = currentSession();
        return relativizeToCwd(parsed.rel, session && session.cwd);
      };
      const activeFileRel = () => {
        const root = activePreviewRoot();
        if (root !== null) {
          const rel = relOfPreview(root);
          if (rel !== null) return rel;
        }
        let tab;
        try {
          const sidebar = service("sidebarRight");
          tab = sidebar !== undefined && sidebar !== null && typeof sidebar.active === "function"
            ? sidebar.active()
            : undefined;
        } catch { tab = undefined; }
        if (tab !== undefined && typeof tab.contentId === "string" && tab.contentId.indexOf(FILE_PREFIX) === 0) {
          const parsed = parseFileAddress(tab.contentId);
          if (parsed !== null && parsed.rel !== "") {
            const session = currentSession();
            return relativizeToCwd(parsed.rel, session && session.cwd);
          }
        }
        return null;
      };
      const mentionActiveFile = () => {
        // Prefer the live text selection: resolve its own preview and source
        // lines so a selection in any split pane mentions that pane's file.
        // The chip carries a bare path (clickable); the line range goes in as
        // plain text for the model. No dependency on the dsh-idea editor half.
        const selected = linesInPreview();
        if (selected !== null) {
          const rel = relOfPreview(selected.root);
          if (rel !== null) {
            const lines = { start: selected.start, end: selected.end };
            const mention = formatFileMention(rel);
            if (mention !== "") {
              const ok = insertMention(mention, basenameOf(rel), lineNoteOf(lines));
              if (ok && window.__dshEditorPanel && typeof window.__dshEditorPanel.backToChat === "function") {
                window.__dshEditorPanel.backToChat();
              }
              return ok;
            }
          }
        }
        const rel = activeFileRel();
        if (rel === null) return false;
        const mention = formatFileMention(rel);
        if (mention === "") return false;
        const ok = insertMention(mention, basenameOf(rel), "");
        if (ok && window.__dshEditorPanel && typeof window.__dshEditorPanel.backToChat === "function") {
          window.__dshEditorPanel.backToChat();
        }
        return ok;
      };

      // Content-search palette state and request lifecycle.
      const initialContentOptions = readContentOptions();
      const paletteBus = makeBus({
        open: false,
        query: "",
        selected: 0,
        loading: false,
        status: "",
        statusKind: "",
        results: [],
        regex: initialContentOptions.regex,
        caseSensitive: initialContentOptions.caseSensitive
      });
      let contentComputeTimer = 0;
      let paletteToken = 0;
      let paletteController = null;
      let pendingPaletteConfirm = false;
      let paletteMouseMoved = false;

      const setPalette = (patch) => {
        paletteBus.set({ ...paletteBus.getSnapshot(), ...patch });
      };
      const abortContentSearch = () => {
        if (paletteController !== null) {
          try { paletteController.abort(); } catch {}
          paletteController = null;
        }
      };
      const searchContentRequest = async (session, query, regex, caseSensitive) => {
        if (session === null) return { matches: [], truncated: false, error: "palette.noSession" };
        if (session.hostId) return { matches: [], truncated: false, error: "palette.remoteUnsupported" };
        const dirs = workspaceDirsFor(session);
        if (dirs.length === 0) return { matches: [], truncated: false, error: "palette.noWorkspace" };
        const multi = dirs.length > 1;
        abortContentSearch();
        const controller = typeof AbortController === "function" ? new AbortController() : null;
        paletteController = controller;
        const settled = await Promise.allSettled(dirs.map(async (dir) => {
          const data = await postJson(CONTENT_SEARCH_PATH, { cwd: dir, query, regex, caseSensitive }, controller ? controller.signal : undefined);
          if (data === null || typeof data !== "object") return { matches: [], truncated: false, invalidPattern: false };
          if (data.invalidPattern === true) return { matches: [], truncated: false, invalidPattern: true };
          const rows = Array.isArray(data.matches) ? data.matches : [];
          const prefix = multi ? basenameOf(dir) + "/" : "";
          const matches = rows.filter((row) => row !== null && typeof row === "object" && typeof row.path === "string").map((row) => {
            const baseRel = typeof row.rel === "string" && row.rel !== "" ? row.rel : row.path;
            return {
              kind: "content",
              path: row.path,
              rel: prefix + baseRel,
              name: typeof row.name === "string" && row.name !== "" ? row.name : basenameOf(row.path),
              line: typeof row.line === "number" && row.line > 0 ? row.line : 0,
              text: typeof row.text === "string" ? row.text : "",
              ranges: Array.isArray(row.ranges) ? row.ranges : []
            };
          });
          return { matches, truncated: data.truncated === true, invalidPattern: false };
        }));
        if (paletteController === controller) paletteController = null;
        const matches = [];
        let truncated = false;
        let okCount = 0;
        let firstErr = null;
        for (const entry of settled) {
          if (entry.status !== "fulfilled") {
            if (entry.reason && entry.reason.name === "AbortError") {
              return { matches: [], truncated: false, error: "", aborted: true };
            }
            if (firstErr === null) firstErr = entry.reason;
            continue;
          }
          if (entry.value.invalidPattern) return { matches: [], truncated: false, error: "palette.invalidPattern" };
          okCount += 1;
          if (entry.value.truncated) truncated = true;
          for (const m of entry.value.matches) matches.push(m);
        }
        if (okCount === 0) {
          if (firstErr && (firstErr.status === 401 || firstErr.status === 403)) {
            return { matches: [], truncated: false, error: firstErr.status === 401 ? "palette.unauthorized" : "palette.searchFail" };
          }
          return { matches: [], truncated: false, error: "palette.searchFail" };
        }
        return { matches, truncated, error: "" };
      };

      const confirmContentSelection = () => {
        const snap = paletteBus.getSnapshot();
        if (!snap.open) return;
        let file = snap.results[snap.selected];
        if (file === undefined) file = snap.results[0];
        if (file === undefined) {
          if (snap.loading === true || contentComputeTimer !== 0) pendingPaletteConfirm = true;
          return;
        }
        pendingPaletteConfirm = false;
        openContentResult(file);
      };
      const flushPendingPaletteConfirm = () => {
        if (!pendingPaletteConfirm) return;
        const snap = paletteBus.getSnapshot();
        if (!snap.open || snap.loading === true || contentComputeTimer !== 0) {
          if (!snap.open) pendingPaletteConfirm = false;
          return;
        }
        if (snap.results.length === 0) {
          pendingPaletteConfirm = false;
          return;
        }
        confirmContentSelection();
      };
      const finishContentCompute = (patch) => {
        setPalette(patch);
        flushPendingPaletteConfirm();
      };

      const computeContent = async (query) => {
        const session = currentSession();
        const sessionKey = session === null ? "" : (session.id + "\0" + session.cwd);
        const sameSession = () => {
          const cur = currentSession();
          return (cur === null ? "" : (cur.id + "\0" + cur.cwd)) === sessionKey;
        };
        const token = paletteToken;
        const snap = paletteBus.getSnapshot();
        const q = query.trim();
        if (q === "") {
          finishContentCompute({
            loading: false,
            status: t(snap.regex ? "palette.emptyRegex" : "palette.emptyQuery"),
            statusKind: snap.regex ? "palette.emptyRegex" : "palette.emptyQuery",
            results: [],
            selected: 0
          });
          return;
        }
        if (session !== null && session.hostId) {
          finishContentCompute({ loading: false, status: t("palette.remoteUnsupported"), statusKind: "palette.remoteUnsupported", results: [], selected: 0 });
          return;
        }
        if (session === null || workspaceDirsFor(session).length === 0) {
          const key = session === null ? "palette.noSession" : "palette.noWorkspace";
          finishContentCompute({ loading: false, status: t(key), statusKind: key, results: [], selected: 0 });
          return;
        }
        setPalette({ loading: true, status: t("palette.searching"), statusKind: "", results: [], selected: 0 });
        const [found, indexed] = await Promise.all([
          searchContentRequest(session, query, snap.regex === true, snap.caseSensitive === true),
          readFileIndex(session)
        ]);
        if (found.aborted === true) return;
        if (token !== paletteToken || !sameSession()) return;
        const current = paletteBus.getSnapshot();
        if (!current.open || current.query !== query) return;
        if (current.regex !== snap.regex || current.caseSensitive !== snap.caseSensitive) return;
        if (found.error !== "") {
          finishContentCompute({ loading: false, status: t(found.error), statusKind: found.error, results: [], selected: 0 });
          return;
        }
        const fileMatches = indexed.error === ""
          ? filterFiles(indexed.files, query).map((file) => ({
            kind: "file",
            path: file.path,
            rel: file.rel,
            name: file.name
          }))
          : [];
        const results = fileMatches.concat(found.matches);
        let status = "";
        let statusKind = "";
        if (results.length === 0) {
          const failedIndex = indexed.error !== "" && found.matches.length === 0;
          status = t(failedIndex ? indexed.error : "palette.empty");
          statusKind = failedIndex ? indexed.error : "palette.empty";
        } else if (found.truncated || indexed.truncated) {
          status = t("palette.truncated");
          statusKind = "palette.truncated";
        }
        finishContentCompute({ loading: false, status, statusKind, results, selected: 0 });
      };

      const scheduleContentCompute = (query) => {
        if (contentComputeTimer) window.clearTimeout(contentComputeTimer);
        const wait = query.trim() === "" ? 0 : CONTENT_DEBOUNCE_MS;
        const token = paletteToken;
        contentComputeTimer = window.setTimeout(() => {
          contentComputeTimer = 0;
          if (token !== paletteToken) return;
          computeContent(query);
        }, wait);
      };

      const openContentPalette = () => {
        paletteToken += 1;
        paletteMouseMoved = false;
        pendingPaletteConfirm = false;
        const opts = readContentOptions();
        setPalette({ open: true, query: "", selected: 0, loading: false, results: [], regex: opts.regex, caseSensitive: opts.caseSensitive, status: t(opts.regex ? "palette.emptyRegex" : "palette.emptyQuery"), statusKind: opts.regex ? "palette.emptyRegex" : "palette.emptyQuery" });
      };

      const closeContentPalette = () => {
        paletteToken += 1;
        if (contentComputeTimer) { window.clearTimeout(contentComputeTimer); contentComputeTimer = 0; }
        abortContentSearch();
        pendingPaletteConfirm = false;
        setPalette({ open: false, query: "", results: [], loading: false, status: "", statusKind: "" });
      };

      const moveContentSelection = (delta) => {
        const snap = paletteBus.getSnapshot();
        if (snap.results.length === 0) return;
        paletteMouseMoved = false;
        const next = (snap.selected + delta + snap.results.length * 8) % snap.results.length;
        setPalette({ selected: next });
      };

      const toggleContentOption = (key) => {
        const snap = paletteBus.getSnapshot();
        if (!snap.open) return;
        const next = !(snap[key] === true);
        const options = { regex: snap.regex === true, caseSensitive: snap.caseSensitive === true };
        options[key] = next;
        writeContentOptions(options);
        setPalette({ [key]: next, selected: 0 });
        scheduleContentCompute(snap.query);
      };

      const openContentResult = (file) => {
        const session = currentSession();
        const sidebar = service("sidebarRight");
        if (session === null || sidebar === undefined || sidebar === null || typeof sidebar.openResource !== "function") {
          closeContentPalette();
          return;
        }
        const rel = typeof file.rel === "string" && file.rel !== "" ? file.rel : "";
        const targetPath = typeof file.path === "string" && file.path !== "" ? file.path : rel;
        const address = typeof file.address === "string" && file.address !== ""
          ? file.address
          : fileAddressFor(session.id, session.cwd, targetPath, session.hostId);
        const opts = {};
        if (typeof file.line === "number" && file.line > 0) opts.params = { line: file.line };
        try {
          if (typeof sidebar.isExpanded === "function" && !sidebar.isExpanded()) sidebar.toggleExpanded();
          sidebar.openResource(address, opts);
        } catch (err) {
          console.warn("dsh-keyboard-shortcuts open content result:", err);
        } finally {
          closeContentPalette();
        }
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
        const sessions = service("sessions");
        const models = service("modelDirectories");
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
      const listedSession = (snap, id) => {
        const entry = (snap.byId || {})[id];
        return entry !== undefined && entry.origin !== "subagent" && entry.blank !== true;
      };
      const archivedShown = (id, archived, filter) => (
        filter === "only" ? archived.has(id) : filter === "default" ? !archived.has(id) : true
      );
      const pinsLead = (ids, pinnedIds) => {
        const pins = new Set(pinnedIds || []);
        const leading = [];
        const rest = [];
        for (const id of ids) {
          if (pins.has(id)) leading.push(id);
          else rest.push(id);
        }
        return leading.concat(rest);
      };
      const flatMemberIds = (snap) => (snap.ids || []).filter((id) => listedSession(snap, id));
      const accountedIds = (items) => {
        const accounted = new Set();
        for (const item of items) {
          if (!Array.isArray(item.sessionIds)) continue;
          for (const id of item.sessionIds) accounted.add(id);
        }
        return accounted;
      };
      const strayIds = (snap, items) => {
        const accounted = accountedIds(items);
        return (snap.ids || []).filter((id) => listedSession(snap, id) && !accounted.has(id));
      };
      const openSession = (sessions, id) => {
        const nav = service("uiWorkspace");
        try {
          if (nav !== undefined && typeof nav.openSession === "function") nav.openSession(id);
          else sessions.open(id);
          return true;
        } catch (err) {
          console.error("dsh-keyboard-shortcuts openSession:", err);
          return false;
        }
      };
      const readSessionContext = () => {
        const sessions = service("sessions");
        const snap = sessions !== undefined && sessions !== null && sessions.list !== undefined
          ? sessions.list.getSnapshot()
          : undefined;
        if (snap === undefined || snap === null) return undefined;
        const workspaces = service("workspaces");
        const wsSnap = workspaces !== undefined && workspaces !== null && workspaces.list !== undefined
          ? workspaces.list.getSnapshot()
          : undefined;
        const listOf = (key) => wsSnap !== undefined && wsSnap !== null && Array.isArray(wsSnap[key]) ? wsSnap[key] : [];
        const archivedIds = listOf("archivedSessionIds");
        return {
          sessions,
          snap,
          wsSnap,
          items: listOf("items"),
          archivedIds,
          archived: new Set(archivedIds),
          pinnedIds: listOf("pinnedSessionIds")
        };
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
        return pinsLead(orderByRecency(memberIds, byId), pinnedIds);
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
          if (!listedSession(snap, id) || archived.has(id)) continue;
          ids.push(id);
        }
        return ids;
      };
      // 单列表 ring: every visible top-level row, in the order FlatList draws.
      // Pins lead; recency or the flat manual account decides the rest. Archived
      // and blank rows stay out of the ring — an archived selection is cleared
      // by the host, and New Session is not a task switch.
      const flatListedSessions = (snap, pinnedIds, archivedIds, view) => {
        const byId = snap.byId || {};
        const archived = new Set(archivedIds);
        const members = flatMemberIds(snap);
        const base = view.orderBy === "manual"
          ? reconcileManualOrder(members, readViewOrder(FLAT_SESSION_ORDER_KEY, view), byId, pinnedIds, archivedIds)
          : orderByRecency(members, byId);
        const visible = base.filter((id) => !archived.has(id));
        return pinsLead(visible, pinnedIds);
      };
      // The rows the Workspace browser draws when it holds no search query, in
      // visual order. Every side effect of the DOM route (sidebar collapsed,
      // a group folded, a watermark overflow) leaves this projection short —
      // or, for a collapsed rail, empty — while the same rows still exist; the
      // digit jumps fall back to it instead of refusing. Without a DOM list
      // (current build) the jump uses it directly, so the two agree.
      const deriveSidebarProjection = (snap, wsSnap, view) => {
        const byId = snap.byId || {};
        const ws = wsSnap !== undefined && wsSnap !== null ? wsSnap : {};
        const items = Array.isArray(ws.items) ? ws.items : [];
        const archivedIds = Array.isArray(ws.archivedSessionIds) ? ws.archivedSessionIds : [];
        const pinnedIds = Array.isArray(ws.pinnedSessionIds) ? ws.pinnedSessionIds : [];
        const archived = new Set(archivedIds);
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
          const ordered = orderOf(FLAT_SESSION_ORDER_KEY, flatMemberIds(snap));
          return pinsLead(ordered.filter((id) => archivedShown(id, archived, archivedFilter)), pinnedIds);
        };
        if (view.groupBy === "flat") return flatRows();
        const rows = [];
        const groups = [];
        for (const item of items) {
          if (!Array.isArray(item.sessionIds)) continue;
          groups.push({ key: String(item.workspaceId), memberIds: item.sessionIds });
        }
        const strays = strayIds(snap, items);
        if (strays.length > 0) groups.push({ key: "", memberIds: strays });
        for (const group of groups) {
          if (!expandedOf(group.key)) continue;
          const shown = [];
          for (const id of group.memberIds) {
            if (!listedSession(snap, id) || !archivedShown(id, archived, archivedFilter)) continue;
            shown.push(id);
          }
          if (archivedFilter === "only" && shown.length === 0) continue;
          const ordered = orderOf(group.key, shown);
          for (const id of ordered) rows.push(id);
        }
        return rows;
      };
      const stepTask = (delta) => {
        const context = readSessionContext();
        if (context === undefined) { showToast(t("toast.noSessions"), true); return; }
        const { sessions, snap, items, archivedIds, archived, pinnedIds } = context;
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
            membership = strayIds(snap, items);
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
        if (!openSession(sessions, id)) return;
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
        const context = readSessionContext();
        if (context === undefined) { showToast(t("toast.noSessions"), true); return; }
        const { sessions, snap, wsSnap, archived } = context;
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
        if (!openSession(sessions, id)) return;
        const collapsed = projected && rendered.length === 0 && sidebarCollapsed();
        showToast(t(collapsed ? "toast.jumpCollapsed" : "toast.jumpTask", { n, title: titleOf(id, snap) }));
      };

      const runAction = (id) => {
        if (id === "prevTask") stepTask(-1);
        else if (id === "nextTask") stepTask(1);
        else if (id === "nextReasoning") cycleReasoningEffort();
        else if (id.startsWith("jumpTask")) jumpTask(Number(id.slice("jumpTask".length)));
        else if (id === "files.searchContent") openContentPalette();
        else if (id === "mentionFile") {
          if (mentionActiveFile() !== true) showToast(t("toast.mentionMissing"), true);
        }
      };

      const claim = (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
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
          claim(event);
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
        const paletteSnap = paletteBus.getSnapshot();
        if (paletteSnap.open) {
          if (event.key === "Escape") { claim(event); closeContentPalette(); return; }
          if (event.key === "ArrowDown") { claim(event); moveContentSelection(1); return; }
          if (event.key === "ArrowUp") { claim(event); moveContentSelection(-1); return; }
          if (event.key === "Enter") { claim(event); confirmContentSelection(); return; }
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
          claim(event);
          if (event.repeat === true) return;
          runAction(cmd.id);
          return;
        }
      };
      const onStorage = (event) => {
        if (event.key === null || event.key === KEYS_KEY) {
          store.reload();
        }
        if (event.key === null || event.key === CONTENT_OPTIONS_KEY) {
          const opts = readContentOptions();
          setPalette({ regex: opts.regex, caseSensitive: opts.caseSensitive });
        }
      };
      window.addEventListener("keydown", onKeydown, true);
      window.addEventListener("storage", onStorage);
      ctx.effect(() => () => {
        window.removeEventListener("keydown", onKeydown, true);
        window.removeEventListener("storage", onStorage);
        if (toastTimer) window.clearTimeout(toastTimer);
        if (contentComputeTimer) window.clearTimeout(contentComputeTimer);
        abortContentSearch();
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

      const scrollRowIntoView = (row) => {
        if (row === null || typeof row.scrollIntoView !== "function") return;
        const run = () => {
          try { row.scrollIntoView({ block: "nearest" }); } catch {}
        };
        if (typeof window.requestAnimationFrame === "function") window.requestAnimationFrame(run);
        else run();
      };

      const highlightRanges = (text, ranges) => {
        const body = String(text == null ? "" : text);
        if (body === "" || !Array.isArray(ranges) || ranges.length === 0) return body;
        const parts = [];
        let at = 0;
        for (let i = 0; i < ranges.length; i++) {
          const range = ranges[i];
          if (!Array.isArray(range) || range.length < 2) continue;
          const start = Math.max(at, Math.min(Math.floor(range[0]), body.length));
          const end = Math.max(start, Math.min(Math.floor(range[1]), body.length));
          if (end <= start) continue;
          if (start > at) parts.push(body.slice(at, start));
          parts.push(h("mark", { key: "m" + i, className: "dks-pamark" }, body.slice(start, end)));
          at = end;
        }
        if (parts.length === 0) return body;
        if (at < body.length) parts.push(body.slice(at));
        return h(React.Fragment, null, parts);
      };

      function ContentPalette() {
        const snap = useBus(paletteBus);
        useBus(langBus);
        const inputRef = React.useRef(null);
        const cardRef = React.useRef(null);
        React.useEffect(() => {
          if (!snap.open) return undefined;
          const id = window.setTimeout(() => {
            try { if (inputRef.current !== null) inputRef.current.focus(); } catch {}
          }, 20);
          return () => window.clearTimeout(id);
        }, [snap.open]);
        React.useEffect(() => {
          if (!snap.open || !cardRef.current) return;
          scrollRowIntoView(cardRef.current.querySelector(".dks-parow.dks-paactive, .dks-pafrow.dks-paactive"));
        }, [snap.selected]);
        if (!snap.open) return null;
        const onChange = (event) => {
          const query = event.target.value;
          setPalette({ query, selected: 0, results: [] });
          scheduleContentCompute(query);
        };
        let rows;
        if (snap.results.length > 0) {
          const fileRows = [];
          const groups = [];
          for (let i = 0; i < snap.results.length; i++) {
            const file = snap.results[i];
            if (file.kind === "file") {
              fileRows.push({ file, i });
              continue;
            }
            const rel = file.rel || file.path || "";
            const last = groups[groups.length - 1];
            if (!last || last.rel !== rel) {
              const slash = rel.lastIndexOf("/");
              groups.push({
                rel,
                name: file.name || (slash < 0 ? rel : rel.slice(slash + 1)),
                dir: slash < 0 ? "" : rel.slice(0, slash),
                start: i,
                items: []
              });
            }
            groups[groups.length - 1].items.push({ file, i });
          }
          const children = [];
          if (fileRows.length > 0) {
            children.push(h("div", { key: "files", className: "dks-pagroup" },
              h("div", { className: "dks-paghead" },
                h("span", { className: "dks-pagname" }, t("palette.filesGroup"))
              ),
              fileRows.map(({ file, i }) => {
                const rel = file.rel || file.path || "";
                const slash = rel.lastIndexOf("/");
                const name = file.name || (slash < 0 ? rel : rel.slice(slash + 1));
                const dir = slash < 0 ? "" : rel.slice(0, slash);
                const dirLabel = dir.length <= 64 ? dir : "…" + dir.slice(dir.length - 63);
                const className = i === snap.selected ? "dks-pafrow dks-paactive" : "dks-pafrow";
                return h("button", {
                  key: "f:" + file.path + ":" + i,
                  type: "button",
                  className,
                  title: rel,
                  onMouseEnter: () => { if (paletteMouseMoved) setPalette({ selected: i }); },
                  onClick: () => openContentResult(file)
                },
                  h("span", { className: "dks-paglyph" }, extGlyph(name)),
                  h("span", { className: "dks-pafname" }, highlightQuery(name, snap.query)),
                  dirLabel ? h("span", { className: "dks-pafpath" }, dirLabel) : null
                );
              })
            ));
          }
          for (const group of groups) {
            const pathLabel = group.dir.length <= 64 ? group.dir : "…" + group.dir.slice(group.dir.length - 63);
            children.push(h("div", { key: "g:" + group.rel + ":" + group.start, className: "dks-pagroup" },
              h("div", { className: "dks-paghead", title: group.rel },
                h("span", { className: "dks-paglyph" }, extGlyph(group.name)),
                h("span", { className: "dks-pagname" }, group.name),
                pathLabel ? h("span", { className: "dks-pagpath" }, pathLabel) : null
              ),
              group.items.map(({ file, i }) => {
                const className = i === snap.selected ? "dks-parow dks-paactive" : "dks-parow";
                const lineNo = file.line ? String(file.line) : "";
                const where = (file.rel || file.path) + (file.line ? ":" + file.line : "");
                return h("button", {
                  key: "c:" + file.path + ":" + file.line + ":" + i,
                  type: "button",
                  className,
                  title: where,
                  onMouseEnter: () => { if (paletteMouseMoved) setPalette({ selected: i }); },
                  onClick: () => openContentResult(file)
                },
                  h("span", { className: "dks-palineno" }, lineNo),
                  h("span", { className: "dks-pacode" },
                    file.text === "" ? h("span", { className: "dks-pawarn" }, t("palette.empty")) : highlightRanges(file.text, file.ranges))
                );
              })
            ));
          }
          rows = h("div", { className: "dks-palist" }, children);
        } else if (snap.loading) {
          rows = h("div", { className: "dks-pastatus" }, snap.status || t("palette.searching"));
        } else {
          const failed = snap.statusKind === "palette.invalidPattern"
            || snap.statusKind === "palette.searchFail"
            || snap.statusKind === "palette.indexFail"
            || snap.statusKind === "palette.unauthorized";
          rows = h("div", { className: "dks-pastatus" },
            failed ? h("span", { className: "dks-pawarn" }, snap.status) : (snap.status || (snap.regex ? t("palette.emptyRegex") : t("palette.emptyQuery"))));
        }
        const options = h("div", { className: "dks-opts" },
          ...[["regex", "palette.regex"], ["caseSensitive", "palette.caseSensitive"]].map(([key, label]) =>
            h("button", {
              key,
              type: "button",
              className: "dks-opt",
              "data-on": snap[key] === true ? "true" : undefined,
              "aria-pressed": snap[key] === true ? "true" : "false",
              title: t(label),
              onMouseDown: (event) => event.preventDefault(),
              onClick: () => toggleContentOption(key)
            }, t(label))
          )
        );
        return h("div", {
          className: "dks-cover",
          onMouseDown: (event) => { if (event.target === event.currentTarget) closeContentPalette(); }
        },
          h("div", {
            ref: cardRef,
            className: "dks-card",
            role: "dialog",
            "aria-label": t("palette.overlay"),
            onMouseMove: () => { paletteMouseMoved = true; }
          },
            h("div", { className: "dks-cardhead" },
              h("input", {
                ref: inputRef,
                className: "dks-input",
                value: snap.query,
                placeholder: t("palette.placeholder"),
                onChange,
                onKeyDown: (event) => {
                  if (event.isComposing === true || event.keyCode === 229) return;
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  confirmContentSelection();
                }
              }),
              options
            ),
            rows,
            h("div", { className: "dks-pafoot" }, t("palette.hint"))
          )
        );
      }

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

      function ShortcutsSection() {
        React.useEffect(() => () => { setRecording(null); }, []);
        const all = useBus(keysBus);
        const rec = useBus(recBus);
        useBus(langBus);
        const labelOf = (id) => t("label." + id);
        const rows = [];
        let lastGroup = null;
        for (const cmd of COMMANDS) {
          const id = cmd.id;
          const group = cmd.group || "session";
          if (group !== lastGroup) {
            lastGroup = group;
            rows.push(React.createElement("tr", { key: "g:" + group, className: "dks-group" },
              React.createElement("td", { colSpan: 3 }, t("group." + group))
            ));
          }
          const spec = all[id];
          const recording = rec.recording === id;
          const conflict = recording ? null : conflictOf(id, spec, all);
          rows.push(React.createElement("tr", { key: id, className: recording ? "dks-active" : undefined },
            React.createElement("td", { className: "dks-cmd" }, labelOf(id)),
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
              conflict ? React.createElement("div", { className: "dks-conflict" }, t("conflict", { name: labelOf(conflict) })) : null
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

      ctx.effect(() => slots.inject("settings.section", () => slots.register(
        { name: "settings.section", id: "keyboard-shortcuts", order: 25, label: () => t("nav") },
        ShortcutsSection
      )));
      ctx.effect(() => slots.inject("shell.overlay", () => slots.register(
        { name: "shell.overlay", id: "keyboard-shortcuts-overlay", order: 5, label: () => t("overlayLabel") },
        OverlayView
      )));
      ctx.effect(() => slots.inject("shell.overlay", () => slots.register(
        { name: "shell.overlay", id: "file-content-search-overlay", order: 6, label: () => t("palette.overlay") },
        ContentPalette
      )));
    }

    exports.apply = apply;
    // Services required before mount.
    exports.inject = ["slots", "sessions", "workspaces", "uiWorkspace", "locale"];
    return module.exports;
  }
});
