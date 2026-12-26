<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# 编译器内部原理

在[添加函数](./adding-a-function)中，我们编写的 `parse_many` 接收一个由多个字符串组成的切片。WIT 把它写成 `list<string>`，而打开生成的宿主实现，看到的却是 `Vec<String>`。切片去哪儿了？

切片还在。即使已经收集到足够的信息来生成 WIT，编译器仍会保留 Rust 签名。下面我们就跟着这个参数走一遍构建流程。

<ApiCompiler diagram="internals" left="Cargo" right="代码生成" package-label="WIT 包" />

## 读取 Rust 源码 {#source}

从 [`api::collect`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L672) 开始。它打开 `pumpkin-plugin-host/src/lib.rs`，调用 `syn::parse_file`，得到一棵 Rust 语法树。收集器遇到 `pub mod uuid;` 声明时，就会打开 `uuid.rs`。它也能读取内联模块，或是包含 `mod.rs` 的目录。

在模块中，`parse_many` 是一个函数项。收集器能看到它的属性、文档、参数和返回类型，无需运行函数就能知道返回值的类型。如果把函数体中的 `map` 换成 `filter_map`，即使签名没有变化，插件也可能无法正常工作。

仅凭语法能获取的信息有限。如果两个模块都定义了 `Player`，单看名称就无法判断函数使用的是哪个资源。编译器会沿着显式导入的路径[查找对应的 Rust 定义](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/sources.rs)，也能追踪本地工作区中的依赖。请显式导入公开签名中使用的类型。收集器不会像 rustc 那样展开通配符导入。

读取签名之前，编译器会按接口和 WIT 类型名[为声明建立索引](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L459-L536)。这样，即使收集器先访问 `boss_bar`，`boss_bar` 也能导入 `player`。使用相同 `API_INTERFACE` 值的模块会将声明写入同一个索引。只要句柄属于当前接口，即使它在另一个模块中声明，也无需在 WIT 中用 `use` 导入。

## 编译器保留了哪些信息？ {#ir}

编译器将同一接口的声明汇总到一个 [`Interface`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L557) 中，每个导出的函数对应一个 [`Operation`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L370)。这些 Rust 结构体就是中间表示（IR）。下面用 JSON 展示 `parse_many` 的相关字段，方便查看嵌套关系。

::: code-group

```rust [Rust]
#[api(since = "0.2.1")]
#[must_use]
pub fn parse_many(entries: &[String]) -> Vec<Option<Uuid>> {
    entries.iter().map(|entry| parse(entry)).collect()
}
```

```json [Operation]
{
  "path": "pumpkin_plugin_host::uuid::parse_many",
  "name": "parse-many",
  "kind": "Function",
  "execution": "Sync",
  "params": [
    { "Guest": ["entries", { "Slice": { "Scalar": "String" } }] }
  ],
  "result": { "List": { "Option": { "Named": "Uuid" } } },
  "gate": { "since": "0.2.1" }
}
```

```wit [WIT]
@since(version = 0.2.1)
parse-many: func(entries: list<string>) -> list<option<uuid>>;
```

:::

注意参数中的 `Slice` 和返回值中的 `List`。[operations.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/operations.rs) 会把两者都转换成 `list`。如果只保留 WIT，我们就无法判断应该把整个向量传给 Rust 函数，还是只借给它一个切片。

`Guest` 表示该参数由插件提供。[宿主上下文](./methods#errors)有单独的 `Context` 条目。尽管上下文不会出现在 WIT 中，编译器仍需知道调用 Rust 函数时应该把它插在哪个位置。

### 事件的处理流程

[`events::collect`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/events/mod.rs#L133) 遍历 `pumpkin-core` 中的事件模块，记录每个事件的字段、处理函数能否取消该事件，以及回调结束后如何应用更改。

以 `PlayerTeleportEvent` 为例。Rust 中的字段名为 `from`，插件读取的却是 `from-position`。`yaw` 虽然也属于这个 Rust 结构体，插件却需要通过[单独的记录](./events#teleport)读取它。

当前启用的契约决定了这些字段如何与已发布的事件顺序和访问器对应。要查看这两个阶段的结果，可以比较 [`event-ir` 和指定版本的事件输出](./commands#inspect)。上面选项卡中的 JSON 展示的是一个操作，这些命令输出的则是事件。

## 解析 WIT 包 {#resolve}

此时我们已经有了 Rust 声明、事件访问器和包中原有的 WIT。一个 Rust 模块可以为另一个文件中声明的资源添加方法。因此，需要先把接口组装起来，才能判断所有名称能否一一对应。

[`resolve_package`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L354) 将这些文件交给 `wit_parser::SourceMap` 统一解析。例如，`option<uuid>` 中的 `uuid` 现在指向一个具体的记录类型。缺少导入或接口之间存在循环依赖，都可能导致构建在这一步中止。

宿主代码生成器会对照解析后的包[检查每个资源对应的句柄](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L371-L385)。即使生成的方法都没用到某个资源，也能发现它的名称是否拼错。类型名称正确但种类不符，同样无法通过检查。

有效的 WIT 包仍可能与 Rust 定义不一致。如果我们在导入声明上使用 [`generate_from`](./methods#generating-enum-conversions)，编译器会先检查解析后的 WIT 类型，再生成转换代码。即使记录的名称正确，也无法通过这项检查，因为编译器需要将 WIT 枚举的各个成员与 Rust 枚举的变体逐一匹配。

## Cargo 构建了什么？ {#host}

Wasm 宿主的[构建脚本](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs)会调用 [`prepare_bindings`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L402)。添加示例函数后，打开宿主 `OUT_DIR` 目录下的 `api_host.rs`，搜索 `fn parse_many`。下面是整理过格式的生成代码。

```rust
fn parse_many(
    &mut self,
    arg_0: Vec<String>,
) -> wasmtime::Result<Vec<Option<crate::pumpkin::plugin::uuid::Uuid>>> {
    Ok(pumpkin_plugin_host::uuid::parse_many(&arg_0)
        .into_iter()
        .map(|item| item.map(Into::into))
        .collect())
}
```

这就是开头提到的切片。调用期间，宿主拥有 `arg_0`，可以把这个向量以切片形式借给 `parse_many`，调用结束后再释放向量。处理返回值时，内层的 `map` 将每个 UUID 转换成绑定中的记录，同时保留每个 `None` 的位置。

在 `api_host.rs` 所在的目录中，你还会看到以下文件和目录。

| 输出 | 用途 |
| --- | --- |
| `wit/` | 本次构建组装好的接口。 |
| `common.wit` 和 `wit_path.rs` | 分别提供 Wasmtime 使用的 world 和向绑定生成器提供输入路径的宏。 |
| `event_bindings.rs` | 将事件类型及访问器与服务器上的 Rust 事件关联起来。 |
| `runtime_tracks.rs` | 包含为[跨版本导入](./compatibility#automatic)生成的代码。 |
| `legacy_managers.rs` | 在需要时提供兼容旧版管理器句柄的生成代码。 |

Cargo 可以复用 `OUT_DIR`。复用构建结果之前，编译器会检查输入和生成文件的指纹。重新生成时，它还会删除不再属于该包的 WIT 文件。只要遗留一个这样的文件，就可能让已删除的接口看起来仍然存在。

## 构建插件时会用到什么？ {#sdk}

插件作者无需构建 Pumpkin 就能安装 Rust SDK。因此，[`sync_package`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L51) 也会在 `pumpkin-plugin-api` 中准备一份 WIT 包的副本。

- `wit/plugin.wit` 将所有接口放在同一个包声明下。编译器会再次解析合并后的文件，检查完整的包版本号。
- `src/generated/bindings.rs` 告诉 `wit_bindgen`，构建 SDK 时应根据该文件中的哪个 world 生成绑定。
- `src/generated/sdk.rs` 公开 [SDK 的导入项和便捷方法](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/sdk.rs)。
- `src/generated/event_bindings.rs` 告诉 SDK 每个事件对应哪些访问器。

如果找不到某个函数，可以据此缩小排查范围。如果宿主的 `wit/uuid.wit` 中有 `parse-many`，而 SDK 的 `wit/plugin.wit` 中没有，请[重新生成快照](./commands#generate)。如果两处都有，请检查插件依赖的是哪一份 SDK。

<style scoped>
@media (max-width: 420px) {
  th, td, table code { overflow-wrap: anywhere; }
}
</style>
