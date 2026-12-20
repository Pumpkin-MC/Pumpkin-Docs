# Configuration

Pumpkin uses a single `pumpkin.toml` file to configure all aspects of the server. Below is the complete structure of the configuration file with all available sections and default values.

## Complete Default `pumpkin.toml`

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

## Settings Breakdown

### Top-Level Settings

- **`seed`**: Seed string for world generation.
- **`default_difficulty`**: Default difficulty (`"Peaceful"`, `"Easy"`, `"Normal"`, `"Hard"`).
- **`op_permission_level`**: Default permission level assigned to operators (1-4).
- **`allow_nether`**: Whether the Nether dimension is enabled.
- **`allow_end`**: Whether the End dimension is enabled.
- **`hardcore`**: Enables hardcore mode (players cannot respawn in survival).
- **`tps`**: Target ticks per second (default: `20.0`).
- **`default_gamemode`**: Default game mode (`"Survival"`, `"Creative"`, `"Adventure"`, `"Spectator"`).
- **`force_gamemode`**: Force players to join in the default gamemode.
- **`scrub_ips`**: Anonymize player IP addresses in logs.
- **`use_favicon`**: Enable server icon (`icon.png`).
- **`favicon_path`**: Optional file path to a custom server favicon icon.
- **`default_level_name`**: Name of the main world directory (default: `"world"`).
- **`allow_chat_reports`**: Enable signed chat reporting (requires `networking.java.online_mode = true`).
- **`white_list`**: Enable server whitelist.
- **`enforce_whitelist`**: Kick non-whitelisted players when whitelist is toggled on.
- **`accepts_transfers`**: Whether this server accepts incoming player transfers from other servers (default: `true`, also accepts `accepts-transfers`).
- **`allow_flight`**: Whether players are allowed to fly in Survival mode or float in non-flying vehicles (default: `false`, also accepts `allow-flight`).
- **`spawn_protection`**: Radius in blocks around the world spawn point where players without operator privileges cannot break or place blocks. Set to `0` to disable spawn protection (default: `16`).
- **`status_contact_details`**: Contact details shown in the server list, like vanilla's `status-contact-details`. Left out of the status response when empty (default: `""`).
- **`initial_enabled_packs`**: Data packs a new world starts with, like vanilla's `initial-enabled-packs`. To enable an experiment such as `minecart_improvements`, `redstone_experiments` or `trade_rebalance`, add its pack ID to the list before creating the world. The standalone server binary does not include the experiment files. Place the complete pack directory under `assets/datapack/data/minecraft/datapacks/` in the server working directory. For example, Pumpkin looks for `assets/datapack/data/minecraft/datapacks/minecart_improvements/pack.mcmeta`. Existing worlds keep the packs in their `level.dat` (default: `["vanilla"]`).
- **`initial_disabled_packs`**: Data packs a new world starts without, like vanilla's `initial-disabled-packs` (default: `[]`).
