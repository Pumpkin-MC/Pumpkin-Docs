<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# 編譯器內部原理

在[新增函式](./adding-a-function)中，我們撰寫的 `parse_many` 接收一個由多個字串組成的切片。WIT 把它寫成 `list<string>`，而開啟生成的主機實作，看到的卻是 `Vec<String>`。切片到哪裡去了？

切片還在。即使已經收集到足夠的資訊來生成 WIT，編譯器仍會保留 Rust 簽名。下面我們就跟著這個引數走一遍建置流程。

<ApiCompiler diagram="internals" left="Cargo" right="程式碼生成" package-label="WIT 套件" />

## 讀取 Rust 原始碼 {#source}

從 [`api::collect`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L672) 開始。它開啟 `pumpkin-plugin-host/src/lib.rs`，呼叫 `syn::parse_file`，得到一棵 Rust 語法樹。收集器遇到 `pub mod uuid;` 宣告時，就會開啟 `uuid.rs`。它也能讀取行內模組，或是包含 `mod.rs` 的目錄。

在模組中，`parse_many` 是一個函式項。收集器能看到它的屬性、文件、引數和傳回型別，不需執行函式就能知道傳回值的型別。如果把函式本體中的 `map` 換成 `filter_map`，即使簽名沒有變化，插件也可能無法正常運作。

僅憑語法能取得的資訊有限。如果兩個模組都定義了 `Player`，單看名稱就無法判斷函式使用的是哪個資源。編譯器會沿著明確匯入的路徑[查詢對應的 Rust 定義](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/sources.rs)，也能追蹤本機工作區中的相依關係。請明確匯入公開簽名中使用的型別。收集器不會像 rustc 那樣展開萬用字元匯入。

讀取簽名之前，編譯器會按介面和 WIT 型別名[為宣告建立索引](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L459-L536)。這樣，即使收集器先讀取 `boss_bar`，`boss_bar` 也能匯入 `player`。使用相同 `API_INTERFACE` 值的模組會將宣告寫入同一個索引。只要控制代碼屬於目前介面，即使它在另一個模組中宣告，也不需在 WIT 中用 `use` 匯入。

## 編譯器保留了哪些資訊？ {#ir}

編譯器將同一介面的宣告彙總到一個 [`Interface`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L557) 中，每個匯出的函式對應一個 [`Operation`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L370)。這些 Rust 結構體就是中間表示（IR）。下面用 JSON 展示 `parse_many` 的相關欄位，方便查看巢狀關係。

::: code-group

```rust [Rust]
#[api(since = "0.2.1")]
#[must_use]
pub fn parse_many(entries: &[String]) -> Vec<Option<Uuid>> {
    entries.iter().map(|entry| parse(entry)).collect()
}
```

```json [Operation]
{
  "path": "pumpkin_plugin_host::uuid::parse_many",
  "name": "parse-many",
  "kind": "Function",
  "execution": "Sync",
  "params": [
    { "Guest": ["entries", { "Slice": { "Scalar": "String" } }] }
  ],
  "result": { "List": { "Option": { "Named": "Uuid" } } },
  "gate": { "since": "0.2.1" }
}
```

```wit [WIT]
@since(version = 0.2.1)
parse-many: func(entries: list<string>) -> list<option<uuid>>;
```

:::

注意引數中的 `Slice` 和傳回值中的 `List`。[operations.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/operations.rs) 會把兩者都轉換成 `list`。如果只保留 WIT，我們就無法判斷應該把整個向量傳給 Rust 函式，還是只借給它一個切片。

`Guest` 表示該引數由插件提供。[主機上下文](./methods#errors)有單獨的 `Context` 條目。儘管上下文不會出現在 WIT 中，編譯器仍需知道呼叫 Rust 函式時應該把它插在哪個位置。

### 事件的處理流程

[`events::collect`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/events/mod.rs#L133) 逐一走訪 `pumpkin-core` 中的事件模組，記錄每個事件的欄位、處理函式能否取消該事件，以及回呼結束後如何套用變更。

以 `PlayerTeleportEvent` 為例。Rust 中的欄位名稱為 `from`，插件讀取的卻是 `from-position`。`yaw` 雖然也屬於這個 Rust 結構體，插件卻需要透過[單獨的記錄](./events#teleport)讀取它。

目前啟用的契約決定了這些欄位如何與已發布的事件順序和存取器對應。要查看這兩個階段的結果，可以比較 [`event-ir` 和指定版本的事件輸出](./commands#inspect)。上面分頁中的 JSON 展示的是一個操作，這些指令輸出的則是事件。

## 解析 WIT 套件 {#resolve}

此時我們已經有了 Rust 宣告、事件存取器和套件中原有的 WIT。一個 Rust 模組可以為另一個檔案中宣告的資源新增方法。因此，需要先把介面組裝起來，才能判斷所有名稱能否一一對應。

[`resolve_package`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L354) 將這些檔案交給 `wit_parser::SourceMap` 統一解析。例如，`option<uuid>` 中的 `uuid` 現在指向一個具體的記錄型別。缺少匯入或介面之間存在循環相依，都可能導致建置在這一步中止。

主機程式碼生成器會對照解析後的套件[檢查每個資源對應的控制代碼](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L371-L385)。即使生成的方法都沒用到某個資源，也能發現它的名稱是否拼錯。型別名稱正確但種類不符，同樣無法通過檢查。

有效的 WIT 套件仍可能與 Rust 定義不一致。如果我們在匯入宣告上使用 [`generate_from`](./methods#generating-enum-conversions)，編譯器會先檢查解析後的 WIT 型別，再生成轉換程式碼。即使記錄的名稱正確，也無法通過這項檢查，因為編譯器需要將 WIT 列舉的各個成員與 Rust 列舉的變體逐一比對。

## Cargo 建置了什麼？ {#host}

Wasm 主機的[建置指令碼](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs)會呼叫 [`prepare_bindings`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L402)。新增範例函式後，開啟主機 `OUT_DIR` 目錄下的 `api_host.rs`，搜尋 `fn parse_many`。以下是生成的程式碼，已調整格式以方便閱讀。

```rust
fn parse_many(
    &mut self,
    arg_0: Vec<String>,
) -> wasmtime::Result<Vec<Option<crate::pumpkin::plugin::uuid::Uuid>>> {
    Ok(pumpkin_plugin_host::uuid::parse_many(&arg_0)
        .into_iter()
        .map(|item| item.map(Into::into))
        .collect())
}
```

這就是開頭提到的切片。呼叫期間，主機擁有 `arg_0`，可以把這個向量以切片形式借給 `parse_many`，呼叫結束後再釋放向量。處理傳回值時，內層的 `map` 將每個 UUID 轉換成綁定中的記錄，同時保留每個 `None` 的位置。

在 `api_host.rs` 所在的目錄中，你還會看到以下檔案和目錄。

| 輸出 | 用途 |
| --- | --- |
| `wit/` | 本次建置組裝好的介面。 |
| `common.wit` 和 `wit_path.rs` | 分別提供 Wasmtime 使用的 world 和向綁定生成器提供輸入路徑的巨集。 |
| `event_bindings.rs` | 將事件型別及存取器與伺服器上的 Rust 事件關聯起來。 |
| `runtime_tracks.rs` | 包含為[跨版本匯入](./compatibility#automatic)生成的程式碼。 |
| `legacy_managers.rs` | 在需要時提供相容舊版管理器控制代碼的生成程式碼。 |

Cargo 可以重複使用 `OUT_DIR`。重複使用建置結果之前，編譯器會檢查輸入和生成檔案的指紋。重新生成時，它還會刪除不再屬於該套件的 WIT 檔案。只要遺留一個這樣的檔案，就可能讓已刪除的介面看起來仍然存在。

## 建置插件時會用到什麼？ {#sdk}

插件作者不需建置 Pumpkin 就能安裝 Rust SDK。因此，[`sync_package`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs#L51) 也會在 `pumpkin-plugin-api` 中準備一份 WIT 套件的複本。

- `wit/plugin.wit` 將所有介面放在同一個套件宣告下。編譯器會再次解析合併後的檔案，檢查完整的套件版本號。
- `src/generated/bindings.rs` 告訴 `wit_bindgen`，建置 SDK 時應根據該檔案中的哪個 world 生成綁定。
- `src/generated/sdk.rs` 公開 [SDK 的匯入項和便利方法](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/sdk.rs)。
- `src/generated/event_bindings.rs` 告訴 SDK 每個事件對應哪些存取器。

如果找不到某個函式，可以據此縮小排查範圍。如果主機的 `wit/uuid.wit` 中有 `parse-many`，而 SDK 的 `wit/plugin.wit` 中沒有，請[重新生成快照](./commands#generate)。如果兩處都有，請檢查插件使用的是哪一份 SDK。

<style scoped>
@media (max-width: 420px) {
  th, td, table code { overflow-wrap: anywhere; }
}
</style>
