# Entity Metadata & Synced Data

Minecraft synchronizes persistent entity visual states, animation flags, poses, and properties via **Entity Metadata** (historically called *DataWatchers* in Java Edition and *Actor Data* in Bedrock Edition).

Instead of transmitting full state packets whenever an entity crouches, catches fire, or takes damage, the server broadcasts compact metadata updates to nearby observers.

---

## Edition Comparison

| Feature | Minecraft: Java Edition | Minecraft: Bedrock Edition |
| :--- | :--- | :--- |
| **Packet Name** | `CSetEntityMetadata` (`SET_ENTITY_DATA`) | `CSetActorData` (Packet ID `39`) |
| **Storage Structure** | `TrackedData` list terminating with `0xFF` | `SyncedActorDataList` (`HashMap<u32, MetadataValue>`) |
| **Key Type** | Index (`u8`) mapped to typed `MetaDataType` | Enum keys (`entity_data_key::*`) |
| **Flags** | Bitfield byte (fire, crouching, sprinting, glowing) | Bitfield int64 (`entity_data_flag::*`) |
| **Dynamic Properties** | N/A (baked into tracked indices) | `PropertySyncData` (client/server sync) |
| **Crate Location** | `crates/pumpkin-protocol/src/java/client/play/entity_metadata.rs` | `crates/pumpkin-protocol/src/bedrock/client/set_actor_data.rs` |

---

## 1. Java Edition: `CSetEntityMetadata`

In Java Edition, entity metadata consists of numbered index entries. Each entry defines an index, a `MetaDataType` ID, and the encoded value. The list terminates with a single `0xFF` byte.

### Key Index Hierarchy

Entity metadata follows an object-oriented inheritance model:

1. **Entity (Base)**:
   - `0`: State bitfield (flags: bit `0` = on fire, bit `1` = crouching, bit `3` = sprinting, bit `5` = invisible, bit `6` = glowing).
   - `1`: Air supply (`VarInt`).
   - `2`: Custom name (optional `TextComponent`).
   - `3`: Custom name visible (`bool`).
   - `4`: Silent (`bool`).
   - `5`: No gravity (`bool`).
   - `6`: Pose (`Standing`, `FallFlying`, `Sleeping`, `Swimming`, `SpinAttack`, `Crouching`, `Dying`).
2. **LivingEntity (extends Entity)**:
   - `8`: Hand states (using item, active hand).
   - `9`: Health (`f32`).
   - `10`: Potion effect ambient color.
3. **Player (extends LivingEntity)**:
   - Additional hearts, skin customization bitmask, main hand indicator.

### Sending Metadata Updates in Pumpkin

Pumpkin encodes entity metadata in `pumpkin-protocol`:

This snippet runs inside a function that can propagate `WritingError`. The synchronous broadcast sends the packet to Java clients across the world.

```rust
use pumpkin_data::{packet::CURRENT_MC_VERSION, tracked_data::entity::DATA_CUSTOM_NAME_VISIBLE};
use pumpkin_protocol::{
    VarInt,
    java::client::play::{CSetEntityMetadata, Metadata},
    ser::WritingError,
};

fn show_name(entity_id: i32) -> Result<CSetEntityMetadata, WritingError> {
    let mut data = Vec::new();
    Metadata::new(DATA_CUSTOM_NAME_VISIBLE, true).write(&mut data, &CURRENT_MC_VERSION)?;
    data.push(0xff);
    Ok(CSetEntityMetadata::new(VarInt(entity_id), data.into_boxed_slice()))
}

world.broadcast_packet_all(&show_name(entity.entity_id)?);
```

---

## 2. Bedrock Edition: `CSetActorData`

Bedrock Edition uses `CSetActorData` (`packet(39)`), storing properties in a dictionary mapping `u32` keys to strongly-typed `MetadataValue` variants.

### Key & Flag Constants

Bedrock exposes flags as a 64-bit integer bitfield under `entity_data_key::FLAGS`:

- `entity_data_flag::ON_FIRE` (`0`): Entity is burning.
- `entity_data_flag::SNEAKING` (`1`): Player is sneaking.
- `entity_data_flag::RIDING` (`2`): Entity is mounted on a vehicle.
- `entity_data_flag::SPRINTING` (`3`): Player is sprinting.
- `entity_data_flag::USING_ITEM` (`4`): Player is actively charging a bow, eating food, or using a shield.
- `entity_data_flag::INVISIBLE` (`5`): Entity is invisible.
- `entity_data_flag::INTERESTED` (`26`) marks an interested mob.

### Constructing and Updating Actor Data in Pumpkin

Here `client` is a `BedrockClient`, `air` an `i16`, `name` a `String`, and the runtime ID and tick are `u64` values. This example starts with an empty list. When changing an existing actor, preserve its other flags.

```rust
use pumpkin_protocol::{
    bedrock::client::set_actor_data::{
        CSetActorData, MetadataValue, PropertySyncData, SyncedActorDataList,
        entity_data_flag, entity_data_key,
    },
    codec::var_ulong::VarULong,
};

let mut actor_data = SyncedActorDataList::new();
actor_data.set_actor_flag(entity_data_flag::USING_ITEM, is_using_item);
actor_data.set(entity_data_key::AIR_SUPPLY, MetadataValue::Short(air));
actor_data.set(entity_data_key::NAME, MetadataValue::String(name));

let packet = CSetActorData {
    target_runtime_id: VarULong(entity_id),
    actor_data,
    synced_properties: PropertySyncData::default(),
    tick: VarULong(current_tick),
};
client.try_enqueue_client_packet(&packet);
```

---

## Multi-Version Compatibility

`Metadata::write` resolves the Java tracked index and metadata type for the supplied version. It skips unsupported entries. Bedrock’s `SyncedActorDataList::set` inserts a key and value directly. Choose the matching constants and types for the target protocol.
