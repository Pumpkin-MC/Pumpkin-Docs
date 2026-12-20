# プラグインエンジンのアーキテクチャ

Pumpkin は、パフォーマンス、安全性、言語間の相互運用性を重視して設計された、モジュール式のマルチランタイムプラグインエンジンを備えています。

単一の JVM クラスローダーに依存する従来の Minecraft サーバーとは異なり、Pumpkin は **ネイティブの高性能 Rust バイナリ** と、Rust、Java、Python、C#、C、Go、Kotlin、D、Zig、TypeScript からコンパイルされた **サンドボックス化された WebAssembly コンポーネント** の両方をサポートする専用ローダーを通じてプラグイン実行を分離します。

---

## アーキテクチャの概要

### アーキテクチャの内訳

| サブシステム | 主要クレート | 役割 |
| :--- | :--- | :--- |
| **プラグインマネージャー** | `crates/pumpkin/src/plugin` | ライフサイクルの統括（ロード、有効化、無効化）、イベントディスパッチ、ローダーの登録 |
| **ネイティブローダー** | `crates/pumpkin/src/plugin/loader/native` | ゼロオーバーヘッドの Rust 拡張向けに動的ライブラリ（`.so`、`.dll`、`.dylib`）を直接読み込む |
| **WASM ローダー** | `crates/pumpkin/src/plugin/loader/wasm` | Rust、Java、Python、Go、C#、C、Kotlin、D、Zig、TypeScript からコンパイルされたサンドボックス化コンポーネント向けの Wasmtime 実行エンジン |
| **インターフェース仕様** | `crates/pumpkin-plugin-wit` | 型付き関数、型、ホストインポートを定義する WebAssembly Interface Types（WIT） |
| **セキュリティと検証** | `crates/pumpkin/src/plugin/loader/wasm/sign` | W3C wasmsign2 / Ed25519 公開鍵による暗号学的署名検証 |

---

## デュアル実行モデル

| 機能 | ネイティブプラグイン | WebAssembly（Wasmtime）プラグイン |
| :--- | :--- | :--- |
| **ファイル拡張子** | `.so`（Linux）、`.dll`（Windows）、`.dylib`（macOS） | `.wasm`（Component Model） |
| **言語** | Rust（動的コンパイル） | Rust、Java、Python、C#、C、Go、Kotlin、D、Zig、TypeScript |
| **パフォーマンス** | ネイティブ CPU 実行（ゼロオーバーヘッド） | JIT コンパイルによるネイティブに近い速度 |
| **サンドボックス化** | なし（ホストのアドレス空間で実行） | メモリ分離されたサンドボックス実行 |
| **セキュリティと署名** | OS レベルの権限 | W3C Wasm-Sign による暗号学的検証 |
| **ホットアンロード** | 制限あり（OS の共有ライブラリ制約） | メモリの再利用を完全にサポート |

---

## イベントライフサイクルとディスパッチ

プラグインは主にイベントを通じて Pumpkin とやり取りします:

1. **イベントディスパッチ**:
   - `server.plugin_manager.fire_blocking(&server, &mut event)`: 実行スレッド上で同期的にイベントをディスパッチします（例: プレイヤーのブロック設置のキャンセルやパケットペイロードの変更）。
   - 非同期イベントはノンブロッキングな Tokio タスクで実行されます。
2. **キャンセル可能なイベント**:
   - ハンドラーは `event.cancelled = true` を設定して、デフォルトのゲームロジック（プレイヤーの移動、インタラクション、パケット処理のキャンセルなど）を中止できます。

---

## プラグインエンジンのドキュメント

Pumpkin のプラグインシステムの内部メカニズムを参照してください:

- **[プラグインローダーの追加](/developer/plugins/loaders)**: 新しいスクリプト言語とランタイム向けに `PluginLoader` トレイトを実装する手順のガイド。
- **[WASM 署名と検証](/developer/plugins/wasm-signing)**: Ed25519 暗号学的署名、W3C `wasmsign2` カスタムセクション、マーケットプレイスのライセンス検証の詳細仕様。

> [!NOTE]
> Pumpkin の内部プラグインエンジンではなく、サードパーティプラグインを開発したい場合は、**[プラグイン開発ガイド](/plugin-dev/introduction)** を参照してください。
