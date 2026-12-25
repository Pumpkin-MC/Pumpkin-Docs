# 圧縮

パケット圧縮は Java と Bedrock の両方のクライアントの帯域使用量を削減します。`pumpkin.toml` では、Java と Bedrock のネットワーキング、およびワールドのチャンク圧縮について個別に圧縮を設定できます。

## ネットワーク圧縮

### Java Edition

:::code-group

```toml [pumpkin.toml]
[networking.java.compression]
enabled = true
threshold = 256
level = 4
```

:::

### Bedrock Edition

:::code-group

```toml [pumpkin.toml]
[networking.bedrock.compression]
enabled = true
threshold = 256
level = 4
```

:::

### 設定オプション

- **`enabled`**: ネットワークパケットの圧縮を有効にします。
- **`threshold`**: 圧縮をトリガーする前に必要な最小パケットペイロードサイズ (バイト単位)。
- **`level`**: 圧縮レベル (0〜9。値が大きいほど CPU 時間と引き換えにパケットサイズを小さくします)。

## ワールドチャンク圧縮

チャンク圧縮設定は、`[world.chunk]` が `type = "anvil"` で設定されている場合に、保存されたワールドチャンクデータがディスク上でどのように圧縮されるかを制御します (デフォルトのチャンク形式は `"pump"` です)。

:::code-group

```toml [pumpkin.toml]
[world.chunk]
type = "anvil"

[world.chunk.compression]
algorithm = "LZ4"
level = 6
```

:::

- **`algorithm`**: チャンクデータに使用される圧縮アルゴリズム。サポートされるオプションは `"LZ4"`, `"ZLib"`, `"GZip"`, `"Custom"` (デフォルト: `"LZ4"`)。
- **`level`**: チャンクデータの圧縮レベル (デフォルト: `6`)。
