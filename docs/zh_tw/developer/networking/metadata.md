# 實體元資料與同步資料

Minecraft 透過**實體元資料**同步實體的持久視覺狀態、動畫標誌、姿勢和屬性（在 Java 版中歷史上稱為 *DataWatchers*，在基岩版中稱為 *Actor Data*）。

當實體潛行、著火或受傷時，伺服器只向附近的觀察者廣播變化的中繼資料，省去了每次傳送完整狀態的開銷。

---

## 版本對比

| 功能 | Minecraft：Java 版 | Minecraft：基岩版 |
| :--- | :--- | :--- |
| **封包名稱** | `CSetEntityMetadata`（`SET_ENTITY_DATA`） | `CSetActorData`（封包 ID `39`） |
| **儲存結構** | 以 `0xFF` 結尾的 `TrackedData` 列表 | `SyncedActorDataList`（`HashMap<u32, MetadataValue>`） |
| **鍵型別** | 對映到強型別 `MetaDataType` 的索引（`u8`） | 列舉鍵（`entity_data_key::*`） |
| **標誌** | 位域位元組（著火、潛行、疾跑、發光） | 位域 int64（`entity_data_flag::*`） |
| **動態屬性** | 不適用（內置於被跟蹤的索引中） | `PropertySyncData`（用戶端/伺服器同步） |
| **Crate 位置** | `crates/pumpkin-protocol/src/java/client/play/entity_metadata.rs` | `crates/pumpkin-protocol/src/bedrock/client/set_actor_data.rs` |

---

## 1. Java 版：`CSetEntityMetadata`

在 Java 版中，實體元資料由帶編號的索引條目組成。每個條目定義一個索引、一個 `MetaDataType` ID 和編碼後的值。列表以單個 `0xFF` 位元組結束。

### 鍵索引層次結構

實體元資料遵循物件導向的繼承模型：

1. **Entity（基類）**：
   - `0`：狀態位域（標誌：位 `0` = 著火，位 `1` = 潛行，位 `3` = 疾跑，位 `5` = 隱身，位 `6` = 發光）。
   - `1`：空氣值（`VarInt`）。
   - `2`：自訂名稱（可選 `TextComponent`）。
   - `3`：自訂名稱可見（`bool`）。
   - `4`：靜音（`bool`）。
   - `5`：無重力（`bool`）。
   - `6`：姿勢（`Standing`、`FallFlying`、`Sleeping`、`Swimming`、`SpinAttack`、`Crouching`、`Dying`）。
2. **LivingEntity（繼承 Entity）**：
   - `8`：手部狀態（正在使用物品、活動手）。
   - `9`：生命值（`f32`）。
   - `10`：藥水效果的環境粒子顏色。
3. **Player（繼承 LivingEntity）**：
   - 額外的紅心、皮膚自訂位掩碼、主手指示器。

### 在 Pumpkin 中傳送元資料更新

Pumpkin 在 `pumpkin-protocol` 中編碼實體元資料：

以下片段用於可傳遞 `WritingError` 的函式。同步廣播會把封包傳送給世界中的 Java 用戶端。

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

## 2. 基岩版：`CSetActorData`

基岩版使用 `CSetActorData`（`packet(39)`），將屬性儲存在把 `u32` 鍵對映到強型別 `MetadataValue` 變體的字典中。

### 鍵與標誌常量

基岩版在 `entity_data_key::FLAGS` 下以 64 位整數位域的形式提供標誌：

- `entity_data_flag::ON_FIRE`（`0`）：實體正在燃燒。
- `entity_data_flag::SNEAKING`（`1`）：玩家正在潛行。
- `entity_data_flag::RIDING`（`2`）：實體正在騎乘坐騎。
- `entity_data_flag::SPRINTING`（`3`）：玩家正在疾跑。
- `entity_data_flag::USING_ITEM`（`4`）：玩家正在拉弓、進食或使用盾牌。
- `entity_data_flag::INVISIBLE`（`5`）：實體處於隱身狀態。
- `entity_data_flag::INTERESTED`（`26`）表示生物處於感興趣狀態。

### 在 Pumpkin 中構造和更新 Actor Data

此處 `client` 為 `BedrockClient`，`air` 為 `i16`，`name` 為 `String`，執行時 ID 和刻數均為 `u64`。範例從空列表開始。更新已有實體時應保留其餘標記。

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

## 多版本相容性

`Metadata::write` 根據傳入的版本解析 Java 追蹤索引和元資料型別，並跳過不支援的條目。基岩版的 `SyncedActorDataList::set` 直接插入鍵值對，請根據目標協議選擇對應的常量和型別。
