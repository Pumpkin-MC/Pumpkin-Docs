# 任務排程

插件經常需要在稍後或按固定間隔執行某些操作：宣告重新啟動、每隔幾分鐘儲存資料，或檢查伺服器狀態。`pumpkin-plugin-api` 的 `scheduler` 模組會在延遲之後或按固定週期執行閉包，由伺服器的遊戲迴圈驅動。

本頁將建構一個小插件，它每 30 秒記錄一次伺服器的平均 tick 時間，並允許管理員透過指令開啟和關閉該監控。

::: info API 版本
本頁範例使用 `pumpkin-plugin-api = "0.3.0"`，與 Pumpkin 0.3.0 相符。在這個版本中，`on_load` 是一個 `async fn`，而排程器函式是 `scheduler` 模組中的自由函式。
:::

## 以 tick 計，而非秒

延遲和週期以**遊戲 tick** 為單位計算。在預設的每秒 20 tick 速率下，20 tick 為一秒，1200 tick 為一分鐘。

伺服器每個 tick 檢查一次到期任務，因此任務會在其到期的該 tick 觸發，而非在精確的實際時間觸發。如果伺服器延遲，或以不同的 tick 速率執行，兩次執行之間的實際時間也會隨之改變。

```rust
const TICKS_PER_SECOND: u64 = 20;

let five_seconds = 5 * TICKS_PER_SECOND;
let one_minute = 60 * TICKS_PER_SECOND;
```

## 執行一次任務

`scheduler::schedule_delayed_task` 會在 `delay_ticks` 之後執行一次閉包。該閉包接收 `Server` 並傳回一個 future，因此它可以像指令或事件處理器一樣 `.await` 主機呼叫。

```rust
use pumpkin_plugin_api::scheduler;
use tracing::info;

scheduler::schedule_delayed_task(5 * TICKS_PER_SECOND, |server| async move {
    info!("{} players online after five seconds", server.get_player_count());
});
```

該閉包是 `FnOnce`，因此可以將擷取的值移動到其 future 中。

## 重複執行任務

`scheduler::schedule_repeating_task` 接受初始延遲、週期和一個閉包。首次執行發生在 `delay_ticks` 之後，接著任務每隔 `period_ticks` 再次執行。

```rust
let task_id = scheduler::schedule_repeating_task(
    30 * TICKS_PER_SECOND, // first run after 30 seconds
    30 * TICKS_PER_SECOND, // then every 30 seconds
    |server| async move {
        info!("{:.2} ms per tick", server.get_mspt());
    },
);
```

由於同一個閉包會被多次呼叫，它必須是 `Fn + Send + Sync`。請將多次執行之間共享的狀態儲存在 `Mutex` 或原子類型中。某次執行如果正在等待緩慢的主機呼叫，下一次執行時它可能仍在進行中，因此多次執行可能重疊。不要在跨越 `.await` 時持有鎖。

## 取消任務

這兩個函式都會傳回任務 ID。將其傳給 `scheduler::cancel_task` 即可停止任務：

```rust
scheduler::cancel_task(task_id);
```

取消會阻止後續執行。已經開始的執行會繼續進行，直到其 future 完成。

你不需要在 `on_unload` 中取消任務。當插件被卸載時，Pumpkin 會在呼叫 `on_unload` 之前移除它排程過的所有任務。

## 完整範例：延遲監控器

下面的插件：

- 在載入五秒後記錄一次讀數（延遲任務），
- 每 30 秒記錄一次平均每 tick 毫秒數（MSPT），並在某個 tick 耗時超過 50 ms 時發出警告——這是每秒 20 tick 的預算（重複任務），
- 為管理員提供 `/lagwatch start` 和 `/lagwatch stop` 指令（取消並重新排程任務）。

依照[建立新專案](./creating-project)中的說明設定專案，然後使用以下 `Cargo.toml`：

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

需要注意的幾點：

- 任務 ID 保存在一個 `static Mutex<Option<u32>>` 中。指令處理器和插件共享它，`None` 表示監控器已停止，因此 `/lagwatch start` 無法排程第二個副本。
- `report` 是一個普通的 `async fn(Server)`，因此可以直接傳給 `schedule_repeating_task`，並由延遲任務重複使用。
- 在等待任何內容之前就會釋放鎖。
- `PermissionDefault::Op(PermissionLevel::Two)` 允許 2 級及以上的管理員使用該指令。伺服器主控台一律可以使用它。
- 沒有 `on_unload`：插件卸載時伺服器會自動丟棄重複任務。

## 試試看

建構插件，並將 `target/wasm32-wasip3/release/` 中的 `.wasm` 檔案複製到伺服器的 `plugins/` 資料夾中：

```bash
cargo build --release
```

啟動伺服器。插件載入五秒後會出現第一筆讀數，之後每 30 秒出現一筆（下面省略了時間戳記和日誌欄位）：

```log
INFO Loaded lag-watch (0.1.0)
INFO Server is now running. Connect using port: Java Edition: 0.0.0.0:25565
INFO Warm-up finished, first reading:
INFO 0.23 ms per tick
INFO 0.33 ms per tick
```

然後在主控台輸入以下指令：

```text
> lagwatch stop
Lag monitor stopped
> lagwatch stop
Lag monitor is not running
> lagwatch start
Lag monitor started
```

執行 `stop` 後，不再記錄任何讀數。執行 `start` 後，下一筆讀數會在 30 秒後出現，因為新任務會重新開始自己的延遲。
