# Java Edition ネットワーク概要

Java Edition のネットワークスタックは、TCP で接続する標準的な Minecraft PC クライアントを処理します。ワイヤレベルの構造とシリアライズ処理は `pumpkin-protocol::java` にあり、接続管理とゲームプレイパケットハンドラーは `pumpkin::net::java` にあります。

---

## 5 つのプロトコル状態

Minecraft Java プロトコルは明示的な有限状態機械として動作します。すべての接続は `Handshake` 状態で始まり、クライアントの要求とサーバーの応答に従って遷移します:

| 状態 | 遷移トリガー | 目的と次の状態 |
| :--- | :--- | :--- |
| **Handshake** | クライアントが接続を開始 | プロトコルバージョンを検査し、`Status`、`Login`、`Transfer` のいずれかへ遷移 |
| **Status** | `NextState = 1` | MOTD、アクティブなプレイヤー数、favicon、ping レスポンスをストリーミング |
| **Login** | `NextState = 2` | アカウントを認証し（Yggdrasil）、暗号化（AES-128）をネゴシエートし、`Config` へ遷移 |
| **Transfer** | `NextState = 3` | モダンなプロキシ / サーバー転送のネゴシエーション |
| **Config** | 認証成功 | 動的レジストリ、データタグ、機能フラグ、リソースパックを交換 |
| **Play** | 設定の確認完了 | 主要な双方向ゲームプレイループ（チャンク、移動、戦闘、チャット） |

1. **Handshake（`0x00`）**: 常にクライアントが最初に送信するパケット。クライアントのプロトコルバージョン、サーバーアドレス、ポート、希望する次の状態（`Status`、`Login`、`Transfer`）を宣言します。
2. **Status**: 軽量なクエリ状態。クライアントはサーバーリストの ping を要求し、Pumpkin はサーバーのバージョン、プレイヤー数、favicon、MOTD で応答します。
3. **Login**: プレイヤーを認証します。`online_mode` が有効な場合、Pumpkin は暗号化ハンドシェイク（AES-128/CFB8）を実行し、Mojang の Yggdrasil セッションサーバーでプレイヤーのアカウントを検証します。
4. **Config**: モダンな Minecraft（1.20.2+）で導入されました。サーバーはプレイヤーが物理ワールドに参加する前に、機能フラグ、既知のレジストリ、リソースパック、カスタムのサーバーリンクを送信します。
5. **Play**: 主要なゲームプレイ状態。ブロックの破壊、エンティティの移動、戦闘、チャット、チャンクのストリーミングなど、すべてのゲーム内アクションに使用されます。

---

## 接続の表現: `JavaClient` と `Player`

メモリ使用量を最小限に抑え、不要なアロケーションを防ぐため、Pumpkin はプレイ前の接続とアクティブなプレイヤーを明確に分離しています:

### `JavaClient`
- **スコープ**: `Handshake`、`Status`、`Login`、`Config` 状態にまたがって存在します。
- **場所**: `crates/pumpkin/src/net/java/mod.rs`。
- **特徴**:
  - クライアントのプロトコルバージョン、リモートアドレス、暗号化/圧縮の状態などの接続メタデータを含みます。
  - ワールド座標、物理演算、インベントリ、生物エンティティを持ちません。
  - メモリフットプリントが非常に小さいです。

### `Player`
- **スコープ**: `Play` 状態にのみ存在します。
- **場所**: `crates/pumpkin/src/entity/player/`。
- **特徴**:
  - `EntityBase` を実装し、`World` と `Level` 内の生物エンティティを表します。
  - インベントリ画面、体力、空腹度、速度、チャンクビュー購読キューを保持します。
  - ネットワーク送信用の `Arc<JavaClient>` 参照を含みます。

---

## 複数バージョンのサポート（`JavaMinecraftVersion`）

Pumpkin は複数の Minecraft クライアントバージョンをサポートしています。プロトコルの違いは `pumpkin_util::version::JavaMinecraftVersion` を介してきれいに処理されます:

- パケット ID は Minecraft のバージョンによって異なる場合があります。`#[java_packet(ID)]` マクロは `pumpkin-data` と連携して、対象バージョン用の正しい ID を解決します。
- パケットの読み書き時、メソッドは `&JavaMinecraftVersion` 参照を受け取り、特定の Minecraft アップデートで変更されたフィールドを条件付きで含めたり省略したりします。

```rust
if *version <= JavaMinecraftVersion::V_1_7_6 {
    // Read legacy stance coordinate present in early Minecraft versions
    let _stance = bytebuf.get_f64_be()?;
}
```

---

## パケットパイプライン

受信した Java パケットは構造化されたパイプラインを通過します:

1. **長さのフレーミング**: `tokio_util::codec` が VarInt フレーム長をデコードします。
2. **解凍と復号**: 有効な場合、生バッファは AES/CFB8 で復号され、ZLib で解凍されます。
3. **プラグインイベントのインターセプト**: `PacketReceivedEvent` がプラグインマネージャーにディスパッチされます。プラグインはサーバー処理の前にパケットを検査またはキャンセルできます。
4. **ID ディスパッチ**: パケット ID は `crates/pumpkin/src/net/java/mod.rs`（またはそれぞれの状態モジュール）のバージョン固有の定数と照合されます。
5. **処理**: パケット構造体がデシリアライズされ、状態固有のハンドラー関数によって処理されます。
