# ブロックのアーキテクチャと状態システム

ブロックは Minecraft ワールドの静的・動的な基盤を構成します。Pumpkin では、ブロック処理は明確に 2 つのレイヤーに分かれています:

1. **静的データレイヤー ([`pumpkin-data`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-data))**: 数値ブロック ID、ブロック状態 ID、硬度、爆破耐性、発光、不透明度、衝突形状、および [`pumpkin-codegen`](/developer/codegen) によって生成されるブロック状態プロパティを含む、コンパイル時生成のメタデータ。
2. **動的挙動レイヤー ([`pumpkin::block`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/block))**: コンテナを開く、レッドストーン信号を切り替える、作物を生育させる、破壊をトリガーする、衝突エフェクトなどのサーバー側挙動フック。`BlockBehaviour` トレイトを介して処理されます。

---

## 静的ブロックとインタラクティブな挙動

Minecraft には数千ものブロック状態の組み合わせがあるため、Pumpkin は単純な非インタラクティブブロックに対して実行時挙動の構造体を割り当てません:

| カテゴリ | 説明 | 例 | 実行時挙動が必要か？ |
| :--- | :--- | :--- | :--- |
| **静的ブロック** | インタラクティブなロジックやカスタム物理を持たない固い固体ボクセル | `stone`, `dirt`, `cobblestone`, `bedrock`, `obsidian` | いいえ — 設置、破壊時間、ツール要件はすべて `pumpkin-data` が処理します。 |
| **インタラクティブブロック** | 右クリックやツール操作でトリガーされるブロック | `door`, `trapdoor`, `lever`, `button`, `crafting_table` | はい — `BlockBehaviour::normal_use` または `use_with_item` を実装します。 |
| **衝突ブロック** | エンティティの移動を変更したり力を及ぼしたりするブロック | `honey_block`, `slime_block`, `soul_sand`, `powder_snow` | はい — `on_entity_collision` または `on_landed_upon` を実装します。 |
| **レッドストーンコンポーネント** | 電源、導体、論理ゲート | `redstone_wire`, `repeater`, `comparator`, `observer` | はい — `emits_redstone_power` と `on_neighbor_update` を実装します。 |
| **ブロックエンティティ** | 永続化・シリアライズ可能なカスタム状態を持つブロック | `chest`, `furnace`, `sign`, `decorated_pot`, `spawner` | はい — `create_block_entity` を実装し、`BlockEntity` を関連付けます。 |

---

## ブロック ID、状態、プロパティ

Minecraft では **ブロック** の型と特定の **ブロック状態** を区別します:

### 1. `BlockId` と `BlockStateId`

- **`BlockId`**: 基本ブロックの型を表す識別子（例: `minecraft:oak_door`）。
- **`BlockStateId`**: ブロックプロパティの固有の組み合わせを表す 16 ビット整数（例: `minecraft:oak_door[facing=north,half=lower,hinge=left,open=false,powered=false]`）。

Pumpkin では、ブロックデータは `pumpkin-data` の事前計算されたルックアップテーブルから取得します:

```rust
use pumpkin_data::Block;
use pumpkin_data::BlockStateId;

// Access static properties directly from generated data
let door_block = Block::OAK_DOOR;
let default_state_id: BlockStateId = door_block.default_state_id;

let hardness = door_block.hardness;
let blast_resistance = door_block.blast_resistance;
let is_air = door_block.is_air;
```

### 2. 生成された状態プロパティヘルパー

生の文字列やビットマスクを手動で解析する代わりに、[`pumpkin-codegen`](/developer/codegen) は `pumpkin_data::block_properties` に型付きプロパティヘルパーを生成します:

```rust
use pumpkin_data::block_properties::{DoorLikeProperties, DoubleBlockHalf, Facing};

// Read typed properties from a numeric BlockStateId
let is_open = DoorLikeProperties::open(state_id);
let half = DoorLikeProperties::half(state_id);
let facing = DoorLikeProperties::facing(state_id);

// Generate a new BlockStateId with mutated properties
let toggled_state_id = DoorLikeProperties::with_open(state_id, !is_open);
```

---

## 物理、バウンディングボックス、レイキャスト

Pumpkin は `pumpkin-data` の事前に焼き込まれた形状を用いて、衝突とレイキャストのバウンディングボックスを直接計算します:

- **固体衝突**: 物理ティック中、エンティティの軸平行バウンディングボックス（AABB）が周囲のブロックの衝突ボクセルと判定されます。
- **レイキャスト**: プレイヤーが設置または破壊するブロックを狙うとき、クライアントのレイキャストはサーバー側のブロックアウトライン形状に対して検証されます。
- **カスタム移動フック**: スライムブロックやハチミツブロックのようなブロックは、垂直反発や水平速度を上書きします:
  - `bounce_entity_after_fall`: 落下ダメージを軽減し、反発速度を乗算します。
  - `stop_vertical_movement_after_fall`: 接触時に落下速度をゼロにします。

---

## ブロックエンティティ（タイルエンティティ）

標準的なブロック状態のビットに収まらない任意の動的データ（コンテナのインベントリ、カスタム看板テキスト、醸造タイマー、Mob スポナーの遅延など）を保存する必要があるブロックは、**ブロックエンティティ** を使用します:

| コンポーネント | 役割 | 実装ファイル |
| :--- | :--- | :--- |
| `BlockEntity` トレイト | NBT シリアライズ（`to_nbt`、`from_nbt`）とティック実行を定義 | [`crates/pumpkin/src/block/entities/`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/block/entities) |
| `create_block_entity` | ブロック設置時に呼ばれる `BlockBehaviour` のフック | 関連するブロック挙動に付属 |
| チャンクのエンティティストレージ | チャンクセクション内のアクティブなブロックエンティティと座標を管理 | [`crates/pumpkin-world`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-world) |

---

## ブロックレジストリとディスパッチシステム

ブロックのインタラクションイベントは、[`crates/pumpkin/src/block/registry.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/block/registry.rs) の中央 `BlockRegistry` を通じてルーティングされます:

1. **登録**: サーバーの初期化時に、すべての挙動構造体が `BlockManager` に登録されます。
2. **マッピング**: マネージャーは数値の `BlockId` キーをスレッドセーフな挙動インスタンス（`Arc<dyn BlockBehaviour>`）にマッピングします。
3. **ディスパッチ**: ネットワーク層がブロックアクションパケット（`CUseItemOn` やブロック掘削パケットなど）を受信すると、サーバーは $O(1)$ 時間で挙動をルックアップし、該当するフックを呼び出します。

---

## 次のステップ

新しいインタラクティブなブロック挙動を実装するには、実践ガイドに進んでください:

- **[ブロックの追加](/developer/blocks/adding-blocks)**: 属性の宣言、インタラクションフックの実装、ブロックエンティティの作成、挙動の登録についての完全なウォークスルー。
