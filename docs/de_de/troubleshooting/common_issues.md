# Common Issues

1. ## Failed to verify username

    **Issue:** Some players reported having issues logging into the server, including encountering a "Failed to verify username" error.

    **Cause:** This has to do with authentication, and usually with the `prevent_proxy_connections` setting.

    **Fix:** Disable `prevent_proxy_connections` under `[networking.java.authentication]` in `pumpkin.toml`

2. ## Cannot connect using 0.0.0.0

    **Issue:** Players attempting to join a server running on their own machine cannot connect (e.g., encountering a "Connection refused" error) when entering `0.0.0.0` or `0.0.0.0:25565`.

    **Cause:** In `pumpkin.toml`, `0.0.0.0` is a wildcard listener address that tells Pumpkin to bind and listen on all local network interfaces. It is not a valid destination address for Minecraft clients to connect to.

    **Fix:**
    - When connecting from the **same machine**, enter `localhost` or `127.0.0.1` in the Minecraft client.
    - When connecting from **another device on the same local network (LAN)**, use the server host's local IP address (e.g., `192.168.x.x`).
    - When connecting over the **internet**, other players must connect using your public IP address or domain name (with port `25565` forwarded on your router).

3. ## Invalid configuration settings

    **Issue:** Startup prints `Invalid setting ...` with a TOML error line and column, or `Falling back to default configuration settings for invalid fields. Valid settings have been retained.`

    **Cause:** A setting has an invalid type or value. Missing fields are filled with defaults and unknown fields are ignored, but invalid values fall back to their defaults.

    **Fix:** Correct the field at the reported line and column. Valid settings are retained while invalid fields use defaults; the configuration file is not rewritten while diagnostics are present. If the file cannot be parsed at all, Pumpkin falls back to the complete default configuration. Validation errors such as `Java View distance must be at least 2` or `When online mode is enabled, encryption must be enabled` stop startup instead.

4. ## Failed to bind the Java or Bedrock listener

    **Issue:** Startup fails with `Failed to bind the Java listener on 0.0.0.0:25565: ...` or `Failed to bind the Bedrock UDP socket on 0.0.0.0:19132: ...`.

    **Cause:** Another process is already using the port, another Pumpkin instance is running, or the process lacks permission to bind a privileged port (below `1024`).

    **Fix:** Stop the process using the port, or change `networking.java.address` / `networking.bedrock.nethernet.address` in `pumpkin.toml`. For ports below `1024`, run the server with the required privileges. Bedrock uses UDP, while Java uses TCP.

5. ## Unsupported world version or conversion prompt

    **Issue:** Startup refuses the world with `Unsupported world version!`, or asks `This world is from ... and needs converting to ...`. When the server runs without interactive input, it exits with `No answer on the console, start the server where you can type to choose`.

    **Cause:** The world was saved by a newer or unsupported data version, or it contains `.pump` chunks from a supported older version that need converting. The conversion prompt requires an answer on standard input.

    **Fix:** Back up the world, then start Pumpkin in an interactive terminal and choose `1` (back up and convert), `2` (convert without a backup), or `3` (cancel). For systemd or a container without stdin, run the conversion manually or attach stdin. Worlds outside the supported version range must be upgraded in the Minecraft client first. See [Startup Options & World Conversion](../admin/startup-options#automatic-world-upgrade).

6. ## Plugin skipped as unsigned

    **Issue:** The log contains `Plugin "..." ... is unsigned or invalid and allow_unsigned is disabled in configuration, skipping.`

    **Cause:** `[plugins] allow_unsigned = false` is set and the `.wasm` plugin has no valid signature.

    **Fix:** Use a signed plugin, or allow unsigned plugins with `allow_unsigned = true` under `[plugins]` (or per plugin under `[plugins.overrides.<plugin_name>]`). See [Plugins Configuration](../config/plugins).
