# 版本相容性

Pumpkin 的 [Wasm 主機](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/src/runtime.rs#L337-L351)支援 `0.2.x` 版本的插件。要檢查某項改動能否相容已發布的插件，請執行[已發布 SDK 相容性測試](./commands#errors)。

假設一個小遊戲插件會將獲勝玩家的顯示名稱改為金色。下一輪開始時，插件會呼叫 `player.clear-display-name()` 恢復玩家原來的名稱。

現在我們想用同一個方法完成這兩項操作。我們把 `player.set-display-name` 的名稱引數改為可選，並移除 `clear-display-name`。新插件可以傳入 `none` 來清除顯示名稱。那麼，伺服器上已有的插件會怎樣？

舊插件仍會呼叫 `clear-display-name()`。建置 Pumpkin 時，編譯器會生成一個保留**舊簽名**的函式。我們只需告訴編譯器應當呼叫哪個方法，以及缺少的引數該傳什麼值。

## 追蹤一次呼叫 {#route}

在這個範例中，我們已凍結 `0.2`，並[為假設中的 `0.3` 版本準備了契約](./commands#freeze)。先比較兩個版本的宣告，再看 `migration.json` 和編譯器為下一輪遊戲規劃的呼叫。

::: code-group

```wit [0.2 · player.wit]
clear-display-name: func();
```

```wit [0.3 · player.wit]
set-display-name: func(name: option<borrow<text-component>>);
```

```json [migration.json]
{
  "from": "0.2",
  "rules": {
    "renames": {
      "pumpkin:plugin/player/[method]player.clear-display-name": "pumpkin:plugin/player/[method]player.set-display-name"
    },
    "defaults": {
      "pumpkin:plugin/player/[method]player.clear-display-name/name": null
    }
  }
}
```

```json [api plan]
{
  "source": "pumpkin:plugin/player/[method]player.clear-display-name",
  "target": "pumpkin:plugin/player/[method]player.set-display-name",
  "args": [{ "input": 0 }, { "default": null }],
  "adapter": null,
  "callback": false
}
```

:::

方法的括號裡明明是空的，為什麼還有輸入？第 0 個輸入就是玩家。編譯器將它原樣傳遞，並為 `name` 補上 `null`。新方法接收一個可選值，因此主機會傳入 `None`。這次改動不需要撰寫任何 Rust 程式碼。

在 [`api diff`](./commands#compare) 的輸出中查詢同一個方法，你會看到 `requires_adapter`。差異比較發現少了一條宣告，而生成遷移計畫時還會考慮我們提供的規則。這裡的 `"adapter": null` 表示編譯器可以直接生成呼叫，不需 Rust 輔助函式。

## 編譯器能處理哪些變更 {#automatic}

| 變更 | 需要你做什麼 |
| --- | --- |
| 簽名和行為都沒變 | 不需處理。例如，`uuid.parse` 會原樣轉發字串引數。 |
| 新增了主機函式 | 舊插件不會匯入這個函式。請用一個呼叫了該函式的插件驗證新 SDK。 |
| 方法移動了位置、引數改了名，或引數清單末尾新增的引數需要賦值 | 告訴編譯器[新舊名稱或缺少的值](#arguments)。 |
| 記錄發生變化 | 編譯器依名稱比對欄位。請在[型別規則](#types)中說明哪些欄位改了名、哪些被刪除，以及新增了哪些輸入。 |
| 舊呼叫轉移控制代碼的所有權，新呼叫只借用該控制代碼 | 在 [`take_inputs`](#handles) 中宣告這次所有權轉移。 |
| 簽名仍然一致，行為卻發生了變化 | 用 [Rust 轉接器](#adapters)保留原有行為。 |
| 回呼移除了伺服器引數 | 使用 [`callback_context`](#callbacks)。其他回呼變更受到更嚴格的限制。 |

編譯器會追蹤巢狀型別。修改清單中的記錄可能影響所有接收或傳回該清單的操作，即使你沒有改動過這些函式。

### 編譯器如何轉發舊呼叫

建置時，編譯器從目前啟用的契約開始，沿著各版本的 `from` 逐一回溯已凍結的契約。它會為每個受支援的版本建立一條通往目前版本的呼叫路徑。生成的 `runtime_tracks.rs` 包含受支援的版本清單，以及向 Wasmtime 註冊各版本匯入項的程式碼。

如果舊介面與目前介面的函式、型別和呼叫路徑都相同，主機就可以重複使用目前的綁定。否則，主機會逐一註冊舊介面的成員。舊插件仍然只能看到它所用介面宣告的方法。

在我們的例子中，使用 `0.2.1` 建置的插件仍然從 `0.2` 介面匯入 `clear-display-name`。生成的函式會替它呼叫 `set-display-name(none)`。僅僅[準備好契約](./commands#freeze)，還不足以讓執行中的主機接受新版本。

## 已凍結的契約 {#versions}

主版本號和次版本號共同確定一份契約。WIT 套件還帶有修訂版本號。為小遊戲準備好 0.3 契約後，我們會用到以下檔案。

- `crates/pumpkin-plugin-wit/v0.2/`\
  建置 0.2 插件所用的 WIT 檔案。
- `tools/pumpkin-api-compiler/contracts/v0_2/`\
  0.2 的事件順序、範本和已凍結的中繼資料。
- `tools/pumpkin-api-compiler/contracts/v0_3/migration.json`\
  將呼叫從 0.2 遷移至 0.3 的具體決策。
- `crates/pumpkin-wasm-host/src/runtime/migrations.rs`\
  遷移規則中引用的 Rust 函式。

[凍結契約](./commands#freeze)時會寫入 `frozen.json`。它儲存事件策略和一份摘要。摘要涵蓋版本、策略、WIT 檔案、ABI 鎖定檔和前置詞檔案、契約輸入，以及該版本的遷移檔案（如果有）。即使只修改已凍結 WIT 中的文件，也可能改變這份摘要。後續改動請放在下一版契約中。

### 事件順序與寫回 {#events}

插件用數字表示傳送的事件型別。如果在 `player-join` 之前插入一個事件，已有插件傳送的數字就會改變含義。`abi.lock` 固定了事件順序，也記錄了取值器和設定器的順序與列舉順序不一致的特例。`abi.prefix` 保護已發布的部分。新的事件型別一律追加到末尾。

假設某個設定器仍接收相同的記錄，但其中一個原本唯讀的欄位變得可寫。僅看 WIT 簽名無法發現這種變化。編譯器還會比較事件的取消和替換策略、可寫欄位以及預設值。如果已有事件的策略發生變化，就必須在 `adapters` 中為其**原來的設定器**新增條目。

以 [EntityDyeEvent](./events#defaults) 為例。假設原來的設定器一律填入白色，現在則允許插件選擇顏色。直接傳遞顏色可能會改變已有處理函式的行為。我們可以[新增一個轉接器](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L378-L399)，讓舊版設定器繼續使用白色。請在差異報告中查詢 `event-policy/entity-dye`，在規則中查詢 `pumpkin:plugin/event/[method]event.set-entity-dye`。

## 讀懂 migration.json {#rules}

[遷移檔案](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L708-L715)與**目標版本**的契約存放在一起。`from` 指定上一個已凍結版本。`rules` 必須存在，但其中每一類規則都可以省略。如果上一個已凍結版本是 0.2，新契約也還沒有任何變更，那麼寫上 `{"from":"0.2","rules":{}}` 即可。出現未知的鍵會產生錯誤。

請從 [`api diff`](./commands#compare) 的輸出中複製路徑。路徑不含套件版本號。保留 WIT 中的原始拼寫，包括路徑中已有的 `[method]`、`[static]` 或 `[constructor]`。

- **介面**\
  `pumpkin:plugin/player`
- **自由函式**\
  `pumpkin:plugin/player/get-world-players`
- **方法接收者**\
  `pumpkin:plugin/player/[method]player.is-sneaking/self`
- **引數**\
  `pumpkin:plugin/player/[method]player.set-camera/entity`
- **具名型別**\
  `pumpkin:plugin/common/type:dye-color`
- **WIT world 的回呼**\
  `pumpkin:plugin/world:plugin/export/handle-event`

### 名稱與引數 {#arguments}

`renames` 將舊操作路徑對映到目標路徑。`parameter_renames` 將舊操作**及其引數**對映到新引數名稱，引數的位置保持不變。

`defaults` 用於補齊引數清單末尾缺少的引數。請在**舊操作路徑**後加上**新引數名稱**，如[顯示名稱的範例](#route)所示。即使引數可以省略，也要明確提供預設值，因為編譯器無從判斷舊呼叫的意圖是「保持原樣」還是「清空」。

預設值必須符合目標型別。可以使用 JSON 布林值、字串、有效範圍內的整數、與宣告完全相符的列舉成員名稱，或用 `null` 表示可選值為空。浮點數、陣列和記錄常值不能用作遷移預設值。[記錄欄位的預設值](#types)也在這個對映中指定。

### 資源控制代碼 {#handles}

小遊戲還需要取得競技場內所有玩家的清單。如果 `get-world-players` 消耗了世界控制代碼，再次使用時我們就得重新取得一個。現在讓函式改為借用控制代碼，同時把函式名稱簡化為 `in-world`，把引數名稱改為 `world`。

::: code-group

```wit [0.2 · player.wit]
get-world-players: func(world-ref: %world) -> list<player>;
```

```wit [0.3 · player.wit]
in-world: func(%world: borrow<%world>) -> list<player>;
```

```json [rules]
{
  "renames": {
    "pumpkin:plugin/player/get-world-players": "pumpkin:plugin/player/in-world"
  },
  "parameter_renames": {
    "pumpkin:plugin/player/get-world-players/world-ref": "world"
  },
  "take_inputs": [
    "pumpkin:plugin/player/get-world-players/world-ref"
  ]
}
```

:::

`take_inputs` 列出歷史版本的引數路徑。生成的程式碼會消耗舊控制代碼，將它指向的值借給目前操作。資源型別必須一致，引數也必須同為可選或同為必填。支援從 `own<T>` 轉換到 `borrow<T>`，也支援兩者對應的可選型別之間的轉換。反向轉換不受支援。

`resource_projections` 用於另一種情況。插件借用的是生物實體，而新方法需要借用一個實體。我們要指定目前版本中的一個操作，讓它根據借用的生物實體傳回一個實體控制代碼，並將控制代碼的所有權交給呼叫端。

```json [rules]
{
  "renames": {
    "pumpkin:plugin/world/[method]living-entity.is-gliding": "pumpkin:plugin/world/[method]entity.is-fall-flying"
  },
  "resource_projections": {
    "pumpkin:plugin/world/[method]living-entity.is-gliding/self": "pumpkin:plugin/world/[method]living-entity.as-entity"
  }
}
```

投影操作必須同步執行，只接收這一個借用引數，並傳回與目標資源型別完全一致的值，同時轉移其所有權。生成的呼叫會借用這個傳回值。同一引數不能再使用 `take_inputs`。這兩種轉換都要求新舊操作的執行模式一致，即同為同步或同為非同步。

### 記錄與列舉 {#types}

為了讓其他介面也能使用 `dye-color`，我們可以將它移出 `block-entity`，然後透過 `type_renames` 把 `pumpkin:plugin/block-entity/type:dye-color` 對映到 `pumpkin:plugin/common/type:dye-color`。編譯器仍會檢查這兩個型別的成員。

轉換方向很重要。假設目前版本的列舉新增了一個成員。舊插件只能傳送它已知的成員，因此編譯器能自動轉換這些輸入。如果主機可能傳回新增的成員，你就得決定舊插件應該收到什麼。

對於結構相符的清單、可選值、元組和結果型別，編譯器會遞迴處理其內部型別。它可以按欄位名稱對映記錄，也可以依照相符的分支及其攜帶的資料來對映變體型別。如果變體型別的分支集合發生變化，就必須明確指定轉換方式。編譯器不會自行決定如何將整數轉換為位元數較少的型別，也不會猜測型別變更後，該如何轉移其中控制代碼的所有權。

以 `logging.round-trip` 操作為例。和[編譯器的記錄測試](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/compat/tests.rs#L666-L703)一樣，我們需要決定新欄位何時可以使用預設值。這個操作的輸入記錄新增了 `stamp` 欄位，原來的 `id: u32` 也改成了 `serial: u64`。

```json [rules]
{
  "creates": ["pumpkin:plugin/logging/round-trip"],
  "defaults": {
    "pumpkin:plugin/logging/type:entry/stamp": 7
  },
  "type_adapters": {
    "pumpkin:plugin/logging/type:entry": {
      "fields": {
        "id": {
          "rename": "serial",
          "to_current": "widen",
          "to_legacy": "narrow"
        }
      }
    },
    "pumpkin:plugin/logging/type:action": {
      "to_current": "upgrade",
      "to_legacy": "downgrade"
    }
  }
}
```

`creates` 列出允許在建立新記錄時用預設值補齊缺失欄位的**舊操作**。這條規則也適用於巢狀記錄。為什麼要單獨宣告？新條目的 stamp 可以從 7 開始。但如果已有條目的 stamp 是 42，編輯後就應當保留 42。對於更新操作，請提供一個操作轉接器來讀取已有值，保留舊插件看不到的欄位。

`type_adapters` 以舊版型別路徑為鍵。所有轉換函式名稱都指向只接收一個引數的同步 Rust 函式。

| 選項 | 含義 |
| --- | --- |
| `to_current` | 將整個舊版值轉換為目前主機需要的值。 |
| `to_legacy` | 將目前版本的傳回結果轉換為舊插件能讀取的值。 |
| `fields` | 為舊記錄的各個欄位名稱分別指定規則。 |
| `fields.<field>.rename` | 指定欄位的新名稱。反向轉換時會恢復舊名稱。 |
| `fields.<field>.remove` | 設為 `true` 可刪除舊欄位。如果舊插件仍需在傳回結果中讀取這個欄位，請在 `defaults` 中按舊版型別和欄位路徑提供它原來的值。 |
| `fields.<field>.to_current` | 僅轉換這個輸入欄位，例如將 `id` 轉換為位元寬度更大的整數。 |
| `fields.<field>.to_legacy` | 僅轉換這個輸出欄位，例如將 `serial` 轉換回原來的位元寬度。 |

只需宣告 API 實際使用的轉換方向。在同一方向上，整個型別的轉換函式優先於逐欄位轉換。`remove` 不能與重新命名或轉換函式同時使用。兩個舊欄位不能對映到同一個新欄位。編譯器會報告未使用的規則，包括預設值和 `creates` 中的條目。

### 服務與回呼 {#callbacks}

為了讓管理員可以提前結束一輪遊戲，插件會向伺服器請求 OP 管理器，再呼叫它的 `is-op` 方法。假設我們把 `is-op` 移到 `operators` 介面中，舊插件仍會在呼叫 `is-op` 之前請求管理器。因此這兩次呼叫都要處理。

```json [rules]
{
  "services": {
    "pumpkin:plugin/server/type:op-manager": {
      "to": "pumpkin:plugin/operators",
      "getter": "pumpkin:plugin/server/[method]server.get-op-manager"
    },
    "pumpkin:plugin/server/type:server": {
      "to": "pumpkin:plugin/server-status",
      "legacy_marker": "crate::server::Server",
      "suspend": true
    }
  },
  "callback_context": {
    "pumpkin:plugin/world:plugin/export/handle-event": "server"
  }
}
```

`services` 將舊資源型別對映到一組操作。生成的包裝函式仍會檢查舊接收者，再把其餘引數轉發給新函式。服務規則只適用於執行個體方法，無法用它遷移建構函式或靜態函式。

- **`to`** 指定目標介面。預設目標為該介面中的同名方法。遇到例外可使用 `renames`。
- **`getter`** 指定已移除的舊方法，該方法原本會把管理器控制代碼的所有權交給呼叫端。該方法必須同步執行，且除接收者外不能有其他引數。一個取值器不能提供兩個管理器。編譯器會將這個方法作為服務的一部分處理，因此不要再將它列入 `adapters` 和 `renames`。
- **`legacy_marker`** 識別已移除且需要自訂取得方式的資源。請指定一個以 `crate::` 開頭的唯一 Rust 路徑。對於已移除的資源，取值器和標記只能選其一。如果資源仍然存在，只移動了部分方法，則兩者都省略。
- **`suspend`** 預設為 `false`。設為 `true` 後，舊版同步服務方法可以呼叫非同步目標。它不支援反向變更，也不能解決引數不相符的問題。

為什麼範例中有兩處用到了 `server`？如果我們同時移除 `handle-event` 的伺服器引數，Pumpkin 仍然需要向舊版回呼傳入一個伺服器控制代碼，並轉移其所有權。

::: code-group

```wit [0.2 · plugin.wit]
export handle-event: async func(event-id: u32, server: server-instance, event: borrow<event>);
```

```wit [0.3 · plugin.wit]
export handle-event: async func(event-id: u32, event: borrow<event>);
```

:::

`callback_context` 將舊版 WIT world 的匯出項對映到已移除的引數名稱。呼叫舊插件時，編譯器會利用服務的 `legacy_marker` 提供相應的控制代碼。只有這個會轉移所有權的引數可以移除。其餘引數、傳回型別和執行模式必須保持一致。不要將這條規則與回呼重新命名、`semantics` 或手寫轉接器一起使用。新增必需的匯出項也需要執行階段支援，因為舊插件無法實作一個它從未見過的回呼。

### 傳回狀態與移除虛設函式 {#status}

`discard_status` 將沒有傳回值的舊操作對映到傳回布林值或 `result<_, string>` 的新操作。舊呼叫端無法接收這個狀態，但主機錯誤仍然會向上傳播。完成允許的所有權調整後，引數必須一致。

```json [rules]
{
  "discard_status": {
    "pumpkin:plugin/world/[method]entity.add-passenger": "pumpkin:plugin/world/[method]entity.mount"
  },
  "take_inputs": [
    "pumpkin:plugin/world/[method]entity.add-passenger/passenger"
  ]
}
```

`discard_status` 中已經指定了目標。請勿在 `renames` 中重複指定，也不要對同一操作同時使用服務規則或手寫轉接器。

`retired_stubs` 列出要停用的**完整介面路徑**。例如，`["pumpkin:plugin/gametest"]` 會停用整個 `gametest` 介面。只應對已移除且原先就會報告「未實作」的同步匯入項使用這個選項。如果傳回的結果型別以字串表示錯誤，包裝函式會傳回原來的錯誤。如果簽名無法這樣傳回錯誤，則會觸發陷阱（trap）。移除原本可以正常使用的功能時，需要另行決定如何保持相容。

## 簽名不變，行為發生變化 {#adapters}

假設我們允許旁觀者在一輪遊戲結束後飛行。現在我們決定，啟用飛行時還要重置玩家的墜落距離。方法宣告依然是 `set-flying: func(flying: bool);`，因此 `api diff` 不會報告任何差異。怎樣才能讓舊插件呼叫這個方法時保留原有的墜落距離？

::: code-group

```json [rules]
{
  "adapters": {
    "pumpkin:plugin/player/[method]player.set-flying": "player_set_flying"
  },
  "semantics": {
    "pumpkin:plugin/player/[method]player.set-flying": "Keep the player’s fall distance when the old plugin enables flight"
  }
}
```

```rust [migrations.rs]
pub(super) fn player_set_flying(
    state: &PluginHostState,
    player: Resource<Player>,
    flying: bool,
) -> wasmtime::Result<()> {
    let player = state.get(&player)?;
    player.abilities.lock_ignore_poison().flying = flying;
    player.send_abilities_update();
    Ok(())
}
```

:::

`adapters` 將舊操作路徑對映到 [`runtime/migrations.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/versions.rs#L39-L53) 中的函式名稱。`semantics` 記錄編譯器無法推斷的行為。光是寫明原因，並不會實作對應的行為。對於編譯器原本可以自動轉發的呼叫，如果手寫了轉接器卻沒有解釋行為為何不同，也無法通過開發階段的檢查。

函式名稱必須唯一，函式不能受條件編譯限制，必須是安全函式，且在所屬模組之外可見。同步操作的第一個引數是主機狀態，非同步操作的第一個引數是 Store 存取器。執行模式和引數必須與舊操作一致。如果一個借用接收者的方法改成了自由函式，而且需要自訂接收者檢查，遷移計畫還可以將目標函式作為最後一個引數傳入。查看 `args` 中是否有 `"target"`。務必同時編譯主機。遷移檢查會驗證名稱、引數個數和執行模式，實際型別則由 Rust 檢查。

### 跨多個版本遷移 {#direct}

每個檔案描述一步遷移。假設 0.2 呼叫 `send(string)`，0.3 將引數改為整數，0.4 將操作改名為 `post`，0.5 又將引數改為布林值。編譯器可以在重新命名後繼續使用第一個轉接器，但無法自行決定兩個自訂轉接器應該怎樣組合。

在這個[編譯器測試](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/tools/pumpkin-api-compiler/src/compat/tests.rs#L405-L431)中，所有已凍結的檔案都保持原樣，只在最後一步新增了以下規則。

```json [rules]
{
  "direct": {
    "0.2": {
      "fixture:api/chat/send": "legacy_send"
    }
  }
}
```

`direct` 使用最初的版本號和操作路徑。指定的函式直接透過最終版本的 API 處理這次舊呼叫。對於 0.4 的呼叫端，仍需提供相鄰版本間的遷移規則。只有規劃器報告遷移步驟無法組合時才使用這種方式。前一個版本應使用 `adapters`，未使用的直接遷移規則會導致驗證失敗。

## 驗證結果

用[編譯器指令](./commands#compare)檢查呼叫路徑，然後在同一臺伺服器上執行新舊兩個插件。贏下一輪遊戲，確認顯示名稱變為金色，再開始下一輪。舊插件清除顯示名稱後，新插件應當讀到 `none`。測試飛行時，除了飛行旗標，還要檢查玩家的墜落距離。
