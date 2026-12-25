# 移行の概要とアーキテクチャ

**Bukkit / Spigot / Paper** のプラグイン開発から Pumpkin への移行では、Java 中心のオブジェクト指向モデルから、コンパイルされた多言語の **WebAssembly (WASM)** コンポーネントモデルへと移行します。

---

次の表は、従来の Bukkit/Paper のパラダイムと Pumpkin のモダンな WebAssembly アーキテクチャを比較したものです:

| 概念 | Bukkit / Spigot / Paper | Pumpkin |
| :--- | :--- | :--- |
| **対応言語** | Java / Kotlin / Scala (JVM) | Rust, Java, Python, Kotlin, C#, Go, C, D, Zig, TypeScript |
| **バイナリ出力** | `.jar` Java アーカイブ | `.wasm` WebAssembly コンポーネント |
| **プラグイン記述子** | `plugin.yml` ファイル | プログラムで定義する `PluginMetadata` 構造体 |
| **ライフサイクルフック** | `onEnable()` / `onDisable()` | `on_load(context)` / `on_unload(context)` |
| **セキュリティと分離** | 制限のない JVM リフレクション | サンドボックス化された WASM ケイパビリティモデル |
| **並行性** | シングルスレッドのティックループ (`BukkitScheduler`) | 非同期ランタイムを備えたマルチスレッドのネイティブ実行 |

---

## 詳細な移行トピック

主要なプラグインサブシステムごとの移行ガイドを確認してください:

- [コマンドの移行](./commands) — `getCommand().setExecutor()` と `plugin.yml` から Brigadier コマンドツリーへの移行。
- [イベントの移行](./events) — `@EventHandler` と `Listener` インターフェースを、Pumpkin のブロッキング/非ブロッキングイベントシステムに置き換えます。
- [インベントリと GUI の移行](./inventories) — `Bukkit.createInventory()` から Pumpkin のコンテナおよびウィンドウハンドラーへの移行。
- [設定とデータの移行](./configuration) — `getConfig()` / `config.yml` を、ネイティブの TOML、JSON、またはカスタムストレージに置き換えます。
