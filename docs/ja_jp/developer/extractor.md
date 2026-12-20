# バニラデータエクストラクター

[Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) は Kotlin で書かれた専用の Fabric mod で、実行中のバニラ Minecraft サーバーまたはクライアントを内省し、権威あるゲームレジストリとランタイムメタデータを構造化された JSON ファイルにダンプします。

これらの JSON ダンプは [`pumpkin-codegen`](/developer/codegen) によって消費され、`pumpkin-data` と `pumpkin-world` に強く型付けされた Rust コードを生成します。

---

## データパックとエクストラクター: 私たちのデータ哲学

新しいエクストラクターを作成する前に、Pumpkin のデータ階層を理解することが重要です:

> [!IMPORTANT]
> **可能な限りバニラのデータパックを優先的に使用します。**
> バニラ Minecraft が公式のデータパック JSON ファイルを通じてレジストリやシステムをすでに公開している場合は、独自のエクストラクターコードを書くのではなく、そのデータパックを直接消費します。

### データパックを使う場合とエクストラクターを使う場合

| ソース | 使用する場合 | 例 |
| :--- | :--- | :--- |
| **バニラのデータパック**（*推奨*） | Mojang によって `data/minecraft/` の JSON として公式にシリアライズされているあらゆるデータ。 | レシピ、タグ（`blocks`、`items`、`fluids`）、バイオーム、ディメンションタイプ、ダメージタイプ、トリム素材、ワールド生成のノイズパラメータ。 |
| **Fabric エクストラクター**（*必要な場合のみ*） | 生のデータパックファイルからエクスポートできず、**Java バイトコードにハードコード**されているゲームデータ。 | ブロックの衝突シェイプ、AABB バウンディングボックス、ブロックの硬さ、パケット ID と状態のマッピング、エンティティの追跡データ ID、燃料の燃焼時間、コンポスターの確率、フラワーポットの変換テーブル。 |

---

## エクストラクター Mod のアーキテクチャ

エクストラクターは公式の Fabric Yarn マッピングを使用して Fabric ローダー上で動作します:

- **Mod エントリーポイント（`src/main/kotlin/de/snowii/extractor/Extractor.kt`）**: Fabric の `ServerLifecycleEvents.SERVER_STARTED` イベントに登録します。ヘッドレスサーバーの起動が完了すると、登録済みのすべてのエクストラクターを呼び出し、`run/pumpkin_extractor_output/` にファイルをダンプします。
- **エクストラクターインターフェース**: すべてのデータエクストラクターは `Extractor.Extractor` インターフェースを実装します:
  ```kotlin
  interface Extractor {
      fun fileName(): String

      @Throws(Exception::class)
      fun extract(server: MinecraftServer): JsonElement

      // Returns true if output belongs in tests/ rather than the root output folder
      fun isTest(): Boolean = false
  }
  ```
- **出力ディレクトリ**: JSON ファイルは UTF-8 でエンコードされ、HTML エスケープなしで `pumpkin_extractor_output/` に保存されます。

---

## 新しいエクストラクターの追加方法

ハードコードされた新しいバニラのメカニクスを抽出する必要がある場合は、次のステップバイステップのワークフローに従ってください:

### ステップ 1: データがデータパックから取得できないことを確認する
公式の Minecraft クライアント/サーバー JAR または Mojang のデータレポートを確認してください:
- 既存のレジストリ、タグ、JSON 定義がないか `data/minecraft/` を確認します。
- データがデータパックに存在する場合は、エクストラクターを書かずに `Pumpkin/assets/datapacks/` に直接追加してください。

### ステップ 2: エクストラクタークラスを作成する
データが Java のメソッドにハードコードされている場合は、次の場所に新しい Kotlin クラスを作成します:
```text
src/main/kotlin/de/snowii/extractor/extractors/<ExtractorName>.kt
```

`Extractor.Extractor` インターフェースを実装します:

```kotlin
package de.snowii.extractor.extractors

import com.google.gson.JsonElement
import com.google.gson.JsonObject
import com.google.gson.JsonPrimitive
import de.snowii.extractor.Extractor
import net.minecraft.core.registries.BuiltInRegistries
import net.minecraft.server.MinecraftServer
import net.minecraft.world.item.Item
import net.minecraft.world.item.ItemStack

class Fuels : Extractor.Extractor {
    override fun fileName(): String {
        return "fuels.json"
    }

    override fun extract(server: MinecraftServer): JsonElement {
        val fuelsJson = JsonObject()

        // Query vanilla runtime methods
        server.fuelValues().fuelItems().forEach { fuel ->
            val itemId = BuiltInRegistries.ITEM.getKey(fuel).toString()
            val burnDuration = server.fuelValues().burnDuration(ItemStack(fuel))
            fuelsJson.add(itemId, JsonPrimitive(burnDuration))
        }

        return fuelsJson
    }
}
```

### ステップ 3: エクストラクターを登録する
`src/main/kotlin/de/snowii/extractor/Extractor.kt` を開き、`extractors` 配列にクラスのインスタンスを追加します:

```kotlin
val extractors = arrayOf(
    // ... existing extractors ...
    Blocks(),
    Items(),
    Entities(),
    Fuels(), // [!code ++]
)
```

### ステップ 4: エクストラクターを実行する
エクストラクターリポジトリでヘッドレスサーバーのタスクを実行します:

```bash
./gradlew runServer
```

抽出が完了したら、新しい JSON ファイルは次の場所に生成されています:
```text
run/pumpkin_extractor_output/<your_file>.json
```

### ステップ 5: `pumpkin-codegen` と統合する
1. 生成された JSON ファイルを Pumpkin に移動します:
   ```bash
   cp run/pumpkin_extractor_output/fuels.json ../Pumpkin/assets/
   ```
2. `Pumpkin` リポジトリで `tools/pumpkin-codegen` を開きます:
   - `<your_file>.json` のパーサーを作成します。
   - `crates/pumpkin-data` に対応する Rust 構造体または静的ルックアップテーブルを生成するコード生成テンプレートを書きます。
3. コード生成を実行します:
   ```bash
   cargo run -p pumpkin-codegen
   ```
4. `pumpkin-data` がコンパイルされ、すべてのユニットテストに合格することを確認します:
   ```bash
   cargo test -p pumpkin-data
   ```

---

## エクストラクターへのコントリビューションのベストプラクティス

- **キーを決定的にソートする**: JSON オブジェクトやリストを生成する際は、エントリを数値のレジストリ ID 順または識別子のアルファベット順（`minecraft:stone`、`minecraft:dirt`）でソートしてください。これにより、アップデートをまたいで抽出を再実行した際にノイズの多い git diff が発生するのを防ぎます。
- **標準の型を優先する**: 可能な限り、任意の整数ではなくバニラの識別子（`net.minecraft.resources.Identifier`）を文字列キーとして使用してください。
- **アクセスウィドナー**: プライベートなバニラのフィールドやメソッドにアクセスする必要がある場合は、壊れやすい実行時リフレクションに頼るのではなく、`src/main/resources/extractor.accesswidener` でアクセスウィドナーを宣言してください。
