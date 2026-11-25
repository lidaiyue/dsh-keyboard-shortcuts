# dsh-keyboard-shortcuts

给 DeepSeek Harness Web 补上宿主快捷键页接不住的命令，并在 **设置 → 快捷键** 中改键。

## Install

```sh
dsh plugin --profile web add /absolute/path/to/dsh-keyboard-shortcuts
```

Then restart DSH Web (or refresh after the profile reloads).

## Commands

| Group | Command | Default |
| --- | --- | --- |
| 对话与会话 | Previous / next task | ⌘/Ctrl + [ / ] |
| 对话与会话 | Jump to sidebar session 1–6 | ⌥⌘ / Ctrl+Alt + 1…6 |

Click a keybinding in Settings to re-record it. The trash icon unbinds a command. **Reset all to defaults** restores the table.

Bindings are stored in `localStorage` under `dsh.keyboard-shortcuts.keys`. 已删除的命令（计划模式、选择模型、切换模型、选择工作区）不再响应；它们的旧键位留在这份记录里，直到下一次改键或恢复默认才被写掉，避免冲掉 `dsh-idea` / `dsh-database` 尚未拷走的旧绑定。

## 为什么不登记进宿主快捷键页

宿主的 `@deepseek-ai/dsh-client-shortcuts` 可以登记插件命令，但 Web 不接受现在这组默认键。`⌘+[` / `Ctrl+[` 只有一个 primary 修饰键，`bindingIssue` 会判成 `unsupported-browser`，`register()` 直接拒绝这种 default。官方设置页里也改不回这对键。

另外，任务切换的顺序不在宿主里：按侧栏当前列表走，分组时留在当前工作区，单列表时跨工作区，跳过归档、空白 New Session 和子代理。删掉这个插件等于删掉这个动作，没有官方命令可以映射过去。

## Notes

- Previous / next task steps through the **visible sessions of the current workspace**, in the same order the sidebar lists them, when the sidebar is grouped by workspace. Other workspaces, archived rows, blank New Session rows, and subagent children are skipped. From a subagent view, the step is among the parent workspace's listed sessions. When the sidebar is **单列表**, the step follows that one list instead: every visible session across workspaces, pinned rows first, in the list's recency or manual order. Archived, blank, and subagent rows are still skipped.
- Jump to sidebar session opens the **Nth row the sidebar currently renders**, in visual order, so grouped modes count only expanded groups and shown rows (collapsed overflow does not shift the numbering), and 单列表 counts the one flat list with pins leading. Blank New Session rows and archived rows never occupy a number. The digit row only — numpad keys are not matched. While a sidebar search is open, its result rows carry no row keys, so the jump reports none. Windows maps ⌥⌘ to **Ctrl+Alt**.
- With the sidebar **collapsed** (the icon rail draws no rows), the jump no longer refuses: it numbers the rows the browser would draw once expanded — the same grouping, order, archived filter, and group expansion persisted in `dsh.workspace.view.v5` — opens the Nth, and says so in the toast. Faded content during the collapse animation keeps counting as rendered rows.
- Only six digit rows exist (1–6). Older releases shipped 7–9; those commands are gone, so a ⌥⌘7–9 chord left in `localStorage` no longer resolves to anything.
- Some browser chords may still be claimed by Chrome / Safari; rebind the row if it never reaches the page.
