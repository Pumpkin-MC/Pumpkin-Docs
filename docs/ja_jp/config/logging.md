# ログ

Pumpkin は `pumpkin.toml` でカスタマイズ可能なログオプションを提供しています。

## 設定

:::code-group

```toml [pumpkin.toml]
[logging]
enabled = true
level = "info"
threads = false
thread_ids = false
target = false
color = true
timestamp = true
timestamp_format = "[hour]:[minute]:[second]"
file = "latest.log"
```

:::

### 設定オプション

- **`enabled`**: サーバーログを有効または無効にするマスタースイッチ (デフォルト: `true`)。
- **`level`**: コンソールとファイル出力の最小ログレベル。利用可能なレベルは `"trace"`, `"debug"`, `"info"`, `"warn"`, `"error"`, `"off"` (デフォルト: `"info"`)。`RUST_LOG` 環境変数で上書きすることもできます。
- **`threads`**: ログメッセージにスレッド名を含めるかどうか (デフォルト: `false`)。
- **`thread_ids`**: ログメッセージに数値のスレッド ID を含めるかどうか (デフォルト: `false`)。
- **`target`**: ログエントリにモジュールとコンポーネントのターゲットを含めるかどうか (デフォルト: `false`)。
- **`color`**: コンソールで ANSI カラーのログ出力を有効にするかどうか (デフォルト: `true`)。
- **`timestamp`**: ログエントリにタイムスタンプを含めるかどうか (デフォルト: `true`)。
- **`timestamp_format`**: `time` のフォーマット記述構文を使用するタイムスタンプ形式文字列 (デフォルト: `"[hour]:[minute]:[second]"`)。
- **`file`**: ログ出力を書き込むファイルパス (デフォルト: `"latest.log"`)。
