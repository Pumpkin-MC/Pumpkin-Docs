# ネットワーキングとプロトコル

Pumpkin は **Minecraft: Java Edition** と **Minecraft: Bedrock Edition** の両方をサポートする高性能なネットワークスタックを備えています。

プロトコル定義、コーデック、シリアライズ処理のほとんどは [`pumpkin-protocol`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-protocol) クレートにあり、接続処理とゲームプレイパケットのディスパッチは [`pumpkin`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/net) クレートにあります。

> [!NOTE]
> 詳細なガイドは各サブカテゴリで確認できます:
> - **[ネットワーキング入門](/developer/networking/)**
> - **Java Edition**: **[アーキテクチャ](/developer/networking/java/overview)**、**[Java パケットの追加](/developer/networking/java/adding-packets)**、**[認証](/developer/networking/java/authentication)**
> - **Bedrock Edition**: **[アーキテクチャ](/developer/networking/bedrock/overview)**、**[Bedrock パケットの追加](/developer/networking/bedrock/adding-packets)**

---

## 方向とプロトコル用語

- **Serverbound（クライアント → サーバー）**: ゲームクライアントが送信し、Pumpkin が受信するパケット。接頭辞は `S`（例: `SChatMessage`、`SPlayerPosition`）。
- **Clientbound（サーバー → クライアント）**: Pumpkin がゲームクライアントへ送信するパケット。接頭辞は `C`（例: `CPlayDisconnect`、`CBlockUpdate`）。

---

## プロトコル状態

Minecraft Java プロトコルは、5 つの異なる状態を持つ有限状態機械として動作します:

1. **Handshake**: クライアントが接続する際に最初に送信するパケット。プロトコルバージョン、サーバーアドレス、次のターゲット状態（`Status`、`Login`、`Transfer`）を指定します。
2. **Status**: マルチプレイヤーサーバーリスト（MOTD、オンラインプレイヤー数、レイテンシーピング）に使用される軽量なクエリ状態。
3. **Login**: プレイヤーを認証し（Mojang Yggdrasil またはオフラインモード経由）、暗号化（AES-128/CFB8）を設定し、有効であればパケット圧縮を有効にします。
4. **Config**: ゲームプレイ前にクライアント設定、機能のネゴシエーション、リソースパック、サーバーリンクを設定するために、現代の Minecraft バージョンで導入されました。
5. **Play**: エンティティ、ワールドチャンク、インベントリ操作、チャット、移動が処理される主要なゲームプレイ状態。

---

## `pumpkin-protocol` でのパケット定義

`pumpkin-protocol` のパケットは、エディション（`java`、`bedrock`）、方向（`client`、`server`）、状態（`handshake`、`status`、`login`、`config`、`play`）ごとに整理されています。

### 1. Clientbound パケット（`ClientPacket`）

Clientbound パケットを作成するには:

1. `pumpkin-data` からパケット ID 定数を取得します。
2. 構造体に `#[java_packet(PACKET_CONSTANT)]` を付与します。
3. `ClientPacket` を実装し、`NetworkWriteExt` を使用してパケットのフィールドをバイトストリームに書き込みます。

```rust
use std::io::Write;
use pumpkin_data::packet::clientbound::play::DISCONNECT;
use pumpkin_macros::java_packet;
use pumpkin_protocol::ClientPacket;
use pumpkin_protocol::ser::{NetworkWriteExt, WritingError};
use pumpkin_util::text::TextComponent;
use pumpkin_util::version::JavaMinecraftVersion;

/// Disconnects the player while in the Play state.
#[java_packet(DISCONNECT)]
pub struct CPlayDisconnect<'a> {
    pub reason: &'a TextComponent,
}

impl<'a> CPlayDisconnect<'a> {
    pub const fn new(reason: &'a TextComponent) -> Self {
        Self { reason }
    }
}

impl ClientPacket for CPlayDisconnect<'_> {
    fn write_packet_data(
        &self,
        mut write: impl Write,
        version: &JavaMinecraftVersion,
    ) -> Result<(), WritingError> {
        // Write the text component formatted for the target client version
        write.write_component(self.reason, version)
    }
}
```

### 2. Serverbound パケット（`ServerPacket`）

Serverbound パケットを作成するには:

1. `pumpkin-data` からパケット ID 定数を取得します。
2. 構造体に `#[java_packet(PACKET_CONSTANT)]` を付与します。
3. `ServerPacket<'a>` を実装し、`NetworkReadExt` を使用して受信バイトスライスからフィールドを読み取ります。

```rust
use pumpkin_data::packet::serverbound::play::MOVE_PLAYER_POS;
use pumpkin_macros::java_packet;
use pumpkin_protocol::ServerPacket;
use pumpkin_protocol::ser::{NetworkReadExt, ReadingError};
use pumpkin_util::math::vector3::Vector3;
use pumpkin_util::version::JavaMinecraftVersion;

#[java_packet(MOVE_PLAYER_POS)]
pub struct SPlayerPosition {
    pub position: Vector3<f64>,
    pub collision: u8,
}

impl<'a> ServerPacket<'a> for SPlayerPosition {
    fn read(bytebuf: &mut &'a [u8], version: &JavaMinecraftVersion) -> Result<Self, ReadingError> {
        let x = bytebuf.get_f64_be()?;
        let y = bytebuf.get_f64_be()?;
        if *version <= JavaMinecraftVersion::V_1_7_6 {
            let _stance = bytebuf.get_f64_be()?;
        }
        let z = bytebuf.get_f64_be()?;
        let collision = bytebuf.get_u8()?;

        Ok(Self {
            position: Vector3::new(x, y, z),
            collision,
        })
    }
}
```

### 便利なシリアライズヘルパー（`NetworkWriteExt` と `NetworkReadExt`）

Pumpkin は標準的な Minecraft のプリミティブ用にバイトストリームの拡張トレイトを提供します:

- `write_var_int(i32)` / `get_var_int()`: 可変長 32 ビット整数。
- `write_var_long(i64)` / `get_var_long()`: 可変長 64 ビット整数。
- `write_string(&str)` / `get_string()`: VarInt 長のプレフィックスを持つ UTF-8 文字列。
- `write_uuid(&Uuid)` / `get_uuid()`: 128 ビットのプレイヤーまたはエンティティ UUID。
- `write_component(&TextComponent)`: フォーマット済みのチャット/UI テキストをシリアライズします。
- `write_nbt(&NBTTag)` / `get_nbt()`: バイナリ NBT タグをシリアライズ/デシリアライズします。

---

## `pumpkin` でのパケットフローと処理

受信パケットはゲーム状態を変更する前にいくつかの段階を通過します:

1. **フレームデコード**: Tokio の TCP ストリームが VarInt 長プレフィックスをデコードし、暗号化が有効な場合はフレームを復号します。
2. **イベントインターセプト**: 登録されたプラグインに `PacketReceivedEvent` を発行します。キャンセルされた場合、パケットは即座に破棄されます。
3. **バージョン対応ディスパッチ**: クライアントのネゴシエートされたプロトコルバージョンに従って、ワイヤ上のパケット ID をマップします。
4. **状態処理**: 解析されたパケット構造体を対応するハンドラー（例: `handle_play_packet`）にルーティングします。
5. **状態の変更**: プレイヤーセッション、ワールドチャンク、またはエンティティ状態を変更します。

### 1. `Client` と `Player`

Pumpkin はプレイ前の接続とアクティブなプレイヤーを厳密に区別します:

- **`Client`**: `Handshake`、`Status`、`Login`、`Config` 状態の接続を表します。軽量でワールドにリンクされず、物理エンティティを持ちません。`crates/pumpkin/src/net/java/mod.rs` で処理されます。
- **`Player`**: `Play` 状態のアクティブな `World` 内の生物エンティティを表します。インベントリ、体力、速度、チャンク購読キューを保持します。`crates/pumpkin/src/entity/player/` で処理されます。

### 2. パケットディスパッチ（`handle_play_packet`）

`crates/pumpkin/src/net/java/mod.rs` 内で、パケットはバージョン固有のパケット ID に対するマッチングでディスパッチされます:

```rust
pub fn handle_play_packet(
    &self,
    player: &Arc<Player>,
    server: &Arc<Server>,
    packet: &RawPacket,
) -> Result<(), Box<dyn PumpkinError>> {
    let version = self.version.load();

    // Fire plugin event to allow plugins to observe or cancel packets
    let mut event = PacketReceivedEvent::new(player.clone(), packet.id, packet.payload.clone());
    server.plugin_manager.fire_blocking(server, &mut event);
    if event.cancelled {
        return Ok(());
    }

    let mut payload = &event.payload[..];
    match event.packet_id {
        id if id == SConfirmTeleport::to_id(version) => {
            self.handle_confirm_teleport(player, &SConfirmTeleport::read(&mut payload, &version)?);
        }
        id if id == SChatCommand::to_id(version) => {
            let packet = SChatCommand::read(&mut payload, &version)?;
            self.handle_chat_command(player, server, &packet);
        }
        id if id == SPlayerPosition::to_id(version) => {
            let packet = SPlayerPosition::read(&mut payload, &version)?;
            self.handle_player_position(player, &packet);
        }
        _ => {
            trace!("Unhandled play packet id: {:#04x}", event.packet_id);
        }
    }
    Ok(())
}
```

### 3. パケットの送信

クライアントにパケットを送信するには:

```rust
// Directly send to a single player
player.client.send_packet(&CPlayDisconnect::new(&reason));

// Broadcast to nearby players in the world
world.broadcast_packet_except(
    &[player.gameprofile.id],
    &CBlockUpdate::new(block_pos, block_id),
).await;
```

---

## 圧縮と暗号化

- **圧縮**: クライアントが Login 状態を通過すると、`pumpkin.toml` で `compression_threshold` が有効であれば、しきい値を超えるパケットは ZLib/fast 圧縮で圧縮されます。
- **暗号化**: オンラインモードでは、Login 状態での共有シークレット交換直後に 128 ビットの AES/CFB8 暗号化が有効になります。
