# Migrating Configuration & Data Storage

Bukkit plugins heavily rely on `config.yml`, `YamlConfiguration`, and the Bukkit configuration serializing system.

In Pumpkin, WebAssembly plugins run in a secure sandbox environment where configuration files can be handled natively using standard formats like **TOML**, **JSON**, or **YAML**.

---

## Key Differences

| Feature | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Config File Format** | `config.yml` (YAML format) | Flexible: TOML, JSON, or custom files |
| **Default Config Generation** | `saveDefaultConfig()` | Reading config from plugin directory or embedded WASM asset |
| **Data Parsing** | `getConfig().getString(...)` | Native serde / JSON / TOML deserialization |
| **File I/O Sandboxing** | Direct filesystem access anywhere | Sandboxed directory access granted to WASM plugin |

---

## Code Comparison: Loading Configuration

### 1. Bukkit Implementation (Java)

```java [ConfigExample.java]
import org.bukkit.configuration.file.FileConfiguration;
import org.bukkit.plugin.java.JavaPlugin;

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

### 2. Pumpkin Implementation (Rust)

Add the dependencies to your [Rust project](../rust/creating-project). The host exposes the plugin’s data folder to Wasm when the server grants `fs.read.data` or `fs.write.data`. Request read access by setting `permissions: vec![pumpkin_plugin_api::permissions::FS_READ_DATA.into()],` in `PluginMetadata`.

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

Declare `mod config;` in `src/lib.rs` and rename the `on_load` parameter `_context` to `context`. Call `let config = config::load_config(&context)?;` inside `async fn on_load`. Missing files or keys use defaults. Invalid TOML and other read errors propagate to the server.

Save the following file on the server as `plugins/data/<plugin-name>/config.toml`. Replace `<plugin-name>` with the value of `PluginMetadata.name`. The guest sees this directory as `data`.

```toml [config.toml]
welcome-message = "Welcome to Pumpkin!"
max-items = 10
```
