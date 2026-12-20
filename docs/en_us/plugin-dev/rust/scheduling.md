# Scheduling Tasks

Plugins often need to do something later or on a regular interval: announce a restart, save data every few minutes,
or check on the server. The `scheduler` module of `pumpkin-plugin-api` runs a closure after a delay or on a fixed
period, driven by the server's game loop.

This page builds a small plugin that logs the server's average tick time every 30 seconds and lets operators turn the
monitor on and off with a command.

::: info API version
The examples on this page use `pumpkin-plugin-api = "0.3.0"`, which matches Pumpkin 0.3.0. In this version
`on_load` is an `async fn` and the scheduler functions are free functions in the `scheduler` module.
:::

## Ticks, not seconds

Delays and periods are counted in **game ticks**. At the default rate of 20 ticks per second, 20 ticks are one second
and 1200 ticks are one minute.

The server checks for due tasks once per tick, so a task fires on the tick it is due, not at an exact wall-clock time.
If the server is lagging, or runs at a different tick rate, the real time between runs changes with it.

```rust
const TICKS_PER_SECOND: u64 = 20;

let five_seconds = 5 * TICKS_PER_SECOND;
let one_minute = 60 * TICKS_PER_SECOND;
```

## Run a task once

`scheduler::schedule_delayed_task` runs a closure once, after `delay_ticks`. The closure receives the `Server` and
returns a future, so it can `.await` host calls just like a command or event handler.

```rust
use pumpkin_plugin_api::scheduler;
use tracing::info;

scheduler::schedule_delayed_task(5 * TICKS_PER_SECOND, |server| async move {
    info!("{} players online after five seconds", server.get_player_count());
});
```

The closure is an `FnOnce`, so it may move values it captured into its future.

## Run a task repeatedly

`scheduler::schedule_repeating_task` takes an initial delay, a period and a closure. The first run happens after
`delay_ticks`, then the task runs again every `period_ticks`.

```rust
let task_id = scheduler::schedule_repeating_task(
    30 * TICKS_PER_SECOND, // first run after 30 seconds
    30 * TICKS_PER_SECOND, // then every 30 seconds
    |server| async move {
        info!("{:.2} ms per tick", server.get_mspt());
    },
);
```

Because the same closure is called many times, it must be `Fn + Send + Sync`. Keep state that is shared between runs in
a `Mutex` or an atomic. A run that awaits a slow host call can still be in progress when the next one starts, so runs
may overlap. Do not hold a lock across an `.await`.

## Cancel a task

Both functions return a task id. Pass it to `scheduler::cancel_task` to stop the task:

```rust
scheduler::cancel_task(task_id);
```

Cancelling prevents future runs. A run that has already started continues until its future finishes.

You do not need to cancel your tasks in `on_unload`. When a plugin is unloaded, Pumpkin removes all of the tasks it
scheduled before calling `on_unload`.

## Complete example: a lag monitor

The plugin below:

- logs one reading five seconds after it loads (a delayed task),
- logs the average milliseconds per tick (MSPT) every 30 seconds and warns when a tick takes longer than 50 ms, the
  budget for 20 ticks per second (a repeating task),
- adds `/lagwatch start` and `/lagwatch stop` for operators (cancelling and rescheduling the task).

Set up the project as described in [Creating a new project](./creating-project), then use this `Cargo.toml`:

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

And this `src/lib.rs`:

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
/// A tick has 50 ms to finish when the server runs at 20 ticks per second.
const TICK_BUDGET_MS: f64 = 50.0;

/// Host task id of the running monitor, `None` while it is stopped.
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

        // Give the worlds a few seconds to settle before the first measurement.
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

A few things to note:

- The task id lives in a `static Mutex<Option<u32>>`. The command handlers and the plugin share it, and `None` means
  the monitor is stopped, so `/lagwatch start` cannot schedule a second copy.
- `report` is a plain `async fn(Server)`, so it can be passed to `schedule_repeating_task` directly and reused by the
  delayed task.
- The lock is released before anything is awaited.
- `PermissionDefault::Op(PermissionLevel::Two)` lets operators of level 2 and above use the command. The server
  console can always use it.
- There is no `on_unload`: the server drops the repeating task when the plugin is unloaded.

## Try it

Build the plugin and copy the `.wasm` file from `target/wasm32-wasip3/release/` into the server's `plugins/` folder:

```bash
cargo build --release
```

Start the server. Five seconds after the plugin loads, the first reading appears, followed by one every 30 seconds
(timestamps and log fields are left out below):

```log
INFO Loaded lag-watch (0.1.0)
INFO Server is now running. Connect using port: Java Edition: 0.0.0.0:25565
INFO Warm-up finished, first reading:
INFO 0.23 ms per tick
INFO 0.33 ms per tick
```

Then type the commands in the console:

```text
> lagwatch stop
Lag monitor stopped
> lagwatch stop
Lag monitor is not running
> lagwatch start
Lag monitor started
```

After `stop`, no more readings are logged. After `start`, the next reading appears 30 seconds later, because the new
task starts its own delay.
