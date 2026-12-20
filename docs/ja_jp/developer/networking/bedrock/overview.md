# Bedrock Edition ネットワーク概要

Pumpkin は **Minecraft: Bedrock Edition** クライアント（iOS、Android、Windows、Xbox、PlayStation、Switch）をネイティブにサポートしています。

Bedrock のプロトコル構造とワイヤコーデックは `pumpkin-protocol::bedrock` にあり、接続管理とゲームプレイハンドラーは `pumpkin::net::bedrock` にあります。

---

## トランスポート層: NetherNet

TCP ストリームのみで通信する Java Edition とは異なり、Bedrock Edition は NetherNet トランスポート層を使用して UDP 上で動作します:

1. **NetherNet**:
   - モダンな Bedrock バージョンで使用される、モダンなピアツーピアおよびリレー型トランスポートプロトコル。
   - `crates/pumpkin/src/net/bedrock/nethernet.rs` を介して Pumpkin に統合されています。

---

## パケットフレーミングとバッチ処理（`0xfe`）

Bedrock は個々のゲームパケットをネットワーク上に直接送信しません。代わりに、複数のゲームパケットを 1 つの**バッチパケット**にまとめます:

1. **ヘッダーバイト**: すべての Bedrock ゲームパケットバッチは `0xfe` で始まります。
2. **圧縮**: `0xfe` に続くペイロードは、ネゴシエートされたしきい値を超えると **Deflate**（または ZLib）で圧縮されます。
3. **サブパケットのフレーミング**: 解凍されると、バッチには 1 つ以上の連続するゲームパケットが含まれ、それぞれの先頭に `VarUInt` としてエンコードされた長さが付きます。

Pumpkin では、バッチのデコードと組み立ては `crates/pumpkin-protocol/src/bedrock/` の `BedrockBatchDecoder` と `BedrockBatchEncoder` によって管理されます。

---

## 接続ライフサイクルと状態遷移

Bedrock には Java Edition のような明示的なプロトコル状態はありません。代わりに、厳密なパケットの順序に従います:

| ステップ | 交換されるパケット | 目的 |
| :--- | :--- | :--- |
| **1. ネットワーク設定** | `SRequestNetworkSettings` -> `CNetworkSettings` | 圧縮アルゴリズム（Deflate/Snappy）とペイロードのしきい値をネゴシエートする |
| **2. 認証** | `SLogin` -> `CPlayStatus` | JWT ID チェーンとクライアントのハードウェアデータを送信し、Xbox Live トークンを検証する |
| **3. リソースのネゴシエーション** | `CResourcePacksInfo` -> `SResourcePackClientResponse` | サーバーのリソースパックとダウンロード動作をネゴシエートする |
| **4. ワールドの初期化** | `CStartGame` + `CItemRegistry` + `CCreativeContent` | ワールドのスポーン地点、ディメンション設定、実行時のプレイヤーエンティティ ID、アイテムパレットをストリーミングする |
| **5. スポーン準備完了** | `SSetLocalPlayerAsInitialized` -> `CPlayStatus` | クライアントの読み込み完了を通知し、アクティブなゲームプレイへ遷移する |

---

## `pumpkin` でのパケットディスパッチ

`crates/pumpkin/src/net/bedrock/mod.rs` 内で、解凍されたサブパケットは数値のパケット ID に基づいてディスパッチされます:

```rust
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
        trace!("Unhandled Bedrock packet ID: {}", packet.id);
    }
}
```

---

## 認証と NetherNet

- **JWT 認証**: Bedrock は Microsoft / Xbox Live のルート認証局によって署名された証明書チェーンを介してプレイヤー ID を検証します。
- **NetherNet WebRTC**: WebRTC DataChannel、ICE NAT トラバーサル、P-384 ECDSA 鍵を使用した高性能なピアツーピアトランスポート。

実装の詳細は **[Bedrock 認証と NetherNet](/developer/networking/bedrock/authentication)** を参照してください。

