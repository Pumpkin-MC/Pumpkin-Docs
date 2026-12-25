# 服务器数据文件

除了 `pumpkin.toml` 之外，Pumpkin 还将管理员列表、白名单、封禁列表和玩家档案缓存保存在 JSON 文件中。这些文件位于服务器工作目录下的 `data/` 文件夹内；如果该文件夹不存在，Pumpkin 会在启动时自动创建它。

| 文件 | 内容 | 修改方式 |
| :--- | :--- | :--- |
| `data/ops.json` | 管理员及其权限等级 | `/op`、`/deop` |
| `data/whitelist.json` | 开启白名单时允许加入的玩家 | `/whitelist add`、`/whitelist remove` |
| `data/banned-players.json` | 被封禁的玩家 | `/ban`、`/pardon` |
| `data/banned-ips.json` | 被封禁的 IP 地址 | `/ban-ip`、`/pardon-ip` |
| `data/usercache.json` | 之前加入过的玩家或被命令查询过的玩家的名称和 UUID | 玩家加入服务器，以及解析未知玩家名称的命令 |

## Pumpkin 如何处理这些文件

- **按需创建**：如果启动时 `ops.json`、`whitelist.json`、`banned-players.json` 或 `banned-ips.json` 不存在，Pumpkin 会创建一个包含空列表（`[]`）的文件。
- **启动时读取**：服务器运行期间所做的修改不会被读取，而下一条修改列表的命令会重写整个文件。手动编辑文件前请先停止服务器。白名单是例外：编辑 `whitelist.json` 后，请运行 `/whitelist reload`。
- **文件损坏**：当四个列表之一无法解析时，Pumpkin 会记录一条错误日志并以空列表启动。损坏的文件会保留在原位，但下一条修改该列表的命令会将其覆盖，因此请先修复或备份。`usercache.json` 则更为宽松：不是有效 JSON 数组的文件会被直接忽略且不输出日志消息，格式错误的条目会被跳过，下一位被记录的玩家会重写该文件。
- **格式**：每个文件都是顶层 JSON 数组，其中包含若干个条目。Pumpkin 以带缩进的 JSON 写入四个列表，而以单行形式写入 `usercache.json`。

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

| 字段 | 说明 |
| :--- | :--- |
| `uuid` | 管理员的 UUID。管理员按 UUID 匹配。 |
| `name` | 管理员最后已知的名称。 |
| `level` | 权限等级，范围为 `0` 到 `4`（默认：`0`）。大于 `4` 的值会导致整个文件加载失败。 |
| `bypassesPlayerLimit` | 原版字段，保留在文件中并由管理 API 显示（默认：`false`）。加入时的 `max_players` 检查不会读取它，因此它目前对加入没有影响。读取时仍接受旧拼写 `bypasses_player_limit`。 |

`/op` 会赋予玩家 `pumpkin.toml` 中配置为 [`op_permission_level`](../config/basic) 的权限等级，`/deop` 会移除相应条目。对于 UUID 为 nil、名称为空、或者 UUID 或名称重复出现的条目，Pumpkin 还会在启动时记录一条警告日志。

## `whitelist.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000002",
    "name": "ExamplePlayer"
  }
]
```

玩家按 `uuid` 匹配。该列表仅在白名单开启时生效：在 `pumpkin.toml` 中设置 `white_list = true`，或在服务器运行时使用 `/whitelist on` 和 `/whitelist off`。这些命令只更改正在运行的服务器，不会编辑 `pumpkin.toml`。当白名单开启且 `enforce_whitelist = true` 时，既不在白名单中也不是管理员的玩家会在白名单开启或重新加载时、以及移除条目时被踢出。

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

| 字段 | 说明 |
| :--- | :--- |
| `uuid`, `name` | 被封禁的玩家。封禁按 UUID 匹配。 |
| `created` | 封禁创建的时间，格式为 `YYYY-MM-DD HH:MM:SS` 后跟 UTC 偏移量（`+00:00`）。 |
| `source` | 创建封禁的人。`/ban` 会存储命令来源的名称。 |
| `expires` | 过期时间，格式与 `created` 相同，或为 `"forever"`。`/ban` 始终写入 `"forever"`。 |
| `reason` | 封禁时显示的原因。未提供原因时，`/ban` 会存储 `Banned by an operator.`。 |

当某条记录的 `expires` 时间已过期时，下一次检查该列表时它会被从列表和文件中移除；这一检查发生在查找被封禁的玩家或地址时。读取时所有字段都是必需的，包括 `expires`。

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

字段与 `banned-players.json` 相同，只是用 `ip`（IPv4 或 IPv6 地址）替代了 `uuid` 和 `name`。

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

该缓存将玩家名称映射到 UUID，使命令能够查找当前离线的玩家。Pumpkin 以不区分大小写的方式查询名称，在玩家加入或命令解析其名称时记录该玩家，并将每条记录保留 30 天，在玩家再次加入时续期。已过期的记录会在查询其名称时被丢弃。该文件最多保存 1000 个最近使用的档案，`expiresOn` 是 RFC 3339 时间戳。与其他文件不同，缺失的 `usercache.json` 不会在启动时创建，而是在记录第一位玩家时创建。
