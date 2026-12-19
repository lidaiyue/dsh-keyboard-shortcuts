# dsh-keyboard-shortcuts

给 DeepSeek Harness Web 补几个宿主快捷键页接不住的动作，并解除宿主 Web 端的单修饰键限制。

## 解除「该浏览器不支持该组合」

宿主 `isWebBindingAllowed` 只放行双修饰键，所以 **设置 → 通用设置 → 编辑快捷键** 里
`⌘1`、`⌘[`、`⌘'` 这类单 primary 组合会报「该浏览器暂不支持该组合」并拒绝保存。

插件在挂载时**包装运行中的 `shortcuts` 服务**（不改任何官方文件）：

| 位置 | 作用 |
| --- | --- |
| `describeBinding` | 只把 `unsupported-browser` 判成通过，录制时不再报错 |
| `registry.refreshLabels` | 每次重算后把被拒的行重新启用并写进派发表，键才真的会响 |
| `edit` | 持久层二次校验仍会拒；只被这一条规则拒绝的保存由插件按同一份文档写入 |

`reserved` 规则一条没动：⌘C/V/X/Z/Q/H/A、Enter、Esc、Tab、方向键、⌃⌘、单独 ⌥ 仍拒绝。
宿主升级不用重打补丁；万一上游改了这几个字段，插件会**放行失败回到原状**，不会弄坏设置页。

## 自带命令

| 命令 | 默认键 |
| --- | --- |
| 上一个 / 下一个任务 | ⌘/Ctrl + [ / ] |
| 切换到下一个推理强度 | Shift+Tab |
| 跳到侧栏第 1–6 个会话 | ⌥⌘ / Ctrl+Alt + 1…6 |

- 任务切换按侧栏**实际渲染的顺序**走：分组时留在当前工作区，单列表时跨工作区，跳过归档、空白 New Session 和子代理行。
- 数字跳转打开侧栏当前第 N 行，侧栏折叠时按展开后的行号计算，并在 toast 里说明。
- 推理强度只在输入框聚焦时响应 `Shift+Tab`，按模型菜单中的顺序循环切换当前会话模型的下一个推理等级；命令菜单或模型菜单打开时 `Shift+Tab` 仍先用于关闭菜单，没有可切换等级时 toast 提示。
- 点键位重新录制，垃圾桶解绑，**全部恢复默认**重置整张表。绑定存在本机 `localStorage` 的 `dsh.keyboard-shortcuts.keys`。

![A DSH Web session](screenshots/keyboard-shortcuts.png)

## 安装

```sh
# 从 npm 安装
dsh plugin --profile web add @lidaiyue/dsh-keyboard-shortcuts

# 更新到最新版本
dsh plugin --profile web add @lidaiyue/dsh-keyboard-shortcuts@latest
```

装完重启 DSH Web。

## 为什么任务切换还在插件里

宿主 `@deepseek-ai/dsh-client-shortcuts` 只负责「命令 + 键位 + 派发」，任务切换要读侧栏的渲染顺序、跳过归档和子代理行，这套规则不在宿主里，所以只能由插件自己算；数字跳转同理。

## 注意

- 只有 1–6 六行，小键盘不算；侧栏搜索打开时结果行没有行号，跳转会报无。
- 部分组合键可能被 Chrome / Safari 抢占，改键即可；`⌘1`–`⌘9` 这类浏览器自留键也一样。
- Windows 上 ⌥⌘ 对应 Ctrl+Alt。

## License

[MIT](LICENSE)
