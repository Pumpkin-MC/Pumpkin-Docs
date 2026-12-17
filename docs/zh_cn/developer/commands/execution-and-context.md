# 执行与上下文

Pumpkin 将命令的**实际发送者**与**运行时上下文**分开处理，支持命令路由、维度切换、条件执行和与原版一致的 `/execute` 链式调用。

---

## `CommandSender` 与 `CommandSource`

开发命令时，先区分 `CommandSender` 和 `CommandSource` 的职责：

| 属性 | `CommandSender` | `CommandSource` |
| :--- | :--- | :--- |
| **概念** | 物理来源和网络目标 | 可变的运行时执行环境 |
| **可变性** | 在命令执行期间不可变 | 在 `/execute` 分支之间被克隆和修改 |
| **关键字段** | 终端套接字、连接句柄 | 世界、位置坐标、朝向、实体、静默标志 |
| **创建方式** | 在网络连接或终端输入时实例化 | 通过 `sender.into_source(&server)` 构造 |

### 1. `CommandSender`（物理调用方）

表示发起命令并接收其输出的实体或套接字：

```rust
pub enum CommandSender {
    Console,
    Player(Arc<Player>),
    CommandBlock(Arc<CommandBlockEntity>, Arc<World>),
    Dummy,
}
```

- **输出目标**：决定使用 `send_message` 格式化的消息发送到哪里（例如标准输出、玩家数据包或方块实体 NBT）。
- **固定权限**：保存固定的基础权限（例如控制台具有 4 级绕过权限；命令方块具有 2 级权限）。

### 2. `CommandSource`（执行环境）

表示命令求值期间的可变运行时状态：

```rust
pub struct CommandSource {
    pub output: CommandSender,
    pub world: Option<Arc<World>>,
    pub entity: Option<Arc<dyn EntityBase>>,
    pub position: Vector3<f64>,
    pub rotation: Vector2<f32>,
    pub name: String,
    pub display_name: TextComponent,
    pub server: Option<Arc<Server>>,
    pub silent: bool,
    pub command_result_taker: ResultValueTaker,
    pub entity_anchor: EntityAnchor,
}
```

发送者通过 `sender.into_source(&server)` 转换为 `CommandSource`。

---

## `/execute` 命令与上下文重定向

`/execute` 命令会在把控制权交给下游命令前修改 `CommandSource` 属性。

### 分支修饰符
- **`as <targets>`**：将 `context.source.entity` 更改为目标实体，不改变位置或朝向。
- **`at <targets>`**：更新 `context.source.world`、`position` 和 `rotation`，使其匹配目标实体。
- **`positioned <pos>`**：将 `context.source.position` 修改为新坐标。
- **`in <dimension>`**：将 `context.source.world` 更改为指定维度（主世界、下界、末地）。
- **`anchored (feet|eyes)`**：调整用于视线和朝向检查的坐标偏移。

### 上下文分叉与链式调用

当 `/execute` 匹配多个目标（例如 `/execute as @e run ...`）时，`pumpkin-command` 会使用**分叉**：

1. 分派器为每个匹配目标分叉一次执行上下文。
2. 子命令针对每个克隆出的 `CommandSource` 独立执行。
3. 所有执行的累计成功计数会被聚合。

---

## 结果值与成功计数

Pumpkin 分别记录命令是否成功以及命令返回的数值。

### 返回值回调

执行器返回 `CommandExecutorResult`（`Result<i32, CommandSyntaxError>`）。分派器会将以下结果之一传给回调。

- `Ok(n)` 对应 `ReturnValue::Success(n)`。`n` 的含义由命令定义。例如，`/heal` 返回治疗的玩家数。`Ok(0)` 和 `Ok(-1)` 均表示执行成功。
- `Err(error)` 对应 `ReturnValue::Failure`，其数值结果为 `0`。

每次执行成功时，命令方块的 `SuccessCount` 都会加一。可以通过下面的 `CommandSender` 方法直接设置该计数。

```rust
pub fn set_success_count(&self, count: u32) {
    if let Self::CommandBlock(c, _) = self {
        c.success_count.store(count, Ordering::SeqCst);
    }
}
```

### `/execute store`

Pumpkin 0.3.0 支持在 Rust 中通过 `ReturnValueCallback` 获取命令结果。该版本尚未实现 `/execute store` 子命令。

---

## 反馈与游戏规则集成

向命令发送者发送输出受服务器配置和世界游戏规则控制：

```rust
context.source.send_feedback(
    TextComponent::text("Command executed successfully!"),
    true, // 广播给服务器管理员
);
```

### 输出规则矩阵

| 条件 | 反馈行为 |
| :--- | :--- |
| `silent == true` | 输出被完全抑制。 |
| `send_command_feedback == false` | 玩家发送者不会收到成功反馈（仍会显示错误）。 |
| `command_block_output == false` | 命令方块的执行输出不会广播给在线管理员。 |
| `broadcast_console_to_ops == true` | 命令调用 `send_feedback` 时，若第二个参数为 `true`，控制台的反馈可以发送给管理员。 |
