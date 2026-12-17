# 实体元数据与同步数据

Minecraft 通过**实体元数据**同步实体的持久视觉状态、动画标志、姿势和属性（在 Java 版中历史上称为 *DataWatchers*，在基岩版中称为 *Actor Data*）。

当实体潜行、着火或受伤时，服务器只向附近的观察者广播变化的元数据，省去了每次发送完整状态的开销。

---

## 版本对比

| 功能 | Minecraft：Java 版 | Minecraft：基岩版 |
| :--- | :--- | :--- |
| **数据包名称** | `CSetEntityMetadata`（`SET_ENTITY_DATA`） | `CSetActorData`（数据包 ID `39`） |
| **存储结构** | 以 `0xFF` 结尾的 `TrackedData` 列表 | `SyncedActorDataList`（`HashMap<u32, MetadataValue>`） |
| **键类型** | 映射到强类型 `MetaDataType` 的索引（`u8`） | 枚举键（`entity_data_key::*`） |
| **标志** | 位域字节（着火、潜行、疾跑、发光） | 位域 int64（`entity_data_flag::*`） |
| **动态属性** | 不适用（内置于被跟踪的索引中） | `PropertySyncData`（客户端/服务器同步） |
| **Crate 位置** | `crates/pumpkin-protocol/src/java/client/play/entity_metadata.rs` | `crates/pumpkin-protocol/src/bedrock/client/set_actor_data.rs` |

---

## 1. Java 版：`CSetEntityMetadata`

在 Java 版中，实体元数据由带编号的索引条目组成。每个条目定义一个索引、一个 `MetaDataType` ID 和编码后的值。列表以单个 `0xFF` 字节结束。

### 键索引层次结构

实体元数据遵循面向对象的继承模型：

1. **Entity（基类）**：
   - `0`：状态位域（标志：位 `0` = 着火，位 `1` = 潜行，位 `3` = 疾跑，位 `5` = 隐身，位 `6` = 发光）。
   - `1`：空气值（`VarInt`）。
   - `2`：自定义名称（可选 `TextComponent`）。
   - `3`：自定义名称可见（`bool`）。
   - `4`：静音（`bool`）。
   - `5`：无重力（`bool`）。
   - `6`：姿势（`Standing`、`FallFlying`、`Sleeping`、`Swimming`、`SpinAttack`、`Crouching`、`Dying`）。
2. **LivingEntity（继承 Entity）**：
   - `8`：手部状态（正在使用物品、活动手）。
   - `9`：生命值（`f32`）。
   - `10`：药水效果的环境粒子颜色。
3. **Player（继承 LivingEntity）**：
   - 额外的红心、皮肤自定义位掩码、主手指示器。

### 在 Pumpkin 中发送元数据更新

Pumpkin 在 `pumpkin-protocol` 中编码实体元数据：

以下片段用于可传递 `WritingError` 的函数。同步广播会把数据包发送给世界中的 Java 客户端。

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

基岩版使用 `CSetActorData`（`packet(39)`），将属性存储在把 `u32` 键映射到强类型 `MetadataValue` 变体的字典中。

### 键与标志常量

基岩版在 `entity_data_key::FLAGS` 下以 64 位整数位域的形式提供标志：

- `entity_data_flag::ON_FIRE`（`0`）：实体正在燃烧。
- `entity_data_flag::SNEAKING`（`1`）：玩家正在潜行。
- `entity_data_flag::RIDING`（`2`）：实体正在骑乘坐骑。
- `entity_data_flag::SPRINTING`（`3`）：玩家正在疾跑。
- `entity_data_flag::USING_ITEM`（`4`）：玩家正在拉弓、进食或使用盾牌。
- `entity_data_flag::INVISIBLE`（`5`）：实体处于隐身状态。
- `entity_data_flag::INTERESTED`（`26`）表示生物处于感兴趣状态。

### 在 Pumpkin 中构造和更新 Actor Data

此处 `client` 为 `BedrockClient`，`air` 为 `i16`，`name` 为 `String`，运行时 ID 和刻数均为 `u64`。示例从空列表开始。更新已有实体时应保留其余标记。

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

## 多版本兼容性

`Metadata::write` 根据传入的版本解析 Java 追踪索引和元数据类型，并跳过不支持的条目。基岩版的 `SyncedActorDataList::set` 直接插入键值对，请根据目标协议选择对应的常量和类型。
