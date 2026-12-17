# 遷移設定與資料儲存

Bukkit 插件通常使用 `config.yml`、`YamlConfiguration` 和 Bukkit 的設定序列化系統。

Pumpkin 的 WebAssembly 插件在沙箱中執行，可以直接讀寫 **TOML**、**JSON** 或 **YAML** 等標準格式的設定檔。

---

## 主要區別

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **設定檔案格式** | `config.yml`（YAML 格式） | 靈活選擇：TOML、JSON 或自訂檔案 |
| **預設設定生成** | `saveDefaultConfig()` | 從插件目錄或內嵌的 Wasm 資源讀取設定 |
| **資料解析** | `getConfig().getString(...)` | 原生 serde / JSON / TOML 反序列化 |
| **檔案 I/O 沙箱** | 可直接存取檔案系統中的任何位置 | 向 Wasm 插件授予沙箱化目錄存取權限 |

---

## 程式碼對比：載入設定

### 1. Bukkit 實現（Java）

```java [ConfigExample.java]
import org.bukkit.configuration.file.FileConfiguration;
import org.bukkit.plugin.java.JavaPlugin;

public class ConfigExample extends JavaPlugin {
    @Override
    public void onEnable() {
        saveDefaultConfig(); // 從 jar 資源儲存 config.yml
        FileConfiguration config = getConfig();

        String welcomeMsg = config.getString("welcome-message", "Default welcome!");
        int maxItems = config.getInt("max-items", 10);
        getLogger().info("Loaded message: " + welcomeMsg);
    }
}
```

### 2. Pumpkin 實現（Rust）

在 [Rust 專案](../rust/creating-project) 中新增依賴。當伺服器授予 `fs.read.data` 或 `fs.write.data` 權限時，宿主會向 Wasm 插件開放其資料目錄。在 `PluginMetadata` 中設定 `permissions: vec![pumpkin_plugin_api::permissions::FS_READ_DATA.into()],` 以申請讀取權限。

```bash
cargo add serde --features derive
cargo add toml@1
```

```rust [src/config.rs]
use serde::Deserialize;
use pumpkin_plugin_api::Context;
use std::{fs, io, path::PathBuf};

#[derive(Deserialize, Debug)]
#[serde(default, rename_all = "kebab-case")]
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

pub fn load_config(context: &Context) -> Result<PluginConfig, String> {
    let path = PathBuf::from(context.get_data_folder()).join("config.toml");
    match fs::read_to_string(&path) {
        Ok(content) => toml::from_str(&content).map_err(|e| format!("{}: {e}", path.display())),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(PluginConfig::default()),
        Err(e) => Err(format!("{}: {e}", path.display())),
    }
}
```

在 `src/lib.rs` 中宣告 `mod config;`，將 `on_load` 的參數 `_context` 重新命名為 `context`。在 `async fn on_load` 中呼叫 `let config = config::load_config(&context)?;`。缺少檔案或設定項目時使用預設值，TOML 格式錯誤和其他讀取錯誤會傳回伺服器。

在伺服器上將以下內容儲存為 `plugins/data/<plugin-name>/config.toml`，並將 `<plugin-name>` 換成 `PluginMetadata.name` 的值。Wasm 插件看到的目錄名稱是 `data`。

```toml [config.toml]
welcome-message = "Welcome to Pumpkin!"
max-items = 10
```
