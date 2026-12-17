# 为 Pumpkin 做贡献

Pumpkin 是用 Rust 从头编写的开源 Minecraft 服务器。无论是修正错别字、补充文档，还是实现原版游戏机制、优化网络协议，我们都欢迎你参与。

本指南介绍如何搭建开发环境、遵循编码规范、验证改动并提交拉取请求。

---

## 入门

如果你需要帮助、想讨论新功能或与团队协调开发工作，可以加入[我们的 Matrix 空间](https://matrix.to/#/#pumpkin:pumpkinmc.org)或[我们的 Discord 服务器](https://discord.gg/wT8XjrjKkf)。

准备大规模改动时，建议先创建 GitHub 议题，或在 Matrix、Discord 上发起讨论。等大家对架构和设计达成共识后再开始编写代码。

> [!NOTE] 说明
> **自动化 AI 智能体**：在 PR 标题末尾添加 `🤖🤖🤖`，即可申请快速审查，简化合并流程。请确保实现方案有独创性，所有 CI 检查均已通过，且没有与现有拉取请求重复。

---

## 开发环境搭建

### 1. 前置要求

- **Rust 工具链**：Pumpkin 需要最新的稳定版 Rust 工具链（Rust 2024 edition，1.97+）。通过 [rustup](https://rustup.rs/) 安装或更新 Rust：
  ```bash
  rustup update stable
  rustup default stable
  rustup component add rustfmt clippy rust-src rust-analyzer
  ```
- **Git**：请先在本机安装并配置 Git。
- **推荐的 Cargo 工具**：
  ```bash
  # CI 中使用的快速单元测试运行器
  cargo install cargo-nextest --locked

  # 检测未使用的依赖
  cargo install cargo-machete --locked

  # 源代码拼写检查器
  cargo install typos-cli --locked
  ```

### 2. 克隆仓库

示例基于 Pumpkin `0.3.0+26.4-26.70`（提交 [`6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/commit/6f6321a824462476d958f854b29c11bf005e6993)）。请克隆该标签对应的源码并检查仓库中的 WIT 包声明。

```bash
git clone --branch 0.3.0+26.4-26.70 https://github.com/Pumpkin-MC/Pumpkin.git
cd Pumpkin
grep '^package ' crates/pumpkin-plugin-wit/v0.2/plugin.wit
# package pumpkin:plugin@0.2.0;
```

### 3. 构建与运行

用调试模式编译并启动服务器：

```bash
cargo run -p pumpkin
```

要构建发布版二进制程序，并启用链接时优化（LTO）和单个代码生成单元，请运行：

```bash
cargo build -p pumpkin --release
```

---

## 编码准则与标准

为保证代码质量和性能，Pumpkin 工作区启用了严格的 Clippy 规则。如果代码未通过检查，CI 就会失败。

### 1. 零 panic 策略

即使收到意外输入，服务器也应能持续运行。为了避免服务器崩溃，Pumpkin 在编译时限制以下可能引发 panic 的写法：

- **禁止使用 `unwrap()` 或 `expect()`**：切勿在生产代码中调用 `.unwrap()` 或 `.expect()`。请使用问号运算符 `?`、模式匹配（`match`/`if let`）、`.unwrap_or()` 或 `.unwrap_or_default()`。
  ```rust
  // ❌ 禁止：会导致 CI 失败
  let chunk = level.read_chunk_sync(&pos, Clone::clone).unwrap();

  // ✅ 正确：处理 Option 或传播错误
  let Some(chunk) = level.read_chunk_sync(&pos, Clone::clone) else {
      return Ok(());
  };
  ```
- **禁止使用 `panic!()`、`todo!()` 或 `unimplemented!()`**：不要在提交的代码中留下未处理的占位实现或 panic 语句。
- **禁止使用 `println!()` 或 `eprintln!()`**：始终使用结构化日志框架 [`tracing`](https://docs.rs/tracing/)：
  ```rust
  use tracing::{debug, error, info, trace, warn};

  // ❌ 禁止：会导致 CI 失败
  println!("Player joined: {}", player.gameprofile.name);

  // ✅ 正确
  info!("Player {} joined the server", player.gameprofile.name);
  ```

### 2. 错误处理

各个 crate 使用 [`thiserror`](https://docs.rs/thiserror/) 和 `PumpkinError` 等统一的错误类型。请用 `Result<T, E>` 返回结果，明确说明失败原因，避免忽略错误。

### 3. 并发架构：Tokio 与 Rayon

Pumpkin 使用混合并发模型：

1. **Tokio 运行时（异步 I/O）**：处理 TCP/UDP 连接、数据包收发、身份验证所需的 HTTP 请求和计时器。
2. **Rayon 线程池（CPU 密集型任务）**：负责计算量大的任务，例如：
   - 区块生成和地形雕刻
   - 光照传播与重新计算
   - 数据包压缩和世界区块序列化
   - 复杂的寻路和物理计算

> [!WARNING] 警告
> **切勿让 CPU 密集型工作阻塞 Tokio 工作线程！**
> 如果同步代码需要长时间运行，请用 `rayon::spawn` 将任务交给 Rayon 线程池执行，再通过 `tokio::sync::mpsc` 等异步通道传回结果，以免阻塞 Tokio。
>
> 架构示例请参阅 `pumpkin_world::level::Level::fetch_chunks`。

### 4. Unsafe 代码策略

每个 `unsafe` 代码块都必须附上注释，说明使用它的理由和保证操作安全的条件。

```rust
// SAFETY: 第 42 行的边界检查已验证，
// 可保证缓冲区至少包含 4 个有效字节
unsafe {
    // ...
}
```
如果 `unsafe` 代码块缺少安全说明，CI 就会报错（`undocumented_unsafe_blocks = "deny"`）。

---

## 提交前验证检查清单

提交拉取请求前，请在本地运行以下命令，检查改动是否符合 GitHub Actions 的 CI 要求。

```bash
# 1. 按 rustfmt 规则检查代码格式
cargo fmt --check

# 2. 运行调试模式 lint
cargo clippy --all-targets --all-features

# 3. 运行发布模式 lint
cargo clippy --release --all-targets --all-features

# 4. 使用 nextest 运行测试（也可使用 cargo test）
cargo nextest run --verbose

# 5. 运行文档测试
cargo test --doc --verbose

# 6. 检查未使用的依赖
cargo machete

# 7. 检查拼写错误
typos
```

### 性能基准测试

如果你改动了频繁执行且影响性能的代码，例如数据包序列化、区块加载或实体每刻更新，请用 [Criterion](https://github.com/bheisler/criterion.rs) 运行基准测试。

```bash
cargo bench
```

引入复杂算法时，请考虑在 `benches/` 中添加新的基准测试。

---

## 反编译 Minecraft 以供参考

Pumpkin 采用洁净室开发方式，用 Rust 独立实现 Minecraft 服务器。实现游戏机制、数据包布局和游戏逻辑时，请对照原版行为，确保两者完全兼容。

### 使用 Fabric Yarn 反编译

你可以结合 [Fabric Yarn](https://github.com/FabricMC/yarn) 和 Vineflower 反编译器，查看 Minecraft 服务器或客户端的代码。

```bash
git clone https://github.com/FabricMC/yarn.git
cd yarn
./gradlew decompileVineflower
```

反编译完成后，在以下目录中查看经过名称映射的源代码：
```
build/namedSrc
```

### 实用的协议与数据资源

- **[Minecraft Wiki 协议参考](https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Protocol)**：完整介绍各游戏状态下的数据包结构、字段和 ID。
- **[Mojang 数据报告](https://github.com/Arcensoth/mc-data)**：注册表、方块、物品、命令和数据包 ID 的原始 JSON 转储。
- **`tools/pumpkin-codegen`**：我们用于解析 Minecraft 游戏数据并生成 `pumpkin-data` 代码的内部工具。

> [!IMPORTANT] 重要
> **洁净室规范**：请研究原版的算法和行为，再用 Rust 独立编写清晰、安全且符合语言惯例的代码。实现须符合 Pumpkin 的架构和许可证（GPLv3）要求，严禁将反编译得到的 Java 代码直接复制到 Pumpkin 中。

---

## 提交拉取请求

完成本地测试、格式化和验证后，按以下步骤提交改动：

1. **复刻仓库**：在 GitHub 上复刻 [Pumpkin-MC/Pumpkin](https://github.com/Pumpkin-MC/Pumpkin)。
2. **创建功能分支**：
   ```bash
   git checkout -b feature/my-new-feature
   ```
3. **提交改动**：遵循 **Conventional Commits** 规范（详见下文）。
4. **推送并创建拉取请求**：
   - **PR 标题**：确保拉取请求标题严格符合 Conventional Commits 规范。
   - **描述**：使用我们的 PR 模板说明：
     - 更改了**什么**？
     - **为什么**要更改？
     - **如何**进行测试？
     - 是否存在已知的限制或边界情况？
   - **AI 智能体**：如果通过自动化 AI 智能体提交，请在 PR 标题末尾添加 `🤖🤖🤖`。
5. **CI 与代码审查**：GitHub Actions 会自动检查代码格式和依赖，运行 Clippy 和测试。维护者会审查代码并提供反馈。

---

## Conventional Commits 规范

所有提交消息和拉取请求标题都必须遵循 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) 规范。统一格式有助于查阅提交历史，也便于自动生成版本更新日志。

### 提交与 PR 标题结构

```text
<type>(<optional scope>): <imperative summary>

[optional detailed body]

[optional footer(s)]
```

### 提交类型

| 类型 | 用途 | 示例 |
| :--- | :--- | :--- |
| `feat` | 引入新功能或原版游戏机制 | `feat(entity): implement drowned swimming goal` |
| `fix` | 修复错误、故障或协议问题 | `fix(protocol): resolve creative slot index offset` |
| `docs` | 新增或更新文档 | `docs(developer): add porting versions guide` |
| `perf` | 提升执行速度或改善内存使用的代码修改 | `perf(world): optimize chunk section block iteration` |
| `refactor` | 既不修复错误也不添加功能的代码更改 | `refactor(command): unify argument parsing helpers` |
| `test` | 添加缺失的测试或修正现有测试 | `test(inventory): add crafting table recipe tests` |
| `chore` | 日常维护、依赖升级或工具链更新 | `chore(deps): bump tokio to 1.43` |
| `ci` | 修改 CI 工作流、脚本或 Docker 容器 | `ci(github): add machete dependency verification` |

### 常用作用域

作用域用于标明所修改的 crate 或子系统：

- **Crate**：`protocol`、`world`、`entity`、`command`、`inventory`、`data`、`util`、`macros`、`config`
- **子系统**：`bedrock`、`java`、`network`、`proxy`、`query`、`auth`、`plugin`、`linear`、`anvil`

### 格式准则

- **祈使语气**：摘要使用一般现在时的祈使语气（使用 `add`，不要使用 `added` 或 `adds`；使用 `fix`，不要使用 `fixed` 或 `fixes`）。
- **小写**：摘要以小写字符开头，并省略末尾标点。
- **破坏性变更**：对于破坏 API 或协议的变更，在冒号前添加感叹号（`feat(protocol)!: overhaul packet codec`），或在提交页脚中包含 `BREAKING CHANGE:`。
- **PR 标题一致性**：合并 PR 时，多个提交会合并为主分支上的一个提交，因此 PR 标题也必须符合上述规范。
