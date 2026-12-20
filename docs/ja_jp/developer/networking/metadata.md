# エンティティメタデータと同期データ

Minecraft は、**エンティティメタデータ**（Java Edition では歴史的に *DataWatchers*、Bedrock Edition では *Actor Data* と呼ばれていました）を介して、永続的なエンティティの視覚状態、アニメーションフラグ、ポーズ、プロパティを同期します。

エンティティがしゃがんだり、燃えたり、ダメージを受けたりするたびに完全な状態パケットを送信する代わりに、サーバーは近くの観測者にコンパクトなメタデータ更新をブロードキャストします。

---

## エディション比較

| 機能 | Minecraft: Java Edition | Minecraft: Bedrock Edition |
| :--- | :--- | :--- |
| **パケット名** | `CSetEntityMetadata`（`SET_ENTITY_DATA`） | `CSetActorData`（パケット ID `39`） |
| **格納構造** | `0xFF` で終端する `TrackedData` リスト | `SyncedActorDataList`（`HashMap<u32, MetadataValue>`） |
| **キー型** | 型付き `MetaDataType` にマップされるインデックス（`u8`） | 列挙型キー（`entity_data_key::*`） |
| **フラグ** | ビットフィールドバイト（延焼、しゃがみ、ダッシュ、発光） | ビットフィールド int64（`entity_data_flag::*`） |
| **動的プロパティ** | N/A（トラッキングインデックスに組み込み） | `PropertySyncData`（クライアント/サーバー同期） |
| **クレートの場所** | `crates/pumpkin-protocol/src/java/client/play/entity_metadata.rs` | `crates/pumpkin-protocol/src/bedrock/client/set_actor_data.rs` |

---

## 1. Java Edition: `CSetEntityMetadata`

Java Edition では、エンティティメタデータは番号付きのインデックスエントリで構成されます。各エントリはインデックス、`MetaDataType` ID、エンコードされた値を定義します。リストは単一の `0xFF` バイトで終端します。

### キーインデックスの階層

エンティティメタデータはオブジェクト指向の継承モデルに従います:

1. **Entity（基底）**:
   - `0`: 状態ビットフィールド（フラグ: ビット `0` = 延焼中、ビット `1` = しゃがみ中、ビット `3` = ダッシュ中、ビット `5` = 透明化、ビット `6` = 発光）。
   - `1`: 酸素供給量（`VarInt`）。
   - `2`: カスタム名（任意の `TextComponent`）。
   - `3`: カスタム名の表示（`bool`）。
   - `4`: 無音（`bool`）。
   - `5`: 無重力（`bool`）。
   - `6`: ポーズ（`Standing`、`FallFlying`、`Sleeping`、`Swimming`、`SpinAttack`、`Crouching`、`Dying`）。
2. **LivingEntity（Entity を継承）**:
   - `8`: 手の状態（アイテム使用中、アクティブな手）。
   - `9`: 体力（`f32`）。
   - `10`: ポーション効果のアンビエントカラー。
3. **Player（LivingEntity を継承）**:
   - 追加のハート、スキンのカスタマイズビットマスク、メインハンドのインジケーター。

### Pumpkin でのメタデータ更新の送信

Pumpkin は `pumpkin-protocol` でエンティティメタデータをエンコードします:

```rust
use pumpkin_protocol::VarInt;
use pumpkin_protocol::java::client::play::CSetEntityMetadata;

// Construct metadata update for entity with ID 42
let packet = CSetEntityMetadata::new(
    VarInt(entity.entity_id),
    serialized_metadata_bytes,
);

// Broadcast to chunk observers
world.broadcast_packet_all(&packet).await;
```

---

## 2. Bedrock Edition: `CSetActorData`

Bedrock Edition は `CSetActorData`（`packet(39)`）を使用し、`u32` キーから強く型付けされた `MetadataValue` バリアントへのディクショナリにプロパティを格納します。

### キーとフラグの定数

Bedrock はフラグを `entity_data_key::FLAGS` 配下の 64 ビット整数ビットフィールドとして公開します:

- `entity_data_flag::ON_FIRE`（`0`）: エンティティが燃えています。
- `entity_data_flag::SNEAKING`（`1`）: プレイヤーがスニークしています。
- `entity_data_flag::RIDING`（`2`）: エンティティが乗り物に乗っています。
- `entity_data_flag::SPRINTING`（`3`）: プレイヤーがダッシュしています。
- `entity_data_flag::USING_ITEM`（`4`）: プレイヤーが弓を引く、食べ物を食べる、盾を使用するなど、アイテムを積極的に使用しています。
- `entity_data_flag::INVISIBLE`（`5`）: エンティティが透明化しています。
- `entity_data_flag::GLOWING`（`26`）: エンティティに発光効果のアウトラインがあります。

### Pumpkin でのアクターデータの構築と更新

`crates/pumpkin/src/entity/living.rs` 内:

```rust
use pumpkin_protocol::bedrock::client::set_actor_data::{
    CSetActorData, MetadataValue, PropertySyncData, SyncedActorDataList,
    entity_data_flag, entity_data_key,
};

let mut actor_data = SyncedActorDataList::new();

// Set entity flags (e.g. actively using an item)
let mut flags: i64 = 0;
if is_using_item {
    flags |= 1i64 << entity_data_flag::USING_ITEM;
}
actor_data.set(entity_data_key::FLAGS, MetadataValue::Int64(flags));

// Set air supply
actor_data.set(entity_data_key::AIR_SUPPLY, MetadataValue::Short(air as i16));

// Set custom name tag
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

## 複数バージョン互換性

Mojang は Minecraft のリリース間でメタデータインデックスを頻繁に変更するため、`pumpkin-protocol` は `pumpkin-data` の変換テーブルを活用しています:

- Java Edition では、`pumpkin_data::meta_data_type::MetaDataType` がクライアントの `JavaMinecraftVersion` に基づいてインデックスを動的に再マッピングします。
- Bedrock Edition では、`SyncedActorDataList` がアクティブな Bedrock プロトコルバージョンに対してキーを検証し、クライアントのクラッシュを防ぎます。
