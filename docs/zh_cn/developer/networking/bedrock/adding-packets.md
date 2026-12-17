# 添加基岩版数据包

本指南介绍如何在 Pumpkin 中添加基岩版数据包，包括定义数据结构、编解码和处理数据包。

---

## 命名约定

- **客户端接收数据包**（服务器 → 客户端）必须以 **`C`** 开头（例如 `CChunkRadiusUpdated`、`CContainerOpen`）。
- **服务器接收数据包**（客户端 → 服务器）必须以 **`S`** 开头（例如 `SRequestChunkRadius`、`SPlayerAction`）。

---

## 第 1 步：确定数据包 ID

Mojang 为每种基岩版数据包分配固定的整数 ID。你可以查阅官方协议文档或抓包确认这个 ID。

例如：
- `Disconnect` 数据包 ID：`5`
- `RequestChunkRadius` 数据包 ID：`69`

---

## 第 2 步：实现客户端接收数据包

客户端接收数据包实现 `pumpkin_protocol::serial` 中的 `PacketWrite` trait。

### 1. 创建数据包文件
将文件放在 `crates/pumpkin-protocol/src/bedrock/client/<packet_name>.rs`：

```rust
use std::io::{Error, Write};
use pumpkin_macros::packet;
use crate::{codec::var_int::VarInt, serial::PacketWrite};

#[packet(5)]
pub struct CDisconnect {
    pub reason: VarInt,
    pub skip_message: bool,
    pub message: String,
    pub filtered_message: String,
}

impl CDisconnect {
    #[must_use]
    pub const fn new(reason: i32, message: String) -> Self {
        Self {
            reason: VarInt(reason),
            skip_message: message.is_empty(),
            message,
            filtered_message: String::new(),
        }
    }
}

impl PacketWrite for CDisconnect {
    fn write<W: Write>(&self, writer: &mut W) -> Result<(), Error> {
        self.reason.write(writer)?;
        self.skip_message.write(writer)?;
        if !self.skip_message {
            self.message.write(writer)?;
            self.filtered_message.write(writer)?;
        }
        Ok(())
    }
}
```

### 2. 导出模块
在 `crates/pumpkin-protocol/src/bedrock/client/mod.rs` 中：

```rust
pub mod disconnect;
pub use disconnect::*;
```

---

## 第 3 步：实现服务器接收数据包

服务器接收数据包实现 `PacketRead` trait。当字段实现 `PacketRead` 时，Pumpkin 提供过程派生宏 `#[derive(PacketRead)]` 用于自动反序列化。

### 1. 创建数据包文件
将文件放在 `crates/pumpkin-protocol/src/bedrock/server/<packet_name>.rs`：

```rust
use pumpkin_macros::packet;
use crate::{codec::var_int::VarInt, serial::PacketRead};

#[derive(PacketRead, Debug)]
#[packet(69)]
pub struct SRequestChunkRadius {
    pub chunk_radius: VarInt,
    pub max_chunk_radius: u8,
}
```

若需手动解码，请从上方 `derive` 中移除 `PacketRead`，再在同一文件中添加以下实现。

```rust
use std::io::{Error, Read};

impl PacketRead for SRequestChunkRadius {
    fn read<R: Read>(reader: &mut R) -> Result<Self, Error> {
        let chunk_radius = VarInt::read(reader)?;
        let max_chunk_radius = u8::read(reader)?;
        Ok(Self { chunk_radius, max_chunk_radius })
    }
}
```

### 2. 导出模块
在 `crates/pumpkin-protocol/src/bedrock/server/mod.rs` 中：

```rust
pub mod request_chunk_radius;
pub use request_chunk_radius::*;
```

---

## 第 4 步：在 `pumpkin-core` 中分发传入数据包

传入数据包在 `crates/pumpkin-core/src/net/bedrock/mod.rs` (`BedrockClient::handle_play_packet`) 中分发：

```rust
let reader = &mut &packet.payload[..];
match packet.id {
    SRequestChunkRadius::PACKET_ID => {
        let packet = SRequestChunkRadius::read(reader)?;
        self.handle_request_chunk_radius(player, &packet);
    }
    _ => {}
}
```

---

## 第 5 步：实现处理函数

在 `crates/pumpkin-core/src/net/bedrock/play/request_chunk_radius.rs` 中实现处理逻辑：

```rust
#[allow(clippy::wildcard_imports)]
use super::*;

impl BedrockClient {
    pub fn handle_request_chunk_radius(&self, player: &Arc<Player>, packet: &SRequestChunkRadius) {
        let chunk_radius = packet.chunk_radius;
        if chunk_radius.0 < 1 {
            self.try_kick(
                DisconnectReason::Kicked,
                "Cannot have zero or negative view distance!".to_string(),
            );
            return;
        }
        let Some(server) = player.world().server.upgrade() else {
            return;
        };

        let view_distance = chunk_radius.clamp(
            2,
            NonZero::<i32>::from(server.advanced_config.networking.bedrock.view_distance).get(),
        );

        self.try_enqueue_client_packet(&CChunkRadiusUpdated {
            chunk_radius: VarInt(view_distance),
        });

        let old_view_distance = {
            let current_config = player.config.load();
            let old_vd = current_config.view_distance;
            let mut new_config = (**current_config).clone();

            new_config.view_distance =
                NonZero::new(view_distance as u8).unwrap_or(NonZero::<u8>::MIN);
            player.config.store(std::sync::Arc::new(new_config));

            old_vd
        };

        debug!(
            "Player {} updated their render distance: {} -> {}.",
            player.gameprofile.name, old_view_distance, view_distance
        );
        chunker::update_position(player);
    }
}
```

记得在 `crates/pumpkin-core/src/net/bedrock/play/mod.rs` 中注册新模块：

```rust
pub mod request_chunk_radius;
```

---

## 第 6 步：发送传出数据包

向已连接的客户端发送基岩版数据包：

```rust
// 将数据包加入客户端的传出批次队列
self.try_enqueue_client_packet(&CChunkRadiusUpdated {
    chunk_radius: VarInt(view_distance),
});
```

批处理数据包会自动压缩，使用 `0xfe` 分帧，并通过 NetherNet 套接字传输。
