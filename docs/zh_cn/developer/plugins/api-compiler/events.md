<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# 事件

插件可以修改 `PlayerVelocityEvent` 中的 `velocity`，调整玩家受到的击退效果。同一个处理函数也能读取 `player`，却无法把这次速度变化转移到其他玩家身上。两个字段都在 WIT 记录里，Pumpkin 在哪里区分了它们的读写权限？

先看 [player_velocity.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/player/player_velocity.rs)。编译器直接从 `pumpkin-core` 读取事件定义，无需在 `pumpkin-plugin-host` 中再定义一次。

::: code-group

```rust [player_velocity.rs]
#[cancellable]
#[derive(Event, Clone)]
#[event(writeback = "selective")]
pub struct PlayerVelocityEvent {
    /// The player involved.
    pub player: Arc<Player>,

    /// The new velocity vector.
    #[event(writable)]
    pub velocity: Vector3<f64>,
}
```

```wit [event.wit]
record player-velocity-event {
    /// The player involved.
    player: player,
    /// The new velocity vector.
    velocity: position,
    cancelled: bool
}
```

:::

切换到 WIT 选项卡，可以看到 `Arc<Player>` 变成了[玩家句柄](./methods#resource)。我们用 WIT 类型 `position` 表示速度向量的三个分量。最后一个字段由 `#[cancellable]` 生成。如果你手动给结构体添加 `cancelled`，就会出现重复字段。

## 处理函数如何将修改写回游戏 {#writeback}

编译器为[事件资源](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/event.wit)生成两个方法。处理函数用第一个方法读取记录，用第二个方法将修改发回宿主。

```wit [event.wit]
get-player-velocity: func() -> result<player-velocity-event>;
set-player-velocity: func(data: player-velocity-event) -> result;
```

设置器接收整条记录。在**写回**时，宿主决定把哪些值复制到 Rust 事件中。在这个例子中，`#[event(writable)]` 允许处理函数修改 `velocity`，宿主则保留原来的玩家。由于这个事件可以取消，宿主也接受对 `cancelled` 的修改。

[Player::fire_velocity_event](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/entity/player.rs#L3357-L3371) 的末尾有这样两行代码。

```rust [player.rs]
event = server.plugin_manager.fire_blocking(&server, event);
(!event.cancelled).then_some(event.velocity)
```

如果处理函数将速度设为零，调用方会得到包含零向量的 `Some`。如果处理函数取消事件，调用方就会得到 `None`。这一区别会影响 `send_hurt_velocity` 的行为。事件取消时，Pumpkin 会恢复到客户端已有的运动状态。

### 选择写回策略

- **替换整条记录**。省略事件级的 `#[event(...)]` 属性。宿主会根据返回的记录重建事件。[默认值](#defaults)和[扩展字段](#teleport)各有自己的处理规则。
- **仅允许取消**。给可取消事件的结构体添加 `#[event(cancel_only)]`，宿主就只会写回 `cancelled`。
- **选择性写回**。给结构体添加 `#[event(writeback = "selective")]`，再给每个允许处理函数修改的字段添加 `#[event(writable)]`。宿主会保留其他字段的原值。

只要需要让处理函数取消事件，就要添加 `#[cancellable]`。使用 `cancel_only` 时必须添加此属性，采用选择性写回时则可以省略。如果采用选择性写回的事件既没有标记为 `#[event(writable)]` 的字段，也没有取消标志，处理函数就无法修改任何字段。

例如，插件可以阻止玩家捡起箭，但仍需要读取箭的 ID，才能判断哪些箭允许捡起。[PlayerPickupArrowEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/player/player_pickup_arrow.rs) 公开了箭的 ID，同时只允许修改 `cancelled`。

```rust [player_pickup_arrow.rs]
#[cancellable]
#[derive(Event, Clone)]
#[event(cancel_only)]
pub struct PlayerPickupArrowEvent {
    pub player: Arc<Player>,
    pub arrow_id: i32,
}
```

Pumpkin 依次运行各个阻塞式处理函数。如果第一个处理函数修改了速度，下一个处理函数读到的就是更新后的向量。等所有阻塞式处理函数执行完毕，[事件分派器](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/mod.rs#L2416-L2454)才会将最终的事件以只读方式提供给非阻塞式处理函数。

## 旧版插件会重置玩家的视角吗？ {#teleport}

假设两个插件处理同一次传送。第一个插件将玩家的偏航角设为 90 度，第二个插件修改传送目的地。编译第二个插件时，API 还没有提供视角信息，因此它返回的记录中没有 `yaw` 字段。

Pumpkin 会保留 90 度的偏航角。第二个插件调用的 `set-player-teleport` 只会更新原始记录中的字段。我们在 [PlayerTeleportEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/player/player_teleport.rs) 中为新增的三个字段指定了同一个扩展名称，让它们单独组成一条记录。

::: code-group

```rust [player_teleport.rs]
#[event(extension = "teleport-details")]
pub yaw: Option<f32>,

#[event(extension = "teleport-details")]
pub pitch: Option<f32>,

#[event(extension = "teleport-details")]
pub cause: TeleportCause,
```

```wit [event.wit]
record teleport-details {
    yaw: option<f32>,
    pitch: option<f32>,
    cause: teleport-cause
}
```

:::

<ApiCompiler diagram="teleport" left="原始记录" right="传送详情" />

如果只想修改偏航角，先调用 `teleport-details()` 读取记录，修改 `yaw`，再将记录传给 `set-teleport-details`。这样就能保留读取时的俯仰角和传送原因。两个设置器操作的是同一个 Rust 事件。

扩展需要配合默认的替换策略使用。如果事件采用选择性写回或仅允许取消，编译器就会拒绝扩展。每个扩展字段都必须支持双向转换。例如，编译器可以在基础记录中将区块位置拆分为 `chunk-x` 和 `chunk-z`，但仅靠添加属性无法将这种拆分操作移到扩展中。

## 旧版记录无法提供的字段 {#defaults}

有时，Rust 事件需要某个值，宿主却无法从记录中还原它。你可以用两种方式为编译器指定备用值，区别在于处理函数能读到哪些字段。

::: code-group

```rust [block_ignite.rs]
#[event(hidden = "fire")]
pub igniting_block: &'static Block,

#[event(hidden = "none")]
pub player: Option<Arc<Player>>,
```

```rust [entity_dye.rs]
#[event(default = "white")]
pub color: DyeColor,
```

:::

- `hidden` 会从 WIT 中省略该字段。处理函数读取 [BlockIgniteEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/block/block_ignite.rs) 时只能看到 `block-pos` 和 `cancelled`。宿主根据这条记录重建 Rust 事件时，会补上 `Block::FIRE` 和 `None`。
- `default` 会保留字段的可见性。处理函数可以读取 [EntityDyeEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/entity/entity_dye.rs) 中的颜色。即使处理函数返回了其他颜色，宿主在重建事件时也会使用 `DyeColor::White`。

这两种方式都不会保留字段的原值。如果某个字段在写回后必须保持不变，请根据[已发布的契约](./compatibility)判断是否适合采用选择性写回或扩展。

可选值可以指定为 `"none"`，事件的 `DyeColor` 字段可以指定为 `"white"`，映射为名称的方块可以指定为 `"air"`、`"fire"`、`"ice"`、`"snow"` 或 `"water"`。结构体和每个字段上各自最多只能使用一个 `#[event(...)]` 属性。编译器只接受这些固定的字符串，不能填入任意 Rust 表达式。

## 添加事件 {#adding}

1. 在 [plugin/api/events](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events) 下定义一个带有具名字段的结构体。从 `pumpkin_macros` 导入 `Event`，并用它为结构体派生事件实现。如果新建了文件，请在上级模块的 `mod.rs` 中声明对应模块。编译器会沿着模块声明查找事件。即使分属不同模块，两个事件结构体也不能同名。
2. 确定游戏会采纳哪些修改。在动作发生的位置触发事件，检查事件是否已取消，并使用处理函数返回的值。仅添加派生宏不会触发事件。
3. 在 Pumpkin 仓库中运行以下命令。检查 `event.wit` 中新增的记录、事件类型、获取器和设置器。新类型应追加到[事件列表](./compatibility)末尾。让编译器更新 `abi.lock`。

```sh
cargo run --locked -p pumpkin-codegen -- event-wit-sync
cargo run --locked -p pumpkin-codegen -- api check
cargo run --locked -p pumpkin-codegen -- event-coverage-check
```

虽然命令名是 `event-wit-sync`，但它还会更新 SDK 绑定和从 Rust API 生成的接口。提交前请检查差异。如果只想打印事件接口而不写入文件，请使用 `event-wit`。

## 处理函数执行了，为什么修改没有生效？ {#debug}

先检查设置器，再检查调用处理函数的代码。下面的命令用 [jq](https://jqlang.org/) 从编译器输出的 JSON 中筛选出一个事件。

```sh
cargo run --locked -p pumpkin-codegen -- event-ir-v0.2 |
  jq '.[] | select(.case == "player-velocity") | [.fields[] | [.name, .writable]]'
```

```json
[
  ["player", false],
  ["velocity", true],
  ["cancelled", true]
]
```

如果缺少某个字段，请将上述输出与 `event-ir` 的输出对比。后者显示的是编译器映射到 WIT 之前的 Rust 字段。例如，`PlayerTeleportEvent` 中的 `from` 在基础记录中叫作 `from-position`，而 `yaw` 位于扩展中。

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage |
  jq '.PlayerVelocityEvent | {dispatch, returned_fields_used}'
```

`dispatch` 指向 `fire_velocity_event`，`returned_fields_used` 下则列出了 `cancelled` 和 `velocity`。试着用相同的方法检查 `PlayerItemHeldEvent`。设置器接受 `new-slot`，但 [change_selected_slot](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/entity/player.rs#L6617-L6639) 在检查事件是否取消后，传给物品栏的仍是原来的 `slot`。修改 `new-slot` 不会改变这次调用选中的槽位。

编译器通过扫描源代码生成覆盖率报告。检查时，它会将未检测到分派调用的事件与 [dispatch-gaps.txt](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/contracts/dispatch-gaps.txt) 进行比对。要验证游戏中的实际效果，请先运行一个修改数值的处理函数，再运行一个取消动作的处理函数。正如前面的速度示例所示，这两种操作的结果可能截然不同。
