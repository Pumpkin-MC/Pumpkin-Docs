# Vanilla Data Extractor

[Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) starts a vanilla Minecraft server with Mixins. Its Kotlin extractors read live registries and write JSON. For Pumpkin 0.3, use Minecraft Java Edition 26.4 and JDK 25.

These JSON dumps are consumed by [`pumpkin-codegen`](/developer/codegen) to generate strongly-typed Rust code in `pumpkin-data`.

---

## Datapacks vs. Extractor: Our Data Philosophy

Before creating a new extractor, it is crucial to understand Pumpkin's data hierarchy:

> [!IMPORTANT]
> **We preferably use vanilla datapacks whenever possible.**
> If vanilla Minecraft already exposes a registry or system through official datapack JSON files, we consume the datapack directly rather than writing custom extractor code.

### When to Use Datapacks vs. When to Use the Extractor

| Source | When to Use | Examples |
| :--- | :--- | :--- |
| **Vanilla Datapacks** *(Preferred)* | Any data officially serialized as JSON by Mojang in `data/minecraft/`. | Recipes, tags (`blocks`, `items`, `fluids`), biomes, dimension types, damage types, trim materials, worldgen noise parameters. |
| **Extractor** | Runtime data missing from the datapack. | Block collision shapes and hardness, packet IDs, tracked entity data and flower pot conversions. |

---

## Extractor Architecture

The `extract` Gradle task runs `de.snowii.extractor.launch.Launch` in the `run/` directory.

- `ServerStartedMixin.java` calls `Extractor().run(server)` when the server starts. The loop in `src/main/kotlin/de/snowii/extractor/Extractor.kt` runs each extractor, then stops the server.
- **Extractor Interface**: Every data extractor implements the `Extractor.Extractor` interface:
  ```kotlin
  interface Extractor {
      fun fileName(): String

      @Throws(Exception::class)
      fun extract(server: MinecraftServer): JsonElement

      // Returns true if output belongs in tests/ rather than the root output folder
      fun isTest(): Boolean = false
  }
  ```
- **Output Directory**: JSON files are saved to `pumpkin_extractor_output/` encoded in UTF-8 without HTML escaping.

---

## How to Add a New Extractor

Follow this step-by-step workflow when you need to extract new hardcoded vanilla mechanics:

### Step 1: Verify the Data Cannot Be Sourced from Datapacks
Inspect the official Minecraft client/server JAR or Mojang's data reports:
- Check `data/minecraft/` for existing registries, tags, or JSON definitions.
- If the data is already in the datapack, read it from `Pumpkin/assets/datapack/data/minecraft/` in the generator. The `pumpkin-data` build script creates this directory.

### Step 2: Create the Extractor Class
If the data is hardcoded in Java methods, create a new Kotlin class in:
```text
src/main/kotlin/de/snowii/extractor/extractors/ItemIds.kt
```

This example extracts the numeric registry ID of each item. `Items.kt` already includes these IDs in `items.json`, so reuse that file in production.

```kotlin
package de.snowii.extractor.extractors

import com.google.gson.JsonElement
import com.google.gson.JsonObject
import de.snowii.extractor.Extractor
import net.minecraft.core.registries.Registries
import net.minecraft.server.MinecraftServer

class ItemIds : Extractor.Extractor {
    override fun fileName(): String = "item_ids.json"

    override fun extract(server: MinecraftServer): JsonElement {
        val items = server.registryAccess().lookupOrThrow(Registries.ITEM)
        val ids = JsonObject()
        items.listElements().forEach { holder ->
            ids.addProperty(holder.key().identifier().toString(), items.getId(holder.value()))
        }
        return ids
    }
}
```

### Step 3: Register the Extractor
Open `src/main/kotlin/de/snowii/extractor/Extractor.kt` and add an instance of your class to the `extractors` array:

```kotlin
val extractors = arrayOf(
    // ... existing extractors ...
    Entities(),
    Items(),
    ItemIds(), // [!code ++]
    DataComponent(),
    Blocks(),
)
```

### Step 4: Run the Extractor
Execute the headless server task in the Extractor repository:

```bash
./gradlew extract
```

Once the extraction finishes, locate your new JSON file in:
```text
run/pumpkin_extractor_output/item_ids.json
```

### Step 5: Integrate with `pumpkin-codegen`
1. Move the generated JSON file into Pumpkin:
   ```bash
   cp run/pumpkin_extractor_output/item_ids.json ../Pumpkin/assets/
   cd ../Pumpkin
   ```
2. In the `Pumpkin` repository, open `tools/pumpkin-codegen`:
   - Create a parser for `item_ids.json`.
   - Write a code generation template to produce the corresponding Rust structs or static lookup tables in `crates/pumpkin-data`.
3. Run code generation:
   ```bash
   cargo run -p pumpkin-codegen
   ```
4. Verify that `pumpkin-data` compiles and passes all unit tests:
   ```bash
   cargo test -p pumpkin-data
   ```

---

## Best Practices for Extractor Contributions

- **Sort Keys Deterministically**: When generating JSON objects or lists, sort entries by numeric registry ID or alphabetically by identifier (`minecraft:stone`, `minecraft:dirt`). This prevents noisy git diffs when re-running extraction across updates.
- **Prefer Standard Types**: Use vanilla identifiers (`net.minecraft.resources.Identifier`) as string keys instead of arbitrary integers where possible.
- **Access Wideners**: If private vanilla fields or methods need to be accessed, declare an access widener in `src/main/resources/extractor.accesswidener` rather than resorting to brittle runtime reflection.
