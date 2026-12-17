# 新增 Java 版封包

本指南介紹如何在 Pumpkin 中新增 Java 版封包，以及如何序列化、分發和傳送這些封包。

---

## 命名約定

為保持整個程式碼庫中封包定義的一致性，請遵循以下命名約定：

- **客戶端接收封包**（伺服器 → 客戶端）必須以 **`C`** 開頭（例如 `CBlockUpdate`、`CPlayDisconnect`）。
- **伺服器接收封包**（客戶端 → 伺服器）必須以 **`S`** 開頭（例如 `SChatCommand`、`SPlayerPosition`）。
- 如果一個封包存在於多個狀態中，請在封包操作前新增狀態名稱作為字首（例如 `CLoginDisconnect`、`CConfigDisconnect` 和 `CPlayDisconnect`）。

---

## 第 1 步：在 `pumpkin-data` 中查詢封包 ID

`pumpkin-data` 集中維護所有受支持版本的封包 ID。請從中匯入相應的常數。

```rust
// 客戶端接收的遊玩狀態斷開連線封包
use pumpkin_data::packet::clientbound::play::DISCONNECT;

// 伺服器接收的遊玩狀態玩家位置封包
use pumpkin_data::packet::serverbound::play::MOVE_PLAYER_POS;
```

---

## 第 2 步：實現客戶端接收封包

客戶端接收封包由 Pumpkin 傳送給 Minecraft 客戶端。它們實現 `pumpkin-protocol` 中的 `ClientPacket` trait。

### 1. 建立結構檔案
將檔案放在 `crates/pumpkin-protocol/src/java/client/<state>/<packet_name>.rs`（例如 `play/disconnect.rs`）：

```rust
use std::io::Write;
use pumpkin_data::packet::clientbound::play::DISCONNECT;
use pumpkin_macros::java_packet;
use crate::ClientPacket;
use crate::ser::{NetworkWriteExt, WritingError};
use pumpkin_util::text::TextComponent;
use pumpkin_util::version::JavaMinecraftVersion;

/// 在遊玩狀態下向玩家顯示包含訊息的斷開連線介面。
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
        // 使用 NetworkWriteExt 方法序列化欄位
        write.write_component(self.reason, version)
    }
}
```

### 2. 匯出模組
在 `crates/pumpkin-protocol/src/java/client/<state>/mod.rs` 中：

```rust
mod disconnect;
pub use disconnect::*;
```

---

## 第 3 步：實現伺服器接收封包

伺服器接收封包由 Pumpkin 從遊戲客戶端接收。它們實現 `pumpkin-protocol` 中的 `ServerPacket` trait。

### 1. 建立結構檔案
將檔案放在 `crates/pumpkin-protocol/src/java/server/<state>/<packet_name>.rs`（例如 `play/player_position.rs`）：

```rust
use pumpkin_data::packet::serverbound::play::MOVE_PLAYER_POS;
use pumpkin_macros::java_packet;
use crate::ServerPacket;
use crate::ser::{NetworkReadExt, ReadingError};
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

        // 如有必要，處理特定版本的欄位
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

### 2. 匯出模組
在 `crates/pumpkin-protocol/src/java/server/<state>/mod.rs` 中：

```rust
mod player_position;
pub use player_position::*;
```

---

## 第 4 步：網絡編解碼擴充輔助工具

`NetworkWriteExt`、`NetworkReadSliceExt` 和 `NetworkReadExt` 為標準 Minecraft 類型提供了輔助方法：

| 資料類型 | 讀取方法 | 寫入方法 |
| :--- | :--- | :--- |
| **`VarInt`** | `bytebuf.get_var_int()?` | `write.write_var_int(&val)?` |
| **`VarLong`** | `bytebuf.get_var_long()?` | `write.write_var_long(&val)?` |
| **`Box<str>`** | `bytebuf.get_str()?` | `write.write_string(&val)?` |
| **`UUID`** | `bytebuf.get_uuid()?` | `write.write_uuid(&val)?` |
| **`TextComponent`** | `bytebuf.get_component(version)?` | `write.write_component(&val, version)?` |
| **`BlockPos`** | `bytebuf.get_block_pos(version)?` | `write.write_block_pos(&val, version)?` |
| **`NBT`** | `bytebuf.get_nbt(version)?` | `write.write_nbt(val)?` |

---

## 第 5 步：在 `pumpkin-core` 中處理傳入封包

傳入的伺服器接收封包必須在 `crates/pumpkin-core/src/net/java/` 中相應的狀態處理函數里處理。

對於**遊玩狀態**中的封包，開啟 `crates/pumpkin-core/src/net/java/mod.rs` 並更新 `handle_play_packet`：

在[封包事件](../networking)處理完畢後，將此分支加入 `match packet_id`。`version` 為 `CURRENT_MC_VERSION`，`payload` 為事件處理後選定的位元組切片。

```rust
id if id == SPlayerPosition::to_id(version) => {
    let packet = SPlayerPosition::read(&mut payload, &version)?;
    self.handle_position(player, server, &packet);
}
```

在 `crates/pumpkin-core/src/net/java/play/player_position.rs` 中，將行動數據傳給 `Player::apply_client_move`，由伺服器執行常規檢查。

```rust
#[allow(clippy::wildcard_imports)]
use super::*;
use crate::entity::player::ClientMove;

impl JavaClient {
    pub fn handle_position(
        &self,
        player: &Arc<Player>,
        server: &Arc<Server>,
        packet: &SPlayerPosition,
    ) {
        if !player.has_client_loaded() {
            return;
        }
        self.received_movement_this_tick
            .store(true, Ordering::Relaxed);
        player.apply_client_move(
            server,
            ClientMove {
                position: Some(packet.position),
                yaw: None,
                pitch: None,
                head_yaw: None,
                on_ground: packet.collision & FLAG_ON_GROUND != 0,
                horizontal_collision: packet.collision & FLAG_HORIZONTAL_COLLISION != 0,
            },
        );
    }
}
```

---

## 第 6 步：傳送傳出封包

第一個調用向單個 Java 客戶端傳送封包。第二個調用向世界中的其他 Java 客戶端廣播方塊更新。兩者都是同步調用，`state_id` 是 `i32`。

```rust
use crate::net::ClientPlatform;
use pumpkin_protocol::{VarInt, java::client::play::{CBlockUpdate, CPlayDisconnect}};

if let ClientPlatform::Java(client) = player.client.as_ref() {
    let _ = client.try_send_packet(&CPlayDisconnect::new(&reason));
}

world.broadcast_packet_except(
    &[player.gameprofile.id],
    &CBlockUpdate::new(block_pos, VarInt(state_id)),
);
```
