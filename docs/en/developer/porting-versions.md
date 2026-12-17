# Porting to Newer Minecraft Versions

This guide uses the Pumpkin 0.3 port to Minecraft Java Edition 26.4 (protocol 778) as an example. For another release, substitute its version and protocol throughout.

> [!IMPORTANT]
> Port and run [Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) on the target server first. The generator needs matching block, item, entity and packet data.

### Porting Lifecycle at a Glance

| Stage | Responsibility | Primary Crates / Tools |
| :--- | :--- | :--- |
| **1. Port Extractor** | Extract vanilla block states, entities, items, packets, and registries | `Pumpkin-MC/Extractor` |
| **2. Update Datapacks** | Ingest new data packs, tags, recipes, and Bedrock mappings | `assets/datapack/`, `assets/bedrock` |
| **3. Version declarations** | Set the native protocol and data versions | `pumpkin-util`, `tools/pumpkin-codegen` |
| **4. Code Generation** | Regenerate zero-cost Rust data tables and registries | `pumpkin-codegen` -> `pumpkin-data` |
| **5. Compiler Fixes** | Update packet layouts, codecs, and data components | `pumpkin-protocol`, `pumpkin-inventory` |
| **6. Gameplay Logic** | Implement new block behaviors, item mechanics, and mob AI | `crates/pumpkin-core/src/block`, `item`, `entity` |
| **7. Multi-Version QA** | Validate backward compatibility, test suites, and client joins | `cargo test`, `pumpkin-gametest` |

---

## Phase 1. Port the Extractor

[Extractor](./extractor) launches the vanilla server with Mixins and runs Kotlin extractors against its registries. Use JDK 25 for this release.

### 1. Clone or Update the Extractor Repository
```bash
git clone https://github.com/Pumpkin-MC/Extractor
cd Extractor
```

### 2. Update `gradle.properties`
Set the target version and verify that the Mixin dependency supports it.

```properties
minecraft_version=26.4
mixin_version=0.17.5+mixin.0.8.7
```

### 3. Resolve Extractor Compilation Errors
Review changes to the vanilla APIs used in `src/main/kotlin/de/snowii/extractor/extractors/`.
- **`Blocks.kt`**: Extracts block states, hardness, resistance, luminance, and collision box offsets.
- **`Items.kt`**: Extracts item IDs, max stack sizes, and default components.
- **`Entities.kt`**: Extracts entity IDs, dimensions (width, height), and eye heights.
- **`Packets.kt`**: Extracts packet IDs for handshake, status, login, configuration, and play states.
- `non_registry/GameVersion.kt` records the protocol number and data pack format.
- **`non_registry/TrackedData.kt`**: Extracts entity tracked data indices and serializers.
- `MultiNoise.kt` extracts the biome search tree.

### 4. Run the Extractor
Run the Gradle task from the Extractor repository.

```bash
./gradlew extract
```

Once the extraction finishes, all dumped JSON files will be located in `run/pumpkin_extractor_output/`.

### 5. Replace the Old Asset Files in Pumpkin
Check the log for individual extractor failures. Copy the matching outputs from `run/pumpkin_extractor_output/` to `Pumpkin/assets/`, including `game_version.json`, `blocks.json`, `items.json`, `entities.json`, `packets.json` and `tracked_data.json`. Save `en_us.json` as `en_us_java.json`. Update the corresponding world generation fixtures in `assets/tests/` from the `tests/` subdirectory.

---

## Phase 2: Update Assets & Datapacks

### 1. Refresh the Vanilla Datapack

Update `MC_VERSION` in `crates/pumpkin-data/build.rs`. The build script reuses an existing `assets/datapack/data/minecraft/`. When switching versions, move the previous datapack out of the way first. Run `cargo check -p pumpkin-data` to download and extract the target server JAR, or set `PUMPKIN_MINECRAFT_SERVER_JAR` to use a local copy.

```
assets/datapack/
└── data/
    ├── minecraft/
    │   ├── advancement/
    │   ├── chat_type/
    │   ├── damage_type/
    │   ├── dimension_type/
    │   ├── enchantment/
    │   ├── item_modifier/
    │   ├── loot_table/
    │   ├── recipe/
    │   ├── tags/
    │   └── worldgen/
    └── c/
        └── tags/ (Conventional / Common Tags)
```

### 2. Check the Inputs

Verify the data and protocol numbers in `assets/game_version.json`. The registry and tag generators read the datapack, including extra tags copied from `assets/conventional_tags/data/c/`. Entity metadata indices come from `assets/tracked_data.json`.

### 3. Update Bedrock Mappings
If porting Bedrock Edition support simultaneously, update the files in `assets/bedrock/` using the latest mappings from [GeyserMC](https://github.com/GeyserMC/Geyser) and Bedrock Dedicated Server (BDS).

### 4. Decompile Sources for Reverse Engineering (Optional but Recommended)
For unusual changes to world generation or collision shapes, inspect the matching vanilla JAR with a decompiler such as Vineflower.

---

## Phase 3. Set the Native Java Version

### 1. Update `pumpkin-util`

Add the target to `JavaMinecraftVersion` in `crates/pumpkin-util/src/version.rs`. Update `protocol_version`, `from_protocol` and the `Display` implementation. Check all three directions with a unit test in that file.

```rust
#[test]
fn java_26_4_protocol() {
    let version = JavaMinecraftVersion::V_26_4;
    assert_eq!(version.protocol_version(), 778);
    assert_eq!(JavaMinecraftVersion::from_protocol(778), version);
    assert_eq!(version.to_string(), "26.4");
}
```

### 2. Declare Version in `pumpkin-codegen`
In `tools/pumpkin-codegen/src/version.rs`, add the same variant and update `to_field_ident` and `ToTokens`. In `tools/pumpkin-codegen/src/packet.rs`, set the native version.

```rust
const LATEST_VERSION: JavaMinecraftVersion = JavaMinecraftVersion::V_26_4;
```

Update the version entries in `packet.rs`, `registry.rs`, `tag.rs` and `tracked_data.rs` together. The packet generator reads `assets/packets.json`. It sets both `CURRENT_MC_VERSION` and `LOWEST_SUPPORTED_MC_VERSION` to the native version.

---

## Phase 4: Run Code Generation (`pumpkin-codegen`)

Run the generator from the Pumpkin workspace root after refreshing the assets and version declarations.

```bash
cargo run -p pumpkin-codegen
```

### What Gets Regenerated?
`pumpkin-codegen` generates zero-cost Rust data tables into `crates/pumpkin-data/src/generated/`:
- **`block.rs`**: All block IDs, properties, state masks, and collision shapes.
- **`item.rs`**: Items, default components, and tool tiers.
- **`entity_type.rs` & `tracked_data.rs`**: Entity type IDs, default bounding boxes, and metadata serializers.
- **`packet.rs`**: Serverbound and clientbound packet ID constants across protocol states.
- **`recipes.rs`**: All crafting, cooking, and stonecutting recipes parsed from the new datapack.
- **`tag.rs`**: Tag lookups (`#minecraft:mineable/axe`, `#c:iron_ingots`).
- `game_version.rs` contains the game, world, protocol and pack versions.

---

## Phase 5: Resolve Workspace Compilation Errors

After regenerating `pumpkin-data`, the Rust compiler will flag breaking changes across the workspace. Run:

```bash
cargo check --workspace
```

### Common Compiler Breakages & Fixes:

#### 1. Packet ID & Layout Changes (`pumpkin-protocol`)
Mojang frequently adds, moves, or alters packet IDs and payloads:
- Update `crates/pumpkin-protocol/src/java/client/` and `crates/pumpkin-protocol/src/java/server/`.
- Inspect packets like `CLoginSuccess`, `CLogin`, `CRespawn`, and `PlayerSpawnData` for newly added fields (e.g., new game mode flags, dimension attributes, or teleportation IDs).
- For Bedrock Edition, check `CStartGame`, `NetworkItemStack`, and container transaction packets in `crates/pumpkin-protocol/src/bedrock/`.

#### 2. Data Component Changes
If items switched from older NBT structures to new Data Components (or if components were renamed/restructured):
- Update `tools/pumpkin-codegen/src/data_component.rs` and the implementations in `crates/pumpkin-data/src/data_component_impl/`.
- Update serialization and deserialization in `pumpkin-inventory`.

#### 3. Registry Synchronization
During the `Configuration` phase, servers send dynamic registry contents to Java clients. If new registries were added to vanilla Minecraft (e.g., trim materials, banner patterns, instrument sounds):
- Verify `crates/pumpkin-data/src/generated/registry.rs`.
- Ensure `crates/pumpkin-core/src/net/java/login/known_packs.rs` streams all required registry codecs to the client.

---

## Phase 6: Implement Logic for New Blocks, Items & Entities

Once the server compiles, any newly introduced gameplay content must be implemented.

### 1. New Blocks
1. Locate new block identifiers in `pumpkin_data::Block`.
2. Create a behavior module under `crates/pumpkin-core/src/block/blocks/<block_name>.rs` implementing [`BlockBehaviour`](/developer/blocks/adding-blocks):
   ```rust
   use crate::block::{BlockBehaviour, NormalUseArgs, registry::BlockActionResult};
   use pumpkin_macros::pumpkin_block;

   #[pumpkin_block("minecraft:tinted_glass")]
   pub struct TintedGlassBlock;

   impl BlockBehaviour for TintedGlassBlock {
       fn normal_use(&self, _args: NormalUseArgs<'_>) -> BlockActionResult {
           BlockActionResult::Pass
       }
   }
   ```
3. This example shows the default interaction for an existing block. For a new block, change the identifier and type, declare its module in `block/blocks/mod.rs`, then register it in `crates/pumpkin-core/src/block/registry.rs`.

### 2. New Items
1. Locate new item identifiers in `pumpkin_data::item::Item`.
2. If the item has unique right-click or use behavior (e.g., weapons, projectiles, instruments), create an item behavior in `crates/pumpkin-core/src/item/items/<item_name>.rs` implementing [`ItemBehaviour`](/developer/items/adding-items).
3. For spawn eggs, check the generated mapping and `crates/pumpkin-core/src/item/items/spawn_egg.rs`.
4. Register the behavior in `crates/pumpkin-core/src/item/items/mod.rs`.

### 3. New Entities
1. Check `pumpkin_data::entity::EntityType` for new entity IDs.
2. Implement the mob in `crates/pumpkin-core/src/entity/mob/` and reuse the behavior of [`LivingEntity`](/developer/entities/).
3. Check the generated tracked data against `crates/pumpkin-core/src/entity/synched_entity_data.rs`.
4. Assign AI goals and navigation tasks using the [Mob AI & Goals system](/developer/entities/ai-and-mobs).
5. Add the new entity to `from_type` in `crates/pumpkin-core/src/entity/type.rs`.

---

## Phase 7. Verify Client Compatibility

1. Check the generated `packet.rs` and `game_version.rs` against the native protocol. A vanilla Java 26.4 client should connect on protocol 778.
2. For other Java versions, check `crates/pumpkin-core/src/net/java/versions.rs`. A translation plugin must register the additional versions and translate the packets. Verify registry and tag synchronization during login, then check block states, items and entities in play.

---

## Phase 8: Testing & Verification Checklist

Before opening a Pull Request for a version port, complete the following QA checklist:

- [ ] **Automated Tests**:
  ```bash
  cargo test --workspace
  ```
- [ ] **Game Test Suite**:
  ```bash
  cargo test -p pumpkin-gametest
  ```
- [ ] **Strict Linter Rules**:
  ```bash
  cargo clippy --workspace --all-targets -- -D warnings
  ```
- [ ] **Spellcheck**:
  ```bash
  typos
  ```
- [ ] **In-Game Java Client Test**:
  - Connect with the native new Minecraft client version.
  - Test login, world loading, chunk generation, and player movement.
  - Place and break new blocks; verify collision boxes and redstone reactivity.
  - Use and equip new items; test attack speed, durability, and animations.
  - Spawn and fight new entities; test animations, hurt sounds, and drops.
- [ ] **In-Game Older Version Client Test**:
  - If using a translation plugin, connect with an older client it supports.
  - Verify that blocks, items, and entities translate without causing client crashes or desyncs.
- [ ] **In-Game Bedrock Client Test**:
  - Verify that Bedrock clients can authenticate, join, load world chunks, and view custom items.
