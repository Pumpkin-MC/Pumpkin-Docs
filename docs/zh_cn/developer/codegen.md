# 代码生成（`pumpkin-codegen`）

Minecraft 的注册表包含数千种方块状态、物品、数据包 ID、声音事件、配方和生物群系参数。每次游戏更新都可能改变这些数据。

Pumpkin 用 [`tools/pumpkin-codegen`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/tools/pumpkin-codegen) 自动生成代码，既能与原版数据保持一致，又能避免手动维护数万个常量时出错。

---

## 用途与工作流

在 Pumpkin 0.3 中，`pumpkin-codegen` 读取提取器生成的 JSON 和原版数据包，将 Rust 数据表写入 `crates/pumpkin-data/src/generated/`，并为 `pumpkin:plugin@0.2.0` 生成部分接口。

代码生成分为三个阶段：
1. 从 `assets/` 读取 JSON 资源，从 `assets/datapack/` 读取原版数据包。
2. 规范化方块状态，计算位集并生成查找表。
3. **输出**：将编译后的 Rust 常量和结构体输出到 [`crates/pumpkin-data/src/generated`](https://github.com/Pumpkin-MC/Pumpkin/tree/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-data/src/generated)。

---

## 生成的数据集

生成的文件包含以下数据集。

| 类别 | 说明 | 生成的源文件 |
| :--- | :--- | :--- |
| **网络包** | Java 版 26.4 原生协议的服务端接收和客户端接收数据包 ID。 | `packet.rs` |
| **方块** | 方块定义、默认状态、状态属性（朝向、充能、含水等）和方块碰撞箱。 | `block.rs` |
| **物品** | 物品定义、堆叠数量、耐久度、数据组件、食物属性和装备槽位。 | `item.rs` |
| **注册表** | 生物群系、维度、聊天类型、伤害类型、锻造模板材料和旗帜图案的动态注册表。 | `registry.rs` |
| **生物群系与噪声** | 气候参数、噪声路由器配置、3D 噪声设置和表面规则。 | `biome.rs`、`noise_router.rs` |
| **实体** | 实体类型、默认边界框、属性和受追踪的实体元数据模式。 | `entity_type.rs`、`tracked_data.rs` |
| **配方与合成** | 有序、无序、熔炼、高炉、烟熏和切石配方。 | `recipes.rs` |
| **标签** | 方块标签、物品标签、流体标签和实体类型标签（例如 `#minecraft:mineable/pickaxe`）。 | `tag.rs` |
| **附魔与药水** | 附魔定义、药水效果和酿造台配方。 | `enchantments.rs`、`potion.rs` |
| **翻译** | 用于聊天消息和物品名称的官方本地化键。 | `translation.rs` |
| **插件 WIT** | 网络包、实体和其他注册表的生成接口。 | `crates/pumpkin-plugin-wit/v0.2/` |

---

## 运行代码生成

要在本地运行代码生成器：

```bash
# 进入工作区根目录
cd Pumpkin

# 运行代码生成工具
cargo run -p pumpkin-codegen
```

若只需重新生成网络包和注册表，请传入不带扩展名的文件名。`wit` 参数优先于 Rust 文件筛选条件，因此需要单独运行 WIT 生成器。

```bash
cargo run -p pumpkin-codegen -- packet registry
cargo run -p pumpkin-codegen -- wit
```

### 何时应运行代码生成？

- **升级到新的 Minecraft 版本**：将 Pumpkin 移植到新的 Minecraft 次要或主要版本时。
- **协议更新**。更改 `assets/packets.json` 后需要重新生成网络包 ID。
- 修改 `tools/pumpkin-codegen/src/wit/v0_2/` 下的 WIT 生成逻辑后，请重新运行生成器。它会将 `pumpkin:plugin@0.2.0` 的接口写入 `crates/pumpkin-plugin-wit/v0.2/`。

---

## 数据来源

`pumpkin-codegen` 从以下几个主要来源读取数据：

1. [提取器](./extractor) 提供 `blocks.json`、`items.json`、`packets.json` 等运行时数据。
2. 如果缺少原版数据包，`crates/pumpkin-data/build.rs` 会将其提取到 `assets/datapack/`。可设置 `PUMPKIN_MINECRAFT_SERVER_JAR` 指向本地 Minecraft 26.4 服务器 JAR。
3. `assets/conventional_tags/data/c/` 提供 `c` 命名空间中的额外标签。
