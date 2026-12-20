# プロキシ

Pumpkin はネットワークサーバー構成向けのプロキシプロトコルをサポートしています。Velocity、BungeeCord、Vine、および HAProxy PROXY プロトコルのサポートは、`pumpkin.toml` 内の `[networking.proxy]` で設定します。

## 設定

:::code-group

```toml [pumpkin.toml]
[networking.proxy]
enabled = false

[networking.proxy.haproxy]
enabled = false

[networking.proxy.velocity]
enabled = false
secret = ""

[networking.proxy.bungeecord]
enabled = false
secret = ""

[networking.proxy.vine]
enabled = false
public_key = ""
secret = ""
```

:::

### 設定オプション

- **`[networking.proxy].enabled`**: プロキシサポートを有効にするマスタースイッチ。
- **`[networking.proxy.haproxy].enabled`**: HAProxy PROXY プロトコル (v1 および v2) のサポートを有効にします (デフォルト: `false`)。
- **`[networking.proxy.velocity].enabled`**: Velocity のモダン転送プロトコルを有効化。
- **`[networking.proxy.velocity].secret`**: Velocity プロキシ設定と一致する転送シークレット。
- **`[networking.proxy.bungeecord].enabled`**: BungeeCord のプレイヤー情報転送プロトコルを有効化。
- **`[networking.proxy.bungeecord].secret`**: BungeeGuard (`bungeeguard-token`) を介して BungeeCord プロキシからの接続を認証するための任意の共有シークレット。設定すると、受信接続はこのトークンを提供する必要があり、プレイヤーがプロキシをバイパスして直接接続するのを防ぎます。
- **`[networking.proxy.vine].enabled`**: Ed25519 認証とリプレイ保護を備えた Vine のモダンプロキシ統合を有効化。
- **`[networking.proxy.vine].public_key`**: 転送されたプレイヤー ID の検証に使用される Vine プロキシの Ed25519 公開鍵 (64 文字の 16 進数)。
- **`[networking.proxy.vine].secret`**: (任意) 共有シークレット文字列。指定され、`public_key` が空の場合、このシークレットから公開鍵が自動的に導出されます。
