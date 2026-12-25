# コマンドの追加

このガイドでは、Pumpkin サーバーのコードベースに新しいコマンドを実装し登録する方法を説明します。

Pumpkin のコマンドは `crates/pumpkin/src/command/commands/` ディレクトリに実装され、サーバーの初期化時に中央の [`CommandDispatcher`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-command/src/node/dispatcher.rs) に登録されます。

---

## Pumpkin コマンドの構造

典型的なコマンドファイルには次のものが含まれます:
1. **メタデータ定数**: コマンドの説明、権限ノードの識別子、引数名。
2. **権限の登録**: サーバーの [`PermissionRegistry`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-util/src/permission.rs) でデフォルトの OP 要件を宣言します。
3. **コマンドエグゼキューター**: 各終端ノードやサブコマンド向けの [`CommandExecutor`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-command/src/node/mod.rs) トレイトを実装する構造体。
4. **登録関数**: 流暢なビルダー（`command`、`literal`、`argument`）を使って引数ツリーを構築します。

---

## ステップバイステップの実装: `/heal` の作成

実行中のプレイヤー、または対象プレイヤーの集まりを回復できる完全な `/heal` コマンドを実装してみましょう:

```
/heal                 -> Heals the executing sender
/heal <targets>       -> Heals target player(s)
/heal <targets> <amount> -> Heals target player(s) by a specified amount
```

### 1. ファイルを作成する

`crates/pumpkin/src/command/commands/heal.rs` を作成します:

```rust
use std::sync::Arc;

use crate::command::argument_builder::{ArgumentBuilder, argument, command};
use crate::command::argument_types::core::float::FloatArgumentType;
use crate::command::argument_types::entity::EntityArgumentType;
use crate::command::context::command_context::CommandContext;
use crate::command::errors::error_types::CommandErrorType;
use crate::command::node::dispatcher::CommandDispatcher;
use crate::command::node::{CommandExecutor, CommandExecutorResult};
use crate::entity::EntityBase;
use pumpkin_data::translation;
use pumpkin_util::PermissionLvl;
use pumpkin_util::permission::{Permission, PermissionDefault, PermissionRegistry};
use pumpkin_util::text::TextComponent;

const DESCRIPTION: &str = "Restores health to target entities.";
const PERMISSION: &str = "pumpkin:command.heal";

const ARG_TARGETS: &str = "targets";
const ARG_AMOUNT: &str = "amount";

const ERROR_NOT_PLAYER: CommandErrorType<0> = CommandErrorType::new(
    translation::java::PERMISSIONS_REQUIRES_PLAYER,
    translation::java::PERMISSIONS_REQUIRES_PLAYER,
);
```

### 2. エグゼキューターを実装する

コマンドの実行ロジックは、[`CommandExecutor`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-command/src/node/mod.rs) トレイトを実装する構造体にカプセル化されます:

```rust
/// Heals the executing player to full health.
struct SelfHealExecutor;

impl CommandExecutor for SelfHealExecutor {
    fn execute(&self, context: &CommandContext) -> CommandExecutorResult {
        let player = context
            .source
            .output
            .as_player()
            .ok_or_else(|| ERROR_NOT_PLAYER.create_without_context())?;

        // Restore player health
        player.living_entity.set_health(20.0);

        context.source.send_feedback(
            TextComponent::text("Fully restored your health!"),
            true, // Broadcast to operators if configured
        );

        // Return number of affected entities
        Ok(1)
    }
}

/// Heals specified target players.
struct TargetsHealExecutor {
    has_amount: bool,
}

impl CommandExecutor for TargetsHealExecutor {
    fn execute(&self, context: &CommandContext) -> CommandExecutorResult {
        let targets = EntityArgumentType::get_players(context, ARG_TARGETS)?;

        let amount = if self.has_amount {
            FloatArgumentType::get(context, ARG_AMOUNT)?
        } else {
            20.0
        };

        let count = targets.len();
        for target in &targets {
            let current = target.living_entity.health.load();
            target.living_entity.set_health((current + amount).min(20.0));
        }

        let msg = if count == 1 {
            TextComponent::text(format!("Healed {} by {} HP", targets[0].gameprofile.name, amount))
        } else {
            TextComponent::text(format!("Healed {} players by {} HP", count, amount))
        };

        context.source.send_feedback(msg, true);

        Ok(count as i32)
    }
}
```

### 3. コマンドツリーを構築する

流暢なビルダー関数 `command`、`literal`、`argument` を使って構文ツリーを組み立て、権限を登録します:

```rust
pub fn register(dispatcher: &mut CommandDispatcher, registry: &PermissionRegistry) {
    // 1. Register permission node with default requirement (OP level 2)
    registry.register_permission_or_panic(Permission::new(
        PERMISSION,
        DESCRIPTION,
        PermissionDefault::Op(PermissionLvl::Two),
    ));

    // 2. Assemble command tree
    dispatcher.register(
        command("heal", DESCRIPTION)
            .requires(PERMISSION)
            .executes(SelfHealExecutor)
            .then(
                argument(ARG_TARGETS, EntityArgumentType::Players)
                    .executes(TargetsHealExecutor { has_amount: false })
                    .then(
                        argument(ARG_AMOUNT, FloatArgumentType::new(1.0, 100.0))
                            .executes(TargetsHealExecutor { has_amount: true }),
                    ),
            ),
    );
}
```

---

## コマンド構造のパターン

### サブコマンドのリテラルを追加する
`literal("subcommand_name")` を使ってキーワードの分岐を作成します:

```rust
use crate::command::argument_builder::{argument, command, literal};

dispatcher.register(
    command("weather", "Set the world weather")
        .requires("minecraft:command.weather")
        .then(literal("clear").executes(ClearWeatherExecutor))
        .then(literal("rain").executes(RainWeatherExecutor))
        .then(literal("thunder").executes(ThunderWeatherExecutor))
);
```

### クロスプラットフォームの翻訳フィードバック
Pumpkin サーバーは Java Edition と Bedrock Edition のプレイヤーに同時にサービスを提供します。可能な限り、バニラの翻訳キーを `TextComponent::translate_cross` とともに使用して、クライアント側でローカライズされて表示されるようにします:

```rust
use pumpkin_data::translation;
use pumpkin_util::text::TextComponent;

let msg = TextComponent::translate_cross(
    translation::java::COMMANDS_KILL_SUCCESS_SINGLE,
    translation::bedrock::COMMANDS_KILL_SUCCESSFUL,
    [target.get_display_name()],
);

context.source.send_feedback(msg, true);
```

### エグゼキューターでのエラー処理
エグゼキューターは `Result<i32, CommandSyntaxError>` に解決される `CommandExecutorResult` を返す必要があります。検証に失敗した場合は、パニックせずにエラーをきれいに返してください:

```rust
use crate::command::errors::error_types::CommandErrorType;

const ERROR_INVALID_VALUE: CommandErrorType<0> = CommandErrorType::new(
    "Amount must be greater than zero.",
    "Amount must be greater than zero.",
);

if amount <= 0.0 {
    return Err(ERROR_INVALID_VALUE.create_without_context());
}
```

---

## `default_dispatcher` での登録

コマンドを実装したら、`crates/pumpkin/src/command/commands/mod.rs` で登録します:

1. **モジュールを宣言する**:
   ```rust
   // In crates/pumpkin/src/command/commands/mod.rs
   mod heal;
   ```

2. **`default_dispatcher` で `register` を呼び出す**:
   ```rust
   pub fn default_dispatcher(
       permission_manager: &PermissionManager,
       commands_config: &CommandsConfig,
   ) -> CommandDispatcher {
       let registry = &permission_manager.registry;
       let mut dispatcher = CommandDispatcher::new();

       // ... existing registrations ...
       heal::register(&mut dispatcher, registry);

       dispatcher
   }
   ```

---

## ベストプラクティスのチェックリスト

- [ ] **パニックと `unwrap` を避ける**: 引数が無効な場合は、`?` を使うか、説明的な `CommandSyntaxError` を返します。
- [ ] **権限ノード**: 権限文字列には適切な名前空間の接頭辞を付けます（バニラコマンドは `minecraft:command.<name>`、サーバー固有のコマンドは `pumpkin:command.<name>`）。
- [ ] **成功カウントを返す**: 返される `i32` は、レッドストーンのコマンドブロックや `/execute store result` のための、コマンドの終了コードまたは影響を受けたオブジェクトの数を表します。
- [ ] **ゲームルールを尊重する**: 送信者以外のプレイヤーに通知するときは、`send_command_feedback` が有効かどうかを確認します:
  ```rust
  let server = context.source.server();
  if server.level_info.load().game_rules.send_command_feedback {
      target.send_system_message(&feedback);
  }
  ```
