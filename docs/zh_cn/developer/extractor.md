# 原版数据提取器

[Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) 使用 Mixin 启动原版 Minecraft 服务器，通过 Kotlin 提取器读取运行中的注册表并输出 JSON。Pumpkin 0.3 对应 Minecraft Java 版 26.4 和 JDK 25。

[`pumpkin-codegen`](/zh_cn/developer/codegen) 会读取这些 JSON 转储，在 `pumpkin-data` 中生成强类型 Rust 代码。

---

## 数据包与提取器：我们的数据理念

编写新的提取器前，先了解 Pumpkin 如何组织数据：

> [!IMPORTANT] 重要
> **只要条件允许，我们就优先使用原版数据包。**
> 如果原版 Minecraft 已经通过官方数据包 JSON 文件公开了某个注册表或系统，我们就直接使用该数据包，而不是编写自定义提取器代码。

### 何时使用数据包，何时使用提取器

| 来源 | 使用时机 | 示例 |
| :--- | :--- | :--- |
| **原版数据包** *（首选）* | Mojang 在 `data/minecraft/` 中正式序列化为 JSON 的任何数据。 | 配方、标签（`blocks`、`items`、`fluids`）、生物群系、维度类型、伤害类型、锻造模板材料、世界生成噪声参数。 |
| **Extractor** | 数据包中没有的运行时数据。 | 方块碰撞形状和硬度、网络包 ID、实体追踪数据和花盆转换表。 |

---

## 提取器架构

Gradle 的 `extract` 任务在 `run/` 目录下运行 `de.snowii.extractor.launch.Launch`。

- 服务器启动时，`ServerStartedMixin.java` 调用 `Extractor().run(server)`。`src/main/kotlin/de/snowii/extractor/Extractor.kt` 依次运行各个提取器，完成后停止服务器。
- **提取器接口**：每个数据提取器都实现 `Extractor.Extractor` 接口：
  ```kotlin
  interface Extractor {
      fun fileName(): String

      @Throws(Exception::class)
      fun extract(server: MinecraftServer): JsonElement

      // 如果输出应放在 tests/ 而非根输出目录，则返回 true
      fun isTest(): Boolean = false
  }
  ```
- **输出目录**：JSON 文件以 UTF-8 编码保存到 `pumpkin_extractor_output/`，不进行 HTML 转义。

---

## 如何添加新的提取器

需要提取新的硬编码原版机制时，请按照以下步骤操作：

### 第 1 步：确认无法从数据包获取数据
检查官方 Minecraft 客户端/服务器 JAR 或 Mojang 的数据报告：
- 检查 `data/minecraft/` 中是否已有相应的注册表、标签或 JSON 定义。
- 如果数据包已有该数据，请让生成器直接读取 `Pumpkin/assets/datapack/data/minecraft/`。该目录由 `pumpkin-data` 的构建脚本创建。

### 第 2 步：创建提取器类
如果数据硬编码在 Java 方法中，请在以下位置创建新的 Kotlin 类：
```text
src/main/kotlin/de/snowii/extractor/extractors/ItemIds.kt
```

本例演示如何提取每种物品的数字注册表 ID。`Items.kt` 已将这些 ID 写入 `items.json`，实际开发时可以直接复用。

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

### 第 3 步：注册提取器
打开 `src/main/kotlin/de/snowii/extractor/Extractor.kt`，将你的类实例添加到 `extractors` 数组中：

```kotlin
val extractors = arrayOf(
    // ... 现有提取器 ...
    Entities(),
    Items(),
    ItemIds(), // [!code ++]
    DataComponent(),
    Blocks(),
)
```

### 第 4 步：运行提取器
在 Extractor 仓库中执行无界面服务器任务：

```bash
./gradlew extract
```

提取完成后，在以下位置找到新生成的 JSON 文件：
```text
run/pumpkin_extractor_output/item_ids.json
```

### 第 5 步：与 `pumpkin-codegen` 集成
1. 将生成的 JSON 文件移入 Pumpkin：
   ```bash
   cp run/pumpkin_extractor_output/item_ids.json ../Pumpkin/assets/
   cd ../Pumpkin
   ```
2. 在 `Pumpkin` 仓库中打开 `tools/pumpkin-codegen`：
   - 为 `item_ids.json` 创建解析器。
   - 编写代码生成模板，在 `crates/pumpkin-data` 中生成相应的 Rust 结构体或静态查找表。
3. 运行代码生成：
   ```bash
   cargo run -p pumpkin-codegen
   ```
4. 验证 `pumpkin-data` 能够编译并通过所有单元测试：
   ```bash
   cargo test -p pumpkin-data
   ```

---

## 提取器贡献最佳实践

- **确定性地排序键**：生成 JSON 对象或列表时，按注册表数字 ID 或标识符字母顺序（`minecraft:stone`、`minecraft:dirt`）对条目排序。这样可避免跨更新重新运行提取时产生无关的 git diff。
- **优先使用标准类型**：尽可能使用原版标识符（`net.minecraft.resources.Identifier`）作为字符串键，而不是任意整数。
- **访问扩展器**：如果需要访问原版的私有字段或方法，请在 `src/main/resources/extractor.accesswidener` 中声明访问扩展器，而不要使用脆弱的运行时反射。
