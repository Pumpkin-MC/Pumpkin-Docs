# 添加函数

假设我们开发的小游戏会从文件中读取玩家 UUID 列表。有玩家反映自己无法加入游戏。我们希望能告诉编写这份文件的人，具体要修改哪一行。

我们已经有了 [`uuid.parse`](./methods#free-functions)，可以逐行调用。现在来添加一个名为 `parse_many` 的函数，让它一次接收整个列表，并保留每一行对应的位置。

## 遇到格式错误的行怎么办？

假设读到了以下三行。

```text
550e8400-e29b-41d4-a716-446655440000
alex
00000000-0000-0000-0000-000000000000
```

如果跳过 `alex`，第三行的 UUID 就会往前移一行。如果遇到第一个错误就停止解析，编辑文件的人就得再次运行插件才能找到下一个错误。

我们可以为每一行返回一个[可选的 UUID](./type-mapping#containers)。插件会得到 `[Some(…), None, Some(…)]`，可以自行决定是拒绝整个文件，还是允许另外两名玩家加入游戏。

## 在 parse 旁添加函数 {#host}

先确认当前启用的是开发中的契约。本例使用 `0.2.1` 版的包。如果契约已冻结，请先[准备并启用下一版契约](./commands#freeze)。将 `since` 设为首次引入该函数的包版本。

打开 `pumpkin-plugin-host` 中的 [uuid.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/uuid.rs)。这个模块已经导入了 `api`，也定义了 `Uuid`。只需添加第一个选项卡中的函数。第二个选项卡展示了预期生成的内容。

::: code-group

```rust [uuid.rs]
/// Parses one UUID per entry, keeping invalid entries in place.
#[api(since = "0.2.1")]
#[must_use]
pub fn parse_many(entries: &[String]) -> Vec<Option<Uuid>> {
    entries.iter().map(|entry| parse(entry)).collect()
}
```

```wit [uuid.wit]
/// Parses one UUID per entry, keeping invalid entries in place.
@since(version = 0.2.1)
parse-many: func(entries: list<string>) -> list<option<uuid>>;
```

:::

`parse` 已经能判断哪些字符串是有效的 UUID。复用它可以保证两个函数的判断标准一致。注意这里使用了 `map`。如果改用 `filter_map`，就会丢掉我们想保留的行号信息。

为什么不用另行注册这个函数？因为[插件的 WIT world](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/plugin.wit) 已经导入了 `uuid`。编译器会收集这个模块中标有 `#[api]` 的公开函数。这里既不涉及玩家句柄，也不需要服务器上下文。

## 更新本地 SDK {#generate}

在 Pumpkin 仓库的根目录运行以下命令。

```sh
cargo run --locked -p pumpkin-codegen -- event-wit-sync
git diff -- crates/pumpkin-plugin-wit crates/pumpkin-plugin-api
```

在 `v0.2/uuid.wit` 和 SDK 的 `wit/plugin.wit` 中查找 `parse-many`。在 `src/generated/sdk.rs` 中，应该能在 `parse` 和 `to_string` 旁边找到 `parse_many`。SDK 的 `bindings.rs` 无需改动。构建插件时，其中的宏会读取更新后的 WIT。

编译器也会为服务器[生成相应的实现](./internals#host)。构建宿主并检查刚生成的文件是否与源码一致。

```sh
cargo check --locked -p pumpkin-wasm-host
cargo run --locked -p pumpkin-codegen -- api check
```

## 需要编写迁移规则吗？ {#compatibility}

已有插件仍然用单个字符串调用 `parse`，这次修改保留了原有的调用方式。旧插件从未调用过 `parse-many`，因此无需在 `migration.json` 中为它添加迁移规则。

假如我们修改的是 `parse` 本身，让它接收一个列表，就得把旧调用传入的字符串包装成列表，再把返回结果转回单个可选值。仅靠[重命名](./compatibility#arguments)无法完成这样的转换。

如果本地仓库中有两个相邻版本的契约，请[比较这两个版本](./commands#compare)，查看 `pumpkin:plugin/uuid/parse-many` 下的新增项。如果只有一个版本，请运行 `api check` 并检查前面显示的差异。

## 从插件调用新函数 {#plugin}

用刚更新的 SDK 构建插件。例如，如果插件和 Pumpkin 位于同一父目录下，插件的 `Cargo.toml` 中可以这样声明依赖。

```toml
[dependencies]
pumpkin-plugin-api = { path = "../Pumpkin/crates/pumpkin-plugin-api" }
```

下面这段插件代码会收集格式错误的行号。请按文件中的顺序传入所有行，包括空行。

```rust
use pumpkin_plugin_api::uuid;

pub fn invalid_rows(entries: &[String]) -> Vec<usize> {
    uuid::parse_many(entries)
        .iter()
        .enumerate()
        .filter_map(|(i, id)| id.is_none().then_some(i + 1))
        .collect()
}
```

现在就可以使用 `filter_map` 了，因为每个结果都已经有了对应的索引。文件行号从 1 开始，所以要给索引加 1。

重新构建插件，将它加载到包含新函数的服务器上。对于上面的三行输入，`invalid_rows` 应返回 `[2]`。修正第二行后，它应返回空列表。

如果 Rust 找不到 `parse_many`，请检查 [Cargo 选用了哪一份 SDK](./methods#sdk)。如果插件构建成功，但宿主无法链接 `parse-many`，请检查服务器的可执行文件。插件导入了新函数，宿主也必须提供这个函数。
