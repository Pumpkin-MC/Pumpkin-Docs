# 添加 Java 版数据包

本指南介绍如何在 Pumpkin 中添加 Java 版数据包，以及如何序列化、分发和发送这些数据包。

---

## 命名约定

为保持整个代码库中数据包定义的一致性，请遵循以下命名约定：

- **客户端接收数据包**（服务器 → 客户端）必须以 **`C`** 开头（例如 `CBlockUpdate`、`CPlayDisconnect`）。
- **服务器接收数据包**（客户端 → 服务器）必须以 **`S`** 开头（例如 `SChatCommand`、`SPlayerPosition`）。
- 如果一个数据包存在于多个状态中，请在数据包操作前添加状态名称作为前缀（例如 `CLoginDisconnect`、`CConfigDisconnect` 和 `CPlayDisconnect`）。

---

## 第 1 步：在 `pumpkin-data` 中查找数据包 ID

`pumpkin-data` 集中维护所有受支持版本的数据包 ID。请从中导入相应的常量。

```rust
// 客户端接收的游玩状态断开连接数据包
use pumpkin_data::packet::clientbound::play::DISCONNECT;

// 服务器接收的游玩状态玩家位置数据包
use pumpkin_data::packet::serverbound::play::MOVE_PLAYER_POS;
```

---

## 第 2 步：实现客户端接收数据包

客户端接收数据包由 Pumpkin 发送给 Minecraft 客户端。它们实现 `pumpkin-protocol` 中的 `ClientPacket` trait。

### 1. 创建结构体文件
将文件放在 `crates/pumpkin-protocol/src/java/client/<state>/<packet_name>.rs`（例如 `play/disconnect.rs`）：

```rust
use std::io::Write;
use pumpkin_data::packet::clientbound::play::DISCONNECT;
use pumpkin_macros::java_packet;
use crate::ClientPacket;
use crate::ser::{NetworkWriteExt, WritingError};
use pumpkin_util::text::TextComponent;
use pumpkin_util::version::JavaMinecraftVersion;

/// 在游玩状态下向玩家显示包含消息的断开连接界面。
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
        // 使用 NetworkWriteExt 方法序列化字段
        write.write_component(self.reason, version)
    }
}
```

### 2. 导出模块
在 `crates/pumpkin-protocol/src/java/client/<state>/mod.rs` 中：

```rust
mod disconnect;
pub use disconnect::*;
```

---

## 第 3 步：实现服务器接收数据包

服务器接收数据包由 Pumpkin 从游戏客户端接收。它们实现 `pumpkin-protocol` 中的 `ServerPacket` trait。

### 1. 创建结构体文件
将文件放在 `crates/pumpkin-protocol/src/java/server/<state>/<packet_name>.rs`（例如 `play/player_position.rs`）：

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

        // 如有必要，处理特定版本的字段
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

### 2. 导出模块
在 `crates/pumpkin-protocol/src/java/server/<state>/mod.rs` 中：

```rust
mod player_position;
pub use player_position::*;
```

---

## 第 4 步：网络编解码扩展辅助工具

`NetworkWriteExt`、`NetworkReadSliceExt` 和 `NetworkReadExt` 为标准 Minecraft 类型提供了辅助方法：

| 数据类型 | 读取方法 | 写入方法 |
| :--- | :--- | :--- |
| **`VarInt`** | `bytebuf.get_var_int()?` | `write.write_var_int(&val)?` |
| **`VarLong`** | `bytebuf.get_var_long()?` | `write.write_var_long(&val)?` |
| **`Box<str>`** | `bytebuf.get_str()?` | `write.write_string(&val)?` |
| **`UUID`** | `bytebuf.get_uuid()?` | `write.write_uuid(&val)?` |
| **`TextComponent`** | `bytebuf.get_component(version)?` | `write.write_component(&val, version)?` |
| **`BlockPos`** | `bytebuf.get_block_pos(version)?` | `write.write_block_pos(&val, version)?` |
| **`NBT`** | `bytebuf.get_nbt(version)?` | `write.write_nbt(val)?` |

---

## 第 5 步：在 `pumpkin-core` 中处理传入数据包

传入的服务器接收数据包必须在 `crates/pumpkin-core/src/net/java/` 中相应的状态处理函数里处理。

对于**游玩状态**中的数据包，打开 `crates/pumpkin-core/src/net/java/mod.rs` 并更新 `handle_play_packet`：

在[数据包事件](../networking)处理完毕后，将此分支加入 `match packet_id`。`version` 为 `CURRENT_MC_VERSION`，`payload` 为事件处理后选定的字节切片。

```rust
id if id == SPlayerPosition::to_id(version) => {
    let packet = SPlayerPosition::read(&mut payload, &version)?;
    self.handle_position(player, server, &packet);
}
```

在 `crates/pumpkin-core/src/net/java/play/player_position.rs` 中，将移动数据传给 `Player::apply_client_move`，由服务器执行常规检查。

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

## 第 6 步：发送传出数据包

第一个调用向单个 Java 客户端发送数据包。第二个调用向世界中的其他 Java 客户端广播方块更新。两者都是同步调用，`state_id` 是 `i32`。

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
