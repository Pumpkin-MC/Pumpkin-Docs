# 設定とデータストレージの移行

Bukkit プラグインは `config.yml`、`YamlConfiguration`、および Bukkit の設定シリアライズシステムに大きく依存しています。

Pumpkin では、WebAssembly プラグインは安全なサンドボックス環境で実行され、**TOML**、**JSON**、**YAML** などの標準形式を使って設定ファイルをネイティブに扱えます。

---

## 主な違い

| 機能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **設定ファイル形式** | `config.yml` (YAML 形式) | 柔軟: TOML、JSON、またはカスタムファイル |
| **デフォルト設定の生成** | `saveDefaultConfig()` | プラグインディレクトリまたは埋め込み WASM アセットから設定を読み込み |
| **データの解析** | `getConfig().getString(...)` | ネイティブの serde / JSON / TOML デシリアライズ |
| **ファイル I/O のサンドボックス化** | 任意の場所への直接アクセス | WASM プラグインに付与されたサンドボックス化されたディレクトリアクセス |

---

## コード比較: 設定の読み込み

### 1. Bukkit での実装 (Java)

```java [ConfigExample.java]
public class ConfigExample extends JavaPlugin {
    @Override
    public void onEnable() {
        saveDefaultConfig(); // Saves config.yml from jar resources
        FileConfiguration config = getConfig();

        String welcomeMsg = config.getString("welcome-message", "Default welcome!");
        int maxItems = config.getInt("max-items", 10);
        getLogger().info("Loaded message: " + welcomeMsg);
    }
}
```

### 2. Pumpkin での実装 (Rust)

Pumpkin では、`serde::Deserialize` を derive して、簡潔な TOML 設定ファイルを解析できます:

```rust [config.rs]
use serde::Deserialize;
use std::fs;

#[derive(Deserialize, Debug)]
pub struct PluginConfig {
    pub welcome_message: String,
    pub max_items: i32,
}

impl Default for PluginConfig {
    fn default() -> Self {
        Self {
            welcome_message: "Default welcome!".to_string(),
            max_items: 10,
        }
    }
}

pub fn load_config() -> PluginConfig {
    let config_path = "plugins/my_plugin/config.toml";
    if let Ok(content) = fs::read_to_string(config_path) {
        toml::from_str(&content).unwrap_or_default()
    } else {
        PluginConfig::default()
    }
}
```
