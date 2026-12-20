# コントリビューター向けドキュメント

Pumpkin の内部コントリビューターおよび開発者向けドキュメントへようこそ！

Pumpkin は、モダンな **Rust** で全面的に書かれた、超高性能で拡張可能な Minecraft サーバーソフトウェアです。並行性、メモリ安全性、バニラとの忠実性をゼロから設計しており、**Minecraft: Java Edition** と **Minecraft: Bedrock Edition** の両方をサポートしています。

このセクションでは、Pumpkin コアサーバー、内部クレート、および関連ツールの開発に携わるコントリビューター向けの包括的なドキュメントを提供します。

---

## 核となる思想と設計原則

Pumpkin は、いくつかの基礎的なエンジニアリング原則に基づいて構築されています:

- **ゼロコスト抽象化と生のパフォーマンス**: Rust のゼロコスト抽象化、効率的なメモリレイアウト、キャッシュフレンドリーなデータ構造を活用し、CPU と RAM のオーバーヘッドを最小化します。
- **厳格な並行モデル**:
  - **Tokio による非同期 I/O**: ネットワークソケットの処理、クライアントハンドシェイク、パケットストリーミング、ファイル I/O は非同期ランタイム上で効率的に実行されます。
  - **Rayon による並列計算**: 地形生成、ライティング計算、チャンクのシリアライゼーション、物理演算など CPU 負荷の高い重い計算は、非同期ネットワークループをブロックしないよう Rayon のスレッドプールにディスパッチされます。
  - **スレッドセーフな通信**: 非ブロッキングチャネル（`tokio::sync::mpsc`、crossbeam）が、非同期タスクとスレッドプール間の作業をシームレスに調整します。
- **堅牢な品質とパニックフリー**: Pumpkin は厳格な Clippy ルールを適用しています。本番サーバーコードでは、パニック、`unwrap()`、`expect()`、未処理のエラーはコンパイル時に拒否されます。
- **モジュール式ワークスペースアーキテクチャ**: 機能は焦点を絞ったクレート（`pumpkin-protocol`、`pumpkin-world`、`pumpkin-inventory`、`pumpkin-command`、`pumpkin-data` など）にきれいに分割されています。各クレートは特定の責務を持ち、依存関係の境界が明確です。
- **プロトコルの忠実性**: Linear リージョンフォーマットのサポート、Bedrock クロスプレイ、ポリグロットな WebAssembly プラグインランタイムといったモダンな機能を提供しつつ、厳格なバニラ互換性を目指しています。

---

## ドキュメントロードマップ

Pumpkin の仕組みと効果的なコントリビューション方法を理解するために、コントリビューター向けドキュメントを参照してください:

| セクション | 説明 |
| :--- | :--- |
| **[コントリビューションガイド](/developer/contributing)** | 環境構築、ビルド、テスト、Clippy ルール、PR 基準についてのステップバイステップの手順。 |
| **[アーキテクチャとクレート](/developer/architecture)** | Pumpkin のマルチクレートワークスペース構成、各クレートの責務、データフローを詳しく解説。 |
| **[データエクストラクター](/developer/extractor)** | Fabric mod を使用して、ハードコードされたバニラ Minecraft のレジストリ、バウンディングボックス、パケット構造を抽出。 |
| **[ネットワーキング概要](/developer/networking/)** | ネットワーキングのコアアーキテクチャ、トランスポート、複数エディションのサポート。 |
| **[Java Edition ネットワーキング](/developer/networking/java/overview)** | プロトコル状態、[パケットの追加](/developer/networking/java/adding-packets)、[認証](/developer/networking/java/authentication)。 |
| **[Bedrock Edition ネットワーキング](/developer/networking/bedrock/overview)** | NetherNet トランスポート、[パケットの追加](/developer/networking/bedrock/adding-packets)、[認証](/developer/networking/bedrock/authentication)、[NetherNet](/developer/networking/bedrock/nethernet)。 |
| **[プロキシ転送](/developer/networking/proxy/)** | [BungeeCord](/developer/networking/proxy/bungeecord)、[Velocity](/developer/networking/proxy/velocity)、[Vine](/developer/networking/proxy/vine) のための安全なプレイヤー情報転送。 |
| **[Query プロトコル](/developer/networking/query)** | 外部の監視ボットやサーバーリスト向けの GameSpy4 UDP クエリ実装。 |
| **[ブロック](/developer/blocks/)** | ブロックのアーキテクチャ、状態、衝突判定、プロパティ、[ブロックの動作追加](/developer/blocks/adding-blocks)。 |
| **[アイテム](/developer/items/)** | アイテムのアーキテクチャ、データコンポーネント、食料、クールダウン、[アイテムの動作追加](/developer/items/adding-items)。 |
| **[エンティティと Mob](/developer/entities/)** | エンティティのトレイト階層、[スポーンとトラッキング](/developer/entities/spawning-and-tracking)、[Mob の AI とパスファインディング](/developer/entities/ai-and-mobs)。 |
| **[コマンド](/developer/commands/)** | 純粋な Rust 製 Brigadier コマンドツリー、[コマンドの追加](/developer/commands/adding-commands)、[引数と候補](/developer/commands/arguments-and-suggestions)、[実行コンテキスト](/developer/commands/execution-and-context)。 |
| **[プラグインエンジン](/developer/plugins/)** | 内部プラグインエンジンのアーキテクチャ、[プラグインローダーの追加](/developer/plugins/loaders)、[WASM の署名とライセンス](/developer/plugins/wasm-signing)。 |
| **[ワールドエンジンとフォーマット](/developer/world)** | チャンクのロード、保存、Anvil/Linear/Pump フォーマット、Slime（未実装）、地形生成、ライティング。 |
| **[コード生成](/developer/codegen)** | `tools/pumpkin-codegen` がバニラ Minecraft のデータを処理して `pumpkin-data` を生成する仕組み。 |
| **[Minecraft バージョンの移植](/developer/porting-versions)** | データ抽出、アセットとデータパック、コード生成、コンパイラ修正、新しいブロック・アイテム・エンティティのロジック、ViaVersion リマップまで、Pumpkin をアップグレードするためのエンドツーエンドガイド。 |
| **[モバイル開発](/developer/mobile)** | Android（Termux）などのモバイル環境での Pumpkin の開発とコンパイル。 |

---

## プラグイン開発とコア開発の違い

> [!NOTE]
> サーバー本体へのコントリビューションではなく、Pumpkin を拡張するサードパーティ製プラグインの開発を目的としている場合は、専用の **[プラグイン開発](/plugin-dev/introduction)** セクションを参照してください。
>
> Pumpkin は WebAssembly（Wasmtime）ランタイムと WIT インターフェースにより、**Rust**、**Java**、**Python**、**C#**、**C**、**Go**、**Kotlin**、**D**、**Zig**、**TypeScript** でのプラグイン記述をサポートしています。
