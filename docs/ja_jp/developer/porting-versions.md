# より新しい Minecraft バージョンへの移植

Pumpkin をアップグレードしてより新しい Minecraft リリース（マイナーパッチ（例: `1.21.4` から `1.21.5`）またはメジャーアップデート（例: `1.21` から `26.1`/`26.2`））に対応させることは、構造化された多段階のプロセスです。

> [!IMPORTANT]
> **エクストラクター Mod を最初に移植する必要があります！**
> Pumpkin を単独で移植することはできません。Pumpkin のアセット（`blocks.json`、`items.json`、`entities.json`、`packets.json`、`tracked_data.json`、`synced_registries.json` など）の主要なソースは、専用の Fabric mod [Pumpkin-MC/Extractor](https://github.com/Pumpkin-MC/Extractor) です。`pumpkin-codegen` を実行したりサーバーのクレートを更新したりする前に、**まず対象の Minecraft バージョンにエクストラクターを移植して実行する必要があります**。

### 移植ライフサイクル早見表

| 段階 | 責務 | 主なクレート / ツール |
| :--- | :--- | :--- |
| **1. エクストラクターの移植** | バニラのブロック状態、エンティティ、アイテム、パケット、レジストリを抽出 | `Pumpkin-MC/Extractor`（Fabric mod） |
| **2. データパックの更新** | 新しいデータパック、タグ、レシピ、Bedrock マッピングを取り込む | `assets/datapacks/<ver>`, `assets/bedrock` |
| **3. バージョン宣言** | プロトコルバージョンと ViaVersion/ViaBackwards のリマップノードを登録 | `pumpkin-util`, `tools/pumpkin-codegen` |
| **4. コード生成** | ゼロコストの Rust データテーブルとレジストリを再生成 | `pumpkin-codegen` -> `pumpkin-data` |
| **5. コンパイラエラーの修正** | パケットレイアウト、コーデック、データコンポーネントを更新 | `pumpkin-protocol`, `pumpkin-inventory` |
| **6. ゲームプレイロジック** | 新しいブロックの挙動、アイテムのメカニクス、Mob の AI を実装 | `crates/pumpkin/src/block`, `item`, `entity` |
| **7. マルチバージョン QA** | 後方互換性、テストスイート、クライアント接続を検証 | `cargo test`, `pumpkin-gametest` |

---

## フェーズ 1: まずエクストラクター Mod を移植する（`Pumpkin-MC/Extractor`）

[Extractor](https://github.com/Pumpkin-MC/Extractor) は Kotlin ベースの Fabric mod で、実際の Minecraft クライアントまたはサーバーインスタンスを起動してゲームのレジストリを内省し、Pumpkin が期待する正確な JSON 形式にデータを抽出します。

### 1. エクストラクターリポジトリのクローンまたは更新
```bash
git clone https://github.com/Pumpkin-MC/Extractor
cd Extractor
```

### 2. `gradle.properties` の更新
対象の Minecraft バージョン、Yarn マッピング、Fabric エコシステムに合わせて依存関係のバージョンを更新します:

```properties
minecraft_version=26.2
yarn_mappings=26.2+build.1:v2
loader_version=0.16.10
fabric_version=0.115.0+26.2
```

### 3. エクストラクターのコンパイルエラーを解決する
Minecraft と Fabric の内部 API はリリース間で頻繁に変わります。`src/main/kotlin/de/snowii/extractor/extractors/` 内の壊れたエクストラクターを確認して修正してください:
- **`Blocks.kt`**: ブロック状態、硬さ、耐性、輝度、衝突ボックスのオフセットを抽出します。
- **`Items.kt`**: アイテム ID、最大スタックサイズ、デフォルトのコンポーネントを抽出します。
- **`Entities.kt`**: エンティティ ID、寸法（幅、高さ）、目の高さを抽出します。
- **`Packets.kt`**: ハンドシェイク、ステータス、ログイン、コンフィギュレーション、プレイ状態のパケット ID を抽出します。
- **`SyncedRegistries.kt`**: クライアントに同期される動的レジストリを抽出します。
- **`TrackedData.kt`**: エンティティの追跡データのインデックスとシリアライザーを抽出します。
- **`MultiNoise.kt` & `Biome.kt`**: ワールド生成のバイオームツリーとノイズパラメータを抽出します。

### 4. エクストラクターを実行する
サーバーランナーを実行します（翻訳や画面のダンプにはクライアントランナーを使用）:

```bash
./gradlew runServer
```

抽出が完了すると、ダンプされたすべての JSON ファイルは `run/pumpkin_extractor_output/` に配置されます。

### 5. Pumpkin の古いアセットファイルを置き換える
`run/pumpkin_extractor_output/` から新しく生成された JSON ファイルをコピーし、Pumpkin の**古いアセットファイルを置き換える**ために使用します:
- `Pumpkin/assets/` のコアゲームアセット（`blocks.json`、`items.json`、`entities.json`、`packets.json`、`properties.json`、`synced_registries.json`、`tracked_data.json`、`en_us.json` など）を置き換えます。
- `Pumpkin/crates/pumpkin-world/assets/` のワールド生成テストファイルを置き換えます。

---

## フェーズ 2: アセットとデータパックの更新

生のエクストラクターアセットが揃ったら、Pumpkin のバージョン付きデータパックと補足ファイルを更新します:

### 1. バージョン付きデータパックを追加する
新しい Minecraft サーバー JAR から内部のバニラデータパックを抽出し、`assets/datapacks/<version>/` の下に配置します:

```
assets/datapacks/<version>/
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
        └── tags/ (Conventional / Common Tags)
```

### 2. バージョン付きアセットを更新する
対応するバージョン付きメタデータファイルを更新または生成します:
- `assets/registry/<version>_synced_registries.json`: `Configuration` ネットワーク状態でクライアントにストリームされる動的レジストリ。
- `assets/tags/<version>_tags.json`: タグのコレクション。
- `assets/tracked_data/<version>_tracked_data.json`: エンティティメタデータのインデックス。

### 3. Bedrock マッピングを更新する
Bedrock Edition のサポートも同時に移植する場合は、[GeyserMC](https://github.com/GeyserMC/Geyser) と Bedrock Dedicated Server（BDS）の最新マッピングを使って `assets/bedrock/` のファイルを更新してください。

### 4. リバースエンジニアリング用のソースを逆コンパイルする（任意だが推奨）
ワールド生成のノイズルーターの数式やカスタムブロックの衝突シェイプなど複雑な変更については、参照用として一致するバニラ JAR を `minecraft-sources-<version>/` に逆コンパイルしてください（Vineflower または公式 Mojang マッピングを使った Fabric Loom を使用）。

---

## フェーズ 3: バージョン定数と ViaVersion マッピングの登録

Pumpkin は **ViaBackwards** / **ViaRewind** のマッピングテーブルを利用した自動プロトコルリマッピングにより、マルチバージョンのクライアントをサポートします。

### 1. `pumpkin-util` でバージョンを宣言する
`crates/pumpkin-util/src/version.rs` を開き、[`JavaMinecraftVersion`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-util/src/version.rs) に新しいバージョンを追加します:

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum JavaMinecraftVersion {
    // ... existing versions ...
    V_1_21_4,
    V_1_21_11,
    V_26_2, // New target version
}

impl JavaMinecraftVersion {
    pub const fn protocol_version(&self) -> i32 {
        match self {
            // ...
            Self::V_26_2 => 770, // Protocol version number
        }
    }

    pub const fn version_name(&self) -> &'static str {
        match self {
            // ...
            Self::V_26_2 => "26.2",
        }
    }
}
```

### 2. `pumpkin-codegen` でバージョンを宣言する
`tools/pumpkin-codegen/src/version.rs` を開き、同じ enum バリアントをコード生成側の AST に追加します。

### 3. ViaVersion / ViaBackwards マッピングを追加する
古いバージョンのクライアントが更新されたサーバーに接続できるようにするには（例: `1.21.4` のクライアントが `26.2` のサーバーに接続）:
1. [ViaBackwards リポジトリ](https://github.com/ViaVersion/ViaBackwards) から NBT マッピングファイルを取得します:
   `mappings-<new_version>to<previous_version>.nbt`
2. 次の場所に保存します:
   `assets/viabackwards/data/mappings-<new_version>to<previous_version>.nbt`
3. `tools/pumpkin-codegen/src/remap/mod.rs` で、新しいノードを `remap_nodes!` マクロにリンクします:

```rust
let node_26_2 = $crate::remap::MappingNode {
    version: $crate::version::JavaMinecraftVersion::V_26_2,
    value: "../../assets/viabackwards/data/mappings-26.2to26.1.nbt",
    child: Some(&node_26_1),
};
$remapper.process(&node_26_2)
```

4. `tools/pumpkin-codegen/src/remap/` を確認し、個別のリマップビルダー（`block_state.rs`、`item_id.rs`、`entity_id.rs`、`sound_id.rs`、`argument_type.rs`）が ViaVersion によって導入された新しいリマッピング構造を正しく処理することを確かめます。

---

## フェーズ 4: コード生成の実行（`pumpkin-codegen`）

すべてのエクストラクターアセット、データパック、マッピングノードが揃ったら、ワークスペースのルートからコード生成ツールを実行します:

```bash
cargo run -p pumpkin-codegen
```

### 何が再生成されるか？
`pumpkin-codegen` はゼロコストの Rust データテーブルを `crates/pumpkin-data/src/generated/` に生成します:
- **`block.rs`**: すべてのブロック ID、プロパティ、状態マスク、衝突シェイプ。
- **`item.rs`**: アイテム、デフォルトのコンポーネント、ツールティア。
- **`entity_type.rs` & `tracked_data.rs`**: エンティティタイプ ID、デフォルトのバウンディングボックス、メタデータシリアライザー。
- **`packet.rs`**: プロトコル状態ごとのサーバーバウンドおよびクライアントバウンドのパケット ID 定数。
- **`recipes.rs`**: 新しいデータパックから解析されたすべてのクラフト、調理、石切りのレシピ。
- **`tag.rs`**: タグ検索（`#minecraft:mineable/axe`、`#c:iron_ingots`）。
- **`remap/*.rs`**: 状態リマップのルックアップテーブル（`block_state_remap.rs`、`item_id_remap.rs`、`entity_id_remap.rs`、`sound_id_remap.rs`）。

---

## フェーズ 5: ワークスペースのコンパイルエラーを解決する

`pumpkin-data` を再生成した後、Rust コンパイラがワークスペース全体の破壊的変更を指摘します。次を実行してください:

```bash
cargo check --workspace
```

### よくあるコンパイルエラーと修正:

#### 1. パケット ID とレイアウトの変更（`pumpkin-protocol`）
Mojang はパケット ID とペイロードを頻繁に追加、移動、変更します:
- `pumpkin-protocol/src/java/client/` と `pumpkin-protocol/src/java/server/` を更新します。
- `LoginSuccess`、`PlayLogin`、`Respawn`、`PlayerSpawnData` などのパケットに新しく追加されたフィールド（新しいゲームモードフラグ、ディメンション属性、テレポート ID など）がないか確認します。
- Bedrock Edition については、`pumpkin-protocol/src/bedrock/` の `StartGame`、`NetworkItem`、コンテナトランザクションパケットを確認します。

#### 2. データコンポーネントの変更
アイテムが古い NBT 構造から新しいデータコンポーネントに切り替わった場合（またはコンポーネントの名前変更・再構成があった場合）:
- `crates/pumpkin-data/src/data_component.rs` を更新します。
- `pumpkin-inventory` のシリアライゼーションとデシリアライゼーションを更新します。

#### 3. レジストリの同期
`Configuration` フェーズでは、サーバーが動的レジストリの内容を Java クライアントに送信します。バニラ Minecraft に新しいレジストリが追加された場合（トリム素材、バナーパターン、楽器の音など）:
- `crates/pumpkin-data/src/generated/registry.rs` を確認します。
- `pumpkin/src/net/java/config.rs` がすべての必要なレジストリコーデックをクライアントにストリームしていることを確認します。

---

## フェーズ 6: 新しいブロック、アイテム、エンティティのロジックを実装する

サーバーがコンパイルできるようになったら、新たに導入されたゲームプレイコンテンツを実装する必要があります。

### 1. 新しいブロック
1. `pumpkin-data::Block` で新しいブロック識別子を特定します。
2. `crates/pumpkin/src/block/blocks/<block_name>.rs` に、[`BlockBehaviour`](/developer/blocks/adding-blocks) を実装する挙動モジュールを作成します:
   ```rust
   pub struct NewBlockBehaviour;

   impl BlockBehaviour for NewBlockBehaviour {
       fn on_use(&self, block: &Block, player: &Arc<Player>, location: BlockPos, world: &Arc<World>) {
           // Interaction logic
       }
   }
   ```
3. `crates/pumpkin/src/block/mod.rs` のブロックレジストリに挙動を登録します。

### 2. 新しいアイテム
1. `pumpkin-data::Item` で新しいアイテム識別子を特定します。
2. アイテムに固有の右クリックや使用の挙動がある場合（武器、投射物、楽器など）、`crates/pumpkin/src/item/items/<item_name>.rs` に [`ItemBehaviour`](/developer/items/adding-items) を実装するアイテム挙動を作成します。
3. アイテムがエンティティを配置する場合（スポーンエッグ、ボート、トロッコなど）、`pumpkin/src/item/items/spawn_egg.rs` でエンティティのスポーンロジックを設定します。
4. `crates/pumpkin/src/item/mod.rs` に挙動を登録します。

### 3. 新しいエンティティ
1. `pumpkin-data::entity_type::EntityType` で新しいエンティティ ID を確認します。
2. `crates/pumpkin/src/entity/mob/` または `living/` に、[`LivingEntity`](/developer/entities/) を拡張するエンティティ構造体を作成します。
3. バニラクライアントの期待に合わせて `TrackedData` フィールドを実装します（ポーズ、アニメーション、発光状態など）。
4. [Mob AI とゴールのシステム](/developer/entities/ai-and-mobs) を使って AI ゴールとナビゲーションタスクを割り当てます。
5. `crates/pumpkin/src/entity/spawning.rs` にスポーンパケットの構築を追加します。

---

## フェーズ 7: マルチバージョンと ViaVersion の検証

古いクライアントも問題なく接続できることを確認してください:

1. **生成されたリマップテーブルを検証する**:
   `crates/pumpkin-data/src/generated/block_state_remap.rs` と `item_id_remap.rs` を確認します。新しいブロック状態が古いクライアントバージョンで互換性のある代替（新しい木材の種類がオークやトウヒにマッピングされるなど）へ適切にフォールバックすることを確かめます。
2. **パケットの変換**:
   `pumpkin-protocol` のパケットライターが、ネゴシエートされた `protocol_version` がサーバーのネイティブバージョンより古い接続向けにデータをシリアライズする際に `remap` 関数を適用していることを確認します。

---

## フェーズ 8: テストと検証チェックリスト

バージョン移植のプルリクエストを作成する前に、次の QA チェックリストを完了してください:

- [ ] **自動テスト**:
  ```bash
  cargo test --workspace
  ```
- [ ] **ゲームテストスイート**:
  ```bash
  cargo test -p pumpkin-gametest
  ```
- [ ] **厳格なリンタールール**:
  ```bash
  cargo clippy --workspace --all-targets -- -D warnings
  ```
- [ ] **スペルチェック**:
  ```bash
  typos
  ```
- [ ] **ゲーム内 Java クライアントテスト**:
  - ネイティブの新しい Minecraft クライアントバージョンで接続します。
  - ログイン、ワールドのロード、チャンク生成、プレイヤーの移動をテストします。
  - 新しいブロックを設置・破壊し、衝突ボックスとレッドストーンの反応を確認します。
  - 新しいアイテムを使用・装備し、攻撃速度、耐久値、アニメーションをテストします。
  - 新しいエンティティをスポーンさせて戦闘し、アニメーション、ダメージ音、ドロップをテストします。
- [ ] **ゲーム内の旧バージョンクライアントテスト**:
  - サポートされている古いクライアントバージョン（例: 1.21.x）で接続します。
  - ブロック、アイテム、エンティティがクライアントのクラッシュやデシンクを引き起こさずに変換されることを確認します。
- [ ] **ゲーム内 Bedrock クライアントテスト**:
  - Bedrock クライアントが認証し、参加し、ワールドチャンクをロードし、カスタムアイテムを表示できることを確認します。
