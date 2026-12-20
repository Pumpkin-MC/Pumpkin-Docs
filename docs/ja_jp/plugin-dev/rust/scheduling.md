# タスクのスケジューリング

プラグインでは、後で何かを実行したり、一定間隔で処理したりする必要がよくあります: 再起動の告知、数分ごとのデータ保存、
サーバーの状態確認などです。`pumpkin-plugin-api` の `scheduler` モジュールは、遅延後または一定周期でクロージャを実行し、
サーバーのゲームループによって駆動されます。

このページでは、サーバーの平均ティック時間を 30 秒ごとにログに記録し、
オペレーターがコマンドで監視を開始・停止できる小さなプラグインを作成します。

::: info API バージョン
このページの例では `pumpkin-plugin-api = "0.3.0"` を使用しており、Pumpkin 0.3.0 に対応しています。このバージョンでは
`on_load` は `async fn` で、スケジューラーの関数は `scheduler` モジュールのフリー関数です。
:::

## 秒ではなくティック

遅延と周期は**ゲームティック**で数えます。デフォルトの 1 秒あたり 20 ティックの場合、20 ティックが 1 秒、
1200 ティックが 1 分です。

サーバーは毎ティック実行期限の来たタスクを 1 回確認するため、タスクは期限内になるティックで実行され、
正確な実時間に実行されるわけではありません。
サーバーが遅延している場合や、異なるティックレートで動作している場合、実行間隔の実時間もそれに応じて変わります。

```rust
const TICKS_PER_SECOND: u64 = 20;

let five_seconds = 5 * TICKS_PER_SECOND;
let one_minute = 60 * TICKS_PER_SECOND;
```

## タスクを 1 回実行する

`scheduler::schedule_delayed_task` は、`delay_ticks` 後にクロージャを 1 回実行します。クロージャは `Server` を受け取り、
future を返すので、コマンドやイベントハンドラーと同様にホスト呼び出しを `.await` できます。

```rust
use pumpkin_plugin_api::scheduler;
use tracing::info;

scheduler::schedule_delayed_task(5 * TICKS_PER_SECOND, |server| async move {
    info!("{} players online after five seconds", server.get_player_count());
});
```

クロージャは `FnOnce` なので、キャプチャした値を future にムーブできます。

## タスクを繰り返し実行する

`scheduler::schedule_repeating_task` は、初回遅延、周期、クロージャを受け取ります。最初の実行は
`delay_ticks` 後に行われ、その後は `period_ticks` ごとにタスクが再実行されます。

```rust
let task_id = scheduler::schedule_repeating_task(
    30 * TICKS_PER_SECOND, // first run after 30 seconds
    30 * TICKS_PER_SECOND, // then every 30 seconds
    |server| async move {
        info!("{:.2} ms per tick", server.get_mspt());
    },
);
```

同じクロージャが何度も呼び出されるため、`Fn + Send + Sync` である必要があります。実行間で共有する状態は
`Mutex` またはアトミックに保持してください。遅いホスト呼び出しを待機している実行が、次の実行が始まっても
まだ進行中の場合があるため、実行が重複する可能性があります。`.await` をまたいでロックを保持しないでください。

## タスクをキャンセルする

どちらの関数もタスク ID を返します。それを `scheduler::cancel_task` に渡すとタスクを停止できます:

```rust
scheduler::cancel_task(task_id);
```

キャンセルすると、以降の実行が止まります。すでに開始された実行は、その future が完了するまで続きます。

`on_unload` でタスクをキャンセルする必要はありません。プラグインがアンロードされると、
Pumpkin は `on_unload` を呼び出す前に、そのプラグインがスケジュールしたすべてのタスクを削除します。

## 完全な例: ラグモニター

以下のプラグインは次のことを行います:

- 読み込みから 5 秒後に 1 回だけ計測値をログに記録します（遅延タスク）。
- 平均ミリ秒毎ティック (MSPT) を 30 秒ごとにログに記録し、1 秒あたり 20 ティックの予算である 50 ms をティックが超えた場合に警告します（繰り返しタスク）。
- オペレーター向けに `/lagwatch start` と `/lagwatch stop` を追加します（タスクのキャンセルと再スケジュール）。

[新しいプロジェクトの作成](./creating-project) の手順でプロジェクトを準備し、次の `Cargo.toml` を使用します:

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

そして、次の `src/lib.rs` を使用します:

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

いくつか注意点があります:

- タスク ID は `static Mutex<Option<u32>>` に保持されます。コマンドハンドラーとプラグインがそれを共有し、`None` は
  監視が停止していることを意味するため、`/lagwatch start` で 2 つ目のタスクをスケジュールすることはできません。
- `report` は通常の `async fn(Server)` なので、`schedule_repeating_task` に直接渡すことができ、遅延タスクからも
  再利用できます。
- ロックは何かを await する前に解放されます。
- `PermissionDefault::Op(PermissionLevel::Two)` により、レベル 2 以上のオペレーターがコマンドを使用できます。
  サーバーコンソールは常に使用できます。
- `on_unload` はありません。プラグインがアンロードされると、サーバーが繰り返しタスクを破棄します。

## 実行してみる

プラグインをビルドし、`target/wasm32-wasip3/release/` の `.wasm` ファイルをサーバーの `plugins/` フォルダーにコピーします:

```bash
cargo build --release
```

サーバーを起動します。プラグインが読み込まれてから 5 秒後に最初の計測値が表示され、
その後は 30 秒ごとに表示されます（以下ではタイムスタンプとログのフィールドを省略しています）:

```log
INFO Loaded lag-watch (0.1.0)
INFO Server is now running. Connect using port: Java Edition: 0.0.0.0:25565
INFO Warm-up finished, first reading:
INFO 0.23 ms per tick
INFO 0.33 ms per tick
```

次に、コンソールでコマンドを入力します:

```text
> lagwatch stop
Lag monitor stopped
> lagwatch stop
Lag monitor is not running
> lagwatch start
Lag monitor started
```

`stop` の後は、それ以上計測値はログに記録されません。`start` の後は、新しいタスクが独自の遅延から始まるため、
次の計測値は 30 秒後に表示されます。
