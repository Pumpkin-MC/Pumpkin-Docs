# 方法与资源

要向插件 API 添加方法，请先打开 [pumpkin-plugin-host](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/crates/pumpkin-plugin-host/src)。导入 `pumpkin_macros::api`，然后在想要公开的函数上添加 `#[api]`。如果要为已有资源添加方法，先看看它的 `impl`。这个实现块可能已经导出了其中的所有公开方法。

| 修改内容 | 宏选项 |
| --- | --- |
| [资源及其方法](#resource) | `resource`、`mapped`、`constructor`、`static_method`、`skip` |
| [WIT 名称与执行方式](#execution) | `name`、`blocking` |
| [返回给插件的错误](#errors) | `guest_allocation_error` |
| [方法的归属](#method) | `method`、`resource_method` |
| [接口间共享的类型](#imports) | `import`、`alias`、`generate_from`、`constants`、`owner`、`mapped` |
| [值类型](#values) | `structural`、`mirror`、`flags` |
| [API 版本](#source) | `since`、`deprecated` |

## 自由函数 {#free-functions}

以 [uuid.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/uuid.rs) 为例。插件向 `parse` 传入一个字符串，得到一个 UUID。由于 `parse` 没有接收者，我们将它公开为自由函数。

::: code-group

```rust [uuid.rs]
#[api]
#[derive(Clone, Copy)]
pub struct Uuid {
    pub high: u64,
    pub low: u64,
}

#[api]
#[must_use]
pub fn parse(s: &str) -> Option<Uuid> {
    uuid::Uuid::parse_str(s).ok().map(Uuid::from)
}
```

```wit [uuid.wit]
record uuid {
    high: u64,
    low: u64,
}

parse: func(s: string) -> option<uuid>;
```

:::

切换到 WIT 选项卡看看。如果字符串有效，插件会收到组成 UUID 的两个数值。如果字符串无效，插件会收到 `none`。之后无需再到服务器上查找这个 UUID。

## 资源方法 {#resource}

玩家则有所不同。两次调用 `is_sneaking` 之间，玩家可能已经结束潜行。插件一直持有同一个句柄，Pumpkin 则在每次调用时检查玩家的当前状态。

::: code-group

```rust [player.rs]
pub struct Player(pub Arc<CorePlayer>);

#[api(resource, mapped)]
impl Player {
    /// Returns whether the player is currently sneaking.
    #[must_use]
    pub fn is_sneaking(&self) -> bool {
        self.0.living_entity.entity.is_sneaking()
    }
}
```

```wit [player.wit]
resource player {
    /// Returns whether the player is currently sneaking.
    is-sneaking: func() -> bool;
}
```

:::

为什么 `is_sneaking` 上没有 `#[api]`？因为 `impl` 上的属性已经涵盖了这个方法。编译器根据接收者类型确定资源名称，并将其转换为短横线命名法（kebab-case）。例如，`Player` 变为 `player`，`CommandNode` 变为 `command-node`。有了 `mapped`，生成的宿主代码就能用 [Player](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) 元组结构体包装从资源表中查到的值。插件既看不到 `Arc`，也看不到 `CorePlayer` 的字段。

### 接收者与资源名称不同怎么办？

插件持有的是 `text-component`，而 [text.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs#L13-L51) 中的方法定义在 `Text` 上。下面的代码展示了这两个名称如何对应起来。

```rust
pub type TextComponent = pumpkin_util::text::TextComponent;

#[repr(transparent)]
#[derive(RefCast)]
pub struct Text {
    component: TextComponent,
}

#[api(resource, name = "text-component", mapped)]
impl Text {
    pub fn text(plain: String) -> TextComponent {
        TextComponent::text(plain)
    }
}
```

`name` 保留了已发布的资源名称。普通类型别名 `TextComponent` 转成短横线形式后与该名称一致，因此编译器将返回值视为带有所有权的句柄。当方法借用这个句柄时，宿主会用 `Text` 提供访问它的视图。链接中的文件有两个 `From` 实现，分别处理共享借用和可变借用。

如果 `impl` 已经声明了资源，就不要给别名添加属性。只有当手写的 WIT 片段已声明该资源，且没有生成对应的 `impl` 时，才需要给别名添加 `#[api(resource)]`。例如，[gametest.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/gametest.rs#L8-L14) 就用这种方式将 `SimulatedPlayer` 绑定到 `SimulatedPlayerHandle`。

### 构造函数、静态函数与所有权

下面是一个取自[编译器测试](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/tests.rs)的简短示例。`Meter` 只保存一个数值，因此我们可以直接存储它。切换选项卡，看看这五个函数中有哪些会出现在 WIT 中。

::: code-group

```rust [meters.rs]
use pumpkin_macros::api;

pub struct Meter(u32);

#[api(resource)]
impl Meter {
    #[api(constructor)]
    pub fn open(value: u32) -> Self {
        Self(value)
    }

    pub fn read(&self) -> u32 {
        self.0
    }

    pub fn reset(&mut self) {
        self.0 = 0;
    }

    #[api(static_method)]
    pub fn combine(first: &Self, second: Self) -> Self {
        Self(first.0.saturating_add(second.0))
    }

    #[api(skip)]
    pub fn into_inner(self) -> u32 {
        self.0
    }
}
```

```wit [meters.wit]
resource meter {
    constructor(value: u32);
    read: func() -> u32;
    reset: func();
    combine: static func(first: borrow<meter>, second: meter) -> meter;
}
```

:::

- `constructor` 将 `open` 变为 WIT 构造函数。构造函数不接受接收者，并且必须同步返回自身所属类型的资源。仅将函数命名为 `new` 并不会使其成为构造函数。
- `read` 以共享方式借用计量器，`reset` 则以可变方式借用。两种情况下都可以继续使用该句柄。如果方法以可变方式借用接收者，就不能同时借用另一个可能指向同一资源的句柄。
- `static_method` 用于明确表明函数是静态的。对于没有接收者的关联函数，只要没有标记为构造函数，编译器默认就会将其视为静态函数。
- `skip` 让 `into_inner` 仅供 Rust 代码调用。如果移除这个标记，编译器就会拒绝该方法，因为它会消耗 `self`。私有辅助函数无需标注。

调用 `combine(a, b)` 后，两个句柄会怎样？你仍然可以调用 `a.read()`。`b` 按值传递，其句柄的所有权已经转移给宿主。要读取两者的和，请使用返回的计量器。

## 名称与执行方式 {#execution}

复制物品堆叠的 Rust 方法名为 `copy`，已发布的 WIT 则称其为 `clone`。我们在 [item_stack.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/item_stack.rs) 中用 `name` 保留了原有名称。

::: code-group

```rust [item_stack.rs]
#[api(name = "clone")]
pub async fn copy(&self) -> Self {
    let cloned = self.0.lock().await.clone();
    Self(Arc::new(Mutex::new(cloned)))
}
```

```wit [item-stack.wit]
clone: async func() -> item-stack;
```

:::

如果不指定名称，`get_max_count` 会变为 `get-max-count`。WIT 名称应使用短横线命名法。构造函数不能重命名，也不能标记为 `static_method`。

如果名称恰好是 Rust 关键字，请在宿主端使用原始标识符。例如，`#[api] pub fn r#move() {}` 会在 WIT 中导出 `move: func();`。Rust 插件通过 `move_()` 调用它。SDK 在[重新导出函数](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/sdk.rs#L411-L424)和生成转发方法时，都会在这类名称末尾加上下划线。

在 [boss_bar.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/boss_bar.rs) 中，`get_health` 是 `async fn`，`set_health` 是带有 `#[api(blocking)]` 的普通 `fn`。插件可以用 `await` 等待两者完成。

```wit [boss-bar.wit]
get-health: async func() -> f32;
set-health: async func(health: f32);
```

| Rust | WIT | 宿主的执行方式 |
| --- | --- | --- |
| `fn` | `func` | 直接执行调用。适用于 `is_sneaking` 这类耗时很短的读取操作。 |
| `async fn` | `async func` | 在当前插件上下文中等待 Rust future 完成。 |
| `#[api(blocking)] fn` | `async func` | 通过 `run_blocking` 执行同步操作，并等待其完成。 |

不要给 `async fn` 添加 `blocking`。对于映射资源上的异步或阻塞方法，请使用 `&self`。宿主会在挂起前复制底层句柄并持有副本的所有权，因为它在等待期间不能一直对资源表中的条目保持可变借用。

## 宿主上下文与错误 {#errors}

Boss 栏的构造函数需要访问服务器。它从哪里获取服务器实例？对照一下 Rust 和 WIT 的第一个参数。

::: code-group

```rust [boss_bar.rs]
#[api(constructor)]
pub fn new(
    ctx: &HostContext<'_>,
    title: TextComponent,
    color: BossBarColor,
    division: BossBarDivision,
) -> HostResult<Self> {
    // …
}
```

```wit [boss-bar.wit]
constructor(title: text-component, color: boss-bar-color, division: boss-bar-division);
```

:::

`ctx` 由 Pumpkin 提供，插件传入的第一个参数是 `title`。每个操作最多可以接收一个共享引用 `&HostContext<'_>`。外层的 `HostResult` 也留在宿主端处理。如果 `ctx.require_server()?` 失败，调用就会触发陷阱（trap）。

不过，JSON 格式无效是插件可以预见的情况。[Text::from_json](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs) 会向调用方返回一个可以自行处理的错误。

::: code-group

```rust [text.rs]
#[api(guest_allocation_error)]
pub fn from_json(json: &str) -> Result<TextComponent, String> {
    serde_json::from_str(json).map_err(|error| error.to_string())
}
```

```wit [text.wit]
from-json: static func(json: string) -> result<text-component, string>;
```

:::

`Result` 已经能把解析错误传给插件。`guest_allocation_error` 还涵盖了另一种失败情况。即使解析成功，宿主也可能无法将新资源插入资源表。插件同样会以字符串形式收到这个错误。使用此选项时，返回类型必须是 `Result<T, String>`，其中 `T` 是通过资源别名声明的、带有所有权的资源句柄。

## SDK 方法与 WIT 方法 {#method}

假设 `actions` 模块里已经有一个名为 `ping` 的自由函数。你希望 Rust 插件能调用 `actor.ping()`。其他 SDK 也需要在 `actor` 上看到这个方法吗？

下面是同一个函数的**两种可选写法**。示例假设 `actor` 资源已归属于 `actors` 接口，并且它的底层类型是 `InternalActor`。

::: code-group

```rust [仅 Rust SDK]
#[api(import = "actors")]
pub type Actor = InternalActor;

#[api(method)]
pub fn ping(actor: &Actor) -> u32 {
    actor.latency()
}
```

```rust [所有 SDK]
#[api(import = "actors")]
pub type Actor = InternalActor;

#[api(resource_method)]
pub fn ping(actor: &Actor) -> u32 {
    actor.latency()
}
```

:::

使用 `method` 时，WIT 中的 `actions` 仍会保留 `ping: func(actor: borrow<actor>) -> u32;`，Rust SDK 则会新增一个转发方法。如果希望通过 `actor.latency_ms()` 调用它，请使用 `method = "latency_ms"`。如果第一个参数是借用，接收者就是 `&self`。如果第一个参数取得所有权，接收者就是 `self`，调用会消耗该句柄。静态函数也可以使用这种写法。

使用 `resource_method` 时，编译器会把 `ping: func() -> u32;` 放到 `actors` 接口的 `actor` 资源上。Rust 实现仍保留在 `actions` 中。以这种方式移动已发布的自由函数会改变[插件契约](./compatibility)。

编译器查找插件传入的第一个参数时，会跳过注入的 `HostContext`。对于 `resource_method`，这个参数必须直接借用资源别名。`Actor` 和 `Option<&Actor>` 都不符合要求。只有 `name`、`blocking` 和 `guest_allocation_error` 可以与 `resource_method` 一起使用。

## 在接口间共享类型 {#imports}

句柄和值都可以用 `import` 导入。编译器会在指定的接口中查找类型声明，以确定参数的传递方式。例如，Boss 栏可以向玩家显示标题，玩家和标题都是资源。

```rust [boss_bar.rs]
#[api(import = "player")]
pub type Player = Arc<pumpkin_core::entity::player::Player>;

#[api(import = "text")]
pub type TextComponent = pumpkin_util::text::TextComponent;
```

第二个别名从 `text` 导入了 `text-component`。只需在定义资源的 `impl` 上标注 `mapped`。宿主已经知道如何查找导入的句柄。

更新旧代码时，请在导入资源的别名声明中将 `resource = "player"` 替换为 `import = "player"`。在定义资源的 `impl Player` 上则使用 `resource`。如果接收者与资源的名称不同，请保留 `name`。

### 导入值类型

编译器会将 Rust 别名转换为短横线形式再进行查找。在 `item_stack.rs` 中，虽然等号右侧的 Rust 类型名为 `Modifier`，但编译器会根据 `AttributeModifier` 这个别名查找 `attribute-modifier`。

```rust [item_stack.rs]
#[api(import = "attributes")]
pub type AttributeModifier = pumpkin_core::entity::attributes::Modifier;

#[api(import = "common", name = "nbt-tree")]
pub type NbtOutput = NbtTag;
```

我们为 `NbtOutput` 指定了 `name`，因为该类型在 `common` 中叫作 `nbt-tree`。如果其他模块也需要 `NbtOutput`，请在那个模块里同样从 `common` 导入 `nbt-tree`。Rust 别名不会向 `item-stack.wit` 添加名为 `nbt-output` 的类型。这两处导入都使用已有的转换。你可以在 [Wasm 宿主](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/item_stack.rs)中找到 `Modifier` 的两个 `From` 实现。

### 生成枚举转换代码 {#generating-enum-conversions}

当 Rust 枚举变体与 WIT 枚举成员一一对应时，我们可以让编译器生成双向转换所需的两个 `From` 实现。以 `Screen` 为例，事件载荷中需要用到它，插件打开 GUI 时也需要用到它。

::: code-group

```rust [event_types.rs]
#[api(import = "screens", generate_from)]
pub type Screen = pumpkin_data::screen::WindowType;
```

```rust [gui.rs]
#[api(import = "screens")]
pub type Screen = crate::event_types::Screen;
```

:::

只需在一处导入 `screens.screen` 时加上 `generate_from`，GUI 就能复用同一套转换代码。两个文件都从 `screens` 导入，因为 `event_types.rs` 没有自己的 WIT 接口。即使在任一声明上加上 `name = "screen"`，生成的 WIT 和转换代码也不会改变。

有些 Rust 类型用关联常量表示各个枚举成员。在 `item_stack.rs` 中，我们只需要将插件选择的枚举成员转换为指向相应常量的引用。

```rust [item_stack.rs]
#[api(import = "attributes", constants = pumpkin_data::attributes::Attributes)]
pub type Attribute = &'static pumpkin_data::attributes::Attributes;
```

请直接传入路径，不要加引号。对于这种单向转换，请使用 `constants`。对于成员一一对应的枚举，请使用 `generate_from`。如果 WIT 类型的名称不同，这两个选项都可以搭配 `name` 使用。

### 重命名句柄

[GameTest](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/gametest.rs#L8-L9) 将世界（world）称为维度（dimension）。请对照源代码中的声明和生成的导入语句。

```rust
#[api(import = "world", name = "world", alias = "dimension")]
pub type Dimension = Arc<World>;
```

```wit
use %world.{%world as dimension};
```

`&Dimension` 类型的参数会变为 `borrow<dimension>`。资源仍归属于 `world`。如果为接收这一借用的函数加上 `resource_method`，生成的方法会归到原来的资源上。

### 导入两个同名类型

两个数据包接口都导出了 `clientbound-packet`。在 [player.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) 中，我们为两个导入项分别指定了本地名称。

::: code-group

```rust [player.rs]
#[api(
    import = "java-packets",
    name = "clientbound-packet",
    alias = "java-packet",
    mapped
)]
pub type JavaPacket = Option<Bytes>;
```

```wit [player.wit]
use java-packets.{clientbound-packet as java-packet};
use bedrock-packets.{clientbound-packet as bedrock-packet};
```

:::

将 `alias` 与 `import` 搭配使用，就能在导入方的接口内重命名类型。如果 Rust 别名已经能推导出源接口中的 WIT 名称，就可以省略 `name`。此处可选的 `mapped` 用来指定由宿主转换数据包。尽管 Rust 函数处理的是 `Option<Bytes>`，插件传入的仍然是数据包。

当名称一致时，你还会看到 `#[api(import = "forms", mapped)]` 这样的写法。对于当前接口中的类型，例如 [CustomEnchantment](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/enchantments.rs)，则可以看到 `#[api(mapped)]`。如果其他模块需要同一个适配器，也要在导入时加上 `mapped`。直接以映射值为参数时，操作必须是异步或阻塞的。传入映射值列表时，操作必须是同步的。

### 指定类型所属的接口

假设 `actions` 导入了 `player`，以便通过 `resource_method` 添加 `respawn-point` 方法。如果返回类型定义在 `actions` 中，`player` 就得反过来导入 `actions`。

```rust [actions.rs]
#[api(owner = "player")]
pub struct SpawnPoint {
    pub x: i32,
}
```

这个[编译器测试](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs)将 WIT 记录放在 `player` 中，同时将 Rust 结构体保留在 `actions` 中。在结构体或枚举上单独使用 `owner` 即可。如果类型就属于当前接口，请省略该选项。

## 记录、枚举与标志 {#values}

要生成 WIT 记录，只需给字段公开且具名的结构体加上 `#[api]`。如果枚举只有单元变体，编译器就会生成 WIT 枚举。如果有变体携带数据，请让每个带数据的变体只包含一个未命名字段，编译器就会生成 WIT 变体类型（`variant`）。

| Rust | WIT |
| --- | --- |
| `i32`, `u32`, `f64` | `s32`, `u32`, `f64` |
| `&str` 参数或 `String` | `string` |
| `Vec<u8>` | `list<u8>` |
| `(f64, f64, f64)` | `tuple<f64, f64, f64>` |
| `Option<Uuid>` | `option<uuid>` |
| `Result<(), String>` | `result<_, string>` |

### 复用已有的 Rust 类型

[common.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/common.rs) 已经可以访问 Pumpkin 的 RGB 颜色类型。我们使用 `structural` 从该类型的定义中读取字段。WIT 中的字段名更短，因此需要分别为这三个字段指定新名称。

::: code-group

```rust [common.rs]
#[api(structural)]
pub type Hand = pumpkin_util::Hand;

#[api(structural(red = "r", green = "g", blue = "b"))]
pub type RgbColor = pumpkin_util::text::color::RGBColor;
```

```wit [common.wit]
record rgb-color {
    r: u8,
    g: u8,
    b: u8,
}
```

:::

别名必须指向编译器能在工作区中找到的具体类型。要使用其他接口中的 `bounds`，请给名为 `Bounds` 的 Rust 别名加上 `#[api(import = "limits", structural)]`。如果别名是 `Range`，还需要加上 `name = "bounds"`。即使所有字段的类型都相同，也必须注意字段顺序。

### 保留已有的枚举成员

Java 版 26.4.1 发布时，插件已经能识别 WIT 枚举成员 `v-26-4`。在 [player.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) 中，我们将新的 Rust 变体也映射到这个成员。

```rust
#[api(structural(V_26_4_1 = "v-26-4"))]
pub type JavaMinecraftVersion = pumpkin_util::version::JavaMinecraftVersion;
```

对于这两个版本，插件看到的都是 `v-26-4`。如果插件将这个成员传回，宿主收到的就是 `V_26_4`。[宿主测试](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/events/server.rs#L340-L347)覆盖了这三种转换。

### 镜像 Rust 枚举

`boss_bar.rs` 中有两个 Rust 枚举。游戏使用 `BossbarColor`，插件 API 公开的是 `BossBarColor`。我们给 `BossBarColor` 加上 `#[api(mirror = BossbarColor)]`，就可以在两者之间双向转换。在 `command.rs` 中，两个枚举同名，因此需要使用完整路径 `#[api(mirror = pumpkin_core::world::bossbar::BossbarColor)]`。

请单独使用 `mirror`，并传入不带引号和泛型参数的 Rust 路径。两个枚举必须具有相同的单元变体。构建 `pumpkin-plugin-host` 时，Rust 宏会生成这两个 `From` 实现。构建 `pumpkin-wasm-host` 时，API 编译器会独立读取这些属性，并为[导入的枚举生成转换代码](#generating-enum-conversions)。

### 同时选择多个标志

世界生成叠加层可以在多个阶段运行。[world_chunks.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/world_chunks.rs) 使用 `flags`，让插件可以任意组合这些阶段。每个字段都必须是公开的 `bool` 字段。

::: code-group

```rust [world_chunks.rs]
#[api(flags, since = "0.2.1")]
#[derive(Clone, Copy)]
pub struct OverlayPhases {
    pub biomes: bool,
    pub noise: bool,
    pub surface: bool,
    pub carvers: bool,
    pub features: bool,
}
```

```wit [world.wit]
@since(version = 0.2.1)
flags overlay-phases {
    biomes,
    noise,
    surface,
    carvers,
    features,
}
```

:::

## 模块与版本 {#source}

编译器从 [lib.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/lib.rs) 开始读取源码。如果添加文件后忘了写对应的 `pub mod` 声明，编译器就找不到该文件。通常，接口名称取自文件名。要保留现有的 WIT 布局，可以使用以下三个模块级常量。

- `pub const API_INTERFACE: &str = "world";` 将 `world_chunks.rs` 和 `world.rs` 中的声明放入同一个接口。
- `pub const API_SINCE: &str = "0.1.0";` 指定首次引入接口的版本。共享同一个接口的模块必须使用相同的版本号。
- `pub const API_REEXPORTS: &[&str] = &["common.nbt-entry", "common.nbt-tree", "common.nbt-tag"];` 让 `item-stack` 保留已发布的 WIT `use` 条目，即使所有签名都没有用到它们。

对于单个声明，可以使用 `since` 和 `deprecated`。这两个选项都接受三段式版本号字符串。即使声明已标记为弃用，现有插件仍然可以使用它。

::: code-group

```rust [common.rs]
#[api(since = "0.1.0", deprecated = "0.1.0")]
pub type RawTextComponent = Vec<u8>;
```

```wit [common.wit]
@since(version = 0.1.0)
@deprecated(version = 0.1.0)
type raw-text-component = list<u8>;
```

:::

## 检查改动 {#check}

将同一项的所有选项写在一个 `#[api(...)]` 中。编译器会拒绝重复的键。导出的函数必须是公开、安全且非泛型的。请为参数命名，并在资源类型自身的 `impl` 块中定义方法。避免通过 `cfg` 或 `cfg_attr` 有条件地导出。

- **`expected a kebab-case identifier`**。检查 WIT 名称，例如 `name = "get-count"`。如果要自定义 Rust SDK 中的方法名，请使用 `method = "get_count"`。
- **`import must name another interface`**。检查两个模块中的 `API_INTERFACE`。如果它们共享一个接口，使用普通的本地别名即可。
- **`borrowed handle requires a resource declaration in the source interface`**。检查源接口及其中的资源名称。如果 Rust 别名的拼写不同，请用 `name` 指定资源名称。
- **`unresolved resource`**。如果别名对应的资源定义在手写的 WIT 中，请检查解析后的接口是否声明了同名资源。
- **`SDK method collision`**。检查资源上是否已有同名方法。SDK 保留了 `handle`、`take_handle`、`from_handle` 和 `drop` 这几个名称。
- **`a constructor must synchronously return its own resource`**。检查返回类型。可能失败并向插件返回 `Result` 的工厂函数可以写成静态函数。
- **`async functions cannot be blocking`**。移除 `async fn` 上的 `blocking`。
- **`flags require bool fields`**。如果某个字段需要存储数值，请使用记录。

### 服务器已经构建成功，为什么 SDK 里找不到我的方法？ {#sdk}

现在，在 `is_sneaking` 旁边添加一个方法。服务器构建成功了，但使用本地 Rust SDK 的插件却报错“method not found”。先在 `crates/pumpkin-plugin-api/wit/plugin.wit` 中查找这个方法。

Cargo 构建 `pumpkin-wasm-host` 时，会通过它的[构建脚本](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs)运行 API 编译器。Cargo 将结果放在宿主的构建目录中，而 Rust SDK 仍然使用自己目录下的副本。

要同时更新 WIT 文件和 Rust SDK，请在 Pumpkin 仓库根目录运行以下命令。

```sh
cargo run --locked -p pumpkin-codegen -- wit
```

在 `player.wit` 中看到新方法后，重新构建插件。如果仍然遇到相同的错误，请检查插件的 `Cargo.toml`。如果插件依赖的是已发布的 SDK，修改本地副本就不会对它产生影响。

重新生成后，请检查 WIT 和 SDK 的差异。然后在同一个仓库中运行以下检查。

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```
