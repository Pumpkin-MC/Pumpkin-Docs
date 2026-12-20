# サーバーデータファイル

`pumpkin.toml` のほかに、Pumpkin はオペレーターリスト、ホワイトリスト、BAN リスト、プレイヤープロファイルキャッシュを JSON ファイルで保持します。これらはサーバーの作業ディレクトリ内の `data/` フォルダにあり、Pumpkin は起動時に存在しない場合に作成します。

| ファイル | 内容 | 変更するもの |
| :--- | :--- | :--- |
| `data/ops.json` | オペレーターとその権限レベル | `/op`, `/deop` |
| `data/whitelist.json` | ホワイトリストが有効なときに参加を許可されるプレイヤー | `/whitelist add`, `/whitelist remove` |
| `data/banned-players.json` | BAN されたプレイヤー | `/ban`, `/pardon` |
| `data/banned-ips.json` | BAN された IP アドレス | `/ban-ip`, `/pardon-ip` |
| `data/usercache.json` | これまでに参加した、またはコマンドで検索されたプレイヤーの名前と UUID | サーバーに参加するプレイヤー、および未知のプレイヤー名を解決するコマンド |

## Pumpkin によるファイルの扱い

- **必要時に作成**: 起動時に `ops.json`、`whitelist.json`、`banned-players.json`、`banned-ips.json` が存在しない場合、Pumpkin は空のリスト（`[]`）を含むファイルを作成します。
- **起動時に読み込み**: サーバー実行中に行った編集は反映されず、次にリストを変更するコマンドがファイル全体を書き換えます。手動でファイルを編集する前にサーバーを停止してください。例外はホワイトリストで、`whitelist.json` を編集した後に `/whitelist reload` を実行します。
- **壊れたファイル**: 4 つのリストのいずれかをパースできない場合、Pumpkin はエラーをログに記録し、空のリストで起動します。壊れたファイルはそのまま残りますが、次にリストを変更するコマンドが上書きするため、先に修正するかバックアップしてください。`usercache.json` はより寛容で、有効な JSON 配列ではないファイルはログメッセージなしで無視され、不正なエントリはスキップされ、次にプレイヤーが記録されたときにファイルが書き換えられます。
- **形式**: すべてのファイルはエントリのトップレベル JSON 配列です。Pumpkin は 4 つのリストをインデントされた JSON として、`usercache.json` を 1 行で書き込みます。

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

| フィールド | 説明 |
| :--- | :--- |
| `uuid` | オペレーターの UUID。オペレーターは UUID で照合されます。 |
| `name` | オペレーターの最後に判明した名前。 |
| `level` | `0` から `4` の権限レベル（デフォルト: `0`）。`4` を超える値はファイル全体の読み込みを失敗させます。 |
| `bypassesPlayerLimit` | ファイルに保持され、管理 API に表示されるバニラのフィールド（デフォルト: `false`）。`max_players` に対する参加チェックはこれを読み取らないため、現在は参加に影響しません。旧表記の `bypasses_player_limit` も読み込み時に受け付けられます。 |

`/op` はプレイヤーに `pumpkin.toml` の [`op_permission_level`](../config/basic) として設定されたレベルを付与し、`/deop` はエントリを削除します。Pumpkin はまた、UUID が nil、名前が空、または UUID や名前が重複しているエントリについて起動時に警告をログに記録します。

## `whitelist.json`

```json
[
  {
    "uuid": "00000000-0000-0000-0000-000000000002",
    "name": "ExamplePlayer"
  }
]
```

プレイヤーは `uuid` で照合されます。このリストはホワイトリストが有効な間だけ意味を持ちます。`pumpkin.toml` に `white_list = true` を設定するか、サーバー実行中に `/whitelist on` と `/whitelist off` を使用してください。これらのコマンドは実行中のサーバーのみを変更し、`pumpkin.toml` は編集しません。ホワイトリストが有効で `enforce_whitelist = true` の場合、ホワイトリストにもオペレーターにも含まれないプレイヤーは、ホワイトリストを有効にしたとき、リロードしたとき、およびエントリを削除したときにキックされます。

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

| フィールド | 説明 |
| :--- | :--- |
| `uuid`, `name` | BAN されたプレイヤー。BAN は UUID で照合されます。 |
| `created` | BAN が作成された日時。`YYYY-MM-DD HH:MM:SS` に続けて UTC オフセット（`+00:00`）を付けた形式です。 |
| `source` | BAN を作成した主体。`/ban` はコマンドソースの名前を保存します。 |
| `expires` | `created` と同じ形式の有効期限、または `"forever"`。`/ban` は常に `"forever"` を書き込みます。 |
| `reason` | BAN の理由として表示される内容。理由が指定されていない場合、`/ban` は `Banned by an operator.` を保存します。 |

`expires` の時刻が過去のエントリは、次にリストがチェックされたとき（BAN されたプレイヤーまたはアドレスが検索されたとき）にリストとファイルから削除されます。読み込み時には `expires` を含むすべてのフィールドが必須です。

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

フィールドは `banned-players.json` と同じですが、`uuid` と `name` の代わりに `ip`（IPv4 または IPv6 アドレス）が使われます。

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

このキャッシュはプレイヤー名を UUID にマッピングするため、コマンドは現在オフラインのプレイヤーを見つけることができます。Pumpkin は名前を大文字小文字を区別せずに検索し、プレイヤーが参加したとき、またはコマンドがその名前を解決したときにプレイヤーを記録し、各記録を 30 日間保持して、プレイヤーが再び参加したときに更新します。期限切れの記録は、その名前が検索されたときに削除されます。ファイルには最大で最近使用された 1000 件のプロファイルが保持され、`expiresOn` は RFC 3339 のタイムスタンプです。他のファイルとは異なり、`usercache.json` が存在しない場合は起動時ではなく、最初のプレイヤーが記録されたときに作成されます。
