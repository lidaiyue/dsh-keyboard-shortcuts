# dsh-keyboard-shortcuts

Keyboard shortcut settings for DeepSeek Harness Web.

给 DeepSeek Harness Web 补齐宿主**没有**提供的应用快捷键，并在 **设置 → 快捷键** 中改键。

## Install

```sh
dsh plugin --profile web add /absolute/path/to/dsh-keyboard-shortcuts
```

Then restart DSH Web (or refresh after the profile reloads).

## 与宿主内置快捷键的分工

自 `0.1.7-rc.2` 起，DSH 自带 `@deepseek-ai/dsh-client-shortcuts` +
`@deepseek-ai/dsh-client-ui-shortcuts`，已经提供了打开设置、新建对话、搜索、
添加工作区、在本地打开、左右侧栏、文件区、终端等应用级快捷键，并自带
「设置 → 快捷键」编辑页（`Mod + /` 打开速查）。

因此本插件**不再重复实现**这些命令 —— 两份同名快捷键只会互相遮蔽，且会让
宿主的编辑页显示不出这些命令的真实键位。这里只保留宿主没有的命令：

| Group | Command | Default |
| --- | --- | --- |
| 对话与会话 | Toggle plan mode | Shift + Tab |
| 对话与会话 | Select conversation model | Ctrl + M |
| 对话与会话 | Previous / next task | ⌘/Ctrl + [ / ] |
| 工作区 | Select workspace | Ctrl + J |
| 工作区 | Mention file in chat | ⌥⌘ + I / Alt+Ctrl + I |
| 文件导航 | Search files (Search Everywhere) | ⌘/Ctrl + O |
| 文件导航 | Search file contents (Find in Files) | ⌘/Ctrl + Shift + F |
| 文件导航 | Close current file tab | ⌘/Ctrl + W |

**代码编辑器**、**Git** 与 **数据库** 分组也在这里，但它们由 `dsh-idea` /
`dsh-git-manager` / `dsh-database` 在运行时贡献，只有装了对应插件才会出现。

宿主已覆盖的能力（如需改键请用宿主的「设置 → 快捷键」）：
打开设置 `Mod+,`、新建对话 `Mod+N`、会话/工作区搜索 `Mod+Alt+K`、
添加工作区 `Mod+Alt+O`、在本地打开 `Mod+Shift+O`、切换左侧栏 `Mod+B`、
切换右侧产物面板 `Mod+Shift+B`、显示文件管理区 `Mod+Alt+P`、
新建终端 `Ctrl+`` `、停止生成 `Esc Esc`。

Click a keybinding in Settings to re-record it. The trash icon unbinds a command. **Reset all to defaults** restores the table.

Bindings are stored in `localStorage` under `dsh.keyboard-shortcuts.keys`.

## Contributing commands from another plugin

This plugin owns the catalog, the persistence and the settings page. A plugin
whose shortcuts are inherently **contextual** — they only mean something while
its own panel is open — contributes its commands at runtime and keeps matching
the key inside its own handler, so nothing fires while that panel is closed:

```js
const api = window.__dshKeyboardShortcuts;
const dispose = api.register({
  owner: "my-plugin",
  commands: [{
    id: "myplugin.doThing",
    group: "panels",              // a known group, or a new one
    order: 40,                    // rank inside the group
    labels: { zh: "做点事", en: "Do the thing" },
    default: { meta: true, code: "KeyJ" }   // per-platform defaults are the caller's
  }]
});

// In your own keydown handler, first refusal on your own key:
if (api.match("myplugin.doThing", event)) { event.preventDefault(); doThing(); }
```

`register` returns a disposer; call it when your plugin unloads. The catalog may
mount after your plugin: read the binding lazily (not once at load), fall back to
the same default while `window.__dshKeyboardShortcuts` is absent, and register
again on the `dsh-keyboard-shortcuts-ready` window event — it fires on every
(re)install, including a live reload of this plugin.

`api.has(id)` tells you whether the catalog actually knows a command; an unknown
id (e.g. right after a reload, before your re-registration lands) should fall
back to your local default rather than silently stop answering.

The bridge also publishes the shared `window.__dshRightWorkspace` files/database/git
mode bus that `dsh-files-navigator`, `dsh-database` and `dsh-git-manager` all
consume; each of them carries its own fallback, so the bus keeps working with or
without this plugin.

## Notes

- The **文件导航** rows come from `dsh-files-navigator`. It keeps matching its own keys while its surface is open, so those rows disappear from the table when that plugin is not installed.
- **Mention file in chat** asks the `dsh-files-navigator` plugin to insert the file currently shown in the right sidebar (with `:line` / `:start-end` when lines are selected) into the conversation composer as an `@` reference. It needs that plugin installed; without it the command reports **没有可引用的文件**.
- Previous / next task steps through the **visible sessions of the current workspace**, in the same order the sidebar lists them, when the sidebar is grouped by workspace. Other workspaces, archived rows, blank New Session rows, and subagent children are skipped. From a subagent view, the step is among the parent workspace's listed sessions. When the sidebar is **单列表**, the step follows that one list instead: every visible session across workspaces, pinned rows first, in the list's recency or manual order. Archived, blank, and subagent rows are still skipped.
- **Toggle plan mode** runs the host `/plan` or `/plan off` command for the current session — see
  [Plan mode](#plan-mode) below.
- **Select conversation model** opens the composer's `/model` picker for the current session — see
  [Model selection](#model-selection) below.
- **Select workspace** opens a workspace picker on the same composer popup — see
  [Workspace selection](#workspace-selection) below.
- Some browser chords (⌘N, ⌘,) may still be claimed by Chrome / Safari; rebind those if they never reach the page.

## Plan mode

**Shift + Tab** (rebindable like every other row) toggles plan mode for the current
session. The first press executes the host `/plan` command; the next press executes
`/plan off`. That is the same pair as typing those commands, and the same state the
composer **计划** chip shows. A switch during a running turn is queued by the host
and applies on the next step.

Shift+Tab is also the browser's focus-move chord, so the default binding is claimed
only where it owns the key. A rebound chord is not limited this way.

| Placement | Behaviour |
| --- | --- |
| Conversation composer | Toggles plan mode while you type |
| Anywhere focus is not a text field | Toggles plan mode |
| A list editor (`<li>`) | Left alone — outdent/indent |
| A menu, listbox, or dialog | Left alone — its own focus movement |
| A plain text input | Left alone — native focus move |

The Settings page is a dialog, so the chord being recorded cannot fire while it is open.

## Model selection

**Ctrl + M** (rebindable like every other row; Control on both macOS and Windows —
⌘M is the system minimize chord and would not reach the page) opens the same popup
typing `/model` in the composer opens. The list is the host's own `/model`
contribution: picking a row writes the current session's model through that
command, so the composer seat updates with it. Like any model selection it applies
from the **next request**.

The shortcut does not insert `/model` into the draft, and a successful pick does not
clear the draft. Pressing the chord again while that picker is open closes it. A
subagent conversation, which the host refuses to retarget, reports **当前会话不能选择模型**.

## Workspace selection

**Ctrl + J** (rebindable like every other row; Control on both macOS and Windows)
opens a workspace picker in the same composer popup `/model` uses. The rows are the
host workspace list: the current session's workspace is the highlighted row, and
the directory path is the row detail. Picking a row calls `uiWorkspace.openWorkspace`,
the same navigation as the hero workspace chip, so the host opens that workspace's
blank session. It applies immediately, not on the next request.

The shortcut does not insert a slash command into the draft, and a successful pick
does not clear the draft. Pressing the chord again while that picker is open closes
it. Chrome binds Ctrl+J to Downloads and may swallow the chord before the page sees
it; rebind the row if it never fires.
