# NetherNet WebRTC 传输

**NetherNet** 通过 WebRTC 传输基岩版游戏数据。Pumpkin 0.3 在同一地址上监听 TCP 和 UDP，前者处理信令，后者处理状态查询和 ICE 流量。

Pumpkin 在 [`crates/pumpkin-core/src/net/bedrock/nethernet.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/bedrock/nethernet.rs) 中提供了原生的 NetherNet 实现。

---

## 架构层

| 层 | 实现 | 职责 |
| :--- | :--- | :--- |
| **HTTP 信令** | Axum（`endpoint.rs`） | `GET /v1/join` 和 `POST /v1/join/{network_id}` |
| **NAT 穿透** | ICE Agent | 协调 STUN/TURN 绑定发现和打洞 |
| **传输安全** | DTLS 握手 | 生成临时会话密钥，并使用 ECDSA P-384 密钥保护 WebRTC 传输 |
| **数据传输** | WebRTC DataChannels | 无序/有序数据报通道，将标准基岩版游戏批次流式传输到分发器 |

---

## Pumpkin 中的核心组件

Pumpkin 的 NetherNet 子系统分为四个独立模块：

### 1. 加密身份（`nethernet-key.der`）
- Pumpkin 生成并加载 **NIST P-384 ECDSA 私钥**（`nethernet-key.der`）。
- 用于对会话描述（SDP offer 和 answer）进行数字签名，向连接的客户端验证服务器身份。
- 使用标准 PKCS#8 DER 格式编码。

### 2. HTTP 信令路由器（`endpoint.rs`）
信令通过 [Axum](https://github.com/tokio-rs/axum) 路由器以 HTTP 处理：

- `GET /v1/join` 返回服务器描述。`/join`、`/v1/ping`、`/ping` 和 `/status` 也提供同一响应。
- `POST /v1/join/{network_id}` 接收客户端的 SDP 提议并返回 SDP 应答。`ice_router.rs` 负责路由 ICE 流量。

### 3. 本地网络发现（`discovery.rs`）
- 通过 UDP 组播在本地子网上监听并广播可用性。
- 允许同一 Wi-Fi 或 LAN 上的基岩版客户端自动发现并连接 Pumpkin 服务器，无需输入 IP 地址。

### 4. DataChannel 数据包流式传输
- 当 WebRTC 对等连接转换到 `Connected` 状态后，会打开一个有序、可靠的 **WebRTC DataChannel**。
- 基岩版批处理数据包（`0xfe`）通过 DataChannel 双向传输，直接进入 Pumpkin 的 `incoming_game_packet_send` 通道。

---

## 在 `pumpkin.toml` 中配置

NetherNet 在 `pumpkin.toml` 的 `[networking.bedrock.nethernet]` 下配置：

```toml
[networking.bedrock]
enabled = true

[networking.bedrock.nethernet]
enabled = true
address = "0.0.0.0:19132"
external_ip = ""
identity_key = "nethernet-key.der"
stun_servers = []
```
