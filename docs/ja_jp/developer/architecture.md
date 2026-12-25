# Pumpkin のアーキテクチャとクレート

Pumpkin は、専門化されたクレートで構成されるモジュール式 Cargo ワークスペースとして組織されています。各クレートは明確な責務、厳格に定義された境界、最小限の相互依存を持ちます。

このアーキテクチャにより、高い並列コンパイル速度、独立したテスト、ゼロコストのデータ共有、ネットワークプロトコル・ゲームロジック・ワールド管理のきれいな分離が実現されています。

---

## ワークスペースのクレート概要

### ワークスペース構成早見表

| レイヤー | クレート | 責務 |
| :--- | :--- | :--- |
| **コアランタイム** | `pumpkin` | ゲームループ、ワールドのティック、プレイヤーセッション、エンティティ管理、イベントループ |
| **ネットワーキングとプロトコル** | `pumpkin-protocol`, `pumpkin-auth`, `pumpkin-nbt` | Java/Bedrock パケットのシリアライゼーション、Yggdrasil と Xbox Live 認証、SNBT |
| **ワールドとゲームプレイ** | `pumpkin-world`, `pumpkin-inventory`, `pumpkin-command` | リージョン I/O（Anvil/Linear）、地形生成、ブロックのティック、コンテナ、Brigadier ツリー |
| **拡張性** | `pumpkin-plugin-runtime`, `pumpkin-host-bindings`, `pumpkin-plugin-api`, `pumpkin-plugin-wit` | Wasmtime による WebAssembly プラグインの実行、WIT ホスト API、ネイティブおよび WASM ローダー |
| **基盤** | `pumpkin-data`, `pumpkin-config`, `pumpkin-util` | コード生成されたレジストリ、型付き設定ファイル、数学的ベクトル、権限 |

---

## クレートの詳細

### 1. `pumpkin`（コアサーバー）
- **パス**: `crates/pumpkin`
- **目的**: メインのサーバーバイナリと集中型オーケストレーションエンジン。
- **責務**:
  - 設定、ロギング（`tracing`）、テレメトリを初期化します。
  - Minecraft: Java Edition、Bedrock Edition、Query、LAN ブロードキャスト用の Tokio ネットワークリスナーを起動します。
  - サーバーのティックループ（`Server::tick`）を管理し、ワールドの更新、プレイヤーのアクション、エンティティの移動、チャンクのブロードキャストを調整します。
  - `crates/pumpkin/src/net/java/` と `net/bedrock/` を介して、受信したクライアントパケットをディスパッチします。
  - プラグインマネージャーを統合し、パケット処理の前後でイベントハンドラーを発火させます。

### 2. `pumpkin-protocol`（ネットワークプロトコル）
- **パス**: `crates/pumpkin-protocol`
- **目的**: Minecraft Java Edition および Bedrock Edition 向けの高速なネットワークワイヤーフォーマットのシリアライゼーションとデシリアライゼーション。
- **責務**:
  - `ClientPacket`（シリアライゼーション）と `ServerPacket`（デシリアライゼーション）のトレイトを実装します。
  - `VarInt`、`VarLong`、UUID、NBT コンパウンド、文字列コーデックなどのプロトコルプリミティブを処理します。
  - すべての状態（`Handshake`、`Status`、`Login`、`Config`、`Play`）のパケットを実装します。
  - パケット圧縮（ZLib/Fast 圧縮）とパケット暗号化（AES-128/CFB8）を提供します。
  - GameSpy4 Query プロトコルをカプセル化します。

### 3. `pumpkin-world`（ワールドとチャンク）
- **パス**: `crates/pumpkin-world`
- **目的**: ワールドのロード、保存、地形生成、チャンク管理。
- **責務**:
  - 複数のチャンク保存フォーマットをサポートします:
    - **バニラ Anvil（`.mca`）**: 標準のリージョンファイルの読み書き。
    - **Linear（`.linear`）**: zstd で圧縮された高効率なリージョンフォーマットで、ディスク容量を 50～95% 節約します。
    - **Slime（`.slime`）**: 単一ファイルのワールドフォーマット（未実装）。
    - **Pump**: Pumpkin ネイティブのチャンク保存フォーマット。
  - ワールド生成パイプライン（Perlin ノイズのハイトマップ、3D ノイズルーター、バイオームの気候パラメータ、配置フィーチャー、カーバー、スーパーフラット地形）を実装します。
  - ブロックライトとスカイライトの伝播を管理します。
  - 円筒形チャンクイテレーターを介して、チャンクのロード、アンロード、ストリーミングを調整します。

### 4. `pumpkin-data`（Minecraft データセットとレジストリ）
- **パス**: `crates/pumpkin-data`
- **目的**: バニラ Minecraft のアセットとレポートから直接生成される、コンパイル時静的レジストリとデータテーブル。
- **責務**:
  - ブロック、アイテム、バイオーム、エンティティ、サウンド、パーティクル、エンチャント、レシピの完全な ID マッピング、プロパティ、定義を含みます。
  - 複数の Minecraft プロトコルバージョンにまたがるパケット ID の検索。
  - `tools/pumpkin-codegen` によって生成されるゼロコストのルックアップテーブル。

### 5. `pumpkin-config`（設定管理）
- **パス**: `crates/pumpkin-config`
- **目的**: TOML 設定の解析、シリアライゼーション、検証。
- **責務**:
  - `pumpkin.toml` を読み書きします。
  - サーバーポート、圧縮しきい値、プロキシモード、リソースパック、ログレベル、ワールド設定、Bedrock 統合を設定します。
  - 安全なデフォルト値とスキーマ検証を提供します。

### 6. `pumpkin-inventory`（インベントリとコンテナ）
- **パス**: `crates/pumpkin-inventory`
- **目的**: サーバー側のコンテナウィンドウハンドラーとインベントリのメカニクス。
- **責務**:
  - プレイヤーのインベントリ、チェストコンテナ、作業台、かまど、村人の取引画面を管理します。
  - クライアントのスロットクリック、ドラッグ操作、アイテムのスタック、分割を検証します。
  - ウィンドウパケットの同期を調整し、クライアントのインベントリの忠実性を保証します。

### 7. `pumpkin-command`（コマンドディスパッチャー）
- **パス**: `crates/pumpkin-command`
- **目的**: Brigadier に着想を得た階層型コマンドツリーディスパッチャーとパーサー。
- **責務**:
  - 型付き引数（`Integer`、`Float`、`Entity`、`BlockPos` など）を持つモジュール式コマンドツリーを構築します。
  - 権限チェックを伴うコマンドを実行します。
  - 接続中のクライアントに送信されるリアルタイムのオートコンプリート候補を提供します。

### 8. `pumpkin-auth`（認証とセッション検証）
- **パス**: `crates/pumpkin-auth`
- **目的**: 暗号学的認証とプレイヤー ID の検証。
- **責務**:
  - Mojang の Yggdrasil 認証サーバーでクライアントセッションを検証します。
  - Login 状態での RSA キーペア生成と共有シークレットの交換を処理します。
  - オフラインモードの UUID 生成とカスタム認証エンドポイントをサポートします。
  - プロキシ転送プロトコル（[BungeeCord](https://github.com/SpigotMC/BungeeCord)、[BungeeGuard](https://github.com/lucko/BungeeGuard)、[Velocity](https://github.com/PaperMC/Velocity) の HMAC-SHA256 署名を使ったモダンフォワーディング）を実装します。

### 9. `pumpkin-nbt`（Named Binary Tag コーデック）
- **パス**: `crates/pumpkin-nbt`
- **目的**: 高スループットのバイナリ NBT パーサーおよびシリアライザー。
- **責務**:
  - すべての標準 NBT タグ型（`Byte`、`Short`、`Int`、`Long`、`Float`、`Double`、`ByteArray`、`String`、`List`、`Compound`、`IntArray`、`LongArray`）を解析し、エンコードします。
  - 圧縮レイヤー（Gzip、Zlib、非圧縮のネットワーク NBT）をサポートします。

### 10. `pumpkin-plugin-*`（拡張インフラストラクチャ）
- **パス**:
  - `crates/pumpkin-plugin-api`: ネイティブプラグインをコンパイルするための Rust 開発者 SDK。
  - `crates/pumpkin-plugin-runtime`: Wasmtime を活用した WebAssembly 実行ホスト。
  - `crates/pumpkin-plugin-wit`: WebAssembly Interface Type（WIT）仕様。
  - `crates/pumpkin-host-bindings`: Wasmtime とサーバーコアを接続する自動生成ホストバインディング。
- **目的**: サンドボックス化されたメモリとネイティブに近いパフォーマンスで、安全なポリグロットプラグイン実行（Rust、Java、Python、C#、C、Go、Kotlin、D、Zig、TypeScript）を実現します。

### 11. `pumpkin-util` と `pumpkin-macros`（基盤）
- **パス**: `crates/pumpkin-util`, `crates/pumpkin-macros`, `crates/pumpkin-api-macros`
- **目的**: 基盤的な型、共有アルゴリズム、手続き型マクロ。
- **責務**:
  - 数学ユーティリティ: `Vector2`、`Vector3`、`BoundingBox`、角度変換。
  - テキストとチャットのフォーマット: `TextComponent` と JSON コンポーネントのシリアライゼーション。
  - パケット構造体をプロトコル ID とパケットトレイトに結び付ける `#[java_packet(...)]` などの手続き型マクロ。

### 12. `tools/`（開発者ツール）
- **`tools/pumpkin-codegen`**: Minecraft のバージョン別 JAR、データレポート、アセットアーカイブを解析して、Rust ソースファイルを `pumpkin-data` に出力する自動コード生成ツール。
- **`tools/pumpkin-fuzzer`**: 潜在的なクラッシュ要因やメモリの異常を特定するための、ネットワークパケットパーサー、NBT リーダー、リージョンファイルデコーダーのファズテストスイート。

---

## 並行性とスレッディングモデル

| コンポーネント | ランタイム / プール | 主なワークロード | 通信メカニズム |
| :--- | :--- | :--- | :--- |
| **ネットワークとソケット I/O** | Tokio Async Runtime | TCP パケットの読み取り、Bedrock の UDP パケット、フレーミング、セッションハンドシェイク | 非同期タスク（`tokio::spawn`）、非ブロッキングリアクター |
| **重い計算** | Rayon Thread Pool | 地形生成、ノイズルーター、ライト伝播、チャンク圧縮 | crossbeam / Rayon イテレーターによるワーカースレッド |
| **スレッド間ブリッジ** | Tokio Channels | 完了したチャンクとエンコード済みパケットをネットワークタスクに戻すディスパッチ | 非ブロッキングな `tokio::sync::mpsc` チャネル |

Pumpkin はこの関心の分離を厳格に守っています:
- **I/O バウンド**: Tokio の非同期タスクで管理。
- **CPU バウンド**: Rayon のスレッドプールで管理。
- **通信**: Tokio のリアクターループをブロックすることなく、スレッド間チャネル（`tokio::sync::mpsc`）で調整。
