# GameSpy4 Query プロトコル

Pumpkin は UDP 上の **GameSpy4 Query** プロトコルをネイティブにサポートしています。外部の監視システム、Discord ボット、サーバーリストプラットフォームは Query を使用して、最小限のネットワークオーバーヘッドでリアルタイムのプレイヤー数、MOTD、サーバーバージョン、アクティブなプレイヤーリストを取得します。

Query のワイヤエンコーディングは [`crates/pumpkin-protocol/src/query.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-protocol/src/query.rs) に実装され、非同期 UDP リスナーは [`crates/pumpkin/src/net/query.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/net/query.rs) に実装されています。

---

## なぜ Query なのか？（UDP と Status Ping）

標準の Minecraft クライアントは TCP の `Status` 状態（SLP）を介してサーバーに ping を送りますが、Query はステートレスな **UDP** 上で動作します:

- **TCP ハンドシェイクなし**: TCP 接続のオーバーヘッドと接続状態テーブルを回避します。
- **詳細なサーバー状態**: 包括的なキー値メタデータと、接続中のプレイヤーユーザー名の完全なリストを返します（基本的な TCP ping では利用できません）。
- **増幅攻撃からの保護**: 暗号学的チャレンジトークンを強制し、悪意のある攻撃者が UDP ポートをサービス拒否の反射攻撃に悪用できないようにします。

---

## ハンドシェイクとチャレンジトークンのフロー

UDP のスプーフィングや反射 DDoS 攻撃を防ぐため、Query は 2 段階のハンドシェイクを必要とします:

1. **ハンドシェイクチャレンジ**: クライアントは `SHandshake`（`0xFEFD`、タイプ `0x09`、32 ビットのセッション ID）を送信します。Pumpkin はクライアントの `SocketAddr` に結び付けられた暗号学的 32 ビット整数のチャレンジトークンを生成し、`CHandshake` で応答します。
2. **ステータスクエリ**: クライアントは受け取ったチャレンジトークンを含む `SStatusRequest` を送信します:
   - **基本ステータス**（パディングなし）: MOTD、ゲームタイプ（`SMP`）、マップ名、オンラインプレイヤー数、最大プレイヤー容量を返します。
   - **完全ステータス**（4 バイトパディング）: 詳細なサーバーメタデータのキー値ペア（`hostname`、`gametype`、`game_id`、`version`、`plugins`、`map`、`numplayers`、`maxplayers`、`hostport`、`hostip`）と、それに続くオンラインプレイヤーのユーザー名の配列を返します。

### チャレンジトークンの無効化
`crates/pumpkin/src/net/query.rs` では、チャレンジトークンはスレッドセーフなマップ（`Arc<RwLock<HashMap<SocketAddr, i32>>>`）に保存されます。バックグラウンドの Tokio タイマーが 30 秒ごとにすべてのチャレンジトークンを消去し、リプレイの悪用を防ぎます:

```rust
// Tokens are strictly bound to the client's IP and port
let valid_challenge_tokens = Arc::new(RwLock::new(HashMap::new()));

// Background expiration loop
tokio::spawn(async move {
    let mut interval = time::interval(Duration::from_secs(30));
    loop {
        interval.tick().await;
        valid_challenge_tokens.write().await.clear();
    }
});
```

---

## パケット形式

すべての受信 Query パケットは 2 バイトのマジックヘッダー `0xFEFD` で始まり、その後に 1 バイトのパケットタイプが続きます:

| タイプバイト | 名前 | 方向 | 説明 |
| :--- | :--- | :--- | :--- |
| `0x09` | ハンドシェイクリクエスト | クライアント → サーバー | クライアントがチャレンジトークンを要求します。 |
| `0x09` | ハンドシェイクレスポンス | サーバー → クライアント | ASCII 文字列としてエンコードされた数値トークンを返します。 |
| `0x00` | ステータスリクエスト | クライアント → サーバー | チャレンジトークン付きで基本または完全ステータスを要求します。 |
| `0x00` | 基本ステータスレスポンス | サーバー → クライアント | 11 バイトの短いサマリー。 |
| `0x00` | 完全ステータスレスポンス | サーバー → クライアント | キー値ディクショナリ + ヌル区切りのプレイヤーリスト。 |

---

## レスポンスペイロード

### 1. 基本ステータス（`CBasicStatus`）
重要なサーバーフィールドを含みます:
- **`motd`**: サーバーのメッセージオブザデイ（カラーコードは除去済み）。
- **`gametype`**: 固定文字列 `"SMP"`。
- **`map`**: アクティブなワールド/レベルの名前（例: `"world"`）。
- **`numplayers`**: オンラインプレイヤー数。
- **`maxplayers`**: 設定された最大プレイヤー容量。
- **`hostport`**: ポート番号（`u16` リトルエンディアン）。
- **`hostip`**: サーバー IP 文字列。

### 2. 完全ステータス（`CFullStatus`）
2 つのヌル終端セクションを返します:

1. **キー値メタデータマップ**:
   - `hostname`: サーバーの説明 / MOTD。
   - `gametype`: `"SMP"`。
   - `game_id`: `"MINECRAFT"`。
   - `version`: サーバープロトコル / Minecraft のバージョン文字列。
   - `plugins`: インストールされているサーバーソフトウェアとプラグイン名。
   - `map`: レベルの名前。
   - `numplayers` / `maxplayers`: 容量の統計。
   - `hostport` / `hostip`: ネットワークのバインド設定。
2. **プレイヤーリスト**:
   - 現在接続しているすべてのプレイヤーのユーザー名を含む、ヌル終端された UTF-8 文字列の配列。
   - 最後に終端のヌルバイト（`\0`）で締めくくられます。

---

## `pumpkin.toml` での設定

```toml
[networking.query]
enabled = true
address = "0.0.0.0:25565"
```
