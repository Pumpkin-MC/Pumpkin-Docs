# Code Generation (`pumpkin-codegen`)

Minecraft is a massive game with thousands of block states, items, packet IDs, sound events, recipes, and biome parameters. These registries frequently change between Minecraft updates.

To maintain 100% fidelity without manually maintaining tens of thousands of error-prone constants, Pumpkin utilizes an automated code generation tool: [`tools/pumpkin-codegen`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/tools/pumpkin-codegen).

---

## Purpose & Workflow

In Pumpkin 0.3, `pumpkin-codegen` reads extracted JSON and vanilla datapacks. It writes Rust tables to `crates/pumpkin-data/src/generated/` and generates selected interfaces for `pumpkin:plugin@0.2.0`.

The pipeline operates in three distinct stages:
1. Read JSON assets from `assets/` and the vanilla datapack from `assets/datapack/`.
2. Normalize block states, compute bitsets and build lookup tables.
3. **Emission**: Emits compiled Rust constants and structs into [`crates/pumpkin-data/src/generated`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-data/src/generated).

---

## Generated Datasets

The generated files include the following datasets.

| Category | Description | Generated Source |
| :--- | :--- | :--- |
| **Packets** | Serverbound and clientbound IDs for the native Java 26.4 protocol. | `packet.rs` |
| **Blocks** | Block definitions, default states, state properties (facing, powered, waterlogged, etc.), and block collision boxes. | `block.rs` |
| **Items** | Item definitions, stack sizes, durability, data components, food properties, and equipment slots. | `item.rs` |
| **Registries** | Dynamic registries for biomes, dimensions, chat types, damage types, trim materials, and banner patterns. | `registry.rs` |
| **Biomes & Noise** | Climate parameters, noise router configurations, 3D noise settings, and surface rules. | `biome.rs`, `noise_router.rs` |
| **Entities** | Entity types, default bounding boxes, attributes, and tracked entity metadata schemas. | `entity_type.rs`, `tracked_data.rs` |
| **Recipes & Crafting** | Shaped, shapeless, smelting, blasting, smoking, and stonecutting recipes. | `recipes.rs` |
| **Tags** | Block tags, item tags, fluid tags, and entity type tags (e.g., `#minecraft:mineable/pickaxe`). | `tag.rs` |
| **Enchantments & Potions** | Enchantment definitions, potion effects, and brewing stand recipes. | `enchantments.rs`, `potion.rs` |
| **Translations** | Official localization keys for chat messages and item names. | `translation.rs` |
| **Plugin WIT** | Generated interfaces for packets, entities and other registries. | `crates/pumpkin-plugin-wit/v0.2/` |

---

## Running Code Generation

To run the code generator locally:

```bash
# Navigate to the workspace root
cd Pumpkin

# Run the codegen tool
cargo run -p pumpkin-codegen
```

To regenerate only the packet and registry tables, pass their file stems. Run the WIT generator separately because the `wit` filter takes precedence over Rust file filters.

```bash
cargo run -p pumpkin-codegen -- packet registry
cargo run -p pumpkin-codegen -- wit
```

### When Should You Run Codegen?

- **Upgrading to a New Minecraft Version**: When porting Pumpkin to a new minor or major Minecraft release.
- **Protocol updates** require regenerating packet IDs after changing `assets/packets.json`.
- When changing WIT generation in `tools/pumpkin-codegen/src/wit/v0_2/`, rerun the generator. It writes the `pumpkin:plugin@0.2.0` interfaces to `crates/pumpkin-plugin-wit/v0.2/`.

---

## Data Sources

`pumpkin-codegen` reads data from several primary sources:

1. [Extractor](./extractor) provides `blocks.json`, `items.json`, `packets.json` and other runtime data.
2. `crates/pumpkin-data/build.rs` extracts vanilla data into `assets/datapack/` when missing. Set `PUMPKIN_MINECRAFT_SERVER_JAR` to use a local Minecraft 26.4 server JAR.
3. `assets/conventional_tags/data/c/` supplies additional tags in the `c` namespace.
