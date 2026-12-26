# 編譯器指令

請在 **Pumpkin 伺服器儲存庫**的根目錄下執行這些指令。API 編譯器是一個 Rust 函式庫。Cargo 在建置主機時會呼叫它，`pumpkin-codegen` 則提供了一組指令，供你檢查和更新納入 Git 版本控制的檔案。

如果你剛拉取了一個分支，想檢查它是否正常，可以先執行下面兩個指令。它們都不會改寫契約。

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```

執行 `cargo run --locked -p pumpkin-codegen -- api help`，查看本機程式碼支援哪些版本管理指令。

| 遇到的情況 | 從哪裡開始 |
| --- | --- |
| 修改了 Rust 方法或事件 | [重新生成綁定](#generate) |
| 處理函式無法修改某個欄位 | [檢查事件](#inspect) |
| 已發布的方法被移動或刪除 | [比較兩個契約](#compare) |
| 準備發布新版本 | [凍結目前契約並準備下一版](#freeze) |
| 檢查失敗 | [找出最先失敗的步驟](#errors) |

## 重新生成綁定 {#generate}

假設你給某個[資源](./methods#resource)新增了一個方法。建置伺服器時，生成的主機程式碼會寫入 Cargo 的 `OUT_DIR`。本機 SDK 仍然讀取自己儲存的介面複本。請用第一個分頁中的指令更新這份複本。如果這次改動還涉及自動生成的遊戲資料或封包對映，請改用第二個分頁中的指令。

::: code-group

```sh [Rust API 變更]
cargo run --locked -p pumpkin-codegen -- event-wit-sync
cargo run --locked -p pumpkin-codegen -- api check
```

```sh [完整生成 WIT]
cargo run --locked -p pumpkin-codegen -- wit
cargo run --locked -p pumpkin-codegen -- api check
```

:::

從名稱來看，`event-wit-sync` 似乎只處理事件。實際上，它會同時讀取主機的 `#[api]` 宣告和核心模組中的事件。它會更新生成的 WIT 介面、Rust SDK 快照和綁定，並將新增的事件型別追加到 `abi.lock`。`wit` 還會執行由資料驅動的 WIT 生成器並更新封包對映。兩個指令都會寫入目前啟用的開發版契約。

檢查發生變動的檔案。如果你只改了方法本體，簽名和文件都沒變，那麼 WIT 沒有差異是正常的。

```sh
git status --short
git diff -- crates/pumpkin-plugin-wit crates/pumpkin-plugin-api tools/pumpkin-api-compiler/contracts
cargo check --locked -p pumpkin-wasm-host
```

`event-wit-check` 將根據 Rust 程式碼生成的檔案和事件鎖定檔與磁碟上的版本進行比較，不會寫入檔案。對目前啟用的版本執行 `api check` 時，除了做同樣的比較，還會驗證已凍結的歷史版本和遷移決策。通常只需執行後者。

### 測試生成器

請在負責建置的電腦上執行生成器測試，並確認該電腦有 Pumpkin 原始碼和 `rustfmt`。Android CI 會先在主機上執行這些測試，再啟動模擬器。

```sh
cargo test --locked -p pumpkin-api-compiler -p pumpkin-codegen
```

如果在全新簽出的程式碼中重新生成 SDK 綁定後出現差異，請檢查 `crates/pumpkin-plugin-api/bindings.rs.in` 的換行字元。Git 簽出這份範本時應使用 LF 換行字元。重新生成之前，執行 `git ls-files --eol crates/pumpkin-plugin-api/bindings.rs.in`，確認輸出中有 `w/lf`。

## 檢查單一事件 {#inspect}

這些指令會將結果寫到標準輸出。每次只執行一種模式。下面的篩選指令使用 [jq](https://jqlang.org/)，以[玩家速度事件](./events#writeback)為例。

::: code-group

```sh [Rust 欄位]
cargo run --locked -p pumpkin-codegen -- event-ir |
  jq '.PlayerVelocityEvent | {cancellable, writeback}'
```

```sh [WIT 欄位]
cargo run --locked -p pumpkin-codegen -- event-ir-v0.2 |
  jq '.[] | select(.case == "player-velocity") | .fields[] | {name, sources, writable}'
```

```sh [生成的 WIT]
cargo run --locked -p pumpkin-codegen -- event-wit |
  grep -A 6 'record player-velocity-event'
```

```sh [遊戲程式碼]
cargo run --locked -p pumpkin-codegen -- event-coverage |
  jq '.PlayerVelocityEvent | {dispatch, returned_fields_used}'
```

:::

1. **`event-ir`** 顯示編譯器從 Rust 程式碼中讀取的內容。用結構體的 Rust 名稱查詢它。如果找不到，請檢查模組宣告和 `#[derive(Event)]`。
2. **`event-ir-v0.2`** 顯示解析後的欄位和轉換方式。尾碼必須與目前啟用的契約一致。如果啟用的是 `0.3`，請使用 `event-ir-v0.3`。這個指令不支援任意指定已凍結的版本。
3. **`event-wit`** 輸出編譯器將生成的事件介面。你可以在這裡找到記錄及其存取器。僅憑 WIT 無法判斷哪些欄位可寫。
4. **`event-coverage`** 掃描原始碼，查詢建立和分派事件的位置，以及使用傳回值的地方。請查看報告中的呼叫位置，並在遊戲中驗證結果。

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage-check
```

這個指令會把未偵測到分派呼叫的事件與 [dispatch-gaps.txt](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/contracts/dispatch-gaps.txt) 進行比對。無論是新增的遺漏還是已補上的分派，指令都會報告，後者也可能導致檢查失敗。請確認呼叫端的程式碼，並根據實際情況更新清單。

## 比較兩個契約 {#compare}

假設我們剛在[小遊戲範例](./compatibility#route)中用 `set-display-name(none)` 替換了 `clear-display-name()`。這裡把已凍結的契約稱為 `0.2`，正在修改的契約稱為 `0.3`。Pumpkin 目前只隨附 `0.2` 契約。要跟著範例操作，請在暫時簽出的工作複本中[準備下一版契約](#freeze)。查看 [lib.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/lib.rs) 中的 `active_contract!`，將範例中的版本號替換為你實際使用的版本號。

指令引數採用 `MAJOR.MINOR` 格式，即主版本號和次版本號。`pumpkin:plugin@0.2.1` 套件位於 `crates/pumpkin-plugin-wit/v0.2/`，對應的契約位於 `tools/pumpkin-api-compiler/contracts/v0_2/`，命令列引數應填 `0.2`。

### 1. 找出變更

```sh
cargo run --locked -p pumpkin-codegen -- api diff 0.2 0.3 |
  jq '.["pumpkin:plugin/player/[method]player.clear-display-name"]'
```

```json
["requires_adapter", "operation removed or renamed"]
```

`api diff OLD NEW` 比較解析後的套件，包括巢狀型別及使用這些型別的操作所發生的變化。新增項標記為 `compatible`，已刪除的宣告標記為 `incompatible`，需要進一步處理的操作或資料配置標記為 `requires_adapter`。事件策略的變化列在 `event-policy/<case>` 下，`before` 和 `after` 分別給出變更前後的值。

即使遷移已經可以正常運作，差異報告中仍可能出現已刪除的方法。用接下來的兩個指令檢查遷移規則。

### 2. 找出尚未決定的遷移項

```sh
cargo run --locked -p pumpkin-codegen -- api draft 0.3
```

`api draft VERSION` 讀取遷移鏈，列出尚待決定的遷移項。它不會建立 JSON 檔案。例如，在暫存的工作複本中刪除[顯示名稱遷移規則](./compatibility#route)裡的預設值，就會看到下面這行輸出。

```text
pumpkin:plugin/player/[method]player.clear-display-name/name needs a valid explicit default
```

舊呼叫沒有 `name` 引數。請在 `rules.defaults` 中恢復該條目，將值設為 `null`。如果所有遷移項都已處理，指令就不會輸出任何內容。

即使列出了待處理的遷移項，`draft` 也可能以成功狀態結束。CI 中請使用 `api check [VERSION]`，它遇到這些待處理項會傳回失敗。如果 JSON 無效、前後版本的關聯斷開，或者目前啟用版本的生成檔案已過時，這兩個指令都可能在列出待處理項前中止。

### 3. 檢查生成的呼叫

```sh
cargo run --locked -p pumpkin-codegen -- api plan 0.2 0.3 |
  jq '.[] | select(.source == "pumpkin:plugin/player/[method]player.clear-display-name")'
```

`api plan OLD [INTERMEDIATE ...] NEW` 讀取每個後續版本的 `migration.json`，合併各步遷移並檢查目標版本，最後輸出 JSON。請按順序列出每一個版本。例如，從 0.2 經 0.3 遷移到 0.4，使用 `api plan 0.2 0.3 0.4`。輸出說明第一個版本的呼叫如何轉到最後一個版本。要單獨檢查最後一步，請使用 `api plan 0.3 0.4`。

| 欄位 | 含義 |
| --- | --- |
| `source`、`target` | 插件呼叫的操作，以及主機將呼叫轉發到的目標操作。 |
| `args` | 從零開始的輸入位置、明確指定的預設值，以及轉接器在需要時接收的目標函式。方法的接收者算作第 0 個輸入。 |
| `resources`、`receiver` | 控制代碼的所有權轉移、資源投影，或舊插件仍會傳入的服務接收者。 |
| `adapter` | 處理該操作的 Rust 輔助函式。如果編譯器可以直接生成呼叫，則為 `null`。 |
| `callback`、`callback_context` | 呼叫是否由 Pumpkin 發起並指向插件，以及 Pumpkin 必須提供哪些舊版上下文。 |
| `discard_status`、`retired_stub` | 舊呼叫端無法接收的狀態，或舊版的虛設函式。 |

部分欄位只在呼叫路徑用到時才會出現。遷移計畫省略了內部的型別轉換。要確認轉換可用，請查看[型別規則](./compatibility#types)並編譯主機。

## 凍結發布版本並準備下一版契約 {#freeze}

這些指令會**寫入契約檔案**，適用於準備新版本時。日常修改只需在目前啟用的開發版契約上[重新生成綁定](#generate)。

下面的範例假設本機簽出的程式碼已啟用 0.3，且該版本尚未凍結。執行後會建立 0.4 契約，供後續開發使用。

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo run --locked -p pumpkin-codegen -- api freeze 0.3
cargo run --locked -p pumpkin-codegen -- api new 0.4
cargo run --locked -p pumpkin-codegen -- api diff 0.3 0.4
```

`api freeze MAJOR.MINOR` 只接受目前啟用的版本。指令會檢查生成檔案和遷移規則，然後寫入 [frozen.json](./compatibility#versions)。此後如果再針對這個契約執行生成操作，指令會顯示 `v0.3 is frozen` 並停止。

`api new MAJOR.MINOR` 要求目前啟用的契約是新版本的前一版，且已經凍結。指令會為新版本建立 WIT 和契約兩個目錄，複製 WIT 和範本，更新套件宣告，保護從上一版繼承的事件順序，並建立規則為空的 `migration.json`。首次比較的結果應為 `{}`。

此時啟用的仍是 0.3。要開始開發 0.4，維護者需將 `active_contract!(0, 3)` 改為 `active_contract!(0, 4)`，檢查執行階段的版本選擇邏輯和 SDK 綁定，然後重新生成。即使修改了準備中的契約，也要等到啟用該契約後，才能看到新的 Rust 事件策略。[測試案例](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L922-L951)示範了如何在暫存目錄中凍結一個契約並準備下一版。

## 疑難排解 {#errors}

執行 `cargo run --locked -p pumpkin-codegen -- api help` 查看支援的版本管理指令。`api` 和 `api --help` 也會輸出相同的用法說明。在執行任何 `api` 指令之前，命令列工具都會讀取遷移輔助函式並驗證已凍結的快照，即使只是查看說明也一樣。

### 生成失敗

- **`v… is stale` 或 `event ABI lock is stale`**。查看錯誤訊息中提到的檔案。重新生成目前啟用版本的檔案，再檢查差異。如果改動了資料生成器，請使用 `wit`。
- **`published event ABI order or method placement changed`**。對照已發布的事件順序檢查 `abi.lock`。恢復已有條目，讓編譯器在末尾追加新條目。找不到已鎖定的事件也可能是因為模組或事件改了名。
- **`unsupported event contract`**。請原樣使用指令輸出的尾碼。建立下一版契約的目錄不會改變目前啟用的版本。
- **`event coverage must run on its own`**。請將覆蓋率檢查與生成操作分開執行。檢查事件的各個模式也都只接受一個引數。
- 如果錯誤涉及 Rust 屬性或接收者，請先查看[方法與資源](./methods#check)。如果出現 `extensions need replace writeback`，請檢查[事件策略](./events#teleport)。

### 遷移驗證失敗

- **`frozen v… WIT, ABI or policy changed`**。對照發布版本檢查已凍結的套件、範本、鎖定檔、前置詞檔案和歷史遷移規則。如果這個版本仍處於啟用狀態，還要檢查 Rust 事件策略是否有變化。請在下一版本中進行新的改動。
- **`must reference the preceding frozen version`**。檢查目標版本遷移檔案中的 `from`。如果錯誤訊息中出現 `v… follows v…`，請在遷移計畫中補上缺失的中間版本。
- **`unknown migration source` 或 `unused migration default`**。請從舊版套件中複製路徑。在末尾新增引數時，其預設值路徑由舊操作路徑和新引數名稱組成。
- **`declare creates`**。確認該呼叫是在建立值還是更新值。更新時需要保留舊插件無法提供的欄位。[記錄遷移](./compatibility#types)一節解釋了兩種情況的區別。
- **`missing adapter` 或 `expected sync adapter`**。檢查 `runtime/migrations.rs` 中函式的名稱、可見性、引數個數和執行模式。型別轉換函式接收一個值。操作的輔助函式還要接收主機狀態或存取器。
- **`redundant manual adapter`**。刪除多餘的輔助函式對映。如果行為確實有變，請在 [`semantics`](./compatibility#adapters) 中說明變化並測試差異。
- **`requires rules.direct`**。從最早出現問題的版本開始檢查呼叫路徑。在新的遷移步驟中加入[直接遷移規則](./compatibility#direct)，保持已凍結的檔案不變。
- **`callback signature changes are unsupported`**。檢查兩個 WIT world 中匯出的回呼。[`callback_context`](./compatibility#callbacks) 可處理移除一個會轉移所有權的服務引數的情況。其他變更可能需要調整執行階段。

### 遷移計畫通過檢查，插件卻無法載入

檢查建置完成的元件版本、正在執行的主機接受哪些版本，以及插件是否使用原生 WIT 載入器。即使新契約的遷移計畫通過檢查，也不會自動啟用該契約。同一非零主版本下的兩個穩定次版本還需要分別使用獨立的 Wasmtime 連結器。生成器會拒絕這種版本重疊。

[已發布 SDK 相容性測試](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/tests/released.py)使用已發布的 0.2 SDK 和本機程式碼中的 SDK 各建置一個插件，在同一臺伺服器上載入它們，並比較兩者報告的結果。執行前，請確保 Git 歷史中包含發布時的提交，並已安裝 Rust 的 `wasm32-wasip3` 編譯目標。

```sh
python3 tools/pumpkin-api-compiler/tests/released.py
```
