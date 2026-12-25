# Java Edition

Java Edition のネットワーキングは `pumpkin.toml` の `[networking.java]` で設定します。パケット圧縮、認証、パケットレート制限はそれぞれのセクションで設定され、別のページで説明しています。

## 設定

:::code-group

```toml [pumpkin.toml]
[networking.java]
enabled = true
address = "0.0.0.0:25565"
encryption = true
online_mode = true
max_players = 1000
view_distance = 16
simulation_distance = 16
keep_alive_time = 15
motd = "A blazingly fast Pumpkin server!"

[networking.java.book_size]
enabled = true
page_max = 2560
total_multiplier = 0.98
```

:::

### Java Edition オプション

- **`enabled`**: サーバーが Java Edition 接続を受け入れるかどうか (デフォルト: `true`)。`false` の場合、Java リスナーはバインドされません。
- **`address`**: Java リスナーがバインドするアドレスとポート (デフォルト: `"0.0.0.0:25565"`)。
- **`encryption`**: パケット暗号化を有効にするかどうか (デフォルト: `true`)。`online_mode` が `true` の場合は暗号化を有効にする必要があります。
- **`online_mode`**: Java クライアントが Mojang で認証する必要があるかどうか (デフォルト: `true`)。[認証](./authentication) を参照してください。
- **`max_players`**: 同時接続可能な Java プレイヤーの最大数。`0` で無制限 (デフォルト: `1000`)。
- **`view_distance`**: 最大チャンク描画距離。`2` から `64` (デフォルト: `16`)。
- **`simulation_distance`**: 最大ティックシミュレーション距離 (デフォルト: `16`)。
- **`keep_alive_time`**: Java クライアントへのキープアライブパケットの送信間隔 (秒)。`0` より大きい必要があります (デフォルト: `15`)。`keep-alive-time`、`keep_alive_interval`、`keep-alive-interval` も指定できます。
- **`motd`**: Java Edition のサーバーリストに表示される Message of the Day (デフォルト: `"A blazingly fast Pumpkin server!"`)。

パケット圧縮、認証、レート制限は [圧縮](./compression)、[認証](./authentication)、[パケットリミッター](./packet-limiter) で説明しています。

### 本のサイズ制限

クライアントが編集する本のバイト予算を制御し、過大な本のパケットを防止します:

- **`enabled`**: 本の編集がバイト予算に対してチェックされるかどうか (デフォルト: `true`)。
- **`page_max`**: 1 ページ全体のバイト予算。より短いページには比例して小さい予算が適用されます (デフォルト: `2560`)。`page-max` も指定できます。
- **`total_multiplier`**: 各ページの予算を `0.3`〜`1.0` にクランプした後に適用される乗数 (デフォルト: `0.98`)。`total-multiplier` も指定できます。
