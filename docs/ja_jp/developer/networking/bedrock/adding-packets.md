# Bedrock Edition パケットの追加

このガイドでは、Pumpkin で新しい Minecraft: Bedrock Edition パケットを実装、エンコード、デコード、処理する方法を説明します。

---

## 命名規則

- **Clientbound パケット**（サーバー → クライアント）は **`C`** で始まる必要があります（例: `CChunkRadiusUpdated`、`CContainerOpen`）。
- **Serverbound パケット**（クライアント → サーバー）は **`S`** で始まる必要があります（例: `SRequestChunkRadius`、`SPlayerAction`）。

---

## ステップ 1: パケット ID の特定

Bedrock プロトコルでは、パケット ID は Mojang によって割り当てられた固定の整数定数です。公式のプロトコルドキュメントまたはネットワークパケットトレースから数値 ID を確認してください。

例:
- `Disconnect` パケット ID: `5`
- `RequestChunkRadius` パケット ID: `69`

---

## ステップ 2: Clientbound パケットの実装

Clientbound パケットは `pumpkin-protocol::serial` の `PacketWrite` トレイトを実装します。

### 1. パケットファイルの作成
ファイルを `crates/pumpkin-protocol/src/bedrock/client/<packet_name>.rs` に配置します:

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

### 2. モジュールのエクスポート
`crates/pumpkin-protocol/src/bedrock/client/mod.rs`:

```rust
pub mod disconnect;
pub use disconnect::*;
```

---

## ステップ 3: Serverbound パケットの実装

Serverbound パケットは `PacketRead` トレイトを実装します。Pumpkin は、フィールドが `PacketRead` を実装している場合に自動でデシリアライズするための手続き型 derive マクロ `#[derive(PacketRead)]` を提供しています。

### 1. パケットファイルの作成
ファイルを `crates/pumpkin-protocol/src/bedrock/server/<packet_name>.rs` に配置します:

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

パケットにカスタムの解析ロジックが必要な場合は、`PacketRead` を手動で実装します:

```rust
use std::io::{Error, Read};
use crate::serial::PacketRead;

impl PacketRead for SMyCustomPacket {
    fn read<R: Read>(reader: &mut R) -> Result<Self, Error> {
        let chunk_radius = VarInt::read(reader)?;
        let max_chunk_radius = u8::read(reader)?;
        Ok(Self { chunk_radius, max_chunk_radius })
    }
}
```

### 2. モジュールのエクスポート
`crates/pumpkin-protocol/src/bedrock/server/mod.rs`:

```rust
pub mod request_chunk_radius;
pub use request_chunk_radius::*;
```

---

## ステップ 4: `pumpkin` での受信パケットのディスパッチ

受信パケットは `crates/pumpkin/src/net/bedrock/mod.rs` でディスパッチされます:

```rust
// Inside BedrockClient::handle_game_packet
match packet.id {
    SRequestChunkRadius::PACKET_ID => {
        let packet = SRequestChunkRadius::read(reader)?;
        self.handle_request_chunk_radius(player, &packet);
    }
    _ => {}
}
```

---

## ステップ 5: ハンドラー関数の実装

ハンドラーのロジックを `crates/pumpkin/src/net/bedrock/play/<packet_name>.rs` に実装します:

```rust
use super::*;
use pumpkin_protocol::bedrock::server::request_chunk_radius::SRequestChunkRadius;

impl BedrockClient {
    pub fn handle_request_chunk_radius(&self, player: &Arc<Player>, packet: &SRequestChunkRadius) {
        let requested_radius = packet.chunk_radius.0;
        
        // Clamp view distance within server configuration limits
        let clamped = requested_radius.clamp(2, 16);

        // Notify client that view radius was accepted
        self.try_enqueue_client_packet(&CChunkRadiusUpdated {
            chunk_radius: VarInt(clamped),
        });
    }
}
```

新しいモジュールを `crates/pumpkin/src/net/bedrock/play/mod.rs` に登録するのを忘れないでください:

```rust
pub mod request_chunk_radius;
```

---

## ステップ 6: 発信パケットの送信

接続中のクライアントに Bedrock パケットを送信するには:

```rust
// Enqueues the packet into the client's outgoing batch queue
self.try_enqueue_client_packet(&CChunkRadiusUpdated {
    chunk_radius: VarInt(view_distance),
});
```

バッチ化されたパケットは自動的に圧縮され、`0xfe` でフレーミングされ、NetherNet ソケット経由で送信されます。
