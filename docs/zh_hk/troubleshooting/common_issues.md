# 常見問題

1. ## 無法驗證用戶名稱

    **問題:** 一些玩家報告在登入伺服器時遇到問題，包括遇到"無法驗證用戶名稱"的錯誤。

    **原因:** 這與身份驗證有關，通常與 `prevent_proxy_connections` 設定有關。

    **解決方法:** 在 `pumpkin.toml` 的 `[networking.java.authentication]` 下停用 `prevent_proxy_connections`。

2. ## 無法使用 0.0.0.0 連線到伺服器

    **問題:** 在本地電腦上執行伺服器的玩家在輸入 `0.0.0.0` 或 `0.0.0.0:25565` 時無法連線（例如遇到“Connection refused”錯誤）。

    **原因:** 在 `pumpkin.toml` 中，`0.0.0.0` 指示 Pumpkin 監聽所有本地網絡界面。這是伺服器的綁定位址，並不是客戶端可以連線的有效目標位址。

    **解決方法:**
    - 如果在**同一臺電腦**上連線，請在 Minecraft 客戶端中輸入 `localhost` 或 `127.0.0.1`。
    - 如果在**同一區域網（LAN）中的其他裝置**上連線，請使用主機的區域網 IP 位址（例如 `192.168.x.x`）。
    - 如果透過**網際網絡**連線，其他玩家必須使用你的公網 IP 位址或域名（並在路由器上轉發端口 `25565`）。

3. ## 無效的設定項目

    **問題：** 啟動時輸出 `Invalid setting ...` 以及 TOML 錯誤的行號與列號，或輸出 `Falling back to default configuration settings for invalid fields. Valid settings have been retained.`。

    **原因：** 某個設定的類型或值無效。缺少的欄位會以預設值補齊，未知欄位會被忽略，但無效的值會退回預設值。

    **解決方法：** 依據輸出中的行號與列號修正對應欄位。有效的設定會被保留，無效欄位使用預設值；存在診斷訊息時不會重寫設定檔案。若檔案完全無法解析，Pumpkin 會退回完整的預設設定。`Java View distance must be at least 2`、`When online mode is enabled, encryption must be enabled` 等驗證錯誤則會中止啟動。

4. ## 無法綁定 Java 或基岩版監聽器

    **問題：** 啟動失敗並輸出 `Failed to bind the Java listener on 0.0.0.0:25565: ...` 或 `Failed to bind the Bedrock UDP socket on 0.0.0.0:19132: ...`。

    **原因：** 另一個程序已佔用端口、另一個 Pumpkin 實例正在執行，或程序無權綁定特權端口（低於 `1024`）。

    **解決方法：** 停止佔用端口的程序，或在 `pumpkin.toml` 中修改 `networking.java.address` / `networking.bedrock.nethernet.address`。綁定低於 `1024` 的端口需要相應權限。Java 版使用 TCP，基岩版使用 UDP。

5. ## 不支援的世界版本或轉換提示

    **問題：** 啟動時以 `Unsupported world version!` 拒絕世界，或詢問 `This world is from ... and needs converting to ...`。伺服器在沒有互動式輸入時結束，並輸出 `No answer on the console, start the server where you can type to choose`。

    **原因：** 世界由更新版本或不受支援的資料版本儲存，或包含需要轉換的、受支援舊版本的 `.pump` 區塊。轉換提示需要從標準輸入讀取回答。

    **解決方法：** 先備份世界，然後在互動式終端機中啟動 Pumpkin 並選擇 `1`（備份並轉換）、`2`（不備份直接轉換）或 `3`（取消）。對於沒有標準輸入的 systemd 或容器，請手動執行轉換或附加標準輸入。超出支援版本範圍的世界必須先在 Minecraft 客戶端中升級。參見[啟動選項與世界轉換](../admin/startup-options#automatic-world-upgrade)。

6. ## 插件因未簽名而被略過

    **問題：** 日誌中出現 `Plugin "..." ... is unsigned or invalid and allow_unsigned is disabled in configuration, skipping.`。

    **原因：** `[plugins] allow_unsigned = false`，且該 `.wasm` 插件沒有有效簽名。

    **解決方法：** 使用已簽名的插件，或在 `[plugins]` 下設定 `allow_unsigned = true`（也可在 `[plugins.overrides.<plugin_name>]` 下為單一插件設定）。參見[插件設定](../config/plugins)。
