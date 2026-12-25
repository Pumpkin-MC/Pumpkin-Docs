# ネットワーク概要

Pumpkin は、**Minecraft: Java Edition** と **Minecraft: Bedrock Edition** の両方のクライアントを同時に処理できる高性能な非同期ネットワークスタックで構築されています。

すべてのプロトコル定義、シリアライズ用トレイト、ワイヤレベルのコーデックは [`pumpkin-protocol`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-protocol) クレートに隔離され、クライアント接続管理、セッション状態機械、ゲームプレイパケットのディスパッチは [`pumpkin/src/net`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/net) で管理されています。

---

## 対応エディション

Pumpkin は、トランスポート層、パケットエンコーディング、状態モデルが根本的に異なるため、ネットワーク実装をエディションごとに分離しています:

| 機能 | Minecraft: Java Edition | Minecraft: Bedrock Edition |
| :--- | :--- | :--- |
| **トランスポート層** | TCP ソケットストリーム | NetherNet 経由の UDP |
| **フレーミング** | VarInt 長プレフィックス付きフレーム | `0xfe` ヘッダーにカプセル化されたバッチパケット |
| **暗号化** | AES-128 / CFB8 ストリーム暗号 | 暗号学的セッションハンドシェイク |
| **圧縮** | パケットごとの ZLib（設定可能なしきい値以上） | バッチごとの Deflate / ZLib 圧縮 |
| **状態モデル** | 明示的な状態: Handshake, Status, Login, Config, Play | パケット駆動の状態遷移 |
| **プロトコルクレート** | `pumpkin-protocol::java` | `pumpkin-protocol::bedrock` |
| **サーバーネットワークモジュール** | `pumpkin::net::java` | `pumpkin::net::bedrock` |

---

## ネットワークアーキテクチャ

ネットワークパイプラインは、受信した接続を専用のトランスポート層とコーデック層を経由してルーティングし、その後統合されたサーバーゲームループへ委譲します:

1. **トランスポートリスナー**: 独立したリスナーがそれぞれのポートにバインドします — Java Edition 用の Tokio TCP（`:25565`）と Bedrock Edition 用の UDP/NetherNet（`:19132`）。
2. **セッションの抽象化**: 受け入れた接続ごとに、ワイヤフレーミングと暗号化を管理する独立したセッションタスク（`JavaClient` または `BedrockClient`）を生成します。
3. **コーデックのデシリアライズ**: ワイヤバイトは `pumpkin-protocol::java`（`ClientPacket`/`ServerPacket`）と `pumpkin-protocol::bedrock`（`PacketWrite`/`PacketRead`）を介して型付きパケット構造体へデシリアライズされます。
4. **統合ゲームプレイディスパッチ**: デコードされたパケットは統合ゲームループへディスパッチされ、プレイヤーエンティティの状態を更新し、ワールドのチャンクをストリーミングします。

---

## ネットワークドキュメントの案内

各エディションのドキュメントを参照してください:

- **[エンティティメタデータと同期データ](/developer/networking/metadata)**: 視覚的なエンティティ状態の同期（Java の DataWatchers、Bedrock の Actor Data）。
- **[Java Edition](/developer/networking/java/overview)**:
  - **[アーキテクチャとライフサイクル](/developer/networking/java/overview)**: 状態機械、`JavaClient` と `Player` の違い、複数バージョンのネゴシエーション。
  - **[パケットの追加方法](/developer/networking/java/adding-packets)**: Java Edition パケットの定義、シリアライズ、ディスパッチのガイド。
  - **[認証](/developer/networking/java/authentication)**: Mojang Yggdrasil の検証、GameProfile、プロキシ転送。
- **[Bedrock Edition](/developer/networking/bedrock/overview)**:
  - **[アーキテクチャとトランスポート](/developer/networking/bedrock/overview)**: NetherNet の統合、バッチ処理、セッション処理。
  - **[パケットの追加方法](/developer/networking/bedrock/adding-packets)**: Bedrock Edition パケットの定義と処理のガイド。
  - **[認証と NetherNet](/developer/networking/bedrock/authentication)**: JWT 証明書チェーンの検証、WebRTC DataChannel、P-384 キー、シグナリング。
