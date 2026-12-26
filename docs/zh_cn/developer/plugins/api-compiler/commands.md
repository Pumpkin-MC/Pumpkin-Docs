# 编译器命令

请在 **Pumpkin 服务器仓库**的根目录下运行这些命令。API 编译器是一个 Rust 库。Cargo 在构建宿主时会调用它，`pumpkin-codegen` 则提供了一组命令，供你检查和更新纳入 Git 版本控制的文件。

如果你刚拉取了一个分支，想检查它是否正常，可以先运行下面两条命令。它们都不会改写契约。

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```

运行 `cargo run --locked -p pumpkin-codegen -- api help`，查看本地代码支持哪些版本管理命令。

| 遇到的情况 | 从哪里开始 |
| --- | --- |
| 修改了 Rust 方法或事件 | [重新生成绑定](#generate) |
| 处理函数无法修改某个字段 | [检查事件](#inspect) |
| 已发布的方法被移动或删除 | [比较两个契约](#compare) |
| 准备发布新版本 | [冻结当前契约并准备下一版](#freeze) |
| 检查失败 | [找出最先失败的步骤](#errors) |

## 重新生成绑定 {#generate}

假设你给某个[资源](./methods#resource)添加了一个方法。构建服务器时，生成的宿主代码会写入 Cargo 的 `OUT_DIR`。本地 SDK 仍然读取自己保存的接口副本。请用第一个选项卡中的命令更新这份副本。如果这次改动还涉及自动生成的游戏数据或数据包映射，请改用第二个选项卡中的命令。

::: code-group

```sh [Rust API 变更]
cargo run --locked -p pumpkin-codegen -- event-wit-sync
cargo run --locked -p pumpkin-codegen -- api check
```

```sh [完整生成 WIT]
cargo run --locked -p pumpkin-codegen -- wit
cargo run --locked -p pumpkin-codegen -- api check
```

:::

从名字上看，`event-wit-sync` 似乎只处理事件。实际上，它会同时读取宿主的 `#[api]` 声明和核心模块中的事件。它会更新生成的 WIT 接口、Rust SDK 快照和绑定，并将新增的事件类型追加到 `abi.lock`。`wit` 还会运行由数据驱动的 WIT 生成器并更新数据包映射。两条命令都会写入当前启用的开发版契约。

检查发生变动的文件。如果你只改了方法体，签名和文档都没变，那么 WIT 没有差异是正常的。

```sh
git status --short
git diff -- crates/pumpkin-plugin-wit crates/pumpkin-plugin-api tools/pumpkin-api-compiler/contracts
cargo check --locked -p pumpkin-wasm-host
```

`event-wit-check` 将根据 Rust 代码生成的文件和事件锁文件与磁盘上的版本进行比较，不会写入文件。对当前启用的版本运行 `api check` 时，除了做同样的比较，还会验证已冻结的历史版本和迁移决策。通常只需运行后者。

### 测试生成器

在构建机上运行生成器测试前，请确保 Pumpkin 源码和 `rustfmt` 都可用。Android CI 会先在宿主机上运行这些测试，再启动模拟器。

```sh
cargo test --locked -p pumpkin-api-compiler -p pumpkin-codegen
```

如果在全新检出的代码中重新生成 SDK 绑定后出现差异，请检查 `crates/pumpkin-plugin-api/bindings.rs.in` 的换行符。Git 检出这份模板时应使用 LF 换行符。重新生成之前，运行 `git ls-files --eol crates/pumpkin-plugin-api/bindings.rs.in`，确认输出中有 `w/lf`。

## 检查单个事件 {#inspect}

这些命令会将结果写到标准输出。每次只运行一种模式。下面的过滤命令使用 [jq](https://jqlang.org/)，以[玩家速度事件](./events#writeback)为例。

::: code-group

```sh [Rust 字段]
cargo run --locked -p pumpkin-codegen -- event-ir |
  jq '.PlayerVelocityEvent | {cancellable, writeback}'
```

```sh [WIT 字段]
cargo run --locked -p pumpkin-codegen -- event-ir-v0.2 |
  jq '.[] | select(.case == "player-velocity") | .fields[] | {name, sources, writable}'
```

```sh [生成的 WIT]
cargo run --locked -p pumpkin-codegen -- event-wit |
  grep -A 6 'record player-velocity-event'
```

```sh [游戏代码]
cargo run --locked -p pumpkin-codegen -- event-coverage |
  jq '.PlayerVelocityEvent | {dispatch, returned_fields_used}'
```

:::

1. **`event-ir`** 显示编译器从 Rust 代码中读取的内容。用结构体的 Rust 名称查找它。如果找不到，请检查模块声明和 `#[derive(Event)]`。
2. **`event-ir-v0.2`** 显示解析后的字段和转换方式。后缀必须与当前启用的契约一致。如果启用的是 `0.3`，请使用 `event-ir-v0.3`。这个命令不支持任意指定已冻结的版本。
3. **`event-wit`** 输出编译器将生成的事件接口。你可以在这里找到记录及其访问器。仅凭 WIT 无法判断哪些字段可写。
4. **`event-coverage`** 扫描源码，查找构造和分派事件的位置，以及使用返回值的地方。请查看报告中的调用位置，并在游戏中验证结果。

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage-check
```

这条命令会把未检测到分派调用的事件与 [dispatch-gaps.txt](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/contracts/dispatch-gaps.txt) 进行比对。无论是新增的遗漏还是已补上的分派，命令都会报告，后者也可能导致检查失败。请核实调用方，并根据实际情况更新列表。

## 比较两个契约 {#compare}

假设我们刚在[小游戏示例](./compatibility#route)中用 `set-display-name(none)` 替换了 `clear-display-name()`。这里把已冻结的契约称为 `0.2`，正在修改的契约称为 `0.3`。Pumpkin 目前只随附 `0.2` 契约。要跟着示例操作，请在临时检出的工作副本中[准备下一版契约](#freeze)。查看 [lib.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/lib.rs) 中的 `active_contract!`，将示例中的版本号替换为你实际使用的版本号。

命令参数采用 `MAJOR.MINOR` 格式，即主版本号和次版本号。`pumpkin:plugin@0.2.1` 包位于 `crates/pumpkin-plugin-wit/v0.2/`，对应的契约位于 `tools/pumpkin-api-compiler/contracts/v0_2/`，命令行参数应填 `0.2`。

### 1. 找出变更

```sh
cargo run --locked -p pumpkin-codegen -- api diff 0.2 0.3 |
  jq '.["pumpkin:plugin/player/[method]player.clear-display-name"]'
```

```json
["requires_adapter", "operation removed or renamed"]
```

`api diff OLD NEW` 比较解析后的包，包括嵌套类型及使用这些类型的操作所发生的变化。新增项标记为 `compatible`，已删除的声明标记为 `incompatible`，需要进一步处理的操作或布局标记为 `requires_adapter`。事件策略的变化列在 `event-policy/<case>` 下，`before` 和 `after` 分别给出变更前后的值。

即使迁移已经可以正常工作，差异报告中仍可能出现已删除的方法。用接下来的两条命令检查迁移规则。

### 2. 找出尚未决定的迁移项

```sh
cargo run --locked -p pumpkin-codegen -- api draft 0.3
```

`api draft VERSION` 读取迁移链，列出尚待决定的迁移项。它不会创建 JSON 文件。例如，在临时工作副本中删除[显示名称迁移规则](./compatibility#route)里的默认值，就会看到下面这行输出。

```text
pumpkin:plugin/player/[method]player.clear-display-name/name needs a valid explicit default
```

旧调用没有 `name` 参数。请在 `rules.defaults` 中恢复该条目，将值设为 `null`。如果所有迁移项都已处理，命令就不会输出任何内容。

即使列出了待处理的迁移项，`draft` 也可能以成功状态退出。CI 中请使用 `api check [VERSION]`，它遇到这些待处理项会返回失败。如果 JSON 无效、前后版本的关联断开，或者当前启用版本的生成文件已过时，这两条命令都可能在列出待处理项前中止。

### 3. 检查生成的调用

```sh
cargo run --locked -p pumpkin-codegen -- api plan 0.2 0.3 |
  jq '.[] | select(.source == "pumpkin:plugin/player/[method]player.clear-display-name")'
```

`api plan OLD [INTERMEDIATE ...] NEW` 读取每个后续版本的 `migration.json`，合并各步迁移并检查目标版本，最后输出 JSON。请按顺序列出每一个版本。例如，从 0.2 经 0.3 迁移到 0.4，使用 `api plan 0.2 0.3 0.4`。输出说明第一个版本的调用如何转到最后一个版本。要单独检查最后一步，请使用 `api plan 0.3 0.4`。

| 字段 | 含义 |
| --- | --- |
| `source`、`target` | 插件调用的操作，以及宿主将调用转发到的目标操作。 |
| `args` | 从零开始的输入位置、显式默认值，以及适配器在需要时接收的目标函数。方法的接收者算作第 0 个输入。 |
| `resources`、`receiver` | 句柄的所有权转移、资源投影，或旧插件仍会传入的服务接收者。 |
| `adapter` | 处理该操作的 Rust 辅助函数。如果编译器可以直接生成调用，则为 `null`。 |
| `callback`、`callback_context` | 调用是否由 Pumpkin 发起并指向插件，以及 Pumpkin 必须提供哪些旧版上下文。 |
| `discard_status`、`retired_stub` | 旧调用方无法接收的状态，或旧版的桩函数。 |

部分字段只在调用路径用到时才会出现。迁移计划省略了内部的类型转换。要确认转换可用，请查看[类型规则](./compatibility#types)并编译宿主。

## 冻结发布版本并准备下一版契约 {#freeze}

这些命令会**写入契约文件**，适用于准备新版本时。日常修改只需在当前启用的开发版契约上[重新生成绑定](#generate)。

下面的示例假设本地检出的代码已启用 0.3，且该版本尚未冻结。执行后会创建 0.4 契约，供后续开发使用。

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo run --locked -p pumpkin-codegen -- api freeze 0.3
cargo run --locked -p pumpkin-codegen -- api new 0.4
cargo run --locked -p pumpkin-codegen -- api diff 0.3 0.4
```

`api freeze MAJOR.MINOR` 只接受当前启用的版本。命令会检查生成文件和迁移规则，然后写入 [frozen.json](./compatibility#versions)。此后如果再针对这个契约执行生成操作，命令会显示 `v0.3 is frozen` 并停止。

`api new MAJOR.MINOR` 要求当前启用的契约是新版本的前一版，且已经冻结。命令会为新版本创建 WIT 和契约两个目录，复制 WIT 和模板，更新包头，保护从上一版继承的事件顺序，并创建规则为空的 `migration.json`。首次比较的结果应为 `{}`。

此时启用的仍是 0.3。要开始开发 0.4，维护者需将 `active_contract!(0, 3)` 改为 `active_contract!(0, 4)`，检查运行时的版本选择逻辑和 SDK 绑定，然后重新生成。即使修改了准备中的契约，也要等到启用该契约后，才能看到新的 Rust 事件策略。[测试用例](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L922-L951)演示了如何在临时目录中冻结一个契约并准备下一版。

## 故障排查 {#errors}

运行 `cargo run --locked -p pumpkin-codegen -- api help` 查看支持的版本管理命令。`api` 和 `api --help` 也会输出相同的用法说明。在执行任何 `api` 命令之前，命令行工具都会读取迁移辅助函数并验证已冻结的快照，即使只是查看帮助也一样。

### 生成失败

- **`v… is stale` 或 `event ABI lock is stale`**。查看报错中提到的文件。重新生成当前启用版本的文件，再检查差异。如果改动了数据生成器，请使用 `wit`。
- **`published event ABI order or method placement changed`**。对照已发布的事件顺序检查 `abi.lock`。恢复已有条目，让编译器在末尾追加新条目。找不到已锁定的事件也可能是因为模块或事件改了名。
- **`unsupported event contract`**。请原样使用命令输出的后缀。创建下一版契约的目录不会改变当前启用的版本。
- **`event coverage must run on its own`**。请将覆盖率检查与生成操作分开运行。检查事件的各个模式也都只接受一个参数。
- 如果错误涉及 Rust 属性或接收者，请先查看[方法与资源](./methods#check)。如果出现 `extensions need replace writeback`，请检查[事件策略](./events#teleport)。

### 迁移验证失败

- **`frozen v… WIT, ABI or policy changed`**。对照发布版本检查已冻结的包、模板、锁文件、前缀文件和历史迁移规则。如果这个版本仍处于启用状态，还要检查 Rust 事件策略是否有变化。请在下一版本中进行新的改动。
- **`must reference the preceding frozen version`**。检查目标版本迁移文件中的 `from`。如果报错中出现 `v… follows v…`，请在迁移计划中补上缺失的中间版本。
- **`unknown migration source` 或 `unused migration default`**。请从旧版包中复制路径。新增尾部参数的默认值路径由旧操作路径和新参数名组成。
- **`declare creates`**。确认该调用是在创建值还是更新值。更新时需要保留旧插件无法提供的字段。[记录迁移](./compatibility#types)一节解释了两种情况的区别。
- **`missing adapter` 或 `expected sync adapter`**。检查 `runtime/migrations.rs` 中函数的名称、可见性、参数个数和执行模式。类型转换函数接收一个值。操作的辅助函数还要接收宿主状态或访问器。
- **`redundant manual adapter`**。删除多余的辅助函数映射。如果行为确实有变，请在 [`semantics`](./compatibility#adapters) 中说明变化并测试差异。
- **`requires rules.direct`**。从最早出现问题的版本开始检查调用路径。在新的迁移步骤中添加[直接迁移规则](./compatibility#direct)，保持已冻结的文件不变。
- **`callback signature changes are unsupported`**。检查两个 WIT world 中导出的回调。[`callback_context`](./compatibility#callbacks) 可以处理移除一个按所有权传递的服务参数的情况。其他更改可能需要调整运行时。

### 迁移计划检查通过，插件却无法加载

检查构建出的组件版本、正在运行的宿主接受哪些版本，以及插件是否使用原生 WIT 加载器。即使新契约的迁移计划检查通过，也不会自动启用该契约。同一非零主版本下的两个稳定次版本还需要分别使用独立的 Wasmtime 链接器。生成器会拒绝这种版本重叠。

[已发布 SDK 兼容性测试](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/tests/released.py)使用已发布的 0.2 SDK 和本地代码中的 SDK 各构建一个插件，在同一台服务器上加载它们，并比较两者报告的结果。运行前，请确保 Git 历史中包含发布时的提交，并已安装 Rust 的 `wasm32-wasip3` 编译目标。

```sh
python3 tools/pumpkin-api-compiler/tests/released.py
```
