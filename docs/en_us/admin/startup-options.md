# Startup Options & World Conversion

Pumpkin reads its configuration and world from the working directory it is started in. These options control startup before the server begins accepting connections.

## Command-Line Options {#command-line-options}

```text
pumpkin [--init-settings] [--convert-world <format>]
```

- **`--init-settings`** (alias `--initSettings`): Loads `pumpkin.toml`, creates it with default values if it is missing, fills in any missing fields, and exits without starting the server.
- **`--convert-world <format>`**: Converts the world selected by `default_level_name` to `<format>` and exits. Accepted formats are `pump`, `anvil` (also `mca`), and `linear`. The command converts the `region/` and `entities/` folders of every dimension and removes the source region files after a successful conversion. An unknown format prints an error and exits with status 1.
- Unknown arguments are ignored with a warning. JVM flags and other launcher options are not needed and have no effect on the server.

> [!WARNING]
> `--convert-world` rewrites the world in place and removes the original region files. Stop the server and back up the world before running it.

## Automatic World Upgrade {#automatic-world-upgrade}

When a world contains `.pump` chunks saved by a supported older Minecraft data version (currently 26.3), Pumpkin detects them during startup and asks before changing anything:

- `[1]` Back up and convert (recommended) — creates a zip backup named `<world-name>-backup-<version>.zip` next to the world folder first
- `[2]` Convert without a backup
- `[3]` Cancel and stop the server

The prompt reads answers from standard input, so run the server in an interactive terminal or attach stdin in your container. If stdin is closed, Pumpkin logs `No answer on the console, start the server where you can type to choose` and stops without modifying the world. A failed backup also stops the conversion.

Worlds saved by a newer Minecraft version, or by a data version outside the supported range, are refused. Upgrade them to a supported version in the official Minecraft client or with a matching vanilla server before loading them in Pumpkin. See [Migrating from Bukkit](./migrating-from-bukkit#world-data-storage) for version details.

## Crash Reports

If Pumpkin panics, it prints a panic summary to the console and writes a full report with a backtrace, Pumpkin version, Minecraft version, Rust version, and system details to `crash-reports/crash-YYYY-MM-DD_HH.MM.SS.txt` in the working directory. Include this file when reporting a crash, and make sure the working directory is writable.
