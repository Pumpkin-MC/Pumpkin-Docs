# リソースパック

Pumpkin は Java および Bedrock クライアントにリソースパックを提供することをサポートしています。リソースパック設定は `pumpkin.toml` の `[resource_pack.java]` と `[resource_pack.bedrock]` で行います。

## Java リソースパック

:::code-group

```toml [pumpkin.toml]
[resource_pack.java]
enabled = false
url = ""
sha1 = ""
prompt_message = ""
force = false
```

:::

### オプション

- **`enabled`**: Java クライアントへのリソースパックの提供を有効にします。
- **`url`**: Java リソースパック zip の直接ダウンロード URL。
- **`sha1`**: リソースパック zip ファイルの SHA-1 チェックサム。
- **`prompt_message`**: ダウンロードを求められたときにプレイヤーに表示されるメッセージ。
- **`force`**: リソースパックのダウンロードを拒否したプレイヤーを切断します。

## Bedrock リソースパック

:::code-group

```toml [pumpkin.toml]
[resource_pack.bedrock]
enabled = false
force = false
packs = [
  # { uuid = "00000000-0000-0000-0000-000000000000", version = "1.0.0", size = 1048576, download_url = "https://example.com/pack.mcpack", path = "resource_packs/pack.mcpack" }
]
```

:::

### オプション

- **`enabled`**: Bedrock クライアントのリソースパックを有効にします。
- **`force`**: 参加する前に必要なパックをダウンロードするよう Bedrock クライアントに強制します。
- **`packs`**: Bedrock リソースパック定義の配列。

### Bedrock パックフィールド

`packs` 配列内の各パックは次のプロパティを受け付けます:

- **`uuid`**: (必須) `manifest.json` と一致する Bedrock パックの一意な識別子 (UUID)。
- **`version`**: (必須) パックのバージョン文字列 (例: `"1.0.0"`)。
- **`size`**: (必須) パックアーカイブのファイルサイズ (バイト単位)。
- **`download_url`**: (必須) `.mcpack` またはアーカイブファイルの直接ダウンロード URL (ローカルパックをサーバーからストリーミングする場合は空 `""` にできます)。
- **`path`**: (任意) サーバー上のローカルパックアーカイブ (`.mcpack` または `.zip`) へのファイルシステムパス。この値が設定されている場合 (または `resource_packs/<uuid>_<version>.mcpack`、`resource_packs/<uuid>_<version>.zip`、`resource_packs/<uuid>.mcpack`、`resource_packs/<uuid>.zip` に一致するファイルが存在する場合)、Pumpkin は接続中の Bedrock クライアントへパックをチャンク単位で直接ストリーミングします。
- **`content_key`**: (任意) 暗号化されたマーケットプレイス/カスタムパック用の復号キー。
- **`sub_pack_name`**: (任意) パック内で有効化するサブパックの名前。
- **`content_id`**: (任意) コンテンツ識別子の文字列。
- **`has_scripts`**: (任意) パックにクライアントスクリプトが含まれるかどうか (`true`/`false`、デフォルト: `false`)。
- **`addon_pack`**: (任意) パックがアドオンパックとして扱われるかどうか (デフォルト: `false`)。
- **`rtx_enabled`**: (任意) パックでレイトレーシング/RTX 機能を有効にするかどうか (デフォルト: `false`)。
