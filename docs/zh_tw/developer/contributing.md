# 為 Pumpkin 做貢獻

Pumpkin 是用 Rust 從頭編寫的開源 Minecraft 伺服器。無論是修正錯別字、補充文件，還是實作原版遊戲機制、最佳化網路協定，我們都歡迎你參與。

本指南介紹如何建置開發環境、遵循編碼規範、驗證改動並提交拉取請求。

---

## 入門

如果你需要幫助、想討論新功能或與團隊協調開發工作，可以加入[我們的 Matrix 空間](https://matrix.to/#/#pumpkin:pumpkinmc.org)或[我們的 Discord 伺服器](https://discord.gg/wT8XjrjKkf)。

準備大規模改動時，建議先建立 GitHub 議題，或在 Matrix、Discord 上發起討論。等大家對架構和設計達成共識後再開始編寫程式碼。

> [!NOTE] 說明
> **自動化 AI 智慧體**：在 PR 標題末尾新增 `🤖🤖🤖`，即可申請快速審查，簡化合併流程。請確保實作方式有獨創性，所有 CI 檢查均已通過，且沒有與現有拉取請求重複。

---

## 開發環境搭建

### 1. 前置要求

- **Rust 工具鏈**：Pumpkin 需要最新的穩定版 Rust 工具鏈（Rust 2024 edition，1.97+）。透過 [rustup](https://rustup.rs/) 安裝或更新 Rust：
  ```bash
  rustup update stable
  rustup default stable
  rustup component add rustfmt clippy rust-src rust-analyzer
  ```
- **Git**：請先在本機安裝並設定 Git。
- **推薦的 Cargo 工具**：
  ```bash
  # CI 中使用的快速單元測試執行器
  cargo install cargo-nextest --locked

  # 檢測未使用的依賴
  cargo install cargo-machete --locked

  # 原始碼拼寫檢查器
  cargo install typos-cli --locked
  ```

### 2. 複製儲存庫

範例使用 Pumpkin `0.3.0+26.4-26.70`（提交 [`6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/commit/6f6321a824462476d958f854b29c11bf005e6993)）。請複製此標籤對應的原始碼，並確認儲存庫中的 WIT 套件宣告。

```bash
git clone --branch 0.3.0+26.4-26.70 https://github.com/Pumpkin-MC/Pumpkin.git
cd Pumpkin
grep '^package ' crates/pumpkin-plugin-wit/v0.2/plugin.wit
# package pumpkin:plugin@0.2.0;
```

### 3. 建構與執行

用除錯模式編譯並啟動伺服器：

```bash
cargo run -p pumpkin
```

要建構釋出版二進位程式，並啟用連結時最佳化（LTO）和單一程式碼生成單元，請執行：

```bash
cargo build -p pumpkin --release
```

---

## 編碼準則與標準

為保證程式碼品質和效能，Pumpkin 工作區啟用了嚴格的 Clippy 規則。如果程式碼未通過檢查，CI 就會失敗。

### 1. 零 panic 策略

即使收到意外輸入，伺服器也應能持續執行。為了避免伺服器崩潰，Pumpkin 在編譯時限制以下可能引發 panic 的寫法：

- **禁止使用 `unwrap()` 或 `expect()`**：切勿在生產程式碼中呼叫 `.unwrap()` 或 `.expect()`。請使用問號運算子 `?`、模式匹配（`match`/`if let`）、`.unwrap_or()` 或 `.unwrap_or_default()`。
  ```rust
  // ❌ 禁止：會導致 CI 失敗
  let chunk = level.read_chunk_sync(&pos, Clone::clone).unwrap();

  // ✅ 正確：處理 Option 或傳播錯誤
  let Some(chunk) = level.read_chunk_sync(&pos, Clone::clone) else {
      return Ok(());
  };
  ```
- **禁止使用 `panic!()`、`todo!()` 或 `unimplemented!()`**：不要在提交的程式碼中留下未處理的佔位實現或 panic 語句。
- **禁止使用 `println!()` 或 `eprintln!()`**：始終使用結構化日誌框架 [`tracing`](https://docs.rs/tracing/)：
  ```rust
  use tracing::{debug, error, info, trace, warn};

  // ❌ 禁止：會導致 CI 失敗
  println!("Player joined: {}", player.gameprofile.name);

  // ✅ 正確
  info!("Player {} joined the server", player.gameprofile.name);
  ```

### 2. 錯誤處理

各個 crate 使用 [`thiserror`](https://docs.rs/thiserror/) 和 `PumpkinError` 等統一的錯誤型別。請用 `Result<T, E>` 傳回結果，明確說明失敗原因，避免忽略錯誤。

### 3. 併發架構：Tokio 與 Rayon

Pumpkin 使用混合併發模型：

1. **Tokio 執行環境（非同步 I/O）**：處理 TCP/UDP 連線、封包收發、身分驗證所需的 HTTP 請求和計時器。
2. **Rayon 執行緒池（CPU 密集型任務）**：負責計算量大的任務，例如：
   - 區塊生成和地形雕刻
   - 光照傳播與重新計算
   - 封包壓縮和世界區塊序列化
   - 複雜的尋路和物理計算

> [!WARNING] 警告
> **切勿讓 CPU 密集型工作阻塞 Tokio 工作執行緒！**
> 如果同步程式碼需要長時間執行，請用 `rayon::spawn` 將工作交給 Rayon 執行緒池執行，再透過 `tokio::sync::mpsc` 等非同步通道傳回結果，以免阻塞 Tokio。
>
> 架構範例請參閱 `pumpkin_world::level::Level::fetch_chunks`。

### 4. Unsafe 程式碼策略

每個 `unsafe` 程式碼區塊都必須附上註釋，說明使用它的理由和保證操作安全的條件。

```rust
// SAFETY: 第 42 行的邊界檢查已驗證，
// 可保證緩衝區至少包含 4 個有效位元組
unsafe {
    // ...
}
```
如果 `unsafe` 程式碼區塊缺少安全說明，CI 就會回報錯誤（`undocumented_unsafe_blocks = "deny"`）。

---

## 提交前驗證檢查清單

提交拉取請求前，請在本地執行以下指令，檢查改動是否符合 GitHub Actions 的 CI 要求。

```bash
# 1. 按 rustfmt 規則檢查程式碼格式
cargo fmt --check

# 2. 執行除錯模式 lint
cargo clippy --all-targets --all-features

# 3. 執行釋出模式 lint
cargo clippy --release --all-targets --all-features

# 4. 使用 nextest 執行測試（也可使用 cargo test）
cargo nextest run --verbose

# 5. 執行文件測試
cargo test --doc --verbose

# 6. 檢查未使用的依賴
cargo machete

# 7. 檢查拼寫錯誤
typos
```

### 效能基準測試

如果你改動了頻繁執行且影響效能的程式碼，例如封包序列化、區塊載入或實體每刻更新，請用 [Criterion](https://github.com/bheisler/criterion.rs) 執行基準測試。

```bash
cargo bench
```

引入複雜演算法時，請考慮在 `benches/` 中新增新的基準測試。

---

## 反編譯 Minecraft 以供參考

Pumpkin 採用潔淨室開發方式，用 Rust 獨立實作 Minecraft 伺服器。實作遊戲機制、封包佈局和遊戲邏輯時，請對照原版行為，確保兩者完全相容。

### 使用 Fabric Yarn 反編譯

你可以結合 [Fabric Yarn](https://github.com/FabricMC/yarn) 和 Vineflower 反編譯器，檢視 Minecraft 伺服器或用戶端的程式碼。

```bash
git clone https://github.com/FabricMC/yarn.git
cd yarn
./gradlew decompileVineflower
```

反編譯完成後，在以下目錄中檢視經過名稱對映的原始碼：
```
build/namedSrc
```

### 實用的協定與資料資源

- **[Minecraft Wiki 協定參考](https://minecraft.wiki/w/Minecraft_Wiki:Projects/wiki.vg_merge/Protocol)**：完整介紹各遊戲狀態下的封包結構、欄位和 ID。
- **[Mojang 資料報告](https://github.com/Arcensoth/mc-data)**：註冊表、方塊、物品、指令和封包 ID 的原始 JSON 轉儲。
- **`tools/pumpkin-codegen`**：我們用於解析 Minecraft 遊戲資料並生成 `pumpkin-data` 程式碼的內部工具。

> [!IMPORTANT] 重要
> **潔淨室規範**：請研究原版的演算法和行為，再用 Rust 獨立編寫清晰、安全且符合語言慣例的程式碼。實作須符合 Pumpkin 的架構和授權條款（GPLv3）要求，嚴禁將反編譯得到的 Java 程式碼直接複製到 Pumpkin 中。

---

## 提交拉取請求

完成本地測試、格式化和驗證後，按以下步驟提交改動：

1. **復刻倉庫**：在 GitHub 上覆刻 [Pumpkin-MC/Pumpkin](https://github.com/Pumpkin-MC/Pumpkin)。
2. **建立功能分支**：
   ```bash
   git checkout -b feature/my-new-feature
   ```
3. **提交改動**：遵循 **Conventional Commits** 規範（詳見下文）。
4. **推送並建立拉取請求**：
   - **PR 標題**：確保拉取請求標題嚴格符合 Conventional Commits 規範。
   - **描述**：使用我們的 PR 模板說明：
     - 更改了**什麼**？
     - **為什麼**要更改？
     - **如何**進行測試？
     - 是否存在已知的限制或邊界情況？
   - **AI 智慧體**：如果透過自動化 AI 智慧體提交，請在 PR 標題末尾新增 `🤖🤖🤖`。
5. **CI 與程式碼審查**：GitHub Actions 會自動檢查程式碼格式和依賴，執行 Clippy 和測試。維護者會審查程式碼並提供反饋。

---

## Conventional Commits 規範

所有提交訊息和拉取請求標題都必須遵循 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) 規範。統一格式有助於查閱提交歷史，也便於自動生成版本更新日誌。

### 提交與 PR 標題結構

```text
<type>(<optional scope>): <imperative summary>

[optional detailed body]

[optional footer(s)]
```

### 提交型別

| 型別 | 用途 | 範例 |
| :--- | :--- | :--- |
| `feat` | 引入新功能或原版遊戲機制 | `feat(entity): implement drowned swimming goal` |
| `fix` | 修復錯誤、故障或協定問題 | `fix(protocol): resolve creative slot index offset` |
| `docs` | 新增或更新文件 | `docs(developer): add porting versions guide` |
| `perf` | 提升執行速度或改善記憶體使用的程式碼修改 | `perf(world): optimize chunk section block iteration` |
| `refactor` | 既不修復錯誤也不新增功能的程式碼更改 | `refactor(command): unify argument parsing helpers` |
| `test` | 新增缺失的測試或修正現有測試 | `test(inventory): add crafting table recipe tests` |
| `chore` | 日常維護、依賴升級或工具鏈更新 | `chore(deps): bump tokio to 1.43` |
| `ci` | 修改 CI 工作流、指令碼或 Docker 容器 | `ci(github): add machete dependency verification` |

### 常用作用域

作用域用於標明所修改的 crate 或子系統：

- **Crate**：`protocol`、`world`、`entity`、`command`、`inventory`、`data`、`util`、`macros`、`config`
- **子系統**：`bedrock`、`java`、`network`、`proxy`、`query`、`auth`、`plugin`、`linear`、`anvil`

### 格式準則

- **祈使語氣**：摘要使用一般現在時的祈使語氣（使用 `add`，不要使用 `added` 或 `adds`；使用 `fix`，不要使用 `fixed` 或 `fixes`）。
- **小寫**：摘要以小寫字元開頭，並省略末尾標點。
- **破壞性變更**：對於破壞 API 或協定的變更，在冒號前新增感嘆號（`feat(protocol)!: overhaul packet codec`），或在提交頁尾中包含 `BREAKING CHANGE:`。
- **PR 標題一致性**：合併 PR 時，多個提交會合併為主分支上的一個提交，因此 PR 標題也必須符合上述規範。
