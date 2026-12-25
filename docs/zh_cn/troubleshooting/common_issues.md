# 常见问题

1. ## 无法验证用户名

    **问题:** 一些玩家报告在登录服务器时遇到问题，包括遇到"无法验证用户名"的错误。

    **原因:** 这与身份验证有关，通常与 `prevent_proxy_connections` 设置有关。

    **解决方法:** 在 `pumpkin.toml` 的 `[networking.java.authentication]` 下禁用 `prevent_proxy_connections`。

2. ## 无法使用 0.0.0.0 连接到服务器

    **问题:** 在本地电脑上运行服务器的玩家在输入 `0.0.0.0` 或 `0.0.0.0:25565` 时无法连接（例如遇到“Connection refused”错误）。

    **原因:** 在 `pumpkin.toml` 中，`0.0.0.0` 指示 Pumpkin 监听所有本地网络接口。这是服务器的绑定地址，并不是客户端可以连接的有效目标地址。

    **解决方法:**
    - 如果在**同一台电脑**上连接，请在 Minecraft 客户端中输入 `localhost` 或 `127.0.0.1`。
    - 如果在**同一局域网（LAN）中的其他设备**上连接，请使用主机的局域网 IP 地址（例如 `192.168.x.x`）。
    - 如果通过**互联网**连接，其他玩家必须使用你的公网 IP 地址或域名（并在路由器上转发端口 `25565`）。

3. ## 无效的配置项

    **问题：** 启动时输出 `Invalid setting ...` 以及 TOML 错误的行号和列号，或输出 `Falling back to default configuration settings for invalid fields. Valid settings have been retained.`。

    **原因：** 某个设置的类型或值无效。缺失的字段会使用默认值补全，未知字段会被忽略，但无效的值会回退为默认值。

    **解决方法：** 根据输出的行号和列号修正对应字段。有效设置会被保留，无效字段使用默认值；存在诊断信息时不会重写配置文件。如果文件完全无法解析，Pumpkin 会回退到完整的默认配置。`Java View distance must be at least 2`、`When online mode is enabled, encryption must be enabled` 等校验错误则会中止启动。

4. ## 无法绑定 Java 或基岩版监听器

    **问题：** 启动失败并输出 `Failed to bind the Java listener on 0.0.0.0:25565: ...` 或 `Failed to bind the Bedrock UDP socket on 0.0.0.0:19132: ...`。

    **原因：** 另一个进程已占用端口、另一个 Pumpkin 实例正在运行，或进程无权绑定特权端口（低于 `1024`）。

    **解决方法：** 停止占用端口的进程，或在 `pumpkin.toml` 中修改 `networking.java.address` / `networking.bedrock.nethernet.address`。绑定低于 `1024` 的端口需要相应权限。Java 版使用 TCP，基岩版使用 UDP。

5. ## 不支持的世界版本或转换提示

    **问题：** 启动时以 `Unsupported world version!` 拒绝世界，或询问 `This world is from ... and needs converting to ...`。服务器在没有交互式输入时退出，并输出 `No answer on the console, start the server where you can type to choose`。

    **原因：** 世界由更新版本或不受支持的数据版本保存，或包含需要转换的、受支持旧版本的 `.pump` 区块。转换提示需要从标准输入读取回答。

    **解决方法：** 先备份世界，然后在交互式终端中启动 Pumpkin 并选择 `1`（备份并转换）、`2`（不备份直接转换）或 `3`（取消）。对于没有标准输入的 systemd 或容器，请手动运行转换或附加标准输入。超出支持的版本范围的世界必须先在 Minecraft 客户端中升级。参见[启动选项与世界转换](../admin/startup-options#automatic-world-upgrade)。

6. ## 插件因未签名而被跳过

    **问题：** 日志中出现 `Plugin "..." ... is unsigned or invalid and allow_unsigned is disabled in configuration, skipping.`。

    **原因：** `[plugins] allow_unsigned = false`，且该 `.wasm` 插件没有有效签名。

    **解决方法：** 使用已签名的插件，或在 `[plugins]` 下设置 `allow_unsigned = true`（也可在 `[plugins.overrides.<plugin_name>]` 下为单个插件设置）。参见[插件配置](../config/plugins)。
