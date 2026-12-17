# 基岩版網絡概述

Pumpkin 原生支援 **Minecraft：基岩版** 客戶端（iOS、Android、Windows、Xbox、PlayStation、Switch）。

`pumpkin_protocol::bedrock` 定義基岩版協定的資料結構和網絡編解碼器。`pumpkin_core::net::bedrock` 負責管理連線和處理遊戲封包。

---

## 基岩版傳輸

Pumpkin 0.3 使用 [NetherNet](./nethernet) 接受基岩版連線。`NetherNetListener` 處理信令，`NetherNetSession` 透過 WebRTC 資料通道傳輸批處理幀。

---

## 封包分幀與批處理（`0xfe`）

基岩版不會直接透過網絡傳送單個遊戲封包，而是將多個遊戲封包捆綁到一個**批處理封包**中：

1. **標頭位元組**：每個基岩版遊戲封包批次都以 `0xfe` 開頭。
2. **壓縮**：超過協商閾值時，`0xfe` 後面的負載會使用 **Deflate**（或 ZLib）壓縮。
3. **子封包分幀**：解壓後，批次包含一個或多個順序排列的遊戲封包，每個封包都以 `VarUInt` 編碼的長度為字首。

在 Pumpkin 中，批次解碼和組裝由 `crates/pumpkin-protocol/src/bedrock/` 中的 `BedrockBatchDecoder` 和 `BedrockBatchEncoder` 管理。

---

## 連線生命週期與狀態推進

基岩版不像 Java 版那樣具有顯式的協定狀態，而是遵循嚴格的封包順序：

| 步驟 | 交換的封包 | 用途 |
| :--- | :--- | :--- |
| **1. 網絡設定** | `SRequestNetworkSettings` -> `CNetworkSettings` | 協商壓縮演算法（Deflate/Snappy）和負載閾值 |
| **2. 身份驗證** | `SLogin` -> `CPlayStatus` | 讀取 OIDC 令牌和獨立的客戶端資料 JWT |
| **3. 資源協商** | `CResourcePacksInfo` -> `SResourcePackClientResponse` | 協商伺服器資源包和下載行為 |
| **4. 世界初始化** | `CStartGame` + `CItemRegistry` + `CCreativeContent` | 傳輸世界生成位置、維度設定、玩家實體執行階段 ID 和物品調色盤 |
| **5. 準備生成** | `SSetLocalPlayerAsInitialized` -> `CPlayStatus` | 表示客戶端載入完成，並轉換到活躍的遊戲內遊玩狀態 |

---

## `pumpkin-core` 中的封包分發

在 `crates/pumpkin-core/src/net/bedrock/mod.rs` (`BedrockClient::handle_play_packet`) 中，解壓後的子封包會根據其數字封包 ID 進行分發：

```rust
let reader = &mut &packet.payload[..];
match packet.id {
    SPlayerAuthInput::PACKET_ID => {
        let packet = SPlayerAuthInput::read(reader)?;
        self.handle_player_auth_input(player, packet, server);
    }
    SRequestChunkRadius::PACKET_ID => {
        let packet = SRequestChunkRadius::read(reader)?;
        self.handle_request_chunk_radius(player, &packet);
    }
    SInventoryTransaction::PACKET_ID => {
        let packet = SInventoryTransaction::read(reader)?;
        self.handle_inventory_action(player, packet);
    }
    _ => {
        tracing::trace!("Unhandled Bedrock packet ID: {}", packet.id);
    }
}
```

---

## 身份驗證與 NetherNet

- **JWT** 攜帶基岩版身份宣告。完整線上驗證使用簽發者及其簽名金鑰驗證 OIDC 令牌。
- **NetherNet WebRTC**：使用 WebRTC DataChannels、ICE NAT 穿透和 P-384 ECDSA 金鑰的高效能點對點傳輸。

完整的實現細節請參閱 **[基岩版身份驗證與 NetherNet](/zh_hk/developer/networking/bedrock/authentication)**。
