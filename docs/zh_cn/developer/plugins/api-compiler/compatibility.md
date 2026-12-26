# 版本兼容性

Pumpkin 的 [Wasm 宿主](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/runtime.rs#L337-L351)支持 `0.2.x` 版本的插件。要检查某项改动能否兼容已发布的插件，请运行[已发布 SDK 兼容性测试](./commands#errors)。

假设一个小游戏插件会将获胜玩家的显示名称改为金色。下一轮开始时，插件会调用 `player.clear-display-name()` 恢复玩家原来的名称。

现在我们想用同一个方法完成这两项操作。我们把 `player.set-display-name` 的名称参数改为可选，并移除 `clear-display-name`。新插件可以传入 `none` 来清除显示名称。那么，服务器上已有的插件会怎样？

旧插件仍会调用 `clear-display-name()`。构建 Pumpkin 时，编译器会生成一个保留**旧签名**的函数。我们只需告诉编译器应当调用哪个方法，以及缺少的参数该传什么值。

## 跟踪一次调用 {#route}

在这个示例中，我们已冻结 `0.2`，并[为假设中的 `0.3` 版本准备了契约](./commands#freeze)。先比较两个版本的声明，再看 `migration.json` 和编译器为下一轮游戏规划的调用。

::: code-group

```wit [0.2 · player.wit]
clear-display-name: func();
```

```wit [0.3 · player.wit]
set-display-name: func(name: option<borrow<text-component>>);
```

```json [migration.json]
{
  "from": "0.2",
  "rules": {
    "renames": {
      "pumpkin:plugin/player/[method]player.clear-display-name": "pumpkin:plugin/player/[method]player.set-display-name"
    },
    "defaults": {
      "pumpkin:plugin/player/[method]player.clear-display-name/name": null
    }
  }
}
```

```json [api plan]
{
  "source": "pumpkin:plugin/player/[method]player.clear-display-name",
  "target": "pumpkin:plugin/player/[method]player.set-display-name",
  "args": [{ "input": 0 }, { "default": null }],
  "adapter": null,
  "callback": false
}
```

:::

方法的括号里明明是空的，为什么还有输入？第 0 个输入就是玩家。编译器将它原样传递，并为 `name` 补上 `null`。新方法接收一个可选值，因此宿主会传入 `None`。这次改动不需要编写任何 Rust 代码。

在 [`api diff`](./commands#compare) 的输出中查找同一个方法，你会看到 `requires_adapter`。差异比较发现少了一条声明，而生成迁移计划时还会考虑我们提供的规则。这里的 `"adapter": null` 表示编译器可以直接生成调用，无需 Rust 辅助函数。

## 编译器能处理哪些变更 {#automatic}

| 变更 | 需要你做什么 |
| --- | --- |
| 签名和行为都没变 | 无需处理。例如，`uuid.parse` 会原样转发字符串参数。 |
| 新增了宿主函数 | 旧插件不会导入这个函数。请用一个调用了该函数的插件验证新 SDK。 |
| 方法移动了位置、参数改了名，或参数列表末尾新增的参数需要赋值 | 告诉编译器[新旧名称或缺少的值](#arguments)。 |
| 记录发生变化 | 编译器按名称匹配字段。请在[类型规则](#types)中说明哪些字段改了名、哪些被删除，以及新增了哪些输入。 |
| 旧调用转移句柄的所有权，新调用只借用该句柄 | 在 [`take_inputs`](#handles) 中声明这次所有权转移。 |
| 签名仍然一致，行为却发生了变化 | 用 [Rust 适配器](#adapters)保留原有行为。 |
| 回调移除了服务器参数 | 使用 [`callback_context`](#callbacks)。其他回调变更受到更严格的限制。 |

编译器会追踪嵌套类型。修改列表中的记录可能影响所有接收或返回该列表的操作，即使你没有改动过这些函数。

### 编译器如何转发旧调用

构建时，编译器从当前启用的契约开始，沿着各版本的 `from` 逐一回溯已冻结的契约。它会为每个受支持的版本建立一条通往当前版本的调用路径。生成的 `runtime_tracks.rs` 包含受支持的版本列表，以及向 Wasmtime 注册各版本导入项的代码。

如果旧接口与当前接口的函数、类型和调用路径都相同，宿主就可以复用当前的绑定。否则，宿主会逐一注册旧接口的成员。旧插件仍然只能看到它所用接口声明的方法。

在我们的例子中，使用 `0.2.1` 构建的插件仍然从 `0.2` 接口导入 `clear-display-name`。生成的函数会替它调用 `set-display-name(none)`。仅仅[准备好契约](./commands#freeze)，还不足以让运行中的宿主接受新版本。

## 已冻结的契约 {#versions}

主版本号和次版本号共同确定一份契约。WIT 包还带有补丁版本号。为小游戏准备好 0.3 契约后，我们会用到以下文件。

- `crates/pumpkin-plugin-wit/v0.2/`\
  构建 0.2 插件所用的 WIT 文件。
- `tools/pumpkin-api-compiler/contracts/v0_2/`\
  0.2 的事件顺序、模板和已冻结的元数据。
- `tools/pumpkin-api-compiler/contracts/v0_3/migration.json`\
  将调用从 0.2 迁移至 0.3 的具体决策。
- `crates/pumpkin-wasm-host/src/runtime/migrations.rs`\
  迁移规则中引用的 Rust 函数。

[冻结契约](./commands#freeze)时会写入 `frozen.json`。它保存事件策略和一份摘要。摘要涵盖版本、策略、WIT 文件、ABI 锁文件和前缀文件、契约输入，以及该版本的迁移文件（如果有）。即使只修改已冻结 WIT 中的文档，也可能改变这份摘要。后续改动请放在下一版契约中。

### 事件顺序与写回 {#events}

插件用数字表示发送的事件类型。如果在 `player-join` 之前插入一个事件，已有插件发送的数字就会改变含义。`abi.lock` 固定了事件顺序，也记录了获取器和设置器的顺序与枚举顺序不一致的特例。`abi.prefix` 保护已发布的部分。新的事件类型一律追加到末尾。

假设某个设置器仍接收相同的记录，但其中一个原本只读的字段变得可写。仅看 WIT 签名无法发现这种变化。编译器还会比较事件的取消和替换策略、可写字段以及默认值。如果已有事件的策略发生变化，就必须在 `adapters` 中为其**原来的设置器**添加条目。

以 [EntityDyeEvent](./events#defaults) 为例。假设原来的设置器一律填入白色，现在则允许插件选择颜色。直接传递颜色可能会改变已有处理函数的行为。我们可以[添加一个适配器](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L378-L399)，让旧版设置器继续使用白色。请在差异报告中查找 `event-policy/entity-dye`，在规则中查找 `pumpkin:plugin/event/[method]event.set-entity-dye`。

## 读懂 migration.json {#rules}

[迁移文件](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L708-L715)与**目标版本**的契约存放在一起。`from` 指定上一个已冻结版本。`rules` 必须存在，但其中每一类规则都可以省略。如果上一个已冻结版本是 0.2，新契约也还没有任何变更，那么写上 `{"from":"0.2","rules":{}}` 即可。出现未知的键会报错。

请从 [`api diff`](./commands#compare) 的输出中复制路径。路径不含包版本号。保留 WIT 中的原始拼写，包括路径中已有的 `[method]`、`[static]` 或 `[constructor]`。

- **接口**\
  `pumpkin:plugin/player`
- **自由函数**\
  `pumpkin:plugin/player/get-world-players`
- **方法接收者**\
  `pumpkin:plugin/player/[method]player.is-sneaking/self`
- **参数**\
  `pumpkin:plugin/player/[method]player.set-camera/entity`
- **具名类型**\
  `pumpkin:plugin/common/type:dye-color`
- **WIT world 的回调**\
  `pumpkin:plugin/world:plugin/export/handle-event`

### 名称与参数 {#arguments}

`renames` 将旧操作路径映射到目标路径。`parameter_renames` 将旧操作**及其参数**映射到新参数名，参数的位置保持不变。

`defaults` 用于补齐参数列表末尾缺少的参数。请在**旧操作路径**后加上**新参数名**，如[显示名称的示例](#route)所示。即便参数可选，也要显式提供默认值，因为编译器无从判断旧调用的意图是“保持原样”还是“清空”。

默认值必须符合目标类型。可以使用 JSON 布尔值、字符串、取值范围内的整数、完全匹配的枚举成员名，或用 `null` 表示可选值为空。浮点数、数组和记录字面量不能用作迁移默认值。[记录字段的默认值](#types)也在这个映射中指定。

### 资源句柄 {#handles}

小游戏还需要获取竞技场内所有玩家的列表。如果 `get-world-players` 消耗了世界句柄，再次使用时我们就得重新获取一个。现在让函数改为借用句柄，同时把函数名简化为 `in-world`，把参数名改为 `world`。

::: code-group

```wit [0.2 · player.wit]
get-world-players: func(world-ref: %world) -> list<player>;
```

```wit [0.3 · player.wit]
in-world: func(%world: borrow<%world>) -> list<player>;
```

```json [rules]
{
  "renames": {
    "pumpkin:plugin/player/get-world-players": "pumpkin:plugin/player/in-world"
  },
  "parameter_renames": {
    "pumpkin:plugin/player/get-world-players/world-ref": "world"
  },
  "take_inputs": [
    "pumpkin:plugin/player/get-world-players/world-ref"
  ]
}
```

:::

`take_inputs` 列出历史版本的参数路径。生成的代码会消耗旧句柄，将它指向的值借给当前操作。资源类型必须一致，参数也必须同为可选或同为必填。支持从 `own<T>` 转换到 `borrow<T>`，也支持两者对应的可选类型之间的转换。反向转换不受支持。

`resource_projections` 用于另一种情况。插件借用的是生物实体，而新方法需要借用一个实体。我们要指定当前版本中的一个操作，让它根据借用的生物实体返回一个实体句柄，并将句柄的所有权交给调用方。

```json [rules]
{
  "renames": {
    "pumpkin:plugin/world/[method]living-entity.is-gliding": "pumpkin:plugin/world/[method]entity.is-fall-flying"
  },
  "resource_projections": {
    "pumpkin:plugin/world/[method]living-entity.is-gliding/self": "pumpkin:plugin/world/[method]living-entity.as-entity"
  }
}
```

投影操作必须同步执行，只接收这一个借用参数，并返回与目标资源类型完全一致的值，同时转移其所有权。生成的调用会借用这个返回值。同一参数不能再使用 `take_inputs`。这两种转换都要求新旧操作的执行模式一致，即同为同步或同为异步。

### 记录与枚举 {#types}

为了让其他接口也能使用 `dye-color`，我们可以将它移出 `block-entity`，然后通过 `type_renames` 把 `pumpkin:plugin/block-entity/type:dye-color` 映射到 `pumpkin:plugin/common/type:dye-color`。编译器仍会检查这两个类型的成员。

转换方向很重要。假设当前版本的枚举新增了一个成员。旧插件只能发送它已知的成员，因此编译器能自动转换这些输入。如果宿主可能返回新增的成员，你就得决定旧插件应该收到什么。

对于结构匹配的列表、可选值、元组和结果类型，编译器会递归处理其内部类型。它可以按字段名映射记录，也可以根据匹配的分支和载荷映射变体类型。如果变体类型的分支集合发生变化，就需要显式转换。编译器不会自行决定如何缩小整数位宽，或如何转移发生变化的类型中所含句柄的所有权。

以 `logging.round-trip` 操作为例。和[编译器的记录测试](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/compat/tests.rs#L666-L703)一样，我们需要决定新字段何时可以使用默认值。这个操作的输入记录新增了 `stamp` 字段，原来的 `id: u32` 也改成了 `serial: u64`。

```json [rules]
{
  "creates": ["pumpkin:plugin/logging/round-trip"],
  "defaults": {
    "pumpkin:plugin/logging/type:entry/stamp": 7
  },
  "type_adapters": {
    "pumpkin:plugin/logging/type:entry": {
      "fields": {
        "id": {
          "rename": "serial",
          "to_current": "widen",
          "to_legacy": "narrow"
        }
      }
    },
    "pumpkin:plugin/logging/type:action": {
      "to_current": "upgrade",
      "to_legacy": "downgrade"
    }
  }
}
```

`creates` 列出允许在构造新记录时用默认值补齐缺失字段的**旧操作**。这条规则也适用于嵌套记录。为什么要单独声明？新条目的 stamp 可以从 7 开始。但如果已有条目的 stamp 是 42，编辑后就应当保留 42。对于更新操作，请提供一个操作适配器来读取已有值，保留旧插件看不到的字段。

`type_adapters` 以旧版类型路径为键。所有转换函数名都指向接收单个参数的同步 Rust 函数。

| 选项 | 含义 |
| --- | --- |
| `to_current` | 将整个旧版值转换为当前宿主需要的值。 |
| `to_legacy` | 将当前版本的返回结果转换为旧插件能读取的值。 |
| `fields` | 为旧记录的各个字段名分别指定规则。 |
| `fields.<field>.rename` | 指定字段的新名称。反向转换时会恢复旧名称。 |
| `fields.<field>.remove` | 设为 `true` 可删除旧字段。如果旧插件仍需在返回结果中读取这个字段，请在 `defaults` 中按旧版类型和字段路径提供它原来的值。 |
| `fields.<field>.to_current` | 仅转换这个输入字段，例如将 `id` 转换为位宽更大的整数。 |
| `fields.<field>.to_legacy` | 仅转换这个输出字段，例如将 `serial` 转换回原来的位宽。 |

只需声明 API 实际使用的转换方向。在同一方向上，整个类型的转换函数优先于逐字段转换。`remove` 不能与重命名或转换函数同时使用。两个旧字段不能映射到同一个新字段。编译器会报告未使用的规则，包括默认值和 `creates` 中的条目。

### 服务与回调 {#callbacks}

为了让管理员可以提前结束一轮游戏，插件会向服务器请求 OP 管理器，再调用它的 `is-op` 方法。假设我们把 `is-op` 移到 `operators` 接口中，旧插件仍会在调用 `is-op` 之前请求管理器。因此这两次调用都要处理。

```json [rules]
{
  "services": {
    "pumpkin:plugin/server/type:op-manager": {
      "to": "pumpkin:plugin/operators",
      "getter": "pumpkin:plugin/server/[method]server.get-op-manager"
    },
    "pumpkin:plugin/server/type:server": {
      "to": "pumpkin:plugin/server-status",
      "legacy_marker": "crate::server::Server",
      "suspend": true
    }
  },
  "callback_context": {
    "pumpkin:plugin/world:plugin/export/handle-event": "server"
  }
}
```

`services` 将旧资源类型映射到一组操作。生成的包装函数仍会检查旧接收者，再把其余参数转发给新函数。服务规则只适用于实例方法，无法用它迁移构造函数或静态函数。

- **`to`** 指定目标接口。默认目标为该接口中的同名方法。遇到例外可使用 `renames`。
- **`getter`** 指定已移除的旧方法，该方法原本会把管理器句柄的所有权交给调用方。该方法必须同步执行，且除接收者外不能有其他参数。一个获取器不能提供两个管理器。编译器会将这个方法作为服务的一部分处理，因此不要再将它列入 `adapters` 和 `renames`。
- **`legacy_marker`** 标识已移除且需要自定义获取方式的资源。请指定一个以 `crate::` 开头的唯一 Rust 路径。对于已移除的资源，获取器和标记只能选其一。如果资源仍然存在，只移动了部分方法，则两者都省略。
- **`suspend`** 默认为 `false`。设为 `true` 后，旧版同步服务方法可以调用异步目标。它不支持反向变更，也不能解决参数不匹配的问题。

为什么示例中有两处用到了 `server`？如果我们同时移除 `handle-event` 的服务器参数，Pumpkin 仍然需要向旧版回调传入一个服务器句柄，并转移其所有权。

::: code-group

```wit [0.2 · plugin.wit]
export handle-event: async func(event-id: u32, server: server-instance, event: borrow<event>);
```

```wit [0.3 · plugin.wit]
export handle-event: async func(event-id: u32, event: borrow<event>);
```

:::

`callback_context` 将旧版 WIT world 的导出项映射到已移除的参数名。调用旧插件时，编译器会利用服务的 `legacy_marker` 提供相应的句柄。只有这一个按所有权传递的参数可以移除。其余参数、返回类型和执行模式必须保持一致。不要将这条规则与回调重命名、`semantics` 或手写适配器一起使用。新增必需的导出项也需要运行时支持，因为旧插件无法实现一个它从未见过的回调。

### 返回状态与移除桩函数 {#status}

`discard_status` 将没有返回值的旧操作映射到返回布尔值或 `result<_, string>` 的新操作。旧调用方无法接收这个状态，但宿主错误仍然会向上传播。完成允许的所有权调整后，参数必须一致。

```json [rules]
{
  "discard_status": {
    "pumpkin:plugin/world/[method]entity.add-passenger": "pumpkin:plugin/world/[method]entity.mount"
  },
  "take_inputs": [
    "pumpkin:plugin/world/[method]entity.add-passenger/passenger"
  ]
}
```

`discard_status` 中已经指定了目标。请勿在 `renames` 中重复指定，也不要对同一操作同时使用服务规则或手写适配器。

`retired_stubs` 列出要停用的**完整接口路径**。例如，`["pumpkin:plugin/gametest"]` 会停用整个 `gametest` 接口。只应对已移除且原先就会报告“未实现”的同步导入项使用这个选项。如果返回的结果类型以字符串表示错误，包装函数会返回原来的错误。如果签名无法这样返回错误，则会触发陷阱（trap）。移除原本可以正常使用的功能时，需要另行决定如何保持兼容。

## 签名不变，行为发生变化 {#adapters}

假设我们允许旁观者在一轮游戏结束后飞行。现在我们决定，启用飞行时还要重置玩家的坠落距离。方法声明依然是 `set-flying: func(flying: bool);`，因此 `api diff` 不会报告任何差异。怎样才能让旧插件调用这个方法时保留原有的坠落距离？

::: code-group

```json [rules]
{
  "adapters": {
    "pumpkin:plugin/player/[method]player.set-flying": "player_set_flying"
  },
  "semantics": {
    "pumpkin:plugin/player/[method]player.set-flying": "Keep the player’s fall distance when the old plugin enables flight"
  }
}
```

```rust [migrations.rs]
pub(super) fn player_set_flying(
    state: &PluginHostState,
    player: Resource<Player>,
    flying: bool,
) -> wasmtime::Result<()> {
    let player = state.get(&player)?;
    player.abilities.lock_ignore_poison().flying = flying;
    player.send_abilities_update();
    Ok(())
}
```

:::

`adapters` 将旧操作路径映射到 [`runtime/migrations.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L39-L53) 中的函数名。`semantics` 记录编译器无法推断的行为。仅仅写明原因并不能实现相应的行为。对于编译器原本可以自动转发的调用，如果手写了适配器却没有解释行为为何不同，也无法通过开发阶段的检查。

函数名必须唯一，函数不能受条件编译限制，必须是安全函数，且在所属模块之外可见。同步操作的第一个参数是宿主状态，异步操作的第一个参数是 Store 访问器。执行模式和参数必须与旧操作一致。如果一个借用接收者的方法改成了自由函数，而且需要自定义接收者检查，迁移计划还可以将目标函数作为最后一个参数传入。查看 `args` 中是否有 `"target"`。务必同时编译宿主。迁移检查会验证名称、参数个数和执行模式，实际类型则由 Rust 检查。

### 跨多个版本迁移 {#direct}

每个文件描述一步迁移。假设 0.2 调用 `send(string)`，0.3 将参数改为整数，0.4 将操作改名为 `post`，0.5 又将参数改为布尔值。编译器可以在重命名后继续使用第一个适配器，但无法自行决定两个自定义适配器应该怎样组合。

在这个[编译器测试](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/compat/tests.rs#L405-L431)中，所有已冻结的文件都保持原样，只在最后一步添加了以下规则。

```json [rules]
{
  "direct": {
    "0.2": {
      "fixture:api/chat/send": "legacy_send"
    }
  }
}
```

`direct` 使用最初的版本号和操作路径。指定的函数直接通过最终版本的 API 处理这次旧调用。对于 0.4 的调用方，仍需提供相邻版本间的迁移规则。只有规划器报告迁移步骤无法组合时才使用这种方式。紧邻的上一版本应使用 `adapters`，未使用的直接迁移规则会导致验证失败。

## 验证结果

用[编译器命令](./commands#compare)检查调用路径，然后在同一台服务器上运行新旧两个插件。赢下一轮游戏，确认显示名称变为金色，再开始下一轮。旧插件清除显示名称后，新插件应当读到 `none`。测试飞行时，除了飞行标志，还要检查玩家的坠落距离。
