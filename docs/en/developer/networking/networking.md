# Networking & Protocol

Pumpkin includes a high-performance network stack supporting both **Minecraft: Java Edition** and **Minecraft: Bedrock Edition**.

Most protocol definitions, codecs, and serialization logic reside in the [`pumpkin-protocol`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-protocol) crate, while connection handling and gameplay packet dispatching reside in the [`pumpkin-core`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net) crate.

> [!NOTE]
> Detailed guides are available in the dedicated subcategories:
> - **[Networking Introduction](/developer/networking/)**
> - **Java Edition**: **[Architecture](/developer/networking/java/overview)**, **[Adding a Java Packet](/developer/networking/java/adding-packets)**, and **[Authentication](/developer/networking/java/authentication)**
> - **Bedrock Edition**: **[Architecture](/developer/networking/bedrock/overview)** and **[Adding a Bedrock Packet](/developer/networking/bedrock/adding-packets)**

---

## Direction & Protocol Terminology

- **Serverbound (Client → Server)**: Packets sent by the game client and received by Pumpkin. Prefixed with `S` (e.g., `SChatMessage`, `SPlayerPosition`).
- **Clientbound (Server → Client)**: Packets sent by Pumpkin to the game client. Prefixed with `C` (e.g., `CPlayDisconnect`, `CBlockUpdate`).

---

## Protocol States

The Minecraft Java protocol operates as a finite state machine with five distinct states:

1. **Handshake**: The initial packet sent when a client connects. It specifies the protocol version, server address, and the target next state (`Status`, `Login`, or `Transfer`).
2. **Status**: Lightweight query state used for the multiplayer server list (MOTD, online player count, latency ping).
3. **Login**: Authenticates the player (via Mojang Yggdrasil or offline mode), sets up encryption (AES-128/CFB8), and activates packet compression if enabled.
4. **Config**: Introduced in modern Minecraft versions to configure client settings, negotiation of features, resource packs, and server links prior to gameplay.
5. **Play**: The primary gameplay state where entities, world chunks, inventory interactions, chat, and movement are processed.

---

## Defining Packets in `pumpkin-protocol`

Packets in `pumpkin-protocol` are organized by edition (`java`, `bedrock`), direction (`client`, `server`), and state (`handshake`, `status`, `login`, `config`, `play`).

### 1. Clientbound Packets (`ClientPacket`)

To create a clientbound packet:

1. Retrieve the packet ID constant from `pumpkin-data`.
2. Annotate the struct with `#[java_packet(PACKET_CONSTANT)]`.
3. Implement `ClientPacket`, writing the packet fields into the byte stream using `NetworkWriteExt`.

```rust
use std::io::Write;
use pumpkin_data::packet::clientbound::play::DISCONNECT;
use pumpkin_macros::java_packet;
use crate::ClientPacket;
use crate::ser::{NetworkWriteExt, WritingError};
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

### 2. Serverbound Packets (`ServerPacket`)

To create a serverbound packet:

1. Retrieve the packet ID constant from `pumpkin-data`.
2. Annotate the struct with `#[java_packet(PACKET_CONSTANT)]`.
3. Implement `ServerPacket<'a>`, reading fields from the incoming byte slice with `NetworkReadExt`.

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

### Useful Serialization Helpers (`NetworkWriteExt` & `NetworkReadExt`)

Pumpkin provides extension traits on byte streams for standard Minecraft primitives:

- `write_var_int(&VarInt)` / `get_var_int()`: Variable-length 32-bit integers.
- `write_var_long(&VarLong)` / `get_var_long()`: Variable-length 64-bit integers.
- `write_string(&str)` / `get_str()`: UTF-8 string prefixed with a VarInt length.
- `write_uuid(&Uuid)` / `get_uuid()`: 128-bit player or entity UUID.
- `write_component(&TextComponent, version)`: Serializes formatted chat/UI text.
- `write_nbt(NbtTag)` / `get_nbt(version)`: Serializes/deserializes binary NBT tags.

---

## Packet Flow & Handling in `pumpkin-core`

Incoming packets pass through several stages before modifying game state:

1. **Frame Decoding**: The Tokio TCP stream decodes the VarInt length prefix and decrypts the frame if encryption is enabled.
2. **Event Interception**: Emits `PacketReceivedEvent` to registered plugins. If cancelled, the packet is immediately dropped.
3. **Packet IDs** are matched against `CURRENT_MC_VERSION` in Java Play. A plugin that registers another client version must translate its packets before dispatch.
4. **State Handling**: Routes the parsed packet struct to its corresponding handler (e.g., `handle_play_packet`).
5. **State Mutation**: Mutates player session, world chunks, or entity states.

### 1. `PendingConnection` vs `Player`

Pumpkin maintains a strict distinction between pre-play connections and active players:

- **`PendingConnection`** handles the handshake, status, login and configuration states in `crates/pumpkin-core/src/net/java/pending.rs`.
- **`Player`**: Represents a living entity in an active `World` during the `Play` state. Holds inventory, health, velocity, and chunk subscription queues. Handled in `crates/pumpkin-core/src/entity/player.rs`.

### 2. Packet Dispatching (`handle_play_packet`)

This excerpt from `JavaClient::handle_play_packet` in `crates/pumpkin-core/src/net/java/mod.rs` shows two match arms. `fire_blocking` consumes the event. Read the returned event’s ID, payload and cancellation flag.

```rust
pub fn handle_play_packet(
    &self,
    player: &Arc<Player>,
    server: &Arc<Server>,
    packet: &RawPacket,
) -> Result<(), Box<dyn PumpkinError>> {
    use crate::plugin::server::packet::PacketReceivedEvent;

    let version = CURRENT_MC_VERSION;
    let event_payload;
    let (packet_id, mut payload) = if server.plugin_manager.has_handlers::<PacketReceivedEvent>() {
        let event = PacketReceivedEvent::new(player.clone(), packet.id, packet.payload.clone());
        let event = server.plugin_manager.fire_blocking(server, event);
        if event.cancelled {
            return Ok(());
        }
        event_payload = event.payload;
        (event.packet_id, &event_payload[..])
    } else {
        (packet.id, &packet.payload[..])
    };

    match packet_id {
        id if id == SConfirmTeleport::to_id(version) => {
            self.handle_confirm_teleport(player, &SConfirmTeleport::read(&mut payload, &version)?);
        }
        id if id == SPlayerPosition::to_id(version) => {
            let packet = SPlayerPosition::read(&mut payload, &version)?;
            self.handle_position(player, server, &packet);
        }
        _ => {}
    }
    Ok(())
}
```

### 3. Sending Packets

Use `JavaClient::try_send_packet` for a single Java client. The second example broadcasts a block update to other Java clients in the world. Both calls are synchronous. Here `state_id` is an `i32`.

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

---

## Compression & Encryption

- **Compression**: Once a client passes the Login state, if `[networking.java.compression]` (`enabled`, `threshold`) is enabled in `pumpkin.toml`, packets exceeding the threshold size are compressed using ZLib/fast compression.
- **Encryption**: In online mode, 128-bit AES/CFB8 encryption is activated immediately after shared secret exchange in the Login state.
