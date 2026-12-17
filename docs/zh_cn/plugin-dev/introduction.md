# Pumpkin 插件开发

::: warning 警告
Pumpkin 插件 API 仍处于开发初期，可能随时调整。
如有疑问，请通过 [Matrix 空间](https://matrix.to/#/#pumpkin:pumpkinmc.org) 或 [Discord 服务器](https://discord.gg/aaNuD6rFEe)联系我们。
:::

## 目标版本

本系列示例使用 [Pumpkin 0.3.0](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993)（`0.3.0+26.4-26.70`）随附的 WIT 0.2 插件 API。完整的包名为 [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-plugin-wit/v0.2/plugin.wit)。

安装组件前，先用 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) 检查它的接口。

```sh
wasm-tools component wit my-plugin.wasm
```

确认输出中包含 `export pumpkin:plugin/metadata@0.2.0`。SDK 的版本号、插件自身的 `metadata.version` 和接口版本各自独立。

部分示例使用相同的插件名或命令名，请逐个测试。将组件复制到 `plugins/`，重启 Pumpkin，然后在控制台执行 `plugins`。如果列表中没有该插件，请查看启动日志。

注册命令权限时，权限节点必须以 `metadata.name` 加 `:` 开头。例如，名为 `my_plugin` 的插件可以注册 `my_plugin:hello`。注册命令时使用同一个权限节点。Pumpkin 会在加载插件时检查前缀。

## 各语言开发指南

Rust、C、Python、TypeScript 和 Zig 提供了 WIT 0.2 绑定。[Kotlin 教程](./kotlin/quick-start)使用相同的 WIT 文件生成绑定。Go 和 D 示例链接 C SDK。C# 示例在构建时生成配置，运行时由插件中的 C 代码处理回调。

- [Rust](./rust/creating-project)
- [Python](./python/quick-start)
- [C#](./csharp/quick-start)
- [Go](./go/quick-start)
- [C](./c/quick-start)
- [Kotlin](./kotlin/quick-start)
- [D](./d/quick-start)
- [Zig](./zig/quick-start)
- [TypeScript](./typescript/quick-start)
