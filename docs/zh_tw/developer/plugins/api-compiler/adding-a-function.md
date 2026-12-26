# 新增函式

假設我們開發的小遊戲會從檔案中讀取玩家 UUID 清單。有玩家反映自己無法加入遊戲。我們希望能告訴編輯這份檔案的人該修改哪一行。

我們已經有了 [`uuid.parse`](./methods#free-functions)，可以逐行呼叫。現在來新增一個名為 `parse_many` 的函式，讓它一次接收整個清單，並保留每一行對應的位置。

## 遇到格式錯誤的行怎麼辦？

假設讀到了以下三行。

```text
550e8400-e29b-41d4-a716-446655440000
alex
00000000-0000-0000-0000-000000000000
```

如果跳過 `alex`，第三行的 UUID 就會往前移一行。如果遇到第一個錯誤就停止解析，編輯檔案的人就得再次執行插件才能找到下一個錯誤。

我們可以為每一行傳回一個[可選的 UUID](./type-mapping#containers)。插件會得到 `[Some(…), None, Some(…)]`，可以自行決定是拒絕整個檔案，還是允許另外兩名玩家加入遊戲。

## 在 parse 旁新增函式 {#host}

先確認目前啟用的是開發中的契約。本例使用 `0.2.1` 版的套件。如果契約已凍結，請先[準備並啟用下一版契約](./commands#freeze)。將 `since` 設為首次引入該函式的套件版本。

開啟 `pumpkin-plugin-host` 中的 [uuid.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/uuid.rs)。這個模組已經匯入了 `api`，也定義了 `Uuid`。只需新增第一個分頁中的函式。第二個分頁展示了預期生成的內容。

::: code-group

```rust [uuid.rs]
/// Parses one UUID per entry, keeping invalid entries in place.
#[api(since = "0.2.1")]
#[must_use]
pub fn parse_many(entries: &[String]) -> Vec<Option<Uuid>> {
    entries.iter().map(|entry| parse(entry)).collect()
}
```

```wit [uuid.wit]
/// Parses one UUID per entry, keeping invalid entries in place.
@since(version = 0.2.1)
parse-many: func(entries: list<string>) -> list<option<uuid>>;
```

:::

`parse` 已經能判斷哪些字串是有效的 UUID。重複使用它可以保證兩個函式的判斷標準一致。注意這裡使用了 `map`。如果改用 `filter_map`，就會丟掉我們想保留的行號資訊。

為什麼不用另行註冊這個函式？因為[插件的 WIT world](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/plugin.wit) 已經匯入了 `uuid`。編譯器會收集這個模組中標有 `#[api]` 的公開函式。這裡不需要玩家的控制代碼，也不需要伺服器上下文。

## 更新本機 SDK {#generate}

在 Pumpkin 儲存庫的根目錄執行以下指令。

```sh
cargo run --locked -p pumpkin-codegen -- event-wit-sync
git diff -- crates/pumpkin-plugin-wit crates/pumpkin-plugin-api
```

在 `v0.2/uuid.wit` 和 SDK 的 `wit/plugin.wit` 中查詢 `parse-many`。在 `src/generated/sdk.rs` 中，應該能在 `parse` 和 `to_string` 旁邊找到 `parse_many`。不必修改 SDK 的 `bindings.rs`。建置插件時，其中的巨集會讀取更新後的 WIT。

編譯器也會為伺服器[生成對應的實作](./internals#host)。建置主機並檢查剛生成的檔案是否與原始碼一致。

```sh
cargo check --locked -p pumpkin-wasm-host
cargo run --locked -p pumpkin-codegen -- api check
```

## 需要撰寫遷移規則嗎？ {#compatibility}

現有插件仍然用一個字串呼叫 `parse`，這次修改保留了原有的呼叫端式。舊插件從未呼叫過 `parse-many`，因此不需在 `migration.json` 中為它新增遷移規則。

假如我們修改的是 `parse` 本身，讓它接收一個清單，就得把舊呼叫傳入的字串包裝成清單，再把傳回結果轉回單一可選值。僅靠[重新命名](./compatibility#arguments)無法完成這樣的轉換。

如果本機儲存庫中有兩個相鄰版本的契約，請[比較這兩個版本](./commands#compare)，查看 `pumpkin:plugin/uuid/parse-many` 下的新增項。如果只有一個版本，請執行 `api check` 並檢查前面顯示的差異。

## 從插件呼叫新函式 {#plugin}

用剛更新的 SDK 建置插件。例如，如果插件和 Pumpkin 位於同一個上層目錄下，插件的 `Cargo.toml` 中可以這樣宣告相依性。

```toml
[dependencies]
pumpkin-plugin-api = { path = "../Pumpkin/crates/pumpkin-plugin-api" }
```

下面這段插件程式碼會收集格式錯誤的行號。請按檔案中的順序傳入所有行，包括空行。

```rust
use pumpkin_plugin_api::uuid;

pub fn invalid_rows(entries: &[String]) -> Vec<usize> {
    uuid::parse_many(entries)
        .iter()
        .enumerate()
        .filter_map(|(i, id)| id.is_none().then_some(i + 1))
        .collect()
}
```

現在就可以使用 `filter_map` 了，因為每個結果都已經有了對應的索引。檔案行號從 1 開始，所以要將索引加 1。

重新建置插件，將它載入到包含新函式的伺服器上。對於上面的三行輸入，`invalid_rows` 應傳回 `[2]`。修正第二行後，它應傳回空清單。

如果 Rust 找不到 `parse_many`，請檢查 [Cargo 選用了哪一份 SDK](./methods#sdk)。如果插件建置成功，但主機無法連結 `parse-many`，請檢查伺服器的執行檔。插件匯入了新函式，主機也必須提供這個函式。
