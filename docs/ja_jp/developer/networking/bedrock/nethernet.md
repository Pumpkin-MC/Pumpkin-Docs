# NetherNet WebRTC トランスポート

**NetherNet** は、Minecraft: Bedrock Edition 向けの Mojang によるモダンな WebRTC ベースのトランスポートプロトコルです。高耐性のピアツーピア通信およびリレー通信向けに設計されており、サーバー運営者やプレイヤーがルーターのポート転送を設定しなくても、モバイル、コンソール、デスクトップ間のシームレスなクロスプラットフォームマルチプレイを実現します。

Pumpkin は [`crates/pumpkin/src/net/bedrock/nethernet.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/net/bedrock/nethernet.rs) に、ネイティブで依存関係のない NetherNet 実装を提供しています。

---

## アーキテクチャレイヤー

| レイヤー | 実装 | 役割 |
| :--- | :--- | :--- |
| **HTTP シグナリング** | Axum HTTP ルーター（`ice_router.rs`） | SDP Offer（`POST /offer`）、SDP Answer（`GET /answer`）、ICE Candidate（`POST /candidate`）を処理する |
| **NAT トラバーサル** | ICE エージェント | STUN/TURN のバインディング検出とホールパンチングを調整する |
| **トランスポートセキュリティ** | DTLS ハンドシェイク | 一時的なセッション鍵を生成し、ECDSA P-384 鍵を使用して WebRTC トランスポートを保護する |
| **データ配信** | WebRTC DataChannel | 標準の Bedrock ゲームバッチをディスパッチャーにストリーミングする、順序なし/順序ありのデータグラムチャネル |

---

## Pumpkin のコアコンポーネント

Pumpkin の NetherNet サブシステムは 4 つの独立したモジュールに分かれています:

### 1. 暗号学的 ID（`nethernet-key.der`）
- Pumpkin は **NIST P-384 ECDSA 秘密鍵**（`nethernet-key.der`）を生成して読み込みます。
- セッション記述（SDP offer と answer）に暗号学的に署名し、接続するクライアントに対してサーバーの ID を認証するために使用されます。
- 標準の PKCS#8 DER 形式でエンコードされます。

### 2. HTTP シグナリングルーター（`ice_router.rs`）
シグナリングは [Axum](https://github.com/tokio-rs/axum) ルーターを介して HTTP 上で処理されます:

- **`POST /offer`**: クライアントは自身の WebRTC コーデック、トランスポートプロファイル、ネットワークインターフェースを記述した SDP offer を送信します。
- **`GET /answer`**: Pumpkin はネゴシエートされた機能を含む対応するローカル SDP answer を生成します。
- **`POST /candidate`**: 両エンドポイントは trickle ICE candidate を交換し、最速の直接ネットワークパス（host、server-reflexive、relay）を見つけます。

### 3. ローカルネットワーク検出（`discovery.rs`）
- UDP マルチキャストを介してローカルサブネット上の可用性をリスンし、ブロードキャストします。
- 同じ Wi-Fi や LAN 上の Bedrock クライアントが IP アドレスを入力せずに Pumpkin サーバーを自動検出して接続できるようにします。

### 4. DataChannel パケットストリーミング
- WebRTC のピア接続が `Connected` 状態に遷移すると、順序保証された信頼性の高い **WebRTC DataChannel** が開かれます。
- Bedrock のバッチパケット（`0xfe`）は DataChannel を双方向に通過し、Pumpkin の `incoming_game_packet_send` チャネルに直接流れます。

---

## `pumpkin.toml` での設定

NetherNet は `pumpkin.toml` の `[networking.bedrock.nethernet]` で設定します:

```toml
[networking.bedrock]
enabled = true
address = "0.0.0.0:19132"

[networking.bedrock.nethernet]
enabled = true
signaling_address = "0.0.0.0:19133"
ice_servers = [
    "stun:stun.l.google.com:19302"
]
```
