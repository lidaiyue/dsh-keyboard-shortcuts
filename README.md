# dsh-keyboard-shortcuts

给 DeepSeek Harness Web 补两个宿主快捷键页接不住的动作，并可在 **设置 → 快捷键** 里改键。

| 命令 | 默认键 |
| --- | --- |
| 上一个 / 下一个任务 | ⌘/Ctrl + [ / ] |
| 跳到侧栏第 1–6 个会话 | ⌥⌘ / Ctrl+Alt + 1…6 |

- 任务切换按侧栏**实际渲染的顺序**走：分组时留在当前工作区，单列表时跨工作区，跳过归档、空白 New Session 和子代理行。
- 数字跳转打开侧栏当前第 N 行，侧栏折叠时按展开后的行号计算，并在 toast 里说明。
- 点键位重新录制，垃圾桶解绑，**全部恢复默认**重置整张表。绑定存在本机 `localStorage` 的 `dsh.keyboard-shortcuts.keys`。

![A DSH Web session](screenshots/keyboard-shortcuts.png)

## 安装

```sh
dsh plugin --profile web add github:lidaiyue/dsh-keyboard-shortcuts
```

也可以指向本地源码目录：`dsh plugin --profile web add /absolute/path/to/dsh-keyboard-shortcuts`。装完重启 DSH Web。

## 为什么不登记进宿主快捷键页

宿主的 `@deepseek-ai/dsh-client-shortcuts` 接受插件命令，但 `⌘+[` / `Ctrl+[` 只有一个 primary 修饰键，`bindingIssue` 会判成 `unsupported-browser` 并直接拒绝这种默认键。任务切换的顺序也不在宿主里，删掉这个插件等于删掉这个动作。

## 注意

- 只有 1–6 六行，小键盘不算；侧栏搜索打开时结果行没有行号，跳转会报无。
- 部分组合键可能被 Chrome / Safari 抢占，改键即可。
- Windows 上 ⌥⌘ 对应 Ctrl+Alt。

## License

[MIT](LICENSE)
