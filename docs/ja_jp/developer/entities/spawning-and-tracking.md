# スポーンとネットワーク追跡

数百のアクティブなエンティティを維持しながら高いティックレートを保つため、Pumpkin はチャンクベースのエンティティ追跡・ストリーミングシステムを採用しています。

エンティティは [`crates/pumpkin-world`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-world) 内のチャンクレベルのコレクションに保持され、エディション固有のネットワークパケットを介してクライアント間で同期されます。

---

## スポーンパイプライン

エンティティのスポーンは、インスタンスの作成、ネットワーク ID の割り当て、ワールドへの登録、チャンクの観測者へのスポーンパケットのブロードキャストを伴います:

1. **エンティティインスタンスの構築**: 開始時のワールドと空間座標で初期化された特定のエンティティ構造体（`ZombieEntity`、`ArrowEntity`、`ItemEntity` など）をインスタンス化します。
2. **一意なネットワーク識別子の割り当て**: ネットワークプロトコルパケット用のアトミックな 32 ビットの `entity_id` と、128 ビットの永続 UUID を割り当てます。
3. **ワールドとチャンクマップへの登録**: エンティティをワールドのエンティティストレージに挿入し、対応するチャンク座標のエントリにインデックスします。
4. **チャンク観測者の照会**: 追跡範囲内にあり、そのチャンクを描画距離に含む接続中のすべてのプレイヤーを検索します。
5. **エディション固有のスポーンパケットをブロードキャスト**: 観測している各クライアントのエディション（Java または Bedrock）に合わせた関連するスポーンおよびメタデータパケットを送信します。

### World API によるスポーン

```rust
use std::sync::Arc;
use pumpkin_data::entity::EntityType;
use pumpkin_util::math::vector3::Vector3;
use crate::entity::Entity;
use crate::entity::mob::zombie::ZombieEntity;

// 1. Create base entity with target world and position
let position = Vector3::new(100.5, 64.0, -200.5);
let base_entity = Entity::new(world.clone(), position, &EntityType::ZOMBIE);

// 2. Wrap in specific entity implementation
let zombie = Arc::new(ZombieEntity::new(base_entity));

// 3. Register into the world
world.spawn_entity(zombie);
```

---

## ネットワークパケットの同期

プレイヤーがエンティティを含むチャンクに入ったとき、またはエンティティが観測されているチャンクに移動したとき、Pumpkin はクライアントのエディションに合わせたスポーンパケットをディスパッチします:

### Java Edition のスポーン
1. **`CSpawnEntity`**: エンティティ ID、UUID、エンティティの種類、位置、初期のピッチ／ヨーを宣言します。
2. **`CSetEntityMetadata`**: 初期の見た目の状態（カスタム名札、発火フラグ、幼体／成体の状態）を送信します。
3. **`CEntityVelocity`**: 初期の運動量を同期します。
4. **`CUpdateEntityRot` & `CHeadRot`**: 頭の向きを体のヨーとは独立して同期します。

### Bedrock Edition のスポーン
1. **`CAddActor`**: ランタイム ID、アクター型の識別子、位置、回転、埋め込みの `SyncedActorDataList` を宣言します。
2. **`CSetActorMotion`**: 初期の速度ベクトルを設定します。

---

## 移動と位置の同期

毎ティック 64 ビットの絶対座標を送信すると、ネットワーク帯域が圧迫されます。そのため Pumpkin は、移動距離に基づいて、コンパクトな相対デルタ更新と権威ある完全同期を動的に切り替えます:

| 指標 / シナリオ | しきい値 | Java プロトコルパケット | Bedrock プロトコルパケット | 帯域への影響 |
| :--- | :--- | :--- | :--- | :--- |
| **増分移動** | 1 ティックあたり $\Delta < 8$ ブロック | `CUpdateEntityPos` / `CUpdateEntityPosRot` | `CMoveActorDelta` | 最小（固定小数点バイトのデルタ） |
| **テレポート / 長距離** | $\Delta \ge 8$ ブロック、またはチャンクのワープ | `CTeleportEntity` / `CEntityPositionSync` | `CMoveActorAbsolute` | 64 ビット浮動小数点の座標ペイロード全体 |
| **回転のみ** | 位置は変わらない | `CUpdateEntityRot` & `CHeadRot` | `CMoveActorDelta`（回転フラグのみ） | 最小（バイト単位の角度） |

### 1. 相対デルタ移動
エンティティが 1 ティックで 8 ブロック未満しか移動しなかった場合、Pumpkin は固定小数点でエンコードされた増分を使ってデルタパケットを送信します:
- **Java**: `CUpdateEntityPos`（XYZ デルタ）、`CUpdateEntityRot`（ヨー／ピッチデルタ）、または `CUpdateEntityPosRot`（両方）。
- **Bedrock**: どの座標が変化したかを示すビットフラグ付きの `CMoveActorDelta`（`MOVE_ACTOR_DELTA_FLAG_HAS_X`、`HAS_Y`、`HAS_Z`）。

### 2. 完全な位置同期
エンティティがテレポートしたとき、チャンク境界を越えたとき、または浮動小数点のずれが蓄積したとき:
- **Java**: 絶対座標、速度、接地フラグを含む `CEntityPositionSync` を送信します。
- **Bedrock**: `CMoveActorAbsolute` を送信します。

---

## 乗客と乗り物の搭乗

エンティティが別のエンティティに乗るとき（例: プレイヤーが馬、ボート、トロッコに乗る）:

- **Java Edition**: 乗り物の `VarInt` エンティティ ID と乗客のエンティティ ID の配列を含む `CSetPassengers` を送信します。
- **Bedrock Edition**: 乗り手と乗り物のランタイム ID、およびリンクの種類（`Rider`、`Passenger`）を定義する `CSetActorLink` を送信します。

---

## デスポーンとエンティティの削除

エンティティが死亡したとき、ワールドから削除されたとき、またはプレイヤーの追跡半径の外に出たとき:

- **Java Edition**: エンティティ ID の配列を含む `CRemoveEntities` を送信します。
- **Bedrock Edition**: エンティティのランタイム ID を含む `CRemoveActor` を送信します。

クライアントは削除されたエンティティのローカルな描画メモリと音声メモリを即座に解放します。
