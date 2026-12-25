# 调度任务

插件经常需要延迟或在固定间隔执行某些操作：宣告重启、每隔几分钟保存数据，或者检查服务器状态。`pumpkin-plugin-api` 的 `scheduler` 模块会在延迟之后或按固定周期运行闭包，由服务器的游戏循环驱动。

本页将构建一个小插件，它每 30 秒记录一次服务器的平均 tick 耗时，并允许管理员通过命令开启和关闭该监控。

::: info API 版本
本页示例使用 `pumpkin-plugin-api = "0.3.0"`，与 Pumpkin 0.3.0 匹配。在这个版本中，`on_load` 是一个 `async fn`，调度器函数是 `scheduler` 模块中的自由函数。
:::

## 以 tick 计，而非秒

延迟和周期以**游戏 tick** 为单位计数。在默认的每秒 20 tick 速率下，20 tick 为一秒，1200 tick 为一分钟。

服务器每个 tick 检查一次到期任务，因此任务会在其到期的那个 tick 触发，而不是在精确的实际时间触发。如果服务器卡顿，或以不同的 tick 速率运行，两次运行之间的实际时间也会随之变化。

```rust
const TICKS_PER_SECOND: u64 = 20;

let five_seconds = 5 * TICKS_PER_SECOND;
let one_minute = 60 * TICKS_PER_SECOND;
```

## 运行一次任务

`scheduler::schedule_delayed_task` 会在 `delay_ticks` 之后运行一次闭包。该闭包接收 `Server` 并返回一个 future，因此它可以像命令或事件处理器一样 `.await` 宿主调用。

```rust
use pumpkin_plugin_api::scheduler;
use tracing::info;

scheduler::schedule_delayed_task(5 * TICKS_PER_SECOND, |server| async move {
    info!("{} players online after five seconds", server.get_player_count());
});
```

该闭包是 `FnOnce`，因此可以将捕获的值移动到其 future 中。

## 重复运行任务

`scheduler::schedule_repeating_task` 接受初始延迟、周期和一个闭包。首次运行发生在 `delay_ticks` 之后，随后任务每隔 `period_ticks` 再次运行。

```rust
let task_id = scheduler::schedule_repeating_task(
    30 * TICKS_PER_SECOND, // 首次运行在 30 秒后
    30 * TICKS_PER_SECOND, // 之后每 30 秒运行一次
    |server| async move {
        info!("{:.2} ms per tick", server.get_mspt());
    },
);
```

由于同一个闭包会被多次调用，它必须是 `Fn + Send + Sync`。请将多次运行之间共享的状态保存在 `Mutex` 或原子类型中。某次运行如果正在等待一个缓慢的宿主调用，下一次运行时它可能仍在进行中，因此多次运行可能重叠。不要在跨越 `.await` 时持有锁。

## 取消任务

这两个函数都会返回一个任务 ID。将其传给 `scheduler::cancel_task` 即可停止任务：

```rust
scheduler::cancel_task(task_id);
```

取消操作会阻止后续运行。已经开始的运行会继续执行，直到其 future 完成。

你不需要在 `on_unload` 中取消任务。插件被卸载时，Pumpkin 会在调用 `on_unload` 之前移除它调度过的所有任务。

## 完整示例：延迟监控器

下面的插件：

- 在加载五秒后记录一次读数（延迟任务），
- 每 30 秒记录一次平均每 tick 毫秒数（MSPT），并在某个 tick 耗时超过 50 ms 时发出警告——这是每秒 20 tick 的预算（重复任务），
- 为管理员提供 `/lagwatch start` 和 `/lagwatch stop` 命令（取消并重新调度任务）。

按照[创建新项目](./creating-project)中的说明设置项目，然后使用以下 `Cargo.toml`：

:::code-group

```toml [Cargo.toml]
[package]
name = "lag-watch"
version = "0.1.0"
edition = "2024"

[lib]
crate-type = ["cdylib"]

[dependencies]
pumpkin-plugin-api = "0.3.0"
tracing = "0.1"

[profile.release]
lto = true
```

:::

以及以下 `src/lib.rs`：

:::code-group

```rust:line-numbers [src/lib.rs]
use std::sync::Mutex;

use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    command::{Command, CommandError, CommandNode, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    permission::{Permission, PermissionDefault, PermissionLevel},
    scheduler,
    text::TextComponent,
};
use tracing::{info, warn};

const TICKS_PER_SECOND: u64 = 20;
const REPORT_PERIOD: u64 = 30 * TICKS_PER_SECOND;
/// 当服务器以每秒 20 tick 运行时，一个 tick 有 50 ms 的完成时间。
const TICK_BUDGET_MS: f64 = 50.0;

/// 正在运行的监控器的宿主任务 ID，停止时为 None。
static MONITOR: Mutex<Option<u32>> = Mutex::new(None);

async fn report(server: Server) {
    let mspt = server.get_mspt();
    if mspt > TICK_BUDGET_MS {
        warn!("Server is lagging: {mspt:.1} ms per tick");
    } else {
        info!("{mspt:.2} ms per tick");
    }
}

fn start_monitor() -> bool {
    let mut monitor = MONITOR.lock().unwrap();
    if monitor.is_some() {
        return false;
    }
    *monitor = Some(scheduler::schedule_repeating_task(
        REPORT_PERIOD,
        REPORT_PERIOD,
        report,
    ));
    true
}

fn stop_monitor() -> bool {
    match MONITOR.lock().unwrap().take() {
        Some(task_id) => {
            scheduler::cancel_task(task_id);
            true
        }
        None => false,
    }
}

struct Start;

impl CommandHandler for Start {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let message = if start_monitor() {
            "Lag monitor started"
        } else {
            "Lag monitor is already running"
        };
        sender.send_message(TextComponent::text(message));
        Ok(1)
    }
}

struct Stop;

impl CommandHandler for Stop {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let message = if stop_monitor() {
            "Lag monitor stopped"
        } else {
            "Lag monitor is not running"
        };
        sender.send_message(TextComponent::text(message));
        Ok(1)
    }
}

struct LagWatch;

impl Plugin for LagWatch {
    fn new() -> Self {
        LagWatch
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "lag-watch".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Pumpkin docs".into()],
            description: "Logs the average tick time on a schedule".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        context.register_permission(&Permission {
            node: "lag-watch:command".to_string(),
            description: "Allows starting and stopping the lag monitor".to_string(),
            default: PermissionDefault::Op(PermissionLevel::Two),
            children: vec![],
        })?;

        let command = Command::new(&["lagwatch".to_string()], "Controls the lag monitor")
            .then(CommandNode::literal("start").execute(Start))
            .then(CommandNode::literal("stop").execute(Stop));
        context
            .register_command(command, "lag-watch:command".to_string())
            .await;

        // 在首次测量之前给世界几秒钟稳定时间。
        scheduler::schedule_delayed_task(5 * TICKS_PER_SECOND, |server| async move {
            info!("Warm-up finished, first reading:");
            report(server).await;
        });

        start_monitor();
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(LagWatch);
```

:::

需要注意的几点：

- 任务 ID 保存在一个 `static Mutex<Option<u32>>` 中。命令处理器和插件共享它，`None` 表示监控器已停止，因此 `/lagwatch start` 无法调度第二个副本。
- `report` 是一个普通的 `async fn(Server)`，因此可以直接传给 `schedule_repeating_task`，并由延迟任务复用。
- 在等待任何内容之前就会释放锁。
- `PermissionDefault::Op(PermissionLevel::Two)` 允许 2 级及以上的管理员使用该命令。服务器控制台始终可以使用它。
- 没有 `on_unload`：插件卸载时服务器会自动丢弃重复任务。

## 试一试

构建插件，并将 `target/wasm32-wasip3/release/` 中的 `.wasm` 文件复制到服务器的 `plugins/` 文件夹中：

```bash
cargo build --release
```

启动服务器。插件加载五秒后会出现第一条读数，之后每 30 秒出现一条（下面省略了时间戳和日志字段）：

```log
INFO Loaded lag-watch (0.1.0)
INFO Server is now running. Connect using port: Java Edition: 0.0.0.0:25565
INFO Warm-up finished, first reading:
INFO 0.23 ms per tick
INFO 0.33 ms per tick
```

然后在控制台输入以下命令：

```text
> lagwatch stop
Lag monitor stopped
> lagwatch stop
Lag monitor is not running
> lagwatch start
Lag monitor started
```

执行 `stop` 后，不再记录任何读数。执行 `start` 后，下一条读数会在 30 秒后出现，因为新任务会重新开始自己的延迟。
