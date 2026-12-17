# 原版資料提取器

[Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) 使用 Mixin 啟動原版 Minecraft 伺服器，透過 Kotlin 提取器讀取執行中的註冊表並輸出 JSON。Pumpkin 0.3 對應 Minecraft Java 版 26.4 和 JDK 25。

[`pumpkin-codegen`](/zh_hk/developer/codegen) 會讀取這些 JSON 轉儲，在 `pumpkin-data` 中生成強類型 Rust 程式碼。

---

## 資料包與提取器：我們的資料理念

編寫新的提取器前，先了解 Pumpkin 如何組織資料：

> [!IMPORTANT] 重要
> **只要條件允許，我們就優先使用原版資料包。**
> 如果原版 Minecraft 已經透過官方資料包 JSON 檔案公開了某個註冊表或系統，我們就直接使用該資料包，而不是編寫自訂提取器程式碼。

### 何時使用資料包，何時使用提取器

| 來源 | 使用時機 | 範例 |
| :--- | :--- | :--- |
| **原版資料包** *（首選）* | Mojang 在 `data/minecraft/` 中正式序列化為 JSON 的任何資料。 | 配方、標籤（`blocks`、`items`、`fluids`）、生物群系、維度類型、傷害類型、鍛造模板材料、世界生成噪聲參數。 |
| **Extractor** | 資料包中沒有的執行時資料。 | 方塊碰撞形狀和硬度、封包 ID、實體追蹤資料和花盆轉換表。 |

---

## 提取器架構

Gradle 的 `extract` 任務在 `run/` 目錄下執行 `de.snowii.extractor.launch.Launch`。

- 伺服器啟動時，`ServerStartedMixin.java` 調用 `Extractor().run(server)`。`src/main/kotlin/de/snowii/extractor/Extractor.kt` 依次執行各個提取器，完成後停止伺服器。
- **提取器界面**：每個資料提取器都實現 `Extractor.Extractor` 界面：
  ```kotlin
  interface Extractor {
      fun fileName(): String

      @Throws(Exception::class)
      fun extract(server: MinecraftServer): JsonElement

      // 如果輸出應放在 tests/ 而非根輸出目錄，則返回 true
      fun isTest(): Boolean = false
  }
  ```
- **輸出目錄**：JSON 檔案以 UTF-8 編碼儲存到 `pumpkin_extractor_output/`，不進行 HTML 轉義。

---

## 如何新增新的提取器

需要提取新的硬編碼原版機制時，請按照以下步驟操作：

### 第 1 步：確認無法從資料包獲取資料
檢查官方 Minecraft 客戶端/伺服器 JAR 或 Mojang 的資料報告：
- 檢查 `data/minecraft/` 中是否已有相應的註冊表、標籤或 JSON 定義。
- 如果資料包已有該資料，請讓生成器直接讀取 `Pumpkin/assets/datapack/data/minecraft/`。該目錄由 `pumpkin-data` 的構建指令碼建立。

### 第 2 步：建立提取器類
如果資料硬編碼在 Java 方法中，請在以下位置建立新的 Kotlin 類：
```text
src/main/kotlin/de/snowii/extractor/extractors/ItemIds.kt
```

本例演示如何提取每種物品的數字註冊表 ID。`Items.kt` 已將這些 ID 寫入 `items.json`，實際開發時可以直接複用。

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

### 第 3 步：註冊提取器
開啟 `src/main/kotlin/de/snowii/extractor/Extractor.kt`，將你的類實例新增到 `extractors` 數組中：

```kotlin
val extractors = arrayOf(
    // ... 現有提取器 ...
    Entities(),
    Items(),
    ItemIds(), // [!code ++]
    DataComponent(),
    Blocks(),
)
```

### 第 4 步：執行提取器
在 Extractor 倉庫中執行無界面伺服器任務：

```bash
./gradlew extract
```

提取完成後，在以下位置找到新生成的 JSON 檔案：
```text
run/pumpkin_extractor_output/item_ids.json
```

### 第 5 步：與 `pumpkin-codegen` 整合
1. 將生成的 JSON 檔案移入 Pumpkin：
   ```bash
   cp run/pumpkin_extractor_output/item_ids.json ../Pumpkin/assets/
   cd ../Pumpkin
   ```
2. 在 `Pumpkin` 倉庫中開啟 `tools/pumpkin-codegen`：
   - 為 `item_ids.json` 建立解析器。
   - 編寫程式碼生成模板，在 `crates/pumpkin-data` 中生成相應的 Rust 結構或靜態查詢表。
3. 執行程式碼生成：
   ```bash
   cargo run -p pumpkin-codegen
   ```
4. 驗證 `pumpkin-data` 能夠編譯並透過所有單元測試：
   ```bash
   cargo test -p pumpkin-data
   ```

---

## 提取器貢獻最佳實踐

- **確定性地排序鍵**：生成 JSON 物件或列表時，按註冊表數字 ID 或識別符號字母順序（`minecraft:stone`、`minecraft:dirt`）對條目排序。這樣可避免跨更新重新執行提取時產生無關的 git diff。
- **優先使用標準類型**：盡可能使用原版識別符號（`net.minecraft.resources.Identifier`）作為字符串鍵，而不是任意整數。
- **存取擴充器**：如果需要存取原版的私有欄位或方法，請在 `src/main/resources/extractor.accesswidener` 中宣告存取擴充器，而不要使用脆弱的執行階段反射。
