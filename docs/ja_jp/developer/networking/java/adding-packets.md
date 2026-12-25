# Java Edition パケットの追加

このガイドでは、Pumpkin で新しい Java Edition パケットを実装、シリアライズ、ディスパッチ、送信する手順を説明します。

---

## 命名規則

パケット定義をコードベース全体で統一するため、以下の命名規則に従ってください:

- **Clientbound パケット**（サーバー → クライアント）は **`C`** で始まる必要があります（例: `CBlockUpdate`、`CPlayDisconnect`）。
- **Serverbound パケット**（クライアント → サーバー）は **`S`** で始まる必要があります（例: `SChatCommand`、`SPlayerPosition`）。
- パケットが複数の状態に存在する場合は、パケットのアクションの前に状態名を付けます（例: `CLoginDisconnect`、`CConfigDisconnect`、`CPlayDisconnect`）。

---

## ステップ 1: `pumpkin-data` でパケット ID を探す

サポートされているすべての Minecraft バージョンのパケット ID は `pumpkin-data` で管理されています。対応する定数をインポートします:

```rust
// Clientbound Play state disconnect
use pumpkin_data::packet::clientbound::play::DISCONNECT;

// Serverbound Play state player position
use pumpkin_data::packet::serverbound::play::MOVE_PLAYER_POS;
```

---

## ステップ 2: Clientbound パケットの実装

Clientbound パケットは Pumpkin から Minecraft クライアントへ送信されます。`pumpkin-protocol` の `ClientPacket` トレイトを実装します。

### 1. 構造体ファイルの作成
ファイルを `crates/pumpkin-protocol/src/java/client/<state>/<packet_name>.rs` に配置します（例: `play/disconnect.rs`）:

```rust
use std::io::Write;
use pumpkin_data::packet::clientbound::play::DISCONNECT;
use pumpkin_macros::java_packet;
use pumpkin_protocol::ClientPacket;
use pumpkin_protocol::ser::{NetworkWriteExt, WritingError};
use pumpkin_util::text::TextComponent;
use pumpkin_util::version::JavaMinecraftVersion;

/// Displays a disconnect screen with a message to the player in Play state.
#[java_packet(DISCONNECT)]
pub struct CPlayDisconnect<'a> {
    pub reason: &'a TextComponent,
}

impl<'a> CPlayDisconnect<'a> {
    #[must_use]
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
        // Use NetworkWriteExt methods to serialize fields
        write.write_component(self.reason, version)
    }
}
```

### 2. モジュールのエクスポート
`crates/pumpkin-protocol/src/java/client/<state>/mod.rs`:

```rust
mod disconnect;
pub use disconnect::*;
```

---

## ステップ 3: Serverbound パケットの実装

Serverbound パケットはゲームクライアントから Pumpkin が受信します。`pumpkin-protocol` の `ServerPacket` トレイトを実装します。

### 1. 構造体ファイルの作成
ファイルを `crates/pumpkin-protocol/src/java/server/<state>/<packet_name>.rs` に配置します（例: `play/player_position.rs`）:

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
        
        // Handle version-specific fields if necessary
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

### 2. モジュールのエクスポート
`crates/pumpkin-protocol/src/java/server/<state>/mod.rs`:

```rust
mod player_position;
pub use player_position::*;
```

---

## ステップ 4: ネットワークコーデックの拡張ヘルパー

`NetworkWriteExt` と `NetworkReadExt` は標準的な Minecraft の型向けのヘルパーメソッドを提供します:

| データ型 | 読み込みメソッド | 書き込みメソッド |
| :--- | :--- | :--- |
| **`VarInt`** | `bytebuf.get_var_int()?` | `write.write_var_int(val)?` |
| **`VarLong`** | `bytebuf.get_var_long()?` | `write.write_var_long(val)?` |
| **`String`** | `bytebuf.get_string()?` | `write.write_string(val)?` |
| **`UUID`** | `bytebuf.get_uuid()?` | `write.write_uuid(&val)?` |
| **`TextComponent`** | `bytebuf.get_component()?` | `write.write_component(val, version)?` |
| **`Position`** | `bytebuf.get_block_pos()?` | `write.write_block_pos(val)?` |
| **`NBT`** | `bytebuf.get_nbt()?` | `write.write_nbt(&val)?` |

---

## ステップ 5: `pumpkin` での受信パケットの処理

受信した serverbound パケットは `crates/pumpkin/src/net/java/` の適切な状態ハンドラーで処理する必要があります。

**Play 状態**のパケットは、`crates/pumpkin/src/net/java/mod.rs` を開いて `handle_play_packet` を更新します:

```rust
// In crates/pumpkin/src/net/java/mod.rs
pub fn handle_play_packet(
    &self,
    player: &Arc<Player>,
    server: &Arc<Server>,
    packet: &RawPacket,
) -> Result<(), Box<dyn PumpkinError>> {
    let version = self.version.load();
    let mut payload = &packet.payload[..];

    match packet.id {
        // Match against version-specific packet ID
        id if id == SPlayerPosition::to_id(version) => {
            let packet = SPlayerPosition::read(&mut payload, &version)?;
            self.handle_player_position(player, &packet);
        }
        _ => {}
    }
    Ok(())
}
```

次に、ハンドラー関数を実装します:

```rust
impl JavaClient {
    pub fn handle_player_position(&self, player: &Arc<Player>, packet: &SPlayerPosition) {
        // Validate coordinates, update player position, check collisions
        player.set_position(packet.position);
    }
}
```

---

## ステップ 6: 発信パケットの送信

プレイヤーに clientbound パケットを送信するには:

```rust
// 1. Send directly to a player's connection
player.client.send_packet(&CPlayDisconnect::new(&reason));

// 2. Broadcast to all players watching a chunk
world.broadcast_packet_except(
    &[player.gameprofile.id],
    &CBlockUpdate::new(block_pos, block_id),
).await;
```
