import assert from "node:assert/strict";
import { describe, it } from "node:test";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const clientHref = pathToFileURL(
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../lib/client.js")
).href;

let loadSeq = 0;

// This Node build has EventTarget but no KeyboardEvent. The handler only
// reads the modifier flags, code, and the standard Event methods.
class KeyEvent extends Event {
  constructor(type, init = {}) {
    super(type, { bubbles: true, cancelable: true });
    this.code = init.code || "";
    this.key = init.key || "";
    this.ctrlKey = !!init.ctrlKey;
    this.altKey = !!init.altKey;
    this.shiftKey = !!init.shiftKey;
    this.metaKey = !!init.metaKey;
    this.repeat = !!init.repeat;
    this.isComposing = false;
    this.keyCode = 0;
  }
}

// The browser bundle closes over one window. Tests share that global, so they
// have to take turns or a later case clobbers the document the previous one
// is still reading.
describe("keyboard shortcuts client", { concurrency: 1 }, () => {
  it("deriveSidebarProjection expands workspaces and folds stray groups in tree mode", async () => {
    const snap = snapshot({
      a: session("a", { updatedAt: 30 }),
      b: session("b", { updatedAt: 10 }),
      d: session("d", { updatedAt: 5 }),
      c: session("c", { updatedAt: 40 })
    }, "a");
    const ws = {
      items: [
        { workspaceId: "w1", sessionIds: ["a", "b"] },
        { workspaceId: "w2", sessionIds: ["d"] }
      ],
      archivedSessionIds: [],
      pinnedSessionIds: []
    };

    const workspace = await boot({
      snap,
      ws,
      view: { groupBy: "workspace", orderBy: "updated" },
      dom: { collapsed: true }
    });
    workspace.press("Digit1", { ctrl: true, alt: true });
    workspace.press("Digit2", { ctrl: true, alt: true });
    workspace.press("Digit3", { ctrl: true, alt: true });
    workspace.press("Digit4", { ctrl: true, alt: true });
    assert.deepEqual(workspace.opened, ["a", "b", "d", "c"]);
    workspace.destroy();

    const tree = await boot({
      snap,
      ws,
      view: { groupBy: "workspace-tree", orderBy: "updated" },
      dom: { collapsed: true }
    });
    tree.press("Digit1", { ctrl: true, alt: true });
    tree.press("Digit2", { ctrl: true, alt: true });
    tree.press("Digit3", { ctrl: true, alt: true });
    tree.press("Digit4", { ctrl: true, alt: true });
    // The stray group (key "") starts folded, so "c" is not a digit target.
    assert.deepEqual(tree.opened, ["a", "b", "d"]);
    tree.destroy();
  });

  it("stepTask follows updated order and manual pin/fork order while grouped", async () => {
    const snap = snapshot({
      pin: session("pin", { updatedAt: 10 }),
      newish: session("newish", { updatedAt: 100 }),
      older: session("older", { updatedAt: 50 }),
      fork: session("fork", { updatedAt: 90, parentId: "older" })
    }, "pin");
    const ws = {
      items: [{ workspaceId: "w1", sessionIds: ["pin", "older", "newish", "fork"] }],
      archivedSessionIds: [],
      pinnedSessionIds: ["pin"]
    };

    const updated = await boot({
      snap,
      ws,
      view: { groupBy: "workspace", orderBy: "updated" }
    });
    for (let i = 0; i < 4; i++) updated.press("BracketRight", { ctrl: true });
    // Pins lead, then newest update. Current is the pin, so next walks the rest.
    assert.deepEqual(updated.opened, ["newish", "fork", "older", "pin"]);
    updated.destroy();

    const manual = await boot({
      snap,
      ws,
      view: {
        groupBy: "workspace",
        orderBy: "manual",
        sessionOrderByAccount: { w1: ["older", "newish"] }
      }
    });
    for (let i = 0; i < 4; i++) manual.press("BracketRight", { ctrl: true });
    // Unsaved pin stays in front, saved order follows, and the new fork sits
    // just before its source.
    assert.deepEqual(manual.opened, ["fork", "older", "newish", "pin"]);
    manual.destroy();
  });

  it("jumpTask warns about missing row keys only when a pickable row should be visible", async () => {
    const live = snapshot({
      a: session("a", { updatedAt: 2 })
    }, "a");
    const ws = {
      items: [{ workspaceId: "w1", sessionIds: ["a"] }],
      archivedSessionIds: [],
      pinnedSessionIds: []
    };
    const view = { groupBy: "workspace", orderBy: "updated" };

    const collapsed = await boot({ snap: live, ws, view, dom: { collapsed: true } });
    collapsed.press("Digit1", { ctrl: true, alt: true });
    assert.deepEqual(collapsed.opened, ["a"]);
    assert.deepEqual(collapsed.rowKeyWarnings(), []);
    collapsed.destroy();

    const searching = await boot({ snap: live, ws, view, dom: { searchOpen: true } });
    searching.press("Digit1", { ctrl: true, alt: true });
    assert.deepEqual(searching.opened, []);
    assert.deepEqual(searching.rowKeyWarnings(), []);
    searching.destroy();

    // Archived rows survive the projection when the filter is "show", then
    // pickable drops them. Warning before that filter would fire here.
    const archivedOnly = await boot({
      snap: snapshot({ arch: session("arch", { updatedAt: 5 }) }, "arch"),
      ws: {
        items: [{ workspaceId: "w1", sessionIds: ["arch"] }],
        archivedSessionIds: ["arch"],
        pinnedSessionIds: []
      },
      view: { groupBy: "workspace", orderBy: "updated", archivedFilter: "show" },
      dom: { collapsed: false, searchOpen: false }
    });
    archivedOnly.press("Digit1", { ctrl: true, alt: true });
    assert.deepEqual(archivedOnly.opened, []);
    assert.deepEqual(archivedOnly.rowKeyWarnings(), []);
    archivedOnly.destroy();

    const expanded = await boot({ snap: live, ws, view, dom: { collapsed: false } });
    expanded.press("Digit1", { ctrl: true, alt: true });
    assert.deepEqual(expanded.opened, ["a"]);
    assert.equal(expanded.rowKeyWarnings().length, 1);
    assert.equal(expanded.rowKeyWarnings()[0].key, "row-keys");
    expanded.press("Digit1", { ctrl: true, alt: true });
    assert.equal(expanded.rowKeyWarnings().length, 1);
    expanded.destroy();
  });

  it("records shortcuts onto __dshShortcutCapture and leaves recording on unmount or destroy", async () => {
    const harness = await boot({
      snap: snapshot({ a: session("a", { updatedAt: 1 }) }, "a"),
      ws: { items: [], archivedSessionIds: [], pinnedSessionIds: [] },
      view: { groupBy: "workspace", orderBy: "updated" }
    });

    const tree = harness.renderShortcuts();
    const record = buttonsOf(tree, "dks-bind")[0];
    assert.equal(harness.env.window.__dshShortcutCapture, false);

    record.props.onClick();
    assert.equal(harness.env.window.__dshShortcutCapture, true);

    const empty = harness.press("", { key: "" });
    assert.equal(empty.defaultPrevented, false);
    assert.equal(harness.env.window.__dshShortcutCapture, true);

    harness.press("Escape");
    assert.equal(harness.env.window.__dshShortcutCapture, false);

    record.props.onClick();
    assert.equal(harness.env.window.__dshShortcutCapture, true);
    harness.press("KeyK", { ctrl: true, key: "k" });
    assert.equal(harness.env.window.__dshShortcutCapture, false);

    record.props.onClick();
    assert.equal(harness.env.window.__dshShortcutCapture, true);
    harness.unmountShortcuts();
    assert.equal(harness.env.window.__dshShortcutCapture, false);

    record.props.onClick();
    assert.equal(harness.env.window.__dshShortcutCapture, true);
    harness.destroy();
    assert.equal(harness.env.window.__dshShortcutCapture, false);
  });

  it("langOf uses English copy when locale is missing and navigator.language is en-US", async () => {
    const harness = await boot({
      sessions: {},
      language: "en-US",
      view: { groupBy: "workspace", orderBy: "updated" }
    });
    assert.equal(harness.registered["keyboard-shortcuts"].meta.label(), "Shortcuts");

    harness.press("BracketRight", { ctrl: true });
    const toast = harness.renderOverlay();
    assert.equal(toast.children[0], "No tasks to switch");
    harness.destroy();
  });
});

function session(id, extra) {
  return {
    id,
    origin: "user",
    blank: false,
    updatedAt: 0,
    displayTitle: id,
    ...extra
  };
}

function snapshot(byId, current) {
  return { ids: Object.keys(byId), byId, current };
}

function buttonsOf(node, className, found = []) {
  if (node === null || typeof node !== "object") return found;
  if (node.props !== undefined && node.props.className === className) found.push(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) buttonsOf(child, className, found);
  }
  return found;
}

async function boot(setup) {
  const warnings = [];
  const reactCleanups = [];
  const localStore = new Map();
  const dom = {
    collapsed: false,
    searchOpen: false,
    rows: [],
    ...(setup.dom || {})
  };
  const localStorage = {
    getItem: (key) => (localStore.has(key) ? localStore.get(key) : null),
    setItem: (key, value) => { localStore.set(key, String(value)); },
    removeItem: (key) => { localStore.delete(key); },
    clear: () => { localStore.clear(); }
  };
  const document = {
    head: { appendChild() {} },
    createElement() {
      return {
        dataset: {},
        textContent: "",
        isConnected: true,
        remove() { this.isConnected = false; }
      };
    },
    querySelector(sel) {
      if (sel === "[data-sidebar-collapsed]") return dom.collapsed ? { collapsed: true } : null;
      if (sel === '[aria-label][role="tree"] [role="status"]') return dom.searchOpen ? { status: true } : null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel.indexOf("data-row-key") !== -1 || sel.indexOf("data-session-id") !== -1) {
        return dom.rows.map((row) => ({
          getAttribute(name) {
            if (name === "data-row-key") return row.rowKey || "";
            if (name === "data-session-id") return row.sessionId || "";
            return "";
          }
        }));
      }
      return [];
    }
  };

  const windowTarget = new EventTarget();
  windowTarget.document = document;
  windowTarget.localStorage = localStorage;
  windowTarget.navigator = {
    language: setup.language || "en-US",
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
    userAgentData: { platform: "Windows" }
  };
  windowTarget.setTimeout = globalThis.setTimeout.bind(globalThis);
  windowTarget.clearTimeout = globalThis.clearTimeout.bind(globalThis);
  windowTarget.__dshShortcutCapture = false;
  windowTarget.addEventListener("dsh-keyboard-shortcuts-host-warning", (event) => {
    warnings.push(event.detail);
  });

  globalThis.window = windowTarget;
  globalThis.document = document;

  if (setup.view !== undefined) {
    localStorage.setItem("dsh.workspace.view.v5", JSON.stringify({
      state: {
        groupBy: "workspace",
        orderBy: "updated",
        sessionOrderByAccount: {},
        groupExpansion: {},
        archivedFilter: "default",
        ...setup.view
      }
    }));
  }

  const React = {
    useState(init) {
      const value = typeof init === "function" ? init() : init;
      return [value, () => {}];
    },
    useEffect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") reactCleanups.push(cleanup);
    },
    createElement(type, props, ...children) {
      const flat = children.flat(Infinity).filter((child) => child != null && child !== false);
      if (typeof type === "function") return type(props === null || props === undefined ? {} : props);
      return { type, props: props === null || props === undefined ? {} : props, children: flat };
    }
  };

  let plugin;
  windowTarget.__ModuleLoader__ = {
    load({ factory }) {
      plugin = factory((id) => {
        if (id === "react") return React;
        throw new Error("unexpected module " + id);
      });
    }
  };

  await import(clientHref + "?case=" + (++loadSeq));

  const opened = [];
  // The host moves the main stage when a session opens. Without that, every
  // step still starts from the original current row.
  const noteOpened = (id) => {
    opened.push(id);
    if (setup.snap !== undefined && setup.snap !== null) setup.snap.current = id;
  };
  const cleanups = [];
  const registered = {};
  const services = {
    slots: {
      inject(_name, fn) { fn(); },
      register(meta, component) {
        registered[meta.id] = { meta, component };
        return () => {};
      }
    }
  };
  if (setup.sessions !== undefined) {
    services.sessions = setup.sessions;
  } else {
    services.sessions = {
      list: { getSnapshot: () => setup.snap },
      open: (id) => { noteOpened(id); }
    };
  }
  services.workspaces = {
    list: { getSnapshot: () => setup.ws }
  };
  services.uiWorkspace = {
    openSession: (id) => { noteOpened(id); }
  };

  const ctx = {
    get(name) {
      if (!Object.prototype.hasOwnProperty.call(services, name)) throw new Error("missing " + name);
      return services[name];
    },
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") cleanups.push(cleanup);
    }
  };

  plugin.apply(ctx);

  return {
    env: { window: windowTarget, document, dom },
    opened,
    registered,
    press(code, mods = {}) {
      const event = new KeyEvent("keydown", {
        code,
        key: mods.key === undefined ? (code || "Unidentified") : mods.key,
        ctrlKey: !!mods.ctrl,
        altKey: !!mods.alt,
        shiftKey: !!mods.shift,
        metaKey: !!mods.meta,
        repeat: !!mods.repeat
      });
      windowTarget.dispatchEvent(event);
      return event;
    },
    rowKeyWarnings() {
      return warnings.filter((warning) => warning.key === "row-keys");
    },
    renderShortcuts() {
      reactCleanups.length = 0;
      return registered["keyboard-shortcuts"].component();
    },
    unmountShortcuts() {
      for (const cleanup of reactCleanups.splice(0)) cleanup();
    },
    renderOverlay() {
      return registered["keyboard-shortcuts-overlay"].component();
    },
    destroy() {
      for (const cleanup of cleanups.splice(0)) cleanup();
    }
  };
}
