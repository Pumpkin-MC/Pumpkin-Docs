# 伺服器資料檔案

除了 `pumpkin.toml` 之外，Pumpkin 還會將管理員清單、白名單、封禁清單和玩家檔案快取儲存在 JSON 檔案中。這些檔案位於伺服器工作目錄下的 `data/` 資料夾內；若該資料夾不存在，Pumpkin 會在啟動時自動建立它。

| 檔案 | 內容 | 修改方式 |
| :--- | :--- | :--- |
| `data/ops.json` | 管理員及其權限等級 | `/op`、`/deop` |
| `data/whitelist.json` | 開啟白名單時允許加入的玩家 | `/whitelist add`、`/whitelist remove` |
| `data/banned-players.json` | 被封禁的玩家 | `/ban`、`/pardon` |
| `data/banned-ips.json` | 被封禁的 IP 位址 | `/ban-ip`、`/pardon-ip` |
| `data/usercache.json` | 先前加入過或被指令查詢過的玩家名稱和 UUID | 玩家加入伺服器，以及解析未知玩家名稱的指令 |

## Pumpkin 如何處理這些檔案

- **依需求建立**：若啟動時 `ops.json`、`whitelist.json`、`banned-players.json` 或 `banned-ips.json` 不存在，Pumpkin 會建立包含空清單（`[]`）的檔案。
- **啟動時讀取**：伺服器執行期間所做的修改不會被讀取，而下一條修改清單的指令會重寫整個檔案。手動編輯檔案前請先停止伺服器。白名單是例外：編輯 `whitelist.json` 後，請執行 `/whitelist reload`。
- **檔案損壞**：當四個清單之一無法解析時，Pumpkin 會記錄一則錯誤日誌並以空清單啟動。損壞的檔案會保留在原位，但下一條修改該清單的指令會將其覆寫，因此請先修復或備份。`usercache.json` 則較為寬容：不是有效 JSON 陣列的檔案會被直接忽略且不輸出日誌訊息，格式錯誤的項目會被跳過，下一位被記錄的玩家會重寫該檔案。
- **格式**：每個檔案都是頂層 JSON 陣列，其中包含若干項目。Pumpkin 以帶縮排的 JSON 寫入四個清單，而以單行形式寫入 `usercache.json`。

## `ops.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000001",
    "name": "ExampleAdmin",
    "level": 4,
    "bypassesPlayerLimit": false
  }
]
```

| 欄位 | 說明 |
| :--- | :--- |
| `uuid` | 管理員的 UUID。管理員以 UUID 比對。 |
| `name` | 管理員最後已知的名稱。 |
| `level` | 權限等級，範圍為 `0` 到 `4`（預設：`0`）。大於 `4` 的值會導致整個檔案載入失敗。 |
| `bypassesPlayerLimit` | 原版欄位，保留在檔案中並由管理 API 顯示（預設：`false`）。加入時的 `max_players` 檢查不會讀取它，因此它目前對加入沒有影響。讀取時仍接受舊拼寫 `bypasses_player_limit`。 |

`/op` 會賦予玩家 `pumpkin.toml` 中設定為 [`op_permission_level`](../config/basic) 的權限等級，`/deop` 則會移除相應項目。對於 UUID 為 nil、名稱為空，或 UUID 或名稱重複出現的項目，Pumpkin 也會在啟動時記錄一則警告日誌。

## `whitelist.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000002",
    "name": "ExamplePlayer"
  }
]
```

玩家以 `uuid` 比對。該清單僅在白名單開啟時生效：在 `pumpkin.toml` 中設定 `white_list = true`，或在伺服器執行時使用 `/whitelist on` 和 `/whitelist off`。這些指令只會變更正在執行的伺服器，不會編輯 `pumpkin.toml`。當白名單開啟且 `enforce_whitelist = true` 時，既不在白名單中也不是管理員的玩家，會在白名單開啟或重新載入時、以及移除項目時被踢出。

## `banned-players.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000003",
    "name": "ExampleGriefer",
    "created": "2026-12-20 03:30:00+00:00",
    "source": "Console",
    "expires": "forever",
    "reason": "Banned by an operator."
  }
]
```

| 欄位 | 說明 |
| :--- | :--- |
| `uuid`, `name` | 被封禁的玩家。封禁以 UUID 比對。 |
| `created` | 封禁建立的時間，格式為 `YYYY-MM-DD HH:MM:SS` 後接 UTC 偏移量（`+00:00`）。 |
| `source` | 建立封禁的人。`/ban` 會儲存指令來源的名稱。 |
| `expires` | 到期時間，格式與 `created` 相同，或為 `"forever"`。`/ban` 一律寫入 `"forever"`。 |
| `reason` | 封禁時顯示的原因。未提供原因時，`/ban` 會儲存 `Banned by an operator.`。 |

當某個項目的 `expires` 時間已過，下一次檢查該清單時會將其從清單和檔案中移除；這項檢查會在查詢被封禁的玩家或位址時發生。讀取時所有欄位皆為必填，包括 `expires`。

## `banned-ips.json`

```json
[
  {
    "ip": "203.0.113.7",
    "created": "2026-12-20 03:30:00+00:00",
    "source": "Console",
    "expires": "forever",
    "reason": "Banned by an operator."
  }
]
```

欄位與 `banned-players.json` 相同，只是以 `ip`（IPv4 或 IPv6 位址）取代 `uuid` 和 `name`。

## `usercache.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000002",
    "name": "ExamplePlayer",
    "expiresOn": "2027-01-19T03:30:00Z"
  }
]
```

該快取會將玩家名稱對應至 UUID，讓指令能夠尋找目前離線的玩家。Pumpkin 會以不區分大小寫的方式查詢名稱，在玩家加入或指令解析其名稱時記錄該玩家，並將每筆記錄保留 30 天，在玩家再次加入時續期。已過期的記錄會在查詢其名稱時被捨棄。該檔案最多保存 1000 個最近使用的玩家檔案，`expiresOn` 是 RFC 3339 時間戳記。與其他檔案不同，缺少的 `usercache.json` 不會在啟動時建立，而是在記錄第一位玩家時建立。
