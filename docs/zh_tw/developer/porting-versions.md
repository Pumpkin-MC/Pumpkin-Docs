# 移植到更新的 Minecraft 版本

本指南以 Minecraft Java 版 26.4（協定號 778）為例，說明如何移植 Pumpkin 0.3。適配其他版本時，請將範例中的遊戲版本和協定號一起替換為目標版本的值。

> [!IMPORTANT] 重要
> 先將 [Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) 移植到目標版本的伺服器上並執行。程式碼生成器需要讀取與該版本匹配的方塊、物品、實體和網路封包資訊。

### 移植生命週期一覽

| 階段 | 職責 | 主要 Crate/工具 |
| :--- | :--- | :--- |
| **1. 移植 Extractor** | 提取原版方塊狀態、實體、物品、封包和註冊表 | `Pumpkin-MC/Extractor` |
| **2. 更新資料包** | 讀取新的資料包、標籤、配方和基岩版對映 | `assets/datapack/`、`assets/bedrock` |
| **3. 版本宣告** | 設定原生協議和資料版本 | `pumpkin-util`、`tools/pumpkin-codegen` |
| **4. 程式碼生成** | 重新生成零成本 Rust 資料表和註冊表 | `pumpkin-codegen` -> `pumpkin-data` |
| **5. 編譯器修復** | 更新封包佈局、編解碼器和資料元件 | `pumpkin-protocol`、`pumpkin-inventory` |
| **6. 遊戲邏輯** | 實現新的方塊行為、物品機制和生物 AI | `crates/pumpkin-core/src/block`、`item`、`entity` |
| **7. 多版本品質保障** | 驗證向後相容性、測試套件和用戶端加入 | `cargo test`、`pumpkin-gametest` |

---

## 第 1 階段：移植 Extractor

[Extractor](./extractor) 使用 Mixin 啟動原版伺服器，並執行 Kotlin 提取器讀取註冊表。該版本使用 JDK 25。

### 1. 克隆或更新 Extractor 倉庫
```bash
git clone https://github.com/Pumpkin-MC/Extractor
cd Extractor
```

### 2. 更新 `gradle.properties`
設定目標版本並檢查 Mixin 依賴是否支援該版本。

```properties
minecraft_version=26.4
mixin_version=0.17.5+mixin.0.8.7
```

### 3. 解決 Extractor 編譯錯誤
檢查 `src/main/kotlin/de/snowii/extractor/extractors/` 下各提取器使用的原版 API 是否有變動。
- **`Blocks.kt`**：提取方塊狀態、硬度、爆炸抗性、亮度和碰撞箱偏移。
- **`Items.kt`**：提取物品 ID、最大堆疊數量和預設元件。
- **`Entities.kt`**：提取實體 ID、尺寸（寬度、高度）和眼部高度。
- **`Packets.kt`**：提取握手、狀態、登入、設定和遊戲狀態下的封包 ID。
- `non_registry/GameVersion.kt` 記錄協議號和資料包格式。
- **`non_registry/TrackedData.kt`**：提取實體追蹤資料索引和序列化器。
- `MultiNoise.kt` 提取生物群系搜尋樹。

### 4. 執行 Extractor
在 Extractor 倉庫中執行 Gradle 任務。

```bash
./gradlew extract
```

提取完成後，所有轉儲的 JSON 檔案都將位於 `run/pumpkin_extractor_output/`。

### 5. 替換 Pumpkin 中的舊資原始檔
檢查日誌，確認各個提取器均成功執行。將 `run/pumpkin_extractor_output/` 中對應的輸出複製到 `Pumpkin/assets/`，包括 `game_version.json`、`blocks.json`、`items.json`、`entities.json`、`packets.json` 和 `tracked_data.json`。將 `en_us.json` 儲存為 `en_us_java.json`，用 `tests/` 子目錄中的對應檔案更新 `assets/tests/` 下的世界生成測試資料。

---

## 第 2 階段：更新資源與資料包

### 1. 更新原版資料包

修改 `crates/pumpkin-data/build.rs` 中的 `MC_VERSION`。建構指令碼會複用已有的 `assets/datapack/data/minecraft/`。切換版本時，請先移走舊版資料包，然後執行 `cargo check -p pumpkin-data` 下載並提取目標伺服器 JAR。也可以設定 `PUMPKIN_MINECRAFT_SERVER_JAR` 使用本地檔案。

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
        └── tags/（通用/常見標籤）
```

### 2. 檢查輸入資料

核對 `assets/game_version.json` 中的資料版本和協議號。註冊表和標籤生成器讀取原版資料包以及從 `assets/conventional_tags/data/c/` 複製的額外標籤。實體元資料索引來自 `assets/tracked_data.json`。

### 3. 更新基岩版對映
如果同時移植基岩版支援，請使用 [GeyserMC](https://github.com/GeyserMC/Geyser) 和基岩版專用伺服器（BDS）的最新對映更新 `assets/bedrock/` 中的檔案。

### 4. 反編譯原始碼以進行逆向工程（可選但推薦）
如果世界生成或碰撞形狀發生複雜變化，可使用 Vineflower 等反編譯工具檢查對應版本的原版 JAR。

---

## 第 3 階段：設定原生 Java 版本

### 1. 更新 `pumpkin-util`

在 `crates/pumpkin-util/src/version.rs` 中的 `JavaMinecraftVersion` 新增目標版本。同步更新 `protocol_version`、`from_protocol` 和 `Display` 實現，然後在該檔案中使用以下單元測試驗證。

```rust
#[test]
fn java_26_4_protocol() {
    let version = JavaMinecraftVersion::V_26_4;
    assert_eq!(version.protocol_version(), 778);
    assert_eq!(JavaMinecraftVersion::from_protocol(778), version);
    assert_eq!(version.to_string(), "26.4");
}
```

### 2. 在 `pumpkin-codegen` 中宣告版本
在 `tools/pumpkin-codegen/src/version.rs` 中新增相同的列舉成員，更新 `to_field_ident` 和 `ToTokens`，並在 `tools/pumpkin-codegen/src/packet.rs` 中設定原生版本。

```rust
const LATEST_VERSION: JavaMinecraftVersion = JavaMinecraftVersion::V_26_4;
```

同步更新 `packet.rs`、`registry.rs`、`tag.rs` 和 `tracked_data.rs` 中的版本條目。封包生成器讀取 `assets/packets.json`，並將 `CURRENT_MC_VERSION` 和 `LOWEST_SUPPORTED_MC_VERSION` 都設為原生版本。

---

## 第 4 階段：執行程式碼生成（`pumpkin-codegen`）

更新資源與版本聲明後，在 Pumpkin 工作區根目錄執行生成器。

```bash
cargo run -p pumpkin-codegen
```

### 會重新生成哪些內容？
`pumpkin-codegen` 將零成本 Rust 資料表生成到 `crates/pumpkin-data/src/generated/`：
- **`block.rs`**：所有方塊 ID、屬性、狀態掩碼和碰撞形狀。
- **`item.rs`**：物品、預設元件和工具等級。
- **`entity_type.rs` 與 `tracked_data.rs`**：實體型別 ID、預設邊界框和元資料序列化器。
- **`packet.rs`**：跨協定狀態的服務端接收和用戶端接收封包 ID 常量。
- **`recipes.rs`**：從新資料包解析出的所有合成、燒煉和切石配方。
- **`tag.rs`**：標籤查詢（`#minecraft:mineable/axe`、`#c:iron_ingots`）。
- `game_version.rs` 包含遊戲、世界、協議和資源包等版本資訊。

---

## 第 5 階段：解決工作區編譯錯誤

重新生成 `pumpkin-data` 後，Rust 編譯器會標記整個工作區中的破壞性變更。執行：

```bash
cargo check --workspace
```

### 常見的編譯故障與修復：

#### 1. 封包 ID 與佈局變更（`pumpkin-protocol`）
Mojang 經常新增、移動或修改封包 ID 和載荷：
- 更新 `crates/pumpkin-protocol/src/java/client/` 和 `crates/pumpkin-protocol/src/java/server/`。
- 檢查 `CLoginSuccess`、`CLogin`、`CRespawn` 和 `PlayerSpawnData` 等封包是否新增了欄位（例如新的遊戲模式標誌、維度屬性或傳送 ID）。
- 對於基岩版，檢查 `crates/pumpkin-protocol/src/bedrock/` 中的 `CStartGame`、`NetworkItemStack` 和容器事務封包。

#### 2. 資料元件變更
如果物品從舊的 NBT 結構切換到新的資料元件（或者元件被重新命名/重構）：
- 更新 `tools/pumpkin-codegen/src/data_component.rs` 和 `crates/pumpkin-data/src/data_component_impl/` 下的實現。
- 更新 `pumpkin-inventory` 中的序列化和反序列化。

#### 3. 註冊表同步
在 `Configuration` 階段，伺服器會向 Java 版用戶端傳送動態註冊表內容。如果原版 Minecraft 添加了新的註冊表（例如鍛造模板材料、旗幟圖案、樂器聲音）：
- 驗證 `crates/pumpkin-data/src/generated/registry.rs`。
- 確保 `crates/pumpkin-core/src/net/java/login/known_packs.rs` 將所有必需的註冊表編解碼器流式傳輸到用戶端。

---

## 第 6 階段：實現新方塊、物品與實體的邏輯

伺服器能夠編譯後，必須實現所有新增的遊戲內容。

### 1. 新方塊
1. 在 `pumpkin_data::Block` 中找到新的方塊識別符號。
2. 在 `crates/pumpkin-core/src/block/blocks/<block_name>.rs` 下建立實現 [`BlockBehaviour`](/zh_tw/developer/blocks/adding-blocks) 的行為模組：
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
3. 本例演示已有方塊的預設互動。新增新方塊時，請替換識別符號和型別，在 `block/blocks/mod.rs` 中宣告模組，然後在 `crates/pumpkin-core/src/block/registry.rs` 中註冊。

### 2. 新物品
1. 在 `pumpkin_data::item::Item` 中找到新的物品識別符號。
2. 如果物品具有獨特的右鍵點選或使用行為（例如武器、彈射物、樂器），請在 `crates/pumpkin-core/src/item/items/<item_name>.rs` 中建立實現 [`ItemBehaviour`](/zh_tw/developer/items/adding-items) 的物品行為。
3. 對於刷怪蛋，請檢查生成的對映以及 `crates/pumpkin-core/src/item/items/spawn_egg.rs`。
4. 在 `crates/pumpkin-core/src/item/items/mod.rs` 中註冊該行為。

### 3. 新實體
1. 檢查 `pumpkin_data::entity::EntityType` 中是否有新的實體 ID。
2. 在 `crates/pumpkin-core/src/entity/mob/` 中實現生物，複用 [`LivingEntity`](/zh_tw/developer/entities/) 的行為。
3. 對照生成的追蹤資料，檢查 `crates/pumpkin-core/src/entity/synched_entity_data.rs`。
4. 使用[生物 AI 與目標系統](/zh_tw/developer/entities/ai-and-mobs)分配 AI 目標和導航任務。
5. 在 `crates/pumpkin-core/src/entity/type.rs` 的 `from_type` 中新增新實體。

---

## 第 7 階段：驗證用戶端相容性

1. 對照原生協議檢查生成的 `packet.rs` 和 `game_version.rs`。原版 Java 26.4 用戶端應能使用協議號 778 連線。
2. 對於其他 Java 版本，請檢查 `crates/pumpkin-core/src/net/java/versions.rs`。協議轉換插件需要註冊額外版本並轉換封包。先驗證登入時的註冊表和標籤同步，再檢查遊戲中的方塊狀態、物品和實體。

---

## 第 8 階段：測試與驗證檢查清單

在為版本移植建立拉取請求之前，請完成以下品質保障檢查清單：

- [ ] **自動化測試**：
  ```bash
  cargo test --workspace
  ```
- [ ] **遊戲測試套件**：
  ```bash
  cargo test -p pumpkin-gametest
  ```
- [ ] **嚴格的 Linter 規則**：
  ```bash
  cargo clippy --workspace --all-targets -- -D warnings
  ```
- [ ] **拼寫檢查**：
  ```bash
  typos
  ```
- [ ] **Java 版用戶端遊戲內測試**：
  - 使用原生新版 Minecraft 用戶端連線。
  - 測試登入、世界載入、區塊生成和玩家移動。
  - 放置並破壞新方塊；驗證碰撞箱和紅石回應。
  - 使用並裝備新物品；測試攻擊速度、耐久度和動畫。
  - 生成新實體並與其戰鬥；測試動畫、受傷音效和掉落物。
- [ ] **舊版用戶端遊戲內測試**：
  - 如果使用協議轉換插件，請用插件支援的舊版用戶端連線。
  - 驗證方塊、物品和實體的轉換不會導致用戶端崩潰或不同步。
- [ ] **基岩版用戶端遊戲內測試**：
  - 驗證基岩版用戶端能夠完成身分驗證、加入遊戲、載入世界區塊並檢視自訂物品。
