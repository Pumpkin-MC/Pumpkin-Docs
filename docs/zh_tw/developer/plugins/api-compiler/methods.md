# 方法與資源

要向插件 API 新增方法，請先開啟 [pumpkin-plugin-host](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/crates/pumpkin-plugin-host/src)。匯入 `pumpkin_macros::api`，然後在想要公開的函式上新增 `#[api]`。如果要為已有資源新增方法，先看看它的 `impl`。這個實作區塊可能已經匯出了其中的所有公開方法。

| 修改內容 | 巨集選項 |
| --- | --- |
| [資源及其方法](#resource) | `resource`、`mapped`、`constructor`、`static_method`、`skip` |
| [WIT 名稱與執行方式](#execution) | `name`、`blocking` |
| [傳回給插件的錯誤](#errors) | `guest_allocation_error` |
| [方法的歸屬](#method) | `method`、`resource_method` |
| [介面間共享的型別](#imports) | `import`、`alias`、`generate_from`、`constants`、`owner`、`mapped` |
| [值型別](#values) | `structural`、`mirror`、`flags` |
| [API 版本](#source) | `since`、`deprecated` |

## 自由函式 {#free-functions}

以 [uuid.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/uuid.rs) 為例。插件向 `parse` 傳入一個字串，得到一個 UUID。由於 `parse` 沒有接收者，我們將它公開為自由函式。

::: code-group

```rust [uuid.rs]
#[api]
#[derive(Clone, Copy)]
pub struct Uuid {
    pub high: u64,
    pub low: u64,
}

#[api]
#[must_use]
pub fn parse(s: &str) -> Option<Uuid> {
    uuid::Uuid::parse_str(s).ok().map(Uuid::from)
}
```

```wit [uuid.wit]
record uuid {
    high: u64,
    low: u64,
}

parse: func(s: string) -> option<uuid>;
```

:::

切換到 WIT 分頁看看。如果字串有效，插件會收到組成 UUID 的兩個數值。如果字串無效，插件會收到 `none`。之後不需再到伺服器上查詢這個 UUID。

## 資源方法 {#resource}

玩家則有所不同。兩次呼叫 `is_sneaking` 之間，玩家可能已經結束潛行。插件一直持有同一個控制代碼，Pumpkin 則在每次呼叫時檢查玩家的目前狀態。

::: code-group

```rust [player.rs]
pub struct Player(pub Arc<CorePlayer>);

#[api(resource, mapped)]
impl Player {
    /// Returns whether the player is currently sneaking.
    #[must_use]
    pub fn is_sneaking(&self) -> bool {
        self.0.living_entity.entity.is_sneaking()
    }
}
```

```wit [player.wit]
resource player {
    /// Returns whether the player is currently sneaking.
    is-sneaking: func() -> bool;
}
```

:::

為什麼 `is_sneaking` 上沒有 `#[api]`？因為 `impl` 上的屬性已經涵蓋了這個方法。編譯器根據接收者型別確定資源名稱，並將其轉換為連字號命名法（kebab-case）。例如，`Player` 變為 `player`，`CommandNode` 變為 `command-node`。有了 `mapped`，生成的主機程式碼就能用 [Player](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) 元組結構體包裝從資源表中查到的值。插件既看不到 `Arc`，也看不到 `CorePlayer` 的欄位。

### 接收者與資源名稱不同怎麼辦？

插件持有的是 `text-component`，而 [text.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs#L13-L51) 中的方法定義在 `Text` 上。下面的程式碼展示了這兩個名稱如何對應起來。

```rust
pub type TextComponent = pumpkin_util::text::TextComponent;

#[repr(transparent)]
#[derive(RefCast)]
pub struct Text {
    component: TextComponent,
}

#[api(resource, name = "text-component", mapped)]
impl Text {
    pub fn text(plain: String) -> TextComponent {
        TextComponent::text(plain)
    }
}
```

`name` 保留了已發布的資源名稱。普通型別別名 `TextComponent` 轉成連字號形式後與該名稱一致，因此編譯器將傳回值視為帶有所有權的控制代碼。當方法借用這個控制代碼時，主機會透過 `Text` 檢視它所指向的值。連結中的檔案有兩個 `From` 實作，分別處理共享借用和可變借用。

如果 `impl` 已經宣告了資源，就不要給別名新增屬性。只有當手寫的 WIT 片段已宣告該資源，且沒有生成對應的 `impl` 時，才需要給別名新增 `#[api(resource)]`。例如，[gametest.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/gametest.rs#L8-L14) 就用這種方式將 `SimulatedPlayer` 綁定到 `SimulatedPlayerHandle`。

### 建構函式、靜態函式與所有權

下面是一個取自[編譯器測試](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/api/tests.rs)的簡短範例。`Meter` 只儲存一個數值，因此我們可以直接儲存它。切換分頁，看看這五個函式中有哪些會出現在 WIT 中。

::: code-group

```rust [meters.rs]
use pumpkin_macros::api;

pub struct Meter(u32);

#[api(resource)]
impl Meter {
    #[api(constructor)]
    pub fn open(value: u32) -> Self {
        Self(value)
    }

    pub fn read(&self) -> u32 {
        self.0
    }

    pub fn reset(&mut self) {
        self.0 = 0;
    }

    #[api(static_method)]
    pub fn combine(first: &Self, second: Self) -> Self {
        Self(first.0.saturating_add(second.0))
    }

    #[api(skip)]
    pub fn into_inner(self) -> u32 {
        self.0
    }
}
```

```wit [meters.wit]
resource meter {
    constructor(value: u32);
    read: func() -> u32;
    reset: func();
    combine: static func(first: borrow<meter>, second: meter) -> meter;
}
```

:::

- `constructor` 將 `open` 變為 WIT 建構函式。建構函式不接受接收者，並且必須同步傳回自身所屬型別的資源。僅將函式命名為 `new` 並不會使其成為建構函式。
- `read` 以共享方式借用計量器，`reset` 則以可變方式借用。兩種情況下都可以繼續使用該控制代碼。如果方法以可變方式借用接收者，就不能同時借用另一個可能指向同一資源的控制代碼。
- `static_method` 用於明確表明函式是靜態的。對於沒有接收者的關聯函式，只要沒有標記為建構函式，編譯器預設就會將其視為靜態函式。
- `skip` 讓 `into_inner` 僅供 Rust 程式碼呼叫。如果移除這個標記，編譯器就會拒絕該方法，因為它會消耗 `self`。私有輔助函式不需標註。

呼叫 `combine(a, b)` 後，兩個控制代碼會怎樣？你仍然可以呼叫 `a.read()`。`b` 按值傳遞，其控制代碼的所有權已經轉移給主機。要讀取兩者的和，請使用傳回的計量器。

## 名稱與執行方式 {#execution}

複製物品堆疊的 Rust 方法名為 `copy`，已發布的 WIT 則稱其為 `clone`。我們在 [item_stack.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/item_stack.rs) 中用 `name` 保留了原有名稱。

::: code-group

```rust [item_stack.rs]
#[api(name = "clone")]
pub async fn copy(&self) -> Self {
    let cloned = self.0.lock().await.clone();
    Self(Arc::new(Mutex::new(cloned)))
}
```

```wit [item-stack.wit]
clone: async func() -> item-stack;
```

:::

如果不指定名稱，`get_max_count` 會變為 `get-max-count`。WIT 名稱應使用連字號命名法。建構函式不能重新命名，也不能標記為 `static_method`。

如果名稱恰好是 Rust 關鍵字，請在主機端使用原始識別字。例如，`#[api] pub fn r#move() {}` 會在 WIT 中匯出 `move: func();`。Rust 插件透過 `move_()` 呼叫它。SDK 在[重新匯出函式](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/sdk.rs#L411-L424)和生成轉發方法時，都會在這類名稱末尾加上底線。

在 [boss_bar.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/boss_bar.rs) 中，`get_health` 是 `async fn`，`set_health` 是帶有 `#[api(blocking)]` 的普通 `fn`。插件可以用 `await` 等待兩者完成。

```wit [boss-bar.wit]
get-health: async func() -> f32;
set-health: async func(health: f32);
```

| Rust | WIT | 主機的執行方式 |
| --- | --- | --- |
| `fn` | `func` | 直接執行呼叫。適用於 `is_sneaking` 這類耗時很短的讀取操作。 |
| `async fn` | `async func` | 在目前插件上下文中等待 Rust future 完成。 |
| `#[api(blocking)] fn` | `async func` | 透過 `run_blocking` 執行同步操作，並等待其完成。 |

不要給 `async fn` 新增 `blocking`。對於對映資源上的非同步或阻塞方法，請使用 `&self`。主機會在暫停執行前複製底層控制代碼並持有複本的所有權，因為它在等待期間不能一直對資源表中的條目保持可變借用。

## 主機上下文與錯誤 {#errors}

Boss 欄的建構函式需要存取伺服器。它從哪裡取得伺服器執行個體？對照一下 Rust 和 WIT 的第一個引數。

::: code-group

```rust [boss_bar.rs]
#[api(constructor)]
pub fn new(
    ctx: &HostContext<'_>,
    title: TextComponent,
    color: BossBarColor,
    division: BossBarDivision,
) -> HostResult<Self> {
    // …
}
```

```wit [boss-bar.wit]
constructor(title: text-component, color: boss-bar-color, division: boss-bar-division);
```

:::

`ctx` 由 Pumpkin 提供，插件傳入的第一個引數是 `title`。每個操作最多可以接收一個共用參照 `&HostContext<'_>`。外層的 `HostResult` 也留在主機端處理。如果 `ctx.require_server()?` 失敗，呼叫就會觸發陷阱（trap）。

不過，JSON 格式無效是插件可以預見的情況。[Text::from_json](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/text.rs) 會向呼叫端傳回一個可由呼叫端自行處理的錯誤。

::: code-group

```rust [text.rs]
#[api(guest_allocation_error)]
pub fn from_json(json: &str) -> Result<TextComponent, String> {
    serde_json::from_str(json).map_err(|error| error.to_string())
}
```

```wit [text.wit]
from-json: static func(json: string) -> result<text-component, string>;
```

:::

`Result` 已經能把解析錯誤傳給插件。`guest_allocation_error` 還涵蓋了另一種失敗情況。即使解析成功，主機也可能無法將新資源插入資源表。插件同樣會以字串形式收到這個錯誤。使用此選項時，傳回型別必須是 `Result<T, String>`，其中 `T` 是透過資源別名宣告的、帶有所有權的資源控制代碼。

## SDK 方法與 WIT 方法 {#method}

假設 `actions` 模組裡已經有一個名為 `ping` 的自由函式。你希望 Rust 插件能呼叫 `actor.ping()`。其他 SDK 也需要在 `actor` 上看到這個方法嗎？

下面是同一個函式的**兩種可選寫法**。範例假設 `actor` 資源已歸屬於 `actors` 介面，並且它的底層型別是 `InternalActor`。

::: code-group

```rust [僅 Rust SDK]
#[api(import = "actors")]
pub type Actor = InternalActor;

#[api(method)]
pub fn ping(actor: &Actor) -> u32 {
    actor.latency()
}
```

```rust [所有 SDK]
#[api(import = "actors")]
pub type Actor = InternalActor;

#[api(resource_method)]
pub fn ping(actor: &Actor) -> u32 {
    actor.latency()
}
```

:::

使用 `method` 時，WIT 中的 `actions` 仍會保留 `ping: func(actor: borrow<actor>) -> u32;`，Rust SDK 則會新增一個轉發方法。如果希望透過 `actor.latency_ms()` 呼叫它，請使用 `method = "latency_ms"`。如果第一個引數是借用，接收者就是 `&self`。如果第一個引數取得所有權，接收者就是 `self`，呼叫會消耗該控制代碼。靜態函式也可以使用這種寫法。

使用 `resource_method` 時，編譯器會把 `ping: func() -> u32;` 放到 `actors` 介面的 `actor` 資源上。Rust 實作仍保留在 `actions` 中。以這種方式移動已發布的自由函式會改變[插件契約](./compatibility)。

編譯器查詢插件傳入的第一個引數時，會跳過注入的 `HostContext`。對於 `resource_method`，這個引數必須直接借用資源別名。`Actor` 和 `Option<&Actor>` 都不符合要求。只有 `name`、`blocking` 和 `guest_allocation_error` 可以與 `resource_method` 一起使用。

## 在介面間共享型別 {#imports}

控制代碼和值都可以用 `import` 匯入。編譯器會在指定的介面中查詢型別宣告，以確定引數的傳遞方式。例如，Boss 欄可以向玩家顯示標題，玩家和標題都是資源。

```rust [boss_bar.rs]
#[api(import = "player")]
pub type Player = Arc<pumpkin_core::entity::player::Player>;

#[api(import = "text")]
pub type TextComponent = pumpkin_util::text::TextComponent;
```

第二個別名從 `text` 匯入了 `text-component`。只需在定義資源的 `impl` 上標註 `mapped`。主機已經知道如何查詢匯入的控制代碼。

更新舊程式碼時，請在匯入資源的別名宣告中將 `resource = "player"` 替換為 `import = "player"`。在定義資源的 `impl Player` 上則使用 `resource`。如果接收者與資源的名稱不同，請保留 `name`。

### 匯入值型別

編譯器會將 Rust 別名轉換為連字號形式再進行查詢。在 `item_stack.rs` 中，雖然等號右側的 Rust 型別名為 `Modifier`，但編譯器會根據 `AttributeModifier` 這個別名查詢 `attribute-modifier`。

```rust [item_stack.rs]
#[api(import = "attributes")]
pub type AttributeModifier = pumpkin_core::entity::attributes::Modifier;

#[api(import = "common", name = "nbt-tree")]
pub type NbtOutput = NbtTag;
```

我們為 `NbtOutput` 指定了 `name`，因為該型別在 `common` 中叫作 `nbt-tree`。如果其他模組也需要 `NbtOutput`，請在那個模組裡同樣從 `common` 匯入 `nbt-tree`。Rust 別名不會向 `item-stack.wit` 新增名為 `nbt-output` 的型別。這兩處匯入都使用已有的轉換。你可以在 [Wasm 主機](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/item_stack.rs)中找到 `Modifier` 的兩個 `From` 實作。

### 生成列舉轉換程式碼 {#generating-enum-conversions}

當 Rust 列舉變體與 WIT 列舉成員一一對應時，我們可以讓編譯器生成雙向轉換所需的兩個 `From` 實作。以 `Screen` 為例，事件資料中需要用到它，插件開啟 GUI 時也需要用到它。

::: code-group

```rust [event_types.rs]
#[api(import = "screens", generate_from)]
pub type Screen = pumpkin_data::screen::WindowType;
```

```rust [gui.rs]
#[api(import = "screens")]
pub type Screen = crate::event_types::Screen;
```

:::

只需在一處匯入 `screens.screen` 時加上 `generate_from`，GUI 就能重複使用同一套轉換程式碼。兩個檔案都從 `screens` 匯入，因為 `event_types.rs` 沒有自己的 WIT 介面。即使在任一宣告上加上 `name = "screen"`，生成的 WIT 和轉換程式碼也不會改變。

有些 Rust 型別用關聯常數表示各個列舉成員。在 `item_stack.rs` 中，我們只需要將插件選擇的列舉成員轉換為指向對應常數的參照。

```rust [item_stack.rs]
#[api(import = "attributes", constants = pumpkin_data::attributes::Attributes)]
pub type Attribute = &'static pumpkin_data::attributes::Attributes;
```

請直接傳入路徑，不要加引號。對於這種單向轉換，請使用 `constants`。對於成員一一對應的列舉，請使用 `generate_from`。如果 WIT 型別的名稱不同，這兩個選項都可以搭配 `name` 使用。

### 重新命名控制代碼

[GameTest](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/gametest.rs#L8-L9) 將世界（world）稱為維度（dimension）。請對照原始碼中的宣告和生成的匯入語句。

```rust
#[api(import = "world", name = "world", alias = "dimension")]
pub type Dimension = Arc<World>;
```

```wit
use %world.{%world as dimension};
```

`&Dimension` 型別的引數會變為 `borrow<dimension>`。資源仍歸屬於 `world`。如果為接收這一借用的函式加上 `resource_method`，生成的方法會歸到原來的資源上。

### 匯入兩個同名型別

兩個封包介面都匯出了 `clientbound-packet`。在 [player.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) 中，我們為兩個匯入項分別指定了區域名稱。

::: code-group

```rust [player.rs]
#[api(
    import = "java-packets",
    name = "clientbound-packet",
    alias = "java-packet",
    mapped
)]
pub type JavaPacket = Option<Bytes>;
```

```wit [player.wit]
use java-packets.{clientbound-packet as java-packet};
use bedrock-packets.{clientbound-packet as bedrock-packet};
```

:::

將 `alias` 與 `import` 搭配使用，就能在匯入方的介面內重新命名型別。如果能從 Rust 別名推導出來源介面中的 WIT 名稱，就可以省略 `name`。此處可選的 `mapped` 用來指定由主機轉換封包。儘管 Rust 函式處理的是 `Option<Bytes>`，插件傳入的仍然是封包。

當名稱一致時，你還會看到 `#[api(import = "forms", mapped)]` 這樣的寫法。對於目前介面中的型別，例如 [CustomEnchantment](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/enchantments.rs)，則可以看到 `#[api(mapped)]`。如果其他模組需要同一個轉接器，也要在匯入時加上 `mapped`。直接以對映值為引數時，操作必須是非同步或阻塞的。傳入對映值清單時，操作必須是同步的。

### 指定型別所屬的介面

假設 `actions` 匯入了 `player`，以便透過 `resource_method` 新增 `respawn-point` 方法。如果傳回型別定義在 `actions` 中，`player` 就得反過來匯入 `actions`。

```rust [actions.rs]
#[api(owner = "player")]
pub struct SpawnPoint {
    pub x: i32,
}
```

這個[編譯器測試](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/output.rs)將 WIT 記錄放在 `player` 中，同時將 Rust 結構體保留在 `actions` 中。在結構體或列舉上單獨使用 `owner` 即可。如果型別就屬於目前介面，請省略該選項。

## 記錄、列舉與旗標 {#values}

要生成 WIT 記錄，只需給欄位公開且具名的結構體加上 `#[api]`。如果列舉只有單元變體，編譯器就會生成 WIT 列舉。如果有變體攜帶資料，請讓每個帶資料的變體只包含一個未命名欄位，編譯器就會生成 WIT 變體型別（`variant`）。

| Rust | WIT |
| --- | --- |
| `i32`, `u32`, `f64` | `s32`, `u32`, `f64` |
| `&str` 引數或 `String` | `string` |
| `Vec<u8>` | `list<u8>` |
| `(f64, f64, f64)` | `tuple<f64, f64, f64>` |
| `Option<Uuid>` | `option<uuid>` |
| `Result<(), String>` | `result<_, string>` |

### 重複使用已有的 Rust 型別

[common.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/common.rs) 已經可以存取 Pumpkin 的 RGB 顏色型別。我們使用 `structural` 從該型別的定義中讀取欄位。WIT 中的欄位名稱更短，因此需要分別為這三個欄位指定新名稱。

::: code-group

```rust [common.rs]
#[api(structural)]
pub type Hand = pumpkin_util::Hand;

#[api(structural(red = "r", green = "g", blue = "b"))]
pub type RgbColor = pumpkin_util::text::color::RGBColor;
```

```wit [common.wit]
record rgb-color {
    r: u8,
    g: u8,
    b: u8,
}
```

:::

別名必須指向編譯器能在工作區中找到的具體型別。要使用其他介面中的 `bounds`，請給名為 `Bounds` 的 Rust 別名加上 `#[api(import = "limits", structural)]`。如果別名是 `Range`，還需要加上 `name = "bounds"`。即使所有欄位的型別都相同，也必須注意欄位順序。

### 保留已有的列舉成員

Java 版 26.4.1 發布時，插件已經能識別 WIT 列舉成員 `v-26-4`。在 [player.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/player.rs) 中，我們將新的 Rust 變體也對映到這個成員。

```rust
#[api(structural(V_26_4_1 = "v-26-4"))]
pub type JavaMinecraftVersion = pumpkin_util::version::JavaMinecraftVersion;
```

對於這兩個版本，插件看到的都是 `v-26-4`。如果插件將這個成員傳回，主機收到的就是 `V_26_4`。[主機測試](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/events/server.rs#L340-L347)涵蓋這三種轉換。

### 鏡像 Rust 列舉

`boss_bar.rs` 中有兩個 Rust 列舉。遊戲使用 `BossbarColor`，插件 API 公開的是 `BossBarColor`。我們給 `BossBarColor` 加上 `#[api(mirror = BossbarColor)]`，就可以在兩者之間雙向轉換。在 `command.rs` 中，兩個列舉同名，因此需要使用完整路徑 `#[api(mirror = pumpkin_core::world::bossbar::BossbarColor)]`。

請單獨使用 `mirror`，並傳入不帶引號和泛型參數的 Rust 路徑。兩個列舉必須具有相同的單元變體。建置 `pumpkin-plugin-host` 時，Rust 巨集會生成這兩個 `From` 實作。建置 `pumpkin-wasm-host` 時，API 編譯器會獨立讀取這些屬性，並為[匯入的列舉生成轉換程式碼](#generating-enum-conversions)。

### 同時選擇多個旗標

世界生成疊加層可以在多個階段執行。[world_chunks.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/world_chunks.rs) 使用 `flags`，讓插件可以任意組合這些階段。每個欄位都必須是公開的 `bool` 欄位。

::: code-group

```rust [world_chunks.rs]
#[api(flags, since = "0.2.1")]
#[derive(Clone, Copy)]
pub struct OverlayPhases {
    pub biomes: bool,
    pub noise: bool,
    pub surface: bool,
    pub carvers: bool,
    pub features: bool,
}
```

```wit [world.wit]
@since(version = 0.2.1)
flags overlay-phases {
    biomes,
    noise,
    surface,
    carvers,
    features,
}
```

:::

## 模組與版本 {#source}

編譯器從 [lib.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-host/src/lib.rs) 開始讀取原始碼。如果新增檔案後忘了寫對應的 `pub mod` 宣告，編譯器就找不到該檔案。通常，介面名稱取自檔名。要保留現有的 WIT 配置，可以使用以下三個模組層級的常數。

- `pub const API_INTERFACE: &str = "world";` 將 `world_chunks.rs` 和 `world.rs` 中的宣告放入同一個介面。
- `pub const API_SINCE: &str = "0.1.0";` 指定首次引入介面的版本。共享同一個介面的模組必須使用相同的版本號。
- `pub const API_REEXPORTS: &[&str] = &["common.nbt-entry", "common.nbt-tree", "common.nbt-tag"];` 讓 `item-stack` 保留已發布的 WIT `use` 條目，即使所有簽名都沒有用到它們。

對於個別宣告，可以使用 `since` 和 `deprecated`。這兩個選項都接受三段式版本號字串。即使宣告已標記為棄用，現有插件仍然可以使用它。

::: code-group

```rust [common.rs]
#[api(since = "0.1.0", deprecated = "0.1.0")]
pub type RawTextComponent = Vec<u8>;
```

```wit [common.wit]
@since(version = 0.1.0)
@deprecated(version = 0.1.0)
type raw-text-component = list<u8>;
```

:::

## 檢查改動 {#check}

將同一項的所有選項寫在一個 `#[api(...)]` 中。編譯器會拒絕重複的鍵。匯出的函式必須是公開、安全且非泛型的。請為引數命名，並在資源型別自身的 `impl` 區塊中定義方法。避免透過 `cfg` 或 `cfg_attr` 有條件地匯出。

- **`expected a kebab-case identifier`**。檢查 WIT 名稱，例如 `name = "get-count"`。如果要自訂 Rust SDK 中的方法名，請使用 `method = "get_count"`。
- **`import must name another interface`**。檢查兩個模組中的 `API_INTERFACE`。如果它們共享一個介面，使用普通的區域別名即可。
- **`borrowed handle requires a resource declaration in the source interface`**。檢查來源介面及其中的資源名稱。如果 Rust 別名的拼寫不同，請用 `name` 指定資源名稱。
- **`unresolved resource`**。如果別名對應的資源定義在手寫的 WIT 中，請檢查解析後的介面是否宣告了同名資源。
- **`SDK method collision`**。檢查資源上是否已有同名方法。SDK 保留了 `handle`、`take_handle`、`from_handle` 和 `drop` 這幾個名稱。
- **`a constructor must synchronously return its own resource`**。檢查傳回型別。可能失敗並向插件傳回 `Result` 的工廠函式可以寫成靜態函式。
- **`async functions cannot be blocking`**。移除 `async fn` 上的 `blocking`。
- **`flags require bool fields`**。如果某個欄位需要儲存數值，請使用記錄。

### 伺服器已經建置成功，為什麼 SDK 裡找不到我的方法？ {#sdk}

現在，在 `is_sneaking` 旁邊新增一個方法。伺服器建置成功了，但使用本機 Rust SDK 的插件卻出現錯誤訊息「method not found」。先在 `crates/pumpkin-plugin-api/wit/plugin.wit` 中查詢這個方法。

Cargo 建置 `pumpkin-wasm-host` 時，會透過它的[建置指令碼](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs)執行 API 編譯器。Cargo 將結果放在主機的建置目錄中，而 Rust SDK 仍然使用自己目錄下的複本。

要同時更新 WIT 檔案和 Rust SDK，請在 Pumpkin 儲存庫根目錄執行以下指令。

```sh
cargo run --locked -p pumpkin-codegen -- wit
```

在 `player.wit` 中看到新方法後，重新建置插件。如果仍然遇到相同的錯誤，請檢查插件的 `Cargo.toml`。如果插件使用的是已發布的 SDK，修改本機複本就不會對它產生影響。

重新生成後，請檢查 WIT 和 SDK 的差異。然後在同一個儲存庫中執行以下檢查。

```sh
cargo run --locked -p pumpkin-codegen -- api check
cargo test --locked -p pumpkin-api-compiler
```
