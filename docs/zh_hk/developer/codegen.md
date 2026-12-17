# 程式碼生成（`pumpkin-codegen`）

Minecraft 的註冊表包含數千種方塊狀態、物品、封包 ID、聲音事件、配方和生物群系參數。每次遊戲更新都可能改變這些資料。

Pumpkin 用 [`tools/pumpkin-codegen`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/tools/pumpkin-codegen) 自動生成程式碼，既能與原版資料保持一致，又能避免手動維護數萬個常數時出錯。

---

## 用途與工作流

在 Pumpkin 0.3 中，`pumpkin-codegen` 讀取提取器生成的 JSON 和原版資料包，將 Rust 資料表寫入 `crates/pumpkin-data/src/generated/`，並為 `pumpkin:plugin@0.2.0` 生成部分介面。

程式碼生成分為三個階段：
1. 從 `assets/` 讀取 JSON 資源，從 `assets/datapack/` 讀取原版資料包。
2. 規範化方塊狀態，計算位集並生成查詢表。
3. **輸出**：將編譯後的 Rust 常量和結構輸出到 [`crates/pumpkin-data/src/generated`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-data/src/generated)。

---

## 生成的資料集

生成的檔案包含以下資料集。

| 類別 | 說明 | 生成的原始檔 |
| :--- | :--- | :--- |
| **封包** | Java 版 26.4 原生協議的伺服器和客戶端接收的封包 ID。 | `packet.rs` |
| **方塊** | 方塊定義、預設狀態、狀態屬性（朝向、充能、含水等）和方塊碰撞箱。 | `block.rs` |
| **物品** | 物品定義、堆棧數量、耐久度、資料元件、食物屬性和裝備欄位。 | `item.rs` |
| **註冊表** | 生物群系、維度、聊天類型、傷害類型、鍛造模板材料和旗幟圖案的動態註冊表。 | `registry.rs` |
| **生物群系與噪聲** | 氣候參數、噪聲路由器設定、3D 噪聲設定和表面規則。 | `biome.rs`、`noise_router.rs` |
| **實體** | 實體類型、預設邊界框、屬性和受追蹤的實體元資料模式。 | `entity_type.rs`、`tracked_data.rs` |
| **配方與合成** | 有序、無序、熔煉、高爐、煙燻和切石配方。 | `recipes.rs` |
| **標籤** | 方塊標籤、物品標籤、流體標籤和實體類型標籤（例如 `#minecraft:mineable/pickaxe`）。 | `tag.rs` |
| **附魔與藥水** | 附魔定義、藥水效果和釀造臺配方。 | `enchantments.rs`、`potion.rs` |
| **翻譯** | 用於聊天訊息和物品名稱的官方本地化鍵。 | `translation.rs` |
| **插件 WIT** | 封包、實體和其他註冊表的生成介面。 | `crates/pumpkin-plugin-wit/v0.2/` |

---

## 執行程式碼生成

要在本地執行程式碼生成器：

```bash
# 進入工作區根目錄
cd Pumpkin

# 執行程式碼生成工具
cargo run -p pumpkin-codegen
```

若只需重新生成封包和註冊表，請傳入不帶副檔名的檔名。`wit` 引數優先於 Rust 檔案篩選條件，因此需要單獨執行 WIT 生成器。

```bash
cargo run -p pumpkin-codegen -- packet registry
cargo run -p pumpkin-codegen -- wit
```

### 何時應執行程式碼生成？

- **升級到新的 Minecraft 版本**：將 Pumpkin 移植到新的 Minecraft 次要或主要版本時。
- **協議更新**。更改 `assets/packets.json` 後需要重新生成封包 ID。
- 修改 `tools/pumpkin-codegen/src/wit/v0_2/` 下的 WIT 生成邏輯後，請重新執行生成器。它會將 `pumpkin:plugin@0.2.0` 的接口寫入 `crates/pumpkin-plugin-wit/v0.2/`。

---

## 資料來源

`pumpkin-codegen` 從以下幾個主要來源讀取資料：

1. [提取器](./extractor) 提供 `blocks.json`、`items.json`、`packets.json` 等執行時資料。
2. 如果缺少原版資料包，`crates/pumpkin-data/build.rs` 會將其提取到 `assets/datapack/`。可設定 `PUMPKIN_MINECRAFT_SERVER_JAR` 指向本地 Minecraft 26.4 伺服器 JAR。
3. `assets/conventional_tags/data/c/` 提供 `c` 名稱空間中的額外標籤。
