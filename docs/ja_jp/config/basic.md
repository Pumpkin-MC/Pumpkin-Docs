# 基本設定

Pumpkin は単一の `pumpkin.toml` ファイルを使用してサーバーのすべての側面を設定します。以下は、利用可能なすべてのセクションとデフォルト値を含む設定ファイルの完全な構造です。

## 完全なデフォルトの `pumpkin.toml`

```toml
seed = "1790155153199293024"
default_difficulty = "Normal"
op_permission_level = 4
allow_nether = true
allow_end = true
hardcore = false
tps = 20.0
default_gamemode = "Survival"
force_gamemode = false
scrub_ips = true
use_favicon = true
default_level_name = "world"
allow_chat_reports = false
white_list = false
enforce_whitelist = false
accepts_transfers = true
allow_flight = false
spawn_protection = 16
status_contact_details = ""
initial_enabled_packs = ["vanilla"]
initial_disabled_packs = []

[logging]
enabled = true
level = "info"
threads = false
thread_ids = false
target = false
color = true
timestamp = true
timestamp_format = "[hour]:[minute]:[second]"
file = "latest.log"

[resource_pack.java]
enabled = false
url = ""
sha1 = ""
prompt_message = ""
force = false

[resource_pack.bedrock]
enabled = false
force = false
packs = []

[world]
lighting = "default"
autosave_ticks = 6000
chunk_io_threads = 0

[world.chunk]
type = "pump"

[world.entity_islands]
unaudited_reach = 16.0
knockback_reach = 4.0

[networking.query]
enabled = false
address = "0.0.0.0:25565"

[networking.management]
enabled = false
address = "127.0.0.1:25585"
secret = ""
allowed_origins = []
status_heartbeat_interval = 0

[networking.proxy]
enabled = false

[networking.proxy.haproxy]
enabled = false

[networking.proxy.velocity]
enabled = false
secret = ""

[networking.proxy.bungeecord]
enabled = false
secret = ""

[networking.proxy.vine]
enabled = false
public_key = ""
secret = ""

[networking.lan_broadcast]
enabled = false

[networking.java]
enabled = true
address = "0.0.0.0:25565"
encryption = true
online_mode = true
max_players = 1000
view_distance = 16
simulation_distance = 16
keep_alive_time = 15
motd = "A blazingly fast Pumpkin server!"

[networking.java.compression]
enabled = true
threshold = 256
level = 4

[networking.java.authentication]
enabled = true
fallbacks = []
profile_by_name_fallbacks = []
profile_by_uuid_fallbacks = []
connect_timeout = 5000
read_timeout = 5000
prevent_proxy_connections = false

[networking.java.authentication.player_profile]
allow_banned_players = false
allowed_actions = ["FORCED_NAME_CHANGE", "USING_BANNED_SKIN"]

[networking.java.authentication.textures]
enabled = true
allowed_url_schemes = ["http", "https"]
allowed_url_domains = [".minecraft.net", ".mojang.com"]

[networking.java.authentication.textures.types]
skin = true
cape = true
elytra = true

[networking.java.packet_limiter]
enabled = true
max_packet_rate = 500.0
burst_capacity = 500.0
kick_message = "Kicked for spamming packets"

[networking.java.book_size]
enabled = true
page_max = 2560
total_multiplier = 0.98

[networking.bedrock]
enabled = true
online_mode = true
max_players = 1000
view_distance = 16
simulation_distance = 16
motd = "A blazingly fast Pumpkin server!"
username_prefix = ""
replace_username_spaces = true
chunk_caching = true

[networking.bedrock.compression]
enabled = true
threshold = 256
level = 4

[networking.bedrock.authentication]
enabled = true
connect_timeout = 5000
read_timeout = 5000

[networking.bedrock.nethernet]
enabled = true
address = "0.0.0.0:19132"
external_ip = ""
identity_key = "nethernet-key.der"
stun_servers = []

[networking.bedrock.packet_limiter]
enabled = true
max_packet_rate = 500.0
burst_capacity = 500.0
kick_message = "Kicked for spamming packets"

[commands]
use_console = true
use_tty = true
log_console = true
broadcast_console_to_ops = true
default_op_level = 0

[commands.overrides]

[chat]
format = "<{DISPLAYNAME}> {MESSAGE}"

[chat.anti_spam]
enabled = true
spam_threshold = 200
message_cost = 20
decay_per_tick = 1
ops_bypass = true

[pvp]
enabled = true
hurt_animation = true
protect_creative = true
knockback = true
swing = true

[server_links]
enabled = true
bug_report = "https://github.com/Pumpkin-MC/Pumpkin/issues"
support = ""
status = ""
feedback = ""
community = ""
website = ""
forums = ""
news = ""
announcements = ""

[server_links.custom]

[player_data]
save_player_data = true
save_player_cron_interval = 300

[fun]
april_fools = true

[recipe]
send_recipes = true

[plugins]
enabled = true
hot_reload = false
ask_permission_confirmation = true
allow_unsigned = true
allowed_permissions = []
blocked_permissions = []
inherit_env = false
loopback_only = false
verify_signatures = true

[plugins.overrides]

[advancement]
enabled = true
save_advancements = true

[update_checker]
enabled = true
notify_ops_on_join = true
connect_timeout = 5000
read_timeout = 5000

[telemetry]
enabled = true
endpoint = "https://telemetry.pumpkinmc.org/v1/heartbeat"
interval_secs = 300
public = false
```

## 設定項目の詳細

### トップレベル設定

- **`seed`**: ワールド生成用のシード値文字列。
- **`default_difficulty`**: デフォルトの難易度 (`"Peaceful"`, `"Easy"`, `"Normal"`, `"Hard"`)。
- **`op_permission_level`**: オペレーターに割り当てられるデフォルトの権限レベル (1〜4)。
- **`allow_nether`**: ネザーディメンションを有効にするかどうか。
- **`allow_end`**: ジ・エンドディメンションを有効にするかどうか。
- **`hardcore`**: ハードコアモードを有効化 (サバイバルでリスポーン不可)。
- **`tps`**: 目標 TPS (ticks per second、デフォルト: `20.0`)。
- **`default_gamemode`**: デフォルトのゲームモード (`"Survival"`, `"Creative"`, `"Adventure"`, `"Spectator"`)。
- **`force_gamemode`**: 参加時にプレイヤーへデフォルトのゲームモードを強制するかどうか。
- **`scrub_ips`**: ログ内のプレイヤー IP アドレスを匿名化するかどうか。
- **`use_favicon`**: サーバーアイコン (`icon.png`) を有効にするかどうか。
- **`favicon_path`**: カスタムサーバーファビコンアイコンへの任意のファイルパス。
- **`default_level_name`**: メインワールドディレクトリの名前 (デフォルト: `"world"`)。
- **`allow_chat_reports`**: 署名付きチャット通報を有効にするかどうか (`networking.java.online_mode = true` が必要)。
- **`white_list`**: サーバーホワイトリストを有効にするかどうか。
- **`enforce_whitelist`**: ホワイトリストが有効化された際に、ホワイトリストに登録されていないプレイヤーをキックするかどうか。
- **`accepts_transfers`**: このサーバーが他のサーバーからのプレイヤー転送を受け入れるかどうか (デフォルト: `true`、`accepts-transfers` も指定可能)。
- **`allow_flight`**: サバイバルモードでプレイヤーが飛行したり、飛行しない乗り物内で浮遊したりすることを許可するかどうか (デフォルト: `false`、`allow-flight` も指定可能)。
- **`spawn_protection`**: ワールドのスポーン地点周辺で、オペレーター権限を持たないプレイヤーがブロックを破壊または設置できない半径 (ブロック単位)。`0` に設定するとスポーン保護が無効になります (デフォルト: `16`)。
- **`status_contact_details`**: バニラの `status-contact-details` と同様にサーバーリストに表示される連絡先の詳細。空の場合はステータスレスポンスから省略されます (デフォルト: `""`)。
- **`initial_enabled_packs`**: 新しいワールドが最初から有効にするデータパック (バニラの `initial-enabled-packs` に相当)。`minecart_improvements`、`redstone_experiments`、`trade_rebalance` などの実験を有効にするには、ワールドを作成する前にそのパック ID をリストに追加します。スタンドアロンのサーバーバイナリには実験用ファイルが含まれていません。完全なパックディレクトリを、サーバーの作業ディレクトリ内の `assets/datapack/data/minecraft/datapacks/` に配置してください。たとえば Pumpkin は `assets/datapack/data/minecraft/datapacks/minecart_improvements/pack.mcmeta` を探します。既存のワールドでは `level.dat` に保存されているパックが維持されます (デフォルト: `["vanilla"]`)。
- **`initial_disabled_packs`**: 新しいワールドが最初から無効にするデータパック (バニラの `initial-disabled-packs` に相当) (デフォルト: `[]`)。
