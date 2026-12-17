# 移植到更新的 Minecraft 版本

本指南以 Minecraft Java 版 26.4（协议号 778）为例，说明如何移植 Pumpkin 0.3。适配其他版本时，请将示例中的游戏版本和协议号一起替换为目标版本的值。

> [!IMPORTANT] 重要
> 先将 [Pumpkin Extractor](https://github.com/Pumpkin-MC/Extractor) 移植到目标版本的服务器上并运行。代码生成器需要读取与该版本匹配的方块、物品、实体和网络数据包信息。

### 移植生命周期一览

| 阶段 | 职责 | 主要 Crate/工具 |
| :--- | :--- | :--- |
| **1. 移植 Extractor** | 提取原版方块状态、实体、物品、数据包和注册表 | `Pumpkin-MC/Extractor` |
| **2. 更新数据包** | 读取新的数据包、标签、配方和基岩版映射 | `assets/datapack/`、`assets/bedrock` |
| **3. 版本声明** | 设置原生协议和数据版本 | `pumpkin-util`、`tools/pumpkin-codegen` |
| **4. 代码生成** | 重新生成零成本 Rust 数据表和注册表 | `pumpkin-codegen` -> `pumpkin-data` |
| **5. 编译器修复** | 更新数据包布局、编解码器和数据组件 | `pumpkin-protocol`、`pumpkin-inventory` |
| **6. 游戏逻辑** | 实现新的方块行为、物品机制和生物 AI | `crates/pumpkin-core/src/block`、`item`、`entity` |
| **7. 多版本质量保障** | 验证向后兼容性、测试套件和客户端加入 | `cargo test`、`pumpkin-gametest` |

---

## 第 1 阶段：移植 Extractor

[Extractor](./extractor) 使用 Mixin 启动原版服务器，并运行 Kotlin 提取器读取注册表。该版本使用 JDK 25。

### 1. 克隆或更新 Extractor 仓库
```bash
git clone https://github.com/Pumpkin-MC/Extractor
cd Extractor
```

### 2. 更新 `gradle.properties`
设置目标版本并检查 Mixin 依赖是否支持该版本。

```properties
minecraft_version=26.4
mixin_version=0.17.5+mixin.0.8.7
```

### 3. 解决 Extractor 编译错误
检查 `src/main/kotlin/de/snowii/extractor/extractors/` 下各提取器使用的原版 API 是否有变动。
- **`Blocks.kt`**：提取方块状态、硬度、爆炸抗性、亮度和碰撞箱偏移。
- **`Items.kt`**：提取物品 ID、最大堆叠数量和默认组件。
- **`Entities.kt`**：提取实体 ID、尺寸（宽度、高度）和眼部高度。
- **`Packets.kt`**：提取握手、状态、登录、配置和游戏状态下的数据包 ID。
- `non_registry/GameVersion.kt` 记录协议号和数据包格式。
- **`non_registry/TrackedData.kt`**：提取实体追踪数据索引和序列化器。
- `MultiNoise.kt` 提取生物群系搜索树。

### 4. 运行 Extractor
在 Extractor 仓库中运行 Gradle 任务。

```bash
./gradlew extract
```

提取完成后，所有转储的 JSON 文件都将位于 `run/pumpkin_extractor_output/`。

### 5. 替换 Pumpkin 中的旧资源文件
检查日志，确认各个提取器均成功运行。将 `run/pumpkin_extractor_output/` 中对应的输出复制到 `Pumpkin/assets/`，包括 `game_version.json`、`blocks.json`、`items.json`、`entities.json`、`packets.json` 和 `tracked_data.json`。将 `en_us.json` 保存为 `en_us_java.json`，用 `tests/` 子目录中的对应文件更新 `assets/tests/` 下的世界生成测试数据。

---

## 第 2 阶段：更新资源与数据包

### 1. 更新原版数据包

修改 `crates/pumpkin-data/build.rs` 中的 `MC_VERSION`。构建脚本会复用已有的 `assets/datapack/data/minecraft/`。切换版本时，请先移走旧版数据包，然后运行 `cargo check -p pumpkin-data` 下载并提取目标服务器 JAR。也可以设置 `PUMPKIN_MINECRAFT_SERVER_JAR` 使用本地文件。

```
assets/datapack/
└── data/
    ├── minecraft/
    │   ├── advancement/
    │   ├── chat_type/
    │   ├── damage_type/
    │   ├── dimension_type/
    │   ├── enchantment/
    │   ├── item_modifier/
    │   ├── loot_table/
    │   ├── recipe/
    │   ├── tags/
    │   └── worldgen/
    └── c/
        └── tags/（通用/常见标签）
```

### 2. 检查输入数据

核对 `assets/game_version.json` 中的数据版本和协议号。注册表和标签生成器读取原版数据包以及从 `assets/conventional_tags/data/c/` 复制的额外标签。实体元数据索引来自 `assets/tracked_data.json`。

### 3. 更新基岩版映射
如果同时移植基岩版支持，请使用 [GeyserMC](https://github.com/GeyserMC/Geyser) 和基岩版专用服务器（BDS）的最新映射更新 `assets/bedrock/` 中的文件。

### 4. 反编译源代码以进行逆向工程（可选但推荐）
如果世界生成或碰撞形状发生复杂变化，可使用 Vineflower 等反编译工具检查对应版本的原版 JAR。

---

## 第 3 阶段：设置原生 Java 版本

### 1. 更新 `pumpkin-util`

在 `crates/pumpkin-util/src/version.rs` 中的 `JavaMinecraftVersion` 添加目标版本。同步更新 `protocol_version`、`from_protocol` 和 `Display` 实现，然后在该文件中使用以下单元测试验证。

```rust
#[test]
fn java_26_4_protocol() {
    let version = JavaMinecraftVersion::V_26_4;
    assert_eq!(version.protocol_version(), 778);
    assert_eq!(JavaMinecraftVersion::from_protocol(778), version);
    assert_eq!(version.to_string(), "26.4");
}
```

### 2. 在 `pumpkin-codegen` 中声明版本
在 `tools/pumpkin-codegen/src/version.rs` 中添加相同的枚举成员，更新 `to_field_ident` 和 `ToTokens`，并在 `tools/pumpkin-codegen/src/packet.rs` 中设置原生版本。

```rust
const LATEST_VERSION: JavaMinecraftVersion = JavaMinecraftVersion::V_26_4;
```

同步更新 `packet.rs`、`registry.rs`、`tag.rs` 和 `tracked_data.rs` 中的版本条目。网络包生成器读取 `assets/packets.json`，并将 `CURRENT_MC_VERSION` 和 `LOWEST_SUPPORTED_MC_VERSION` 都设为原生版本。

---

## 第 4 阶段：运行代码生成（`pumpkin-codegen`）

更新资源与版本声明后，在 Pumpkin 工作区根目录运行生成器。

```bash
cargo run -p pumpkin-codegen
```

### 会重新生成哪些内容？
`pumpkin-codegen` 将零成本 Rust 数据表生成到 `crates/pumpkin-data/src/generated/`：
- **`block.rs`**：所有方块 ID、属性、状态掩码和碰撞形状。
- **`item.rs`**：物品、默认组件和工具等级。
- **`entity_type.rs` 与 `tracked_data.rs`**：实体类型 ID、默认边界框和元数据序列化器。
- **`packet.rs`**：跨协议状态的服务端接收和客户端接收数据包 ID 常量。
- **`recipes.rs`**：从新数据包解析出的所有合成、烧炼和切石配方。
- **`tag.rs`**：标签查找（`#minecraft:mineable/axe`、`#c:iron_ingots`）。
- `game_version.rs` 包含游戏、世界、协议和资源包等版本信息。

---

## 第 5 阶段：解决工作区编译错误

重新生成 `pumpkin-data` 后，Rust 编译器会标记整个工作区中的破坏性变更。运行：

```bash
cargo check --workspace
```

### 常见的编译故障与修复：

#### 1. 数据包 ID 与布局变更（`pumpkin-protocol`）
Mojang 经常添加、移动或修改数据包 ID 和载荷：
- 更新 `crates/pumpkin-protocol/src/java/client/` 和 `crates/pumpkin-protocol/src/java/server/`。
- 检查 `CLoginSuccess`、`CLogin`、`CRespawn` 和 `PlayerSpawnData` 等数据包是否新增了字段（例如新的游戏模式标志、维度属性或传送 ID）。
- 对于基岩版，检查 `crates/pumpkin-protocol/src/bedrock/` 中的 `CStartGame`、`NetworkItemStack` 和容器事务数据包。

#### 2. 数据组件变更
如果物品从旧的 NBT 结构切换到新的数据组件（或者组件被重命名/重构）：
- 更新 `tools/pumpkin-codegen/src/data_component.rs` 和 `crates/pumpkin-data/src/data_component_impl/` 下的实现。
- 更新 `pumpkin-inventory` 中的序列化和反序列化。

#### 3. 注册表同步
在 `Configuration` 阶段，服务器会向 Java 版客户端发送动态注册表内容。如果原版 Minecraft 添加了新的注册表（例如锻造模板材料、旗帜图案、乐器声音）：
- 验证 `crates/pumpkin-data/src/generated/registry.rs`。
- 确保 `crates/pumpkin-core/src/net/java/login/known_packs.rs` 将所有必需的注册表编解码器流式传输到客户端。

---

## 第 6 阶段：实现新方块、物品与实体的逻辑

服务器能够编译后，必须实现所有新增的游戏内容。

### 1. 新方块
1. 在 `pumpkin_data::Block` 中找到新的方块标识符。
2. 在 `crates/pumpkin-core/src/block/blocks/<block_name>.rs` 下创建实现 [`BlockBehaviour`](/zh_cn/developer/blocks/adding-blocks) 的行为模块：
   ```rust
   use crate::block::{BlockBehaviour, NormalUseArgs, registry::BlockActionResult};
   use pumpkin_macros::pumpkin_block;

   #[pumpkin_block("minecraft:tinted_glass")]
   pub struct TintedGlassBlock;

   impl BlockBehaviour for TintedGlassBlock {
       fn normal_use(&self, _args: NormalUseArgs<'_>) -> BlockActionResult {
           BlockActionResult::Pass
       }
   }
   ```
3. 本例演示已有方块的默认交互。添加新方块时，请替换标识符和类型，在 `block/blocks/mod.rs` 中声明模块，然后在 `crates/pumpkin-core/src/block/registry.rs` 中注册。

### 2. 新物品
1. 在 `pumpkin_data::item::Item` 中找到新的物品标识符。
2. 如果物品具有独特的右键点击或使用行为（例如武器、弹射物、乐器），请在 `crates/pumpkin-core/src/item/items/<item_name>.rs` 中创建实现 [`ItemBehaviour`](/zh_cn/developer/items/adding-items) 的物品行为。
3. 对于刷怪蛋，请检查生成的映射以及 `crates/pumpkin-core/src/item/items/spawn_egg.rs`。
4. 在 `crates/pumpkin-core/src/item/items/mod.rs` 中注册该行为。

### 3. 新实体
1. 检查 `pumpkin_data::entity::EntityType` 中是否有新的实体 ID。
2. 在 `crates/pumpkin-core/src/entity/mob/` 中实现生物，复用 [`LivingEntity`](/zh_cn/developer/entities/) 的行为。
3. 对照生成的追踪数据，检查 `crates/pumpkin-core/src/entity/synched_entity_data.rs`。
4. 使用[生物 AI 与目标系统](/zh_cn/developer/entities/ai-and-mobs)分配 AI 目标和导航任务。
5. 在 `crates/pumpkin-core/src/entity/type.rs` 的 `from_type` 中添加新实体。

---

## 第 7 阶段：验证客户端兼容性

1. 对照原生协议检查生成的 `packet.rs` 和 `game_version.rs`。原版 Java 26.4 客户端应能使用协议号 778 连接。
2. 对于其他 Java 版本，请检查 `crates/pumpkin-core/src/net/java/versions.rs`。协议转换插件需要注册额外版本并转换网络包。先验证登录时的注册表和标签同步，再检查游戏中的方块状态、物品和实体。

---

## 第 8 阶段：测试与验证检查清单

在为版本移植创建拉取请求之前，请完成以下质量保障检查清单：

- [ ] **自动化测试**：
  ```bash
  cargo test --workspace
  ```
- [ ] **游戏测试套件**：
  ```bash
  cargo test -p pumpkin-gametest
  ```
- [ ] **严格的 Linter 规则**：
  ```bash
  cargo clippy --workspace --all-targets -- -D warnings
  ```
- [ ] **拼写检查**：
  ```bash
  typos
  ```
- [ ] **Java 版客户端游戏内测试**：
  - 使用原生新版 Minecraft 客户端连接。
  - 测试登录、世界加载、区块生成和玩家移动。
  - 放置并破坏新方块；验证碰撞箱和红石响应。
  - 使用并装备新物品；测试攻击速度、耐久度和动画。
  - 生成新实体并与其战斗；测试动画、受伤音效和掉落物。
- [ ] **旧版客户端游戏内测试**：
  - 如果使用协议转换插件，请用插件支持的旧版客户端连接。
  - 验证方块、物品和实体的转换不会导致客户端崩溃或不同步。
- [ ] **基岩版客户端游戏内测试**：
  - 验证基岩版客户端能够完成身份验证、加入游戏、加载世界区块并查看自定义物品。
