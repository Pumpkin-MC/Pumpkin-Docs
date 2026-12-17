# NetherNet WebRTC 傳輸

**NetherNet** 透過 WebRTC 傳輸基岩版遊戲資料。Pumpkin 0.3 在同一位址上監聽 TCP 和 UDP，前者處理信令，後者處理狀態查詢和 ICE 流量。

Pumpkin 在 [`crates/pumpkin-core/src/net/bedrock/nethernet.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/6f6321a824462476d958f854b29c11bf005e6993/crates/pumpkin-core/src/net/bedrock/nethernet.rs) 中提供了原生的 NetherNet 實現。

---

## 架構層

| 層 | 實現 | 職責 |
| :--- | :--- | :--- |
| **HTTP 信令** | Axum（`endpoint.rs`） | `GET /v1/join` 和 `POST /v1/join/{network_id}` |
| **NAT 穿透** | ICE Agent | 協調 STUN/TURN 綁定發現和打洞 |
| **傳輸安全** | DTLS 握手 | 生成臨時會話金鑰，並使用 ECDSA P-384 金鑰保護 WebRTC 傳輸 |
| **資料傳輸** | WebRTC DataChannels | 無序/有序封包通道，將標準基岩版遊戲批次流式傳輸到分發器 |

---

## Pumpkin 中的核心元件

Pumpkin 的 NetherNet 子系統分為四個獨立模組：

### 1. 加密身份（`nethernet-key.der`）
- Pumpkin 生成並載入 **NIST P-384 ECDSA 私鑰**（`nethernet-key.der`）。
- 用於對會話描述（SDP offer 和 answer）進行數碼簽名，向連線的客戶端驗證伺服器身份。
- 使用標準 PKCS#8 DER 格式編碼。

### 2. HTTP 信令路由器（`endpoint.rs`）
信令透過 [Axum](https://github.com/tokio-rs/axum) 路由器以 HTTP 處理：

- `GET /v1/join` 返回伺服器描述。`/join`、`/v1/ping`、`/ping` 和 `/status` 也提供同一響應。
- `POST /v1/join/{network_id}` 接收客戶端的 SDP 提議並返回 SDP 應答。`ice_router.rs` 負責路由 ICE 流量。

### 3. 本地網絡發現（`discovery.rs`）
- 透過 UDP 組播在本地子網上監聽並廣播可用性。
- 允許同一 Wi-Fi 或 LAN 上的基岩版客戶端自動發現並連線 Pumpkin 伺服器，無需輸入 IP 位址。

### 4. DataChannel 封包流式傳輸
- 當 WebRTC 對等連線轉換到 `Connected` 狀態後，會開啟一個有序、可靠的 **WebRTC DataChannel**。
- 基岩版批處理封包（`0xfe`）透過 DataChannel 雙向傳輸，直接進入 Pumpkin 的 `incoming_game_packet_send` 通道。

---

## 在 `pumpkin.toml` 中設定

NetherNet 在 `pumpkin.toml` 的 `[networking.bedrock.nethernet]` 下設定：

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
