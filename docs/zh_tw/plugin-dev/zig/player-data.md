# 玩家資料

`pumpkin.store` 會儲存插件為每個玩家記錄的資料，例如金幣、家或統計資料。它也適用於其他有名稱的物件，例如世界或重生點。每個條目都是插件資料資料夾中的一個檔案，預設為 JSON，因此需要 `fs.read.data` 與 `fs.write.data` 權限。

## 一個儲存

資料是一個所有欄位都有預設值的結構：

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const msg = pumpkin.msg;

const Profile = struct {
    visits: u32 = 0,
    coins: u64 = 0,
};

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .permissions = &.{ "fs.read.data", "fs.write.data" },
    };

    pub const events = .{
        .player_join = onJoin,
    };

    var profiles: pumpkin.store.Store(Profile) = .{ .dir = "players" };

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        const profile = profiles.player(ev.player) catch return;
        profile.visits += 1;
        ev.player.sendSystemMessage(msg.fmt(.gold, "Welcome! This is visit number {d}.", .{profile.visits}), false);
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

`profiles.player(player)` 會返回指向該玩家條目的指標。像修改其他結構一樣修改它。一般自動儲存不需要呼叫儲存函式：儲存會在儲存檢查時偵測內容是否變更。當呼叫方必須得知磁碟寫入失敗時，才需要使用顯式儲存。

每位玩家都會有一個以 UUID 命名的檔案，此處為 `plugins/data/my-zig-plugin/players/<uuid>.json`：

```json
{
  "visits": 3,
  "coins": 0
}
```

## 條目的保留方式

- 第一次使用條目時會從其檔案讀取。沒有檔案的玩家會從預設值開始，且在內容變更前不會寫入檔案。
- 變更過的條目每分鐘以及插件卸載時會寫入。`autosave` 設定間隔，例如 `.{ .dir = "players", .autosave = .seconds(30) }`。
- `idle` 控制條目在被移出快取前可經歷多少次未使用的自動儲存檢查。使用預設值 `1` 時，第一次未使用檢查會將條目標記為閒置，下一次檢查可以在儲存後將其丟棄。每次呼叫 `get` 或 `player` 都會重設該計數器。設為 `null` 會保留條目直到插件卸載。查詢已被移出的條目會再次讀取檔案。
- 儲存時會先寫入暫存檔案，再將其重新命名覆蓋舊檔案，避免替換檔案只寫入一部分。不過，如果伺服器意外停止，記憶體中尚未儲存的變更仍可能遺失。
- 檔案缺少的欄位會使用其預設值，因此之後可以將新欄位加入結構。結構已不再包含的欄位會在下次寫入條目時被捨棄。

## 錯誤

當條目檔案無法使用時，`player` 與 `get` 會返回錯誤，而不是返回條目。`error.InvalidData` 表示無法使用所選的編解碼器將檔案解碼為結構，例如手動編輯出錯之後。錯誤會連同檔案路徑記錄到日誌中，而檔案會保持原樣，不會被重設為預設值，因此修正檔案後就能恢復資料。`error.ReadFailed` 通常表示缺少 `fs` 權限。

## 檔案格式與限制

儲存的 `codec` 決定副檔名，以及條目的寫入與讀取方式。`pumpkin.store.json(Profile, .indent_2)` 是預設選項。其他 JSON 版面配置，例如 `.indent_4` 與 `.minified`，會使用相同的格式，只是空白不同。`pumpkin.store.toml(Profile)` 會將條目儲存在 `.toml` 檔案中。

```zig
var profiles: pumpkin.store.Store(Profile) = .{
    .dir = "players",
    .codec = pumpkin.store.toml(Profile),
    .idle = 3,
    .max_size = 4 * 1024 * 1024,
};
```

除非另有變更，`max_size` 會將每個檔案的讀取上限設為 16 MiB。自訂的 `store.Codec(Profile)` 會提供 `extension`、`encode` 函式與 `decode` 函式。解碼器必須使用提供給它的分配器來配置字串與切片，該分配器的存續時間與條目相同。變更編解碼器不會遷移現有檔案。

## 字串與清單

儲存在條目中的字串或切片，其存續時間必須與條目相同。`allocator` 會返回存續時間恰好如此的記憶體：

```zig
const Home = struct { name: []const u8, x: f64, y: f64, z: f64 };
const Profile = struct { homes: []const Home = &.{} };

fn addHome(player: pumpkin.Player, name: []const u8) !void {
    const profile = try profiles.player(player);
    const memory = profiles.allocator(profile);
    const x, const y, const z = player.getPosition();
    const home: Home = .{ .name = try memory.dupe(u8, name), .x = x, .y = y, .z = z };
    profile.homes = try std.mem.concat(memory, Home, &.{ profile.homes, &.{home} });
}
```

當條目被丟棄時，該記憶體會一併釋放。由於條目可能在回呼之間被丟棄，請在每個回呼中重新查詢它，而不是保留指標。

## 其他鍵

`profiles.get(key)` 會返回任何鍵對應的條目，例如 `overworld`。鍵可以包含字母、數字、`-`、`_` 與 `.`，但不能是空字串或以 `.` 開頭，這能讓它們保持在儲存的資料夾內。`player(p)` 就是使用玩家 UUID 的 `get`。預設檢查也以 `store.isValidKey` 公開。替換 `valid_key` 可以接受不同的鍵；自訂檢查必須讓產生的路徑仍位於儲存的資料夾內。

`exists(key)` 表示某個鍵是否有條目，`save(key)` 會立即寫入一個條目，`flush()` 會寫入所有已變更的條目，`remove(key)` 則會刪除條目及其檔案。

離線玩家的條目可以用他們的 UUID 讀取。不過，伺服器只能依名稱尋找線上玩家，因此若插件要依名稱查詢離線玩家，就必須自行維護名稱與 UUID 的清單。

`examples/store.zig` 會計算造訪次數，並儲存玩家透過 `/sethome` 設定、再以 `/home` 傳送回來的家。

**為什麼檔案不存在時 `exists(key)` 仍返回真？** 試著對一個新鍵呼叫 `get`，然後在不變更任何欄位的情況下呼叫 `save`。預設值已被快取，而其編碼後的雜湊已經是基準。儲存時會跳過位元組完全相同的內容。變更一個欄位再儲存，就會建立檔案。如果你需要區分第一次造訪，請在 `get` 之前檢查，並處理檔案存取錯誤。

## 顯式儲存與快取的檔案

```zig
fn saveProfile(player: pumpkin.Player) !void {
    const key = pumpkin.uuid.toString(player.getId());
    try profiles.save(key);
}
```

`save(key)` 會向呼叫方回報寫入失敗，且只會寫入已載入此儲存的條目。`flush()` 與自動儲存會記錄失敗而不是返回失敗；失敗的條目會保持為已變更狀態，以便再次嘗試儲存。成功儲存並不構成與玩家物品欄或另一個儲存之間的事務。

當條目被快取時，變更磁碟上的檔案不會重新整理它。編輯使用中的儲存檔案前，請先停止插件，否則它可能在下次儲存時覆寫你的變更。從 JSON 切換為 TOML 會改變所讀取的檔案；它不會遷移舊資料。

[倉庫範例](./menus#a-vault-with-pages)會在導覽前及關閉時，將目前的選單快照儲存到儲存資料中。其正常自動儲存仍決定這些變更何時寫入磁碟。

## API 升級期間的資料

在啟用自動儲存之前，請先備份儲存，並在副本上用已知玩家測試。保持插件名稱、鍵、目錄與編解碼器不變。變更主機 API 不會轉換已儲存的檔案。

在[任務延續](./async)之間，請攜帶鍵或 UUID。在套用結果前再次取得條目。另一個回呼可能已經修改或移出舊條目。當儲存正在管理某個檔案時，請避免透過 `pumpkin.files.writeAsync` 寫入同一個檔案。
