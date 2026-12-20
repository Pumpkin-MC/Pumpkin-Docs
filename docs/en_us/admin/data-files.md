# Server Data Files

Besides `pumpkin.toml`, Pumpkin keeps the operator list, the whitelist, the ban lists and a player profile cache in JSON files. They live in the `data/` folder inside the server's working directory, which Pumpkin creates on startup when it is missing.

| File | Contents | Changed by |
| :--- | :--- | :--- |
| `data/ops.json` | Operators and their permission level | `/op`, `/deop` |
| `data/whitelist.json` | Players allowed to join while the whitelist is on | `/whitelist add`, `/whitelist remove` |
| `data/banned-players.json` | Banned players | `/ban`, `/pardon` |
| `data/banned-ips.json` | Banned IP addresses | `/ban-ip`, `/pardon-ip` |
| `data/usercache.json` | Names and UUIDs of players that joined before or were looked up by a command | Players joining the server, and commands that resolve an unknown player name |

## How Pumpkin Handles These Files

- **Created on demand**: if `ops.json`, `whitelist.json`, `banned-players.json` or `banned-ips.json` does not exist at startup, Pumpkin creates it containing an empty list (`[]`).
- **Read at startup**: edits made while the server is running are not picked up, and the next command that changes a list rewrites the whole file. Stop the server before editing a file by hand. The exception is the whitelist: after editing `whitelist.json`, run `/whitelist reload`.
- **Broken files**: when one of the four lists cannot be parsed, Pumpkin logs an error and starts with an empty list. The broken file is left in place, but the next command that changes the list overwrites it, so fix or back it up first. `usercache.json` is more forgiving: a file that is not a valid JSON array is ignored without a log message, malformed entries are skipped, and the next recorded player rewrites the file.
- **Format**: every file is a top-level JSON array of entries. Pumpkin writes the four lists as indented JSON and `usercache.json` on a single line.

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

| Field | Description |
| :--- | :--- |
| `uuid` | UUID of the operator. Operators are matched by UUID. |
| `name` | Last known name of the operator. |
| `level` | Permission level from `0` to `4` (default: `0`). A value above `4` makes the whole file fail to load. |
| `bypassesPlayerLimit` | Vanilla field that is kept in the file and shown by the management API (default: `false`). The join check against `max_players` does not read it, so it currently has no effect on joining. The legacy spelling `bypasses_player_limit` is still accepted when reading. |

`/op` gives the player the level configured as [`op_permission_level`](../config/basic) in `pumpkin.toml` and `/deop` removes the entry. Pumpkin also logs a warning at startup for entries with a nil UUID, an empty name, or a UUID or name that appears twice.

## `whitelist.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000002",
    "name": "ExamplePlayer"
  }
]
```

Players are matched by `uuid`. The list only matters while the whitelist is on: set `white_list = true` in `pumpkin.toml`, or use `/whitelist on` and `/whitelist off` while the server is running. The commands change the running server only and do not edit `pumpkin.toml`. When the whitelist is on and `enforce_whitelist = true`, players that are neither whitelisted nor operators are kicked when the whitelist is turned on or reloaded, and when an entry is removed.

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

| Field | Description |
| :--- | :--- |
| `uuid`, `name` | The banned player. Bans are matched by UUID. |
| `created` | When the ban was created, as `YYYY-MM-DD HH:MM:SS` followed by the UTC offset (`+00:00`). |
| `source` | Who created the ban. `/ban` stores the name of the command source. |
| `expires` | The expiry time in the same format as `created`, or `"forever"`. `/ban` always writes `"forever"`. |
| `reason` | Reason shown for the ban. `/ban` stores `Banned by an operator.` when no reason is given. |

Entries with a past `expires` time are removed from the list and the file the next time the list is checked, which happens when a banned player or address is looked up. Every field is required when reading, including `expires`.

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

The fields are the same as in `banned-players.json`, with `ip` (IPv4 or IPv6 address) in place of `uuid` and `name`.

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

The cache maps player names to UUIDs, so commands can find players that are currently offline. Pumpkin looks names up case-insensitively, records a player when they join or when a command resolves their name, and keeps each record for 30 days, renewing it when the player joins again. A record that has expired is dropped when its name is looked up. The file holds at most the 1000 most recently used profiles, and `expiresOn` is an RFC 3339 timestamp. Unlike the other files, a missing `usercache.json` is not created at startup, but when the first player is recorded.
