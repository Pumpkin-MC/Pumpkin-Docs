# 類型對映

插件向 Pumpkin 查詢玩家的 UUID 和目前所在的世界。兩項結果都可以儲存。UUID 是兩個歸插件所有的數值。至於世界，插件會取得一個句柄，之後可以將它傳回 Pumpkin，繼續查詢這個世界的資訊。

設計 Rust 函數簽名時，可以先考慮這一點。插件只需要一份資料副本，還是需要再次操作同一個物件？

## 數值、字符和字符串 {#scalars}

編譯器能在 `#[api]` 宣告中[識別以下基本類型](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/lib.rs#L91)。有符號整數在 WIT 中的寫法與 Rust 不同。

| Rust | WIT |
| --- | --- |
| `bool`、`char` | `bool`、`char` |
| `u8`、`u16`、`u32`、`u64` | 寫法相同 |
| `i8`、`i16`、`i32`、`i64` | `s8`、`s16`、`s32`、`s64` |
| `f32`、`f64` | `f32`、`f64` |
| `String`、用作輸入參數的 `&str` | `string` |
| `Vec<u8>`、用作輸入參數的 `&[u8]` | `list<u8>` |

那麼 `usize` 呢？Rust 集合使用它表示長度，但它的位元寬度取決於目標平台。請先確定 API 承諾支援的取值範圍，再選擇固定位元寬度的類型。如果選用 `u32`，請用 `u32::try_from(len)` 轉換長度，並決定如何報告長度超出範圍的錯誤。編譯器沒有為 `usize`、`isize`、`u128` 或 `i128` 提供基本類型對映。要傳遞 128 位元資料，可以參考 [UUID 記錄](./methods#free-functions)的做法。

### 可以用切片作為參數嗎？

可以。假設我們需要一個函數，根據方塊名稱和屬性查詢方塊狀態。下面摘錄了 [world_blocks.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/world_blocks.rs) 中的參數宣告，省略了函數體。

::: code-group

```rust [Rust 簽名]
pub fn resolve_block_state(
    name: &str,
    properties: Vec<(String, String)>,
) -> Option<u16>
```

```wit [world.wit]
resolve-block-state: func(name: string, properties: list<tuple<string, string>>) -> option<u16>;
```

:::

主機將 `name` 借給函數，同時把存放鍵值對的向量交給函數。`&str` 和 `&[T]` 都可用作輸入參數。借用的切片只能包含純量或普通的具名值。對於 `properties` 這樣的元組列表，請使用 `Vec`。對於字符串列表，可以像[新增函數](./adding-a-function#host)一節中那樣使用 `&[String]`。

借用只在本次調用期間有效。如果插件在調用結束後仍需使用這些資料，請返回 `String` 或 `Vec<T>`。這裏使用 Rust 切片並不保證主機能直接讀取插件的記憶體。在生成的程式碼中，你可以看到[主機收到的向量](./internals#host)。

## 如何解讀巢狀類型 {#containers}

從外向內讀。哪一部分可以省略，取決於 `Option` 放在哪一層。

| Rust | WIT |
| --- | --- |
| `Vec<Option<Uuid>>` | `list<option<uuid>>` |
| `Option<Vec<Uuid>>` | `option<list<uuid>>` |
| `(i32, i32)` | `tuple<s32, s32>` |
| `Vec<(i32, i32)>` | `list<tuple<s32, s32>>` |
| `Result<u32, String>` | `result<u32, string>` |
| `Result<(), String>` | `result<_, string>` |
| `Result<u32, ()>` | `result<u32>` |
| `Result<(), ()>` | `result` |

以玩家名單為例，第一行的類型可以表示兩行有效資料之間夾着一行無效資料的檔案。第二行的類型可以區分檔案不存在和檔案為空這兩種情況，但只要檔案存在，其中的每一項都必須是 UUID。

元組至少需要兩個元素。返回 `()` 的函數在 WIT 中沒有返回值。在 `Result` 中，單元類型表示相應的分支不攜帶資料。普通的記錄欄位和列表元素不能使用 `()`。

### 由誰處理錯誤？ {#errors}

假設插件嘗試儲存世界。如果儲存失敗，插件可以選擇向玩家顯示一條訊息。`save` 的 WIT 宣告讓插件可以自行決定如何處理失敗。

```wit
save: async func() -> result<_, string>;
```

再看權限檢查。Rust 方法接收主機上下文並返回 `HostResult<bool>`。插件拿到的只有一個布林值。

```wit
has-permission: async func(node: string) -> bool;
```

返回 `false` 也表示調用成功。如果主機本身出錯，就沒有布林值可以返回。編譯器會單獨處理外層的 `HostResult`。如果需要區分這兩類失敗，可以使用 `HostResult<Result<T, String>>`，這樣插件就能看到內層的結果。關於資源分配失敗的情況，請參閱[主機上下文與錯誤](./methods#errors)。

## 為值命名 {#values}

表示區塊的兩個座標分量時，`(i32, i32)` 通常就足夠清楚了。如果有多個類型相同的值，順序又容易弄錯，可以為每個值指定欄位名稱。帶有公開具名欄位的公開結構體會對映為記錄。

如果列舉的所有成員都是單元變體，編譯器就會生成 WIT 列舉。只要有一個成員攜帶資料，編譯器就會生成 WIT 變體。例如，伺服器連結的標籤既可以是內建標籤，也可以是自訂文字元件。

::: code-group

```rust [player.rs]
#[api]
pub enum ServerLinkLabel {
    Known(KnownServerLink),
    Custom(TextComponent),
}
```

```wit [player.wit]
variant server-link-label {
    known(known-server-link),
    custom(text-component),
}
```

:::

每個變體最多可以攜帶一個值。如果某個變體既需要位置又需要名稱，可以把兩者放進一筆記錄，再讓該變體攜帶這筆記錄。如果希望插件能自由組合多個獨立選項，請在由布林欄位組成的結構體上使用 [`#[api(flags)]`](./methods#values)。

如果某個類型已在另一個界面中定義，請[匯入該類型](./methods#imports)。再定義一筆同名記錄，可能會讓插件用兩個不同的 Rust 類型來表示本應相同的值。

## 保留句柄 {#handles}

假設我們匯入了 `Item` 資源，插件想在查看物品資訊後繼續使用它。對比下面幾種參數宣告，看看調用結束後誰擁有句柄。

| Rust 參數 | WIT 參數 | 調用結束後 |
| --- | --- | --- |
| `item: &Item` | `item: borrow<item>` | 插件可以繼續使用該句柄。 |
| `item: Item` | `item: item` | 插件已將該句柄移交給主機。 |
| `item: Option<Item>` | `item: option<item>` | 如果傳入了句柄，該句柄就歸主機所有。 |
| `items: Vec<Item>` | `items: list<item>` | 列表中的所有句柄都歸主機所有。 |

在上表的 WIT 參數中，直接寫資源名稱相當於寫 `own<item>`。移交句柄只表示調用方放棄該句柄，並不表示對應的遊戲物件會隨之消失。

[編譯器的物品欄範例](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/tests.rs#L460-L475)還允許不傳入物品。使用 `Option<&Item>` 時，參數會對映為 `option<borrow<item>>`。如果傳入了句柄，生成的主機程式碼會在開始執行阻塞操作之前查詢該句柄，並將它保留在資源表中。

記錄和變體內部也遵循相同的所有權規則。例如，[`Text::translate`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs#L46-L51) 會消耗 `Vec<TextComponent>` 中每個替換項的句柄。如果插件需要重複使用某個替換項，就必須為它另存一個句柄。

WIT 方法宣告隱含了方法的 `&self` 接收者。在使用 `&mut self` 的同時借用另一個句柄，可能讓函數透過兩條路徑存取同一個物件。編譯器會拒絕這種組合。如果只需讀取接收者，請使用 `&self`。

### 編譯器拒絕函數簽名時如何處理

- **`borrowed resource return is unsupported`**。借用隨調用結束而失效。如果插件需要再次調用方法，請返回帶有所有權的句柄。如果只需要一份快照，返回記錄即可。
- **`borrowed strings are supported only as input parameters`**。名稱列表請使用 `Vec<String>`。使用 `Vec<&str>` 會在列表中引入借用。
- **`nested resource ownership requires an adapter`**。參數可以使用 `Option<&Item>`，但編譯器會拒絕 `Vec<&Item>` 和 `Vec<Option<&Item>>`。只有在調用方可以放棄所有句柄時，才應使用 `Vec<Item>`。在容器中存放句柄之前，請先查看[支援的類型組合](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api.rs#L1008)。
- **`expected unit or single-value variant`**。將 `At(i32, i32)` 這樣的變體改為 `At((i32, i32))`，或讓它攜帶一筆具名記錄。

將已發布界面的參數類型從 `Item` 改為 `&Item`，會改變調用結束後句柄的歸屬。如果舊版插件已經將句柄移交給主機，請在修改簽名前查閱 [`take_inputs`](./compatibility#handles)。

<style scoped>
@media (max-width: 420px) {
  th, td, table code { overflow-wrap: anywhere; }
}
</style>
