# Common Issues

## Failed to Verify Username

**Issue**: Players see “Failed to verify username” when they try to join the server.

**Cause**: This authentication error often involves the `prevent_proxy_connections` setting.

**Fix**: Disable `prevent_proxy_connections` under `[networking.java.authentication]` in `pumpkin.toml`.

## Cannot Connect Using 0.0.0.0

**Issue**: Players cannot connect to a server on their own machine using `0.0.0.0` or `0.0.0.0:25565`. The client may report “Connection refused.”

**Cause**: In `pumpkin.toml`, `0.0.0.0` tells Pumpkin to listen on all local network interfaces. Minecraft clients need a specific destination address.

**Fix**:

- When connecting from the **same machine**, enter `localhost` or `127.0.0.1` in the Minecraft client.
- When connecting from **another device on the same local network (LAN)**, use the server host's local IP address (e.g., `192.168.x.x`).
- For connections over the **internet**, give players your public IP address or domain name and forward port `25565` on your router.
