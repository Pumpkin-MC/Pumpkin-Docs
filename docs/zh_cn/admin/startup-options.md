# 启动选项与世界转换

Pumpkin 从启动时所在的工作目录读取配置和世界。以下选项在服务器开始接受连接前控制启动过程。

## 命令行选项 {#command-line-options}

```text
pumpkin [--init-settings] [--convert-world <format>]
```

- **`--init-settings`**（别名 `--initSettings`）：加载 `pumpkin.toml`；文件不存在时以默认值创建，补全其中缺失的字段，然后退出而不启动服务器。
- **`--convert-world <format>`**：将 `default_level_name` 指定的世界转换为 `<format>` 后退出。可用格式为 `pump`、`anvil`（也可使用 `mca`）和 `linear`。该命令会转换所有维度的 `region/` 和 `entities/` 文件夹，并在成功转换后删除原始区域文件。格式无效时会输出错误并以状态码 1 退出。
- 未知参数会被忽略并输出警告。无需传递 JVM 参数或其他启动器选项，它们不会影响服务器。

> [!WARNING] 警告
> `--convert-world` 会原地重写世界并删除原始区域文件。运行前请停止服务器并备份世界。

## 自动世界升级 {#automatic-world-upgrade}

当世界中包含由受支持的旧版 Minecraft 数据版本（当前为 26.3）保存的 `.pump` 区块时，Pumpkin 会在启动时检测到它们，并在做任何修改之前询问：

- `[1]` 备份并转换（推荐）——先将世界压缩为世界文件夹旁名为 `<世界名称>-backup-<版本>.zip` 的备份文件
- `[2]` 不备份直接转换
- `[3]` 取消并停止服务器

该提示从标准输入读取回答，因此请在交互式终端中运行服务器，或在容器中附加标准输入。若标准输入已关闭，Pumpkin 会输出 `No answer on the console, start the server where you can type to choose` 并停止，不会修改世界。备份失败也会停止转换。

由更新版本或支持范围之外的数据版本保存的世界会被拒绝。请在加载到 Pumpkin 之前，使用官方 Minecraft 客户端或匹配版本的原版服务器将其升级到受支持的版本。版本详情参见[从 Bukkit 迁移](./migrating-from-bukkit#world-data-storage)。

## 崩溃报告

当 Pumpkin 发生 panic 时，会在控制台输出 panic 摘要，并将包含回溯、Pumpkin 版本、Minecraft 版本、Rust 版本和系统详细信息的完整报告写入工作目录下的 `crash-reports/crash-YYYY-MM-DD_HH.MM.SS.txt`。报告崩溃时请附上该文件，并确保工作目录可写。
