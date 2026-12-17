# 迁移配置与数据存储

Bukkit 插件通常使用 `config.yml`、`YamlConfiguration` 和 Bukkit 的配置序列化系统。

Pumpkin 的 WebAssembly 插件在沙箱中运行，可以直接读写 **TOML**、**JSON** 或 **YAML** 等标准格式的配置文件。

---

## 主要区别

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **配置文件格式** | `config.yml`（YAML 格式） | 灵活选择：TOML、JSON 或自定义文件 |
| **默认配置生成** | `saveDefaultConfig()` | 从插件目录或内嵌的 Wasm 资源读取配置 |
| **数据解析** | `getConfig().getString(...)` | 原生 serde / JSON / TOML 反序列化 |
| **文件 I/O 沙箱** | 可直接访问文件系统中的任何位置 | 向 Wasm 插件授予沙箱化目录访问权限 |

---

## 代码对比：加载配置

### 1. Bukkit 实现（Java）

```java [ConfigExample.java]
import org.bukkit.configuration.file.FileConfiguration;
import org.bukkit.plugin.java.JavaPlugin;

public class ConfigExample extends JavaPlugin {
    @Override
    public void onEnable() {
        saveDefaultConfig(); // 从 jar 资源保存 config.yml
        FileConfiguration config = getConfig();

        String welcomeMsg = config.getString("welcome-message", "Default welcome!");
        int maxItems = config.getInt("max-items", 10);
        getLogger().info("Loaded message: " + welcomeMsg);
    }
}
```

### 2. Pumpkin 实现（Rust）

在 [Rust 项目](../rust/creating-project) 中添加依赖。当服务器授予 `fs.read.data` 或 `fs.write.data` 权限时，宿主会向 Wasm 插件开放其数据目录。在 `PluginMetadata` 中设置 `permissions: vec![pumpkin_plugin_api::permissions::FS_READ_DATA.into()],` 以申请读取权限。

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

在 `src/lib.rs` 中声明 `mod config;`，将 `on_load` 的参数 `_context` 改名为 `context`。在 `async fn on_load` 中调用 `let config = config::load_config(&context)?;`。缺少文件或配置项时使用默认值，TOML 格式错误和其他读取错误会传回服务器。

在服务器上将以下内容保存为 `plugins/data/<plugin-name>/config.toml`，将 `<plugin-name>` 替换为 `PluginMetadata.name` 的值。Wasm 插件看到的目录名是 `data`。

```toml [config.toml]
welcome-message = "Welcome to Pumpkin!"
max-items = 10
```
