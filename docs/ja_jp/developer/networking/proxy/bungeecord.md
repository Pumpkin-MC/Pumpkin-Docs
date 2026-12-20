# BungeeCord 転送

Pumpkin は BungeeCord および Waterfall プロキシネットワークをネイティブにサポートし、**BungeeGuard** 認証トークンの検証も含みます。

実装は [`crates/pumpkin/src/net/proxy/bungeecord.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/net/proxy/bungeecord.rs) にあります。

---

## BungeeCord 転送の仕組み

カスタムのログインチャネルを使用するモダンなプロトコルとは異なり、BungeeCord は初期の `SHandshake` パケットの `server_address` フィールドにクライアントのメタデータを直接エンコードして動作します。

この文字列はヌル文字（`\0`）で区切られます:

```text
[original_host]\0[player_ip:port]\0[player_uuid]\0[properties_json]
```

1. **`original_host`**: プレイヤーがクライアントに最初に入力したドメイン名。
2. **`player_ip:port`**: クライアントの実際の IP アドレスと一時的な送信元ポート。
3. **`player_uuid`**: プレイヤーの Mojang UUID（ハイフンなしの 32 桁の 16 進数、またはハイフン付きの 36 文字）。
4. **`properties_json`**: スキンテクスチャ、ケープテクスチャ、Mojang の暗号学的署名を含む JSON 配列。

---

## セキュリティリスク: プロキシバイパス

BungeeCord のハンドシェイク文字列は認証されていないプレーンテキストであるため、攻撃者は公開されたバックエンドポートに直接接続し、任意の UUID とオペレーターのユーザー名を注入して、サーバー全体の制御を獲得できます。

従来、これには厳格な Linux ファイアウォールルール（`iptables` / `ufw`）を使用して、ポートへのアクセスをプロキシの IP のみに制限する必要がありました。

---

## BungeeGuard による保護

ネットワークファイアウォールだけに頼らずプロキシバイパスを排除するため、Pumpkin は **BungeeGuard** トークン検証を統合しています:

1. BungeeCord プロキシはプレイヤーのプロファイルプロパティに、キー `bungeeguard-token` として共有シークレットを注入します。
2. Pumpkin が `bungeecord_login` でハンドシェイクを処理すると:
   - `pumpkin.toml` で `secret` が設定されているかを確認します。
   - 転送されたプロパティに `bungeeguard-token` があるか検査します。
   - トークンが一致する場合、Pumpkin はプレイヤーのプロファイルからシークレットプロパティを**除去**し（他のプラグインが読み取れないようにするため）、ログインを完了します。
   - トークンが存在しない、または正しくない場合、Pumpkin は `BungeeCordError::MissingToken` または `BungeeCordError::InvalidToken` で接続を拒否します。

```rust
// In crates/pumpkin/src/net/proxy/bungeecord.rs
if !secret.is_empty() {
    let Some(token_index) = properties.iter().position(|p| p.name == BUNGEEGUARD_TOKEN_PROPERTY) else {
        return Err(BungeeCordError::MissingToken);
    };

    if properties[token_index].value != secret {
        return Err(BungeeCordError::InvalidToken);
    }
    properties.remove(token_index);
}
```

---

## `pumpkin.toml` での設定

BungeeGuard を使用した BungeeCord 転送を有効にするには:

```toml
[networking.proxy]
enabled = true

[networking.proxy.bungeecord]
enabled = true
# Optional: Configure the BungeeGuard shared secret to block direct connections
secret = "YOUR_BUNGEEGUARD_SECRET_HERE"
```
