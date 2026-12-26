# 类型映射

插件向 Pumpkin 查询玩家的 UUID 和当前所在的世界。两项结果都可以保存。UUID 是一对归插件所有的数字。对于世界，插件拿到的是一个句柄，后续可以将它传回 Pumpkin，继续查询这个世界的信息。

设计 Rust 函数签名时，可以先考虑这一点。插件只需要一份数据副本，还是需要再次操作同一个对象？

## 数值、字符和字符串 {#scalars}

编译器能在 `#[api]` 声明中[识别以下基本类型](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/lib.rs#L91)。有符号整数在 WIT 中的写法与 Rust 不同。

| Rust | WIT |
| --- | --- |
| `bool`、`char` | `bool`、`char` |
| `u8`、`u16`、`u32`、`u64` | 写法相同 |
| `i8`、`i16`、`i32`、`i64` | `s8`、`s16`、`s32`、`s64` |
| `f32`、`f64` | `f32`、`f64` |
| `String`、用作输入参数的 `&str` | `string` |
| `Vec<u8>`、用作输入参数的 `&[u8]` | `list<u8>` |

那么 `usize` 呢？Rust 集合使用它表示长度，但它的位宽取决于目标平台。请先确定 API 承诺支持的取值范围，再选择固定位宽的类型。如果选择 `u32`，请用 `u32::try_from(len)` 转换长度，并决定如何报告长度超出范围的错误。编译器没有为 `usize`、`isize`、`u128` 或 `i128` 提供基本类型映射。要传递 128 位数据，可以参考 [UUID 记录](./methods#free-functions)的做法。

### 可以用切片作为参数吗？

可以。假设我们需要一个函数，根据方块名称和属性查找方块状态。下面摘录了 [world_blocks.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/world_blocks.rs) 中的参数声明，省略了函数体。

::: code-group

```rust [Rust 签名]
pub fn resolve_block_state(
    name: &str,
    properties: Vec<(String, String)>,
) -> Option<u16>
```

```wit [world.wit]
resolve-block-state: func(name: string, properties: list<tuple<string, string>>) -> option<u16>;
```

:::

宿主将 `name` 借给函数，同时把存放键值对的向量交给函数。`&str` 和 `&[T]` 都可用作输入参数。借用的切片只能包含标量或普通的具名值。对于 `properties` 这样的元组列表，请使用 `Vec`。对于字符串列表，可以像[添加函数](./adding-a-function#host)一节中那样使用 `&[String]`。

借用只在本次调用期间有效。如果插件在调用结束后仍需使用这些数据，请返回 `String` 或 `Vec<T>`。这里使用 Rust 切片并不保证宿主能直接读取插件的内存。在生成的代码中，你可以看到[宿主收到的向量](./internals#host)。

## 如何解读嵌套类型 {#containers}

从外向内读。哪一部分可以缺省，取决于 `Option` 放在哪一层。

| Rust | WIT |
| --- | --- |
| `Vec<Option<Uuid>>` | `list<option<uuid>>` |
| `Option<Vec<Uuid>>` | `option<list<uuid>>` |
| `(i32, i32)` | `tuple<s32, s32>` |
| `Vec<(i32, i32)>` | `list<tuple<s32, s32>>` |
| `Result<u32, String>` | `result<u32, string>` |
| `Result<(), String>` | `result<_, string>` |
| `Result<u32, ()>` | `result<u32>` |
| `Result<(), ()>` | `result` |

以玩家名单为例，第一行的类型可以表示两行有效数据之间夹着一行无效数据的文件。第二行的类型可以区分文件不存在和文件为空这两种情况，但只要文件存在，其中的每一项都必须是 UUID。

元组至少需要两个元素。返回 `()` 的函数在 WIT 中没有返回值。在 `Result` 中，单元类型表示相应的分支不携带数据。普通的记录字段和列表元素不能使用 `()`。

### 由谁处理错误？ {#errors}

假设插件尝试保存世界。如果保存失败，插件可以选择向玩家显示一条消息。`save` 的 WIT 声明让插件可以自行决定如何处理失败。

```wit
save: async func() -> result<_, string>;
```

再看权限检查。Rust 方法接收宿主上下文并返回 `HostResult<bool>`。插件拿到的只有一个布尔值。

```wit
has-permission: async func(node: string) -> bool;
```

返回 `false` 也表示调用成功。如果宿主本身出错，就没有布尔值可以返回。编译器会单独处理外层的 `HostResult`。如果需要区分这两类失败，可以使用 `HostResult<Result<T, String>>`，这样插件就能看到内层的结果。关于资源分配失败的情况，请参阅[宿主上下文与错误](./methods#errors)。

## 为值命名 {#values}

表示区块的两个坐标分量时，`(i32, i32)` 通常就足够清楚了。如果有多个类型相同的值，顺序又容易弄错，可以给它们各自指定字段名。带有公开具名字段的公开结构体会映射为记录。

如果枚举的所有成员都是单元变体，编译器就会生成 WIT 枚举。只要有一个成员携带数据，编译器就会生成 WIT 变体。例如，服务器链接的标签既可以是内置标签，也可以是自定义文本组件。

::: code-group

```rust [player.rs]
#[api]
pub enum ServerLinkLabel {
    Known(KnownServerLink),
    Custom(TextComponent),
}
```

```wit [player.wit]
variant server-link-label {
    known(known-server-link),
    custom(text-component),
}
```

:::

每个变体最多可以携带一个值。如果某个变体既需要位置又需要名称，可以把两者放进一条记录，再让该变体携带这条记录。如果希望插件能自由组合多个独立选项，请在由布尔字段组成的结构体上使用 [`#[api(flags)]`](./methods#values)。

如果某个类型已在另一个接口中定义，请[导入该类型](./methods#imports)。再定义一条同名记录，可能会让插件用两个不同的 Rust 类型来表示本应相同的值。

## 保留句柄 {#handles}

假设我们导入了 `Item` 资源，插件想在查看物品信息后继续使用它。对比下面几种参数声明，看看调用结束后句柄归谁所有。

| Rust 参数 | WIT 参数 | 调用结束后 |
| --- | --- | --- |
| `item: &Item` | `item: borrow<item>` | 插件可以继续使用该句柄。 |
| `item: Item` | `item: item` | 插件已将该句柄移交给宿主。 |
| `item: Option<Item>` | `item: option<item>` | 如果传入了句柄，该句柄就归宿主所有。 |
| `items: Vec<Item>` | `items: list<item>` | 列表中的所有句柄都归宿主所有。 |

在上表的 WIT 参数中，直接使用资源名相当于写 `own<item>`。转移句柄只表示调用方放弃了这个句柄，并不意味着对应的游戏对象会随之消失。

[编译器的物品栏示例](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/tests.rs#L460-L475)还允许不传入物品。使用 `Option<&Item>` 时，参数会映射为 `option<borrow<item>>`。如果传入了句柄，生成的宿主代码会在开始执行阻塞操作之前查找该句柄，并将它保留在资源表中。

记录和变体内部也遵循相同的所有权规则。例如，[`Text::translate`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs#L46-L51) 会消耗 `Vec<TextComponent>` 中每个替换项的句柄。如果插件需要复用某个替换项，就必须为它另存一个句柄。

WIT 方法声明隐含了方法的 `&self` 接收者。在使用 `&mut self` 的同时借用另一个句柄，可能让函数通过两条路径访问同一个对象。编译器会拒绝这种组合。如果只需读取接收者，请使用 `&self`。

### 编译器拒绝函数签名时如何处理

- **`borrowed resource return is unsupported`**。借用随调用结束而失效。如果插件需要再次调用方法，请返回带有所有权的句柄。如果只需要一份快照，返回记录即可。
- **`borrowed strings are supported only as input parameters`**。名称列表请使用 `Vec<String>`。使用 `Vec<&str>` 会在列表中引入借用。
- **`nested resource ownership requires an adapter`**。参数可以使用 `Option<&Item>`，但编译器会拒绝 `Vec<&Item>` 和 `Vec<Option<&Item>>`。只有在调用方可以放弃所有句柄时，才应使用 `Vec<Item>`。在容器中存放句柄之前，请先查看[支持的类型组合](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L1008)。
- **`expected unit or single-value variant`**。将 `At(i32, i32)` 这样的变体改为 `At((i32, i32))`，或让它携带一条具名记录。

将已发布接口的参数类型从 `Item` 改为 `&Item`，会改变调用结束后句柄的归属。如果旧版插件已经将句柄移交给宿主，请在修改签名前查阅 [`take_inputs`](./compatibility#handles)。

<style scoped>
@media (max-width: 420px) {
  th, td, table code { overflow-wrap: anywhere; }
}
</style>
