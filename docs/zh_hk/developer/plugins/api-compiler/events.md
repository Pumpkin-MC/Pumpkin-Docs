<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# 事件

插件可以修改 `PlayerVelocityEvent` 中的 `velocity`，調整玩家受到的擊退效果。同一個處理函數也能讀取 `player`，卻無法把這次速度變化轉移到其他玩家身上。兩個欄位都在 WIT 記錄裏，Pumpkin 在哪裏區分了它們的讀寫權限？

先看 [player_velocity.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/player/player_velocity.rs)。編譯器直接從 `pumpkin-core` 讀取事件定義，無需在 `pumpkin-plugin-host` 中再定義一次。

::: code-group

```rust [player_velocity.rs]
#[cancellable]
#[derive(Event, Clone)]
#[event(writeback = "selective")]
pub struct PlayerVelocityEvent {
    /// The player involved.
    pub player: Arc<Player>,

    /// The new velocity vector.
    #[event(writable)]
    pub velocity: Vector3<f64>,
}
```

```wit [event.wit]
record player-velocity-event {
    /// The player involved.
    player: player,
    /// The new velocity vector.
    velocity: position,
    cancelled: bool
}
```

:::

切換到 WIT 分頁，可以看到 `Arc<Player>` 變成了[玩家句柄](./methods#resource)。我們用 WIT 類型 `position` 表示速度向量的三個分量。最後一個欄位由 `#[cancellable]` 生成。如果你手動為結構體新增 `cancelled`，就會出現重複欄位。

## 處理函數如何將修改寫回遊戲 {#writeback}

編譯器為[事件資源](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/event.wit)生成兩個方法。處理函數用第一個方法讀取記錄，用第二個方法將修改發回主機。

```wit [event.wit]
get-player-velocity: func() -> result<player-velocity-event>;
set-player-velocity: func(data: player-velocity-event) -> result;
```

設定器接收整筆記錄。在**寫回**時，主機決定把哪些值複製到 Rust 事件中。在這個例子中，`#[event(writable)]` 允許處理函數修改 `velocity`，主機則保留原來的玩家。由於這個事件可以取消，主機也接受對 `cancelled` 的修改。

[Player::fire_velocity_event](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/entity/player.rs#L3357-L3371) 的末尾有這樣兩行程式碼。

```rust [player.rs]
event = server.plugin_manager.fire_blocking(&server, event);
(!event.cancelled).then_some(event.velocity)
```

如果處理函數將速度設為零，調用方會得到包含零向量的 `Some`。如果處理函數取消事件，調用方就會得到 `None`。這個差異會影響 `send_hurt_velocity` 的行為。事件取消時，Pumpkin 會恢復到客戶端已有的運動狀態。

### 選擇寫回策略

- **替換整筆記錄**。省略事件級的 `#[event(...)]` 屬性。主機會根據返回的記錄重建事件。[預設值](#defaults)和[擴充欄位](#teleport)各有自己的處理規則。
- **僅允許取消**。為可取消事件的結構體新增 `#[event(cancel_only)]`，主機就只會寫回 `cancelled`。
- **選擇性寫回**。為結構體新增 `#[event(writeback = "selective")]`，再為每個允許處理函數修改的欄位新增 `#[event(writable)]`。主機會保留其他欄位的原值。

只要需要讓處理函數取消事件，就要新增 `#[cancellable]`。使用 `cancel_only` 時必須新增此屬性，採用選擇性寫回時則可以省略。如果採用選擇性寫回的事件既沒有標記為 `#[event(writable)]` 的欄位，也沒有取消旗標，處理函數就無法修改任何欄位。

例如，插件可以阻止玩家撿起箭，但仍需要讀取箭的 ID，才能判斷哪些箭允許撿起。[PlayerPickupArrowEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/player/player_pickup_arrow.rs) 公開了箭的 ID，同時只允許修改 `cancelled`。

```rust [player_pickup_arrow.rs]
#[cancellable]
#[derive(Event, Clone)]
#[event(cancel_only)]
pub struct PlayerPickupArrowEvent {
    pub player: Arc<Player>,
    pub arrow_id: i32,
}
```

Pumpkin 依次執行各個阻塞式處理函數。如果第一個處理函數修改了速度，下一個處理函數讀到的就是更新後的向量。等所有阻塞式處理函數執行完畢，[事件分派器](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/mod.rs#L2416-L2454)才會將最終的事件以只讀方式提供給非阻塞式處理函數。

## 舊版插件會重置玩家的視角嗎？ {#teleport}

假設兩個插件處理同一次傳送。第一個插件將玩家的偏航角設為 90 度，第二個插件修改傳送目的地。編譯第二個插件時，API 還沒有提供視角資訊，因此它返回的記錄中沒有 `yaw` 欄位。

Pumpkin 會保留 90 度的偏航角。第二個插件調用的 `set-player-teleport` 只會更新原始記錄中的欄位。我們在 [PlayerTeleportEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/player/player_teleport.rs) 中為新增的三個欄位指定了同一個擴充名稱，讓它們單獨組成一筆記錄。

::: code-group

```rust [player_teleport.rs]
#[event(extension = "teleport-details")]
pub yaw: Option<f32>,

#[event(extension = "teleport-details")]
pub pitch: Option<f32>,

#[event(extension = "teleport-details")]
pub cause: TeleportCause,
```

```wit [event.wit]
record teleport-details {
    yaw: option<f32>,
    pitch: option<f32>,
    cause: teleport-cause
}
```

:::

<ApiCompiler diagram="teleport" left="原始記錄" right="傳送詳情" />

如果只想修改偏航角，先調用 `teleport-details()` 讀取記錄，修改 `yaw`，再將記錄傳給 `set-teleport-details`。這樣就能保留讀取時的俯仰角和傳送原因。兩個設定器操作的是同一個 Rust 事件。

擴充需要配合預設的替換策略使用。如果事件採用選擇性寫回或僅允許取消，編譯器就會拒絕擴充。每個擴充欄位都必須支援雙向轉換。例如，編譯器可以在基礎記錄中將區塊位置拆分為 `chunk-x` 和 `chunk-z`，但僅靠新增屬性無法將這種拆分操作移到擴充中。

## 舊版記錄無法提供的欄位 {#defaults}

有時，Rust 事件需要某個值，主機卻無法從記錄中還原它。你可以用兩種方式為編譯器指定備用值，區別在於處理函數能讀到哪些欄位。

::: code-group

```rust [block_ignite.rs]
#[event(hidden = "fire")]
pub igniting_block: &'static Block,

#[event(hidden = "none")]
pub player: Option<Arc<Player>>,
```

```rust [entity_dye.rs]
#[event(default = "white")]
pub color: DyeColor,
```

:::

- `hidden` 會從 WIT 中省略該欄位。處理函數讀取 [BlockIgniteEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/block/block_ignite.rs) 時只能看到 `block-pos` 和 `cancelled`。主機根據這筆記錄重建 Rust 事件時，會補上 `Block::FIRE` 和 `None`。
- `default` 會保留欄位的可見性。處理函數可以讀取 [EntityDyeEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events/entity/entity_dye.rs) 中的顏色。即使處理函數返回了其他顏色，主機在重建事件時也會使用 `DyeColor::White`。

這兩種方式都不會保留欄位的原值。如果某個欄位在寫回後必須保持不變，請根據[已發布的契約](./compatibility)判斷是否適合採用選擇性寫回或擴充。

可選值可以指定為 `"none"`，事件的 `DyeColor` 欄位可以指定為 `"white"`，對映為名稱的方塊可以指定為 `"air"`、`"fire"`、`"ice"`、`"snow"` 或 `"water"`。結構體和每個欄位各自最多只能使用一個 `#[event(...)]` 屬性。編譯器只接受這些固定的字符串，不能填入任意 Rust 表達式。

## 新增事件 {#adding}

1. 在 [plugin/api/events](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/crates/pumpkin-core/src/plugin/api/events) 下定義一個帶有具名欄位的結構體。從 `pumpkin_macros` 匯入 `Event`，並在結構體上使用這個派生巨集。如果新建了檔案，請在上級模組的 `mod.rs` 中宣告對應模組。編譯器會沿着模組宣告查詢事件。即使分屬不同模組，兩個事件結構體也不能同名。
2. 確定遊戲會採納哪些修改。在動作發生的位置觸發事件，檢查事件是否已取消，並使用處理函數返回的值。只加上派生巨集不會觸發事件。
3. 在 Pumpkin 倉庫中執行以下指令。檢查 `event.wit` 中新增的記錄、事件類型、取值器和設定器。新類型應追加到[事件列表](./compatibility)末尾。讓編譯器更新 `abi.lock`。

```sh
cargo run --locked -p pumpkin-codegen -- event-wit-sync
cargo run --locked -p pumpkin-codegen -- api check
cargo run --locked -p pumpkin-codegen -- event-coverage-check
```

雖然指令名是 `event-wit-sync`，但它還會更新 SDK 綁定和從 Rust API 生成的界面。提交前請檢查差異。如果只想輸出事件界面而不寫入檔案，請使用 `event-wit`。

## 處理函數執行了，為什麼修改沒有生效？ {#debug}

先檢查設定器，再檢查調用處理函數的程式碼。下面的指令用 [jq](https://jqlang.org/) 從編譯器輸出的 JSON 中篩選出一個事件。

```sh
cargo run --locked -p pumpkin-codegen -- event-ir-v0.2 |
  jq '.[] | select(.case == "player-velocity") | [.fields[] | [.name, .writable]]'
```

```json
[
  ["player", false],
  ["velocity", true],
  ["cancelled", true]
]
```

如果缺少某個欄位，請將上述輸出與 `event-ir` 的輸出對比。後者顯示的是編譯器對映到 WIT 之前的 Rust 欄位。例如，`PlayerTeleportEvent` 中的 `from` 在基礎記錄中叫作 `from-position`，而 `yaw` 位於擴充中。

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage |
  jq '.PlayerVelocityEvent | {dispatch, returned_fields_used}'
```

`dispatch` 指向 `fire_velocity_event`，`returned_fields_used` 下則列出了 `cancelled` 和 `velocity`。試用相同的方法檢查 `PlayerItemHeldEvent`。設定器接受 `new-slot`，但 [change_selected_slot](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-core/src/entity/player.rs#L6617-L6639) 在檢查事件是否取消後，傳給物品欄的仍是原來的 `slot`。修改 `new-slot` 不會改變這次調用選中的槽位。

編譯器透過掃描原始碼生成覆蓋率報告。檢查時，它會將未檢測到分派調用的事件與 [dispatch-gaps.txt](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/contracts/dispatch-gaps.txt) 進行比對。要驗證遊戲中的實際效果，請先執行一個修改數值的處理函數，再執行一個取消動作的處理函數。正如前面的速度範例所示，這兩種操作的結果可能截然不同。
