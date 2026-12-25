# コード生成（`pumpkin-codegen`）

Minecraft は数千のブロック状態、アイテム、パケット ID、サウンドイベント、レシピ、バイオームパラメータを持つ巨大なゲームです。これらのレジストリは Minecraft のアップデートごとに頻繁に変化します。

数万もの間違いやすい定数を手動で保守することなく 100% の忠実性を維持するため、Pumpkin は自動コード生成ツール [`tools/pumpkin-codegen`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/tools/pumpkin-codegen) を利用しています。

---

## 目的とワークフロー

`pumpkin-codegen` は公式の Minecraft サーバーデータジェネレーターレポート、アセットファイル、バージョン仕様を解析し、ゼロコストで強く型付けされた Rust ファイルを [`crates/pumpkin-data`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-data) に直接出力します。

パイプラインは 3 つの明確な段階で動作します:
1. **取り込み**: `assets/` と `assets/datapacks/` から生の JSON アセットとバニラサーバーのレポートを読み込みます。
2. **変換**: 状態を正規化し、ビットセットを計算し、ViaVersion のリマッピングを処理し、ルックアップテーブルを最適化します。
3. **出力**: コンパイルされた Rust の定数と構造体を [`crates/pumpkin-data/src/generated`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-data/src/generated) に出力します。

---

## 生成されるデータセット

`pumpkin-codegen` は `pumpkin-data` に以下のコンポーネントを生成します:

| カテゴリ | 説明 | 生成されるソース |
| :--- | :--- | :--- |
| **パケット** | サポートされる Minecraft バージョン全体における、全プロトコル状態のサーバーバウンドおよびクライアントバウンドのパケット ID。 | `packet.rs` |
| **ブロック** | ブロックの定義、デフォルト状態、状態プロパティ（facing、powered、waterlogged など）、ブロックの衝突ボックス。 | `block.rs` |
| **アイテム** | アイテムの定義、スタックサイズ、耐久値、データコンポーネント、食料プロパティ、装備スロット。 | `item.rs` |
| **レジストリ** | バイオーム、ディメンション、チャットタイプ、ダメージタイプ、トリム素材、バナーパターンの動的レジストリ。 | `registry.rs` |
| **バイオームとノイズ** | 気候パラメータ、ノイズルーター設定、3D ノイズ設定、サーフェスルール。 | `biome.rs`, `noise_router.rs` |
| **エンティティ** | エンティティタイプ、デフォルトのバウンディングボックス、属性、追跡エンティティメタデータのスキーマ。 | `entity_type.rs`, `tracked_data.rs` |
| **レシピとクラフト** | 形あり、形なし、製錬、溶鉱炉、燻製器、石切りのレシピ。 | `recipes.rs` |
| **タグ** | ブロックタグ、アイテムタグ、フルードタグ、エンティティタイプタグ（例: `#minecraft:mineable/pickaxe`）。 | `tag.rs` |
| **エンチャントとポーション** | エンチャントの定義、ポーション効果、醸造台のレシピ。 | `enchantments.rs`, `potion.rs` |
| **翻訳** | チャットメッセージとアイテム名の公式ローカライゼーションキー。 | `translations.rs` |
| **プラグイン WIT** | プラグインインターフェースを定義する WebAssembly Component Model の WIT ファイル。 | `wit/` |

---

## コード生成の実行

コード生成ツールをローカルで実行するには:

```bash
# Navigate to the workspace root
cd Pumpkin

# Run the codegen tool
cargo run -p pumpkin-codegen
```

### いつコード生成を実行すべきか？

- **新しい Minecraft バージョンへのアップグレード**: Pumpkin を新しいマイナーまたはメジャーな Minecraft リリースに移植する場合。
- **プロトコルマッピングの追加**: 古いまたは新しいクライアントプロトコルバージョンのサポートを追加する場合。
- **WIT 定義の更新**: WebAssembly プラグイン API に新しい関数や型を追加する場合。

---

## データソース

`pumpkin-codegen` は以下の主要なソースからデータを読み込みます:

1. **Minecraft データジェネレーターレポート**: `java -DbundlerMainClass=net.minecraft.data.Main -jar server.jar --reports` を実行して生成されるもの。
2. **Minecraft クライアントアセット**: 翻訳キー、モデル形状、サウンドマッピングのためにクライアントの `.jar` ファイルから抽出されるもの。
3. **Minecraft プロトコル Wiki**: パケット ID についてプロトコル仕様と照合されるもの。
