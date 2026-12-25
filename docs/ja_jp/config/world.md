# ワールド

Pumpkin では、`pumpkin.toml` 内の `[world]` セクションで、ワールドのストレージ形式、自動保存の間隔、ライティングモード、並列エンティティティックの安全マージンを細かく調整できます。

## 設定

:::code-group

```toml [pumpkin.toml]
[world]
lighting = "default"
autosave_ticks = 6000
chunk_io_threads = 0

[world.chunk]
type = "pump"

[world.entity_islands]
unaudited_reach = 16.0
knockback_reach = 4.0
```

:::

標準の Anvil 形式 (`type = "anvil"`) を使用する場合、チャンク圧縮も設定できます:

:::code-group

```toml [pumpkin.toml (Anvil)]
[world.chunk]
type = "anvil"

[world.chunk.compression]
algorithm = "LZ4"
level = 6
```

:::

### ワールド設定

- **`lighting`**: ライティングエンジンの光伝搬計算モード。
  - `"default"`: 標準のバニラ Minecraft の光伝搬。
  - `"full"`: 影がなく、すべての場所が最大の空の明るさになります。
  - `"dark"`: すべての場所が完全に真っ暗になります (光レベル 0)。
- **`autosave_ticks`**: ワールドが自動保存されるサーバーティックの間隔 (デフォルト: `6000`、20 TPS で 5 分に相当)。`0` に設定するとワールドの自動保存が無効になります。
- **`chunk_io_threads`**: リージョンファイルの読み書きに使用するスレッド数。`0` は利用可能な CPU コア数を使用し、最小 `16` です。ネットワークボリュームなどの高レイテンシーストレージでは値を増やしてください (デフォルト: `0`)。

### チャンクストレージ設定

- **`type`**: 使用するチャンクストレージ形式 (デフォルト: `"pump"`):
  - `"pump"`: Pumpkin ネイティブの最適化されたワールド形式 (`.pump`)。
  - `"anvil"`: 標準の Minecraft Anvil リージョンファイル形式 (`.mca`)。
  - `"linear"`: 高速圧縮を使用してディスク使用量を抑える Linear リージョンストレージ形式 (`.linear`)。
- **`compression.algorithm`**: Anvil のチャンクデータに使用される圧縮アルゴリズム (`"LZ4"`, `"ZLib"`, `"GZip"`, `"Custom"`, デフォルト: `"LZ4"`)。
- **`compression.level`**: Anvil のチャンクストレージの圧縮レベル (デフォルト: `6`)。

### エンティティアイランド設定

`[world.entity_islands]` の下で、並列アイランド内のエンティティをティックする際の安全マージンを設定します。値が小さいほどより多くのエンティティを並列にティックできますが、値が大きいほどより広範囲の相互作用にわたって厳密なティック順序を維持します:

- **`unaudited_reach`**: ティックが監査されていないエンティティが、その追従範囲を超えて到達できる距離 (ブロック単位、デフォルト: `16.0`)。
- **`knockback_reach`**: 監査されていないエンティティからの攻撃が 1 ティックで監査済みエンティティを吹き飛ばせる距離 (ブロック単位)。TNT キャノンなどの装置ではこの値を増やしてください (デフォルト: `4.0`)。
