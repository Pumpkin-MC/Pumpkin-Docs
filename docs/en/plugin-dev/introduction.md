# Pumpkin Plugin Development

::: warning
The Pumpkin Plugin API is still in a very early stage of development and may change at any time.
If you run into any issues please reach out on [our Matrix space](https://matrix.to/#/#pumpkin:pumpkinmc.org) (or alternatively [our Discord server](https://discord.gg/aaNuD6rFEe)).
:::

## Target versions

These examples target [Pumpkin 0.3.0](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993) (`0.3.0+26.4-26.70`) and its WIT 0.2 plugin API. The full package name is [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-plugin-wit/v0.2/plugin.wit).

Check the component you plan to install with [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools).

```sh
wasm-tools component wit my-plugin.wasm
```

Look for `export pumpkin:plugin/metadata@0.2.0`. The SDK release number and your plugin's `metadata.version` are independent of the interface version.

Test one example at a time. Several examples reuse the same plugin name or command. Copy the component into `plugins/`, restart Pumpkin, and run `plugins` in the console. Check the startup log if your plugin is missing.

When registering a command permission, start the node with `metadata.name` followed by `:`. For example, a plugin named `my_plugin` can register `my_plugin:hello`. Use the same node when registering the command. Pumpkin checks this prefix when the plugin loads.

## Language guides

Rust, C, Python, TypeScript and Zig have bindings for WIT 0.2. The [Kotlin guide](./kotlin/quick-start) generates bindings from the same WIT files. Go and D link to the C SDK. The C# example generates configuration at build time and runs a C handler in the plugin.

* [Rust](./rust/creating-project)
* [Python](./python/quick-start)
* [C#](./csharp/quick-start)
* [Go](./go/quick-start)
* [C](./c/quick-start)
* [Kotlin](./kotlin/quick-start)
* [D](./d/quick-start)
* [Zig](./zig/quick-start)
* [TypeScript](./typescript/quick-start)
