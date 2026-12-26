<script setup>
import ApiCompiler from '../../../.vitepress/components/ApiCompiler.vue'
</script>

# 插件 API 編譯器

我們用 Rust 編寫供插件調用的方法，並在觸發事件的遊戲程式碼旁定義事件。[API 編譯器](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/tools/pumpkin-api-compiler)讀取這兩類宣告，生成供插件使用的界面，以及 Pumpkin 實現這些界面所需的程式碼。

想動手試試？可以跟着教學[新增一個函數](./api-compiler/adding-a-function)，一次調用就能讀取整份 UUID 列表。[類型對映](./api-compiler/type-mapping)介紹了可以使用哪些 Rust 簽名。

## 為什麼要開發這個編譯器

過去，為 Pumpkin 新增事件時，寫好事件定義後還有不少工作要做。

以[舊版傳送事件處理函數](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/events/player.rs#L524-L560)為例。`PlayerTeleportEvent` 已經包含了傳送前後的位置。我們還得在 `event.wit` 裏再列出這兩個位置，然後編寫 Rust 程式碼，讓每個欄位都能在 Rust 和 WIT 之間雙向轉換。

我們還在 [context.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/context.rs#L547) 中維護了一張表，讓伺服器可以查出插件所指定的 `PlayerTeleport` 對應哪個 Rust 事件。Rust SDK 則在 [kinds.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-plugin-api/src/events/kinds.rs#L28) 中列出讀寫該事件的方法。每新增一個事件，我們都要修改同一批檔案。

我們希望只需定義一次事件，Pumpkin 就能根據定義完成其餘工作，同時讓已經編譯好的插件繼續執行。

## 架構

<ApiCompiler diagram="build" left="伺服器" right="Rust SDK" />

編譯器從 `pumpkin-plugin-host` 中的 `#[api]` 宣告讀取[方法與資源](./api-compiler/methods)，並在 `pumpkin-core` 中查詢派生了 `Event` 的結構體，收集[事件](./api-compiler/events)。我們會明確指定哪些方法可供插件調用。僅在遊戲程式碼中將 Rust 方法設為公開，並不會自動將它加入插件 API。

這兩類宣告最終會寫入同一個 WebAssembly 界面類型（WIT）套件。可以從 [plugin.wit](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/plugin.wit) 中的 `world plugin` 開始，從插件的角度理解匯入和匯出。插件從 Pumpkin 匯入方法來取得玩家位置，也會匯出回調，供 Pumpkin 在事件觸發時調用。

編譯器解析套件中的類型後，會分別為兩端生成程式碼。因此，圖中出現了兩份 `event_bindings.rs`。伺服器用它來查詢對應的 Rust 事件，SDK 用它來選擇讀取和更新該事件的方法。

## 如何讓現有插件繼續運作

我們為 `PlayerTeleportEvent` 新增 `yaw`、`pitch` 和 `cause` 時，已有插件在使用 `set-player-teleport`。這些插件可以修改傳送目的地，但它們傳回的記錄沒有這三個新欄位。

在[舊版主機程式碼](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/events/player.rs#L552-L559)中，每次更新都要從目前事件中複製這三個值。現在，我們為每個新欄位加上 `#[event(extension = "teleport-details")]`。編譯器會為它們生成[另一對存取器](./api-compiler/events#teleport)，保留原有記錄的結構。

這樣，即使插件是在 API 支援視角調整之前編譯的，也能修改玩家的傳送落點，同時保持玩家的朝向不變。要讓這個插件繼續運作，還需要[保持事件編號不變](./api-compiler/compatibility)。

## 編譯器何時執行

Cargo 在構建 `pumpkin-wasm-host` 時透過 [build.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs) 執行編譯器，輸出檔案儲存在 Cargo 的構建目錄中。我們用 [`pumpkin-codegen`](./api-compiler/commands#generate) 更新倉庫中的 WIT 檔案和 Rust SDK。Pumpkin 載入插件時，這兩步都已完成。

[編譯器內部原理](./api-compiler/internals)以 UUID 為例，從 Rust 語法樹出發，介紹編譯器如何生成主機方法和隨 SDK 分發的界面副本。
